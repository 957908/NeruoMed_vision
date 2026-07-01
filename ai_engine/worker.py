import os
import torch
import numpy as np
import cv2
from PIL import Image
from sqlalchemy.orm import Session
from datetime import datetime

# Import local database and config
from backend.app.core.database import SessionLocal
from backend.app.core.celery_app import celery_app
from backend.app.models.scan import Scan
from ai_engine.models.classifier import MedicalClassifier, get_classes_for_modality
from ai_engine.explainability.gradcam import GradCAM, generate_gradcam_overlay

# Standard transforms for PyTorch inference
def preprocess_image(image_path: str) -> torch.Tensor:
    img = Image.open(image_path).convert('RGB')
    # Resize
    img = img.resize((224, 224))
    img_np = np.array(img, dtype=np.float32) / 255.0
    # Normalize
    mean = np.array([0.485, 0.456, 0.406])
    std = np.array([0.229, 0.224, 0.225])
    img_normalized = (img_np - mean) / std
    # Transpose HWC -> CHW, add batch dim
    img_tensor = torch.tensor(img_normalized).permute(2, 0, 1).unsqueeze(0)
    return img_tensor


@celery_app.task(name="process_scan_task")
def process_scan(scan_id: int):
    """
    Celery task that runs deep learning inference and Explainable AI (Grad-CAM)
    on a medical image scan.
    """
    db: Session = SessionLocal()
    try:
        # Fetch scan metadata
        scan = db.query(Scan).filter(Scan.id == scan_id).first()
        if not scan:
            print(f"Scan ID {scan_id} not found in database.")
            return False

        # Update status to processing
        scan.status = "processing"
        db.commit()

        # Build paths
        original_img_path = scan.original_file_path
        if not os.path.exists(original_img_path):
            raise FileNotFoundError(f"Original image file not found at {original_img_path}")

        # Set up model parameters based on modality
        modality = scan.modality.lower()
        classes = get_classes_for_modality(modality)
        num_classes = len(classes)
        
        # We will use resnet18 by default for classification
        backbone = "resnet18"
        model = MedicalClassifier(backbone=backbone, num_classes=num_classes, pretrained=True)
        
        # Load weights if available, otherwise run with pre-trained ImageNet backbone weights
        weights_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "weights")
        weights_path = os.path.join(weights_dir, f"{modality}_{backbone}_best.pt")
        
        if os.path.exists(weights_path):
            print(f"Loading custom weights from {weights_path}")
            model.load_state_dict(torch.load(weights_path, map_location=torch.device('cpu')))
        else:
            print(f"Weights path {weights_path} not found. Running with pre-trained ImageNet backbone weights.")

        model.eval()

        # Preprocess input image
        input_tensor = preprocess_image(original_img_path)

        # 1. Run AI prediction
        with torch.no_grad():
            outputs = model(input_tensor)
            probs = torch.softmax(outputs, dim=1).numpy()[0]
            
        pred_idx = int(np.argmax(probs))
        pred_class = classes[pred_idx]
        confidence_score = float(probs[pred_idx])

        # Create raw prediction distribution dict
        predictions_raw = {classes[i]: float(probs[i]) for i in range(num_classes)}

        # 2. Run Explainable AI: Grad-CAM
        # Set up GradCAM hook
        target_layer = model.get_last_conv_layer()
        gradcam = GradCAM(model, target_layer)
        
        # Compute activation heatmap
        heatmap = gradcam(input_tensor, target_category=pred_idx)
        
        # Generate overlay
        overlay = generate_gradcam_overlay(original_img_path, heatmap)
        
        # Remove hooks to clean up memory
        gradcam.remove_hooks()

        # Save heatmap image
        img_dir = os.path.dirname(original_img_path)
        heatmap_filename = f"heatmap_scan_{scan.id}.png"
        heatmap_path = os.path.join(img_dir, heatmap_filename)
        cv2.imwrite(heatmap_path, overlay)

        # Update Scan results in database
        scan.status = "completed"
        scan.prediction_class = pred_class
        scan.confidence_score = confidence_score
        scan.predictions_raw = predictions_raw
        scan.heatmap_file_path = heatmap_path
        scan.updated_at = datetime.utcnow()
        
        db.commit()
        print(f"Scan ID {scan_id} processed successfully: Prediction = {pred_class} ({confidence_score * 100:.2f}%)")
        return True

    except Exception as e:
        print(f"Error processing scan ID {scan_id}: {str(e)}")
        # Update Scan table status to failed
        db_fail = SessionLocal()
        scan_fail = db_fail.query(Scan).filter(Scan.id == scan_id).first()
        if scan_fail:
            scan_fail.status = "failed"
            scan_fail.error_message = str(e)
            scan_fail.updated_at = datetime.utcnow()
            db_fail.commit()
        db_fail.close()
        return False
    finally:
        db.close()
