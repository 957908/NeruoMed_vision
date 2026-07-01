import os
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms
from PIL import Image
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, roc_auc_score, confusion_matrix
import json
from typing import Dict, Any, Tuple

# Import local modules
from ai_engine.models.classifier import MedicalClassifier, get_classes_for_modality

class SyntheticMedicalDataset(Dataset):
    """
    A synthetic dataset generator for testing and verifying the pipeline without downloading large datasets.
    """
    def __init__(self, size: int = 100, num_classes: int = 2, transform=None):
        self.size = size
        self.num_classes = num_classes
        self.transform = transform
        
        # Generate random images (noise) and labels
        self.images = [np.random.randint(0, 256, (224, 224, 3), dtype=np.uint8) for _ in range(size)]
        self.labels = np.random.randint(0, num_classes, size).tolist()

    def __len__(self):
        return self.size

    def __getitem__(self, idx) -> Tuple[torch.Tensor, int]:
        img = Image.fromarray(self.images[idx])
        label = self.labels[idx]
        
        if self.transform:
            img = self.transform(img)
            
        return img, label


class LocalDirectoryDataset(Dataset):
    """
    Dataset that loads medical images from a directory structured as:
    modality/class_name/file.png (Standard PyTorch ImageFolder layout)
    """
    def __init__(self, directory: str, transform=None):
        self.directory = directory
        self.transform = transform
        self.image_paths = []
        self.labels = []
        
        # Discover class names
        self.classes = sorted(os.listdir(directory))
        self.class_to_idx = {cls_name: i for i, cls_name in enumerate(self.classes)}
        
        for cls_name in self.classes:
            cls_dir = os.path.join(directory, cls_name)
            if not os.path.isdir(cls_dir):
                continue
            for img_name in os.listdir(cls_dir):
                ext = os.path.splitext(img_name)[1].lower()
                if ext in ['.png', '.jpg', '.jpeg', '.bmp']:
                    self.image_paths.append(os.path.join(cls_dir, img_name))
                    self.labels.append(self.class_to_idx[cls_name])

    def __len__(self):
        return len(self.image_paths)

    def __getitem__(self, idx) -> Tuple[torch.Tensor, int]:
        img_path = self.image_paths[idx]
        img = Image.open(img_path).convert('RGB')
        label = self.labels[idx]
        
        if self.transform:
            img = self.transform(img)
            
        return img, label


def evaluate_model(model: nn.Module, dataloader: DataLoader, device: torch.device) -> Dict[str, Any]:
    """
    Evaluates the model and computes key clinical metrics:
    Accuracy, Precision, Recall, F1 Score, ROC AUC, and Confusion Matrix.
    """
    model.eval()
    all_preds = []
    all_labels = []
    all_probs = []

    with torch.no_grad():
        for inputs, labels in dataloader:
            inputs, labels = inputs.to(device), labels.to(device)
            outputs = model(inputs)
            
            probs = torch.softmax(outputs, dim=1)
            _, preds = torch.max(outputs, 1)

            all_preds.extend(preds.cpu().numpy())
            all_labels.extend(labels.cpu().numpy())
            all_probs.extend(probs.cpu().numpy())

    all_preds = np.array(all_preds)
    all_labels = np.array(all_labels)
    all_probs = np.array(all_probs)

    # Compute Core Metrics
    accuracy = accuracy_score(all_labels, all_preds)
    
    # Handle multi-class vs binary precision/recall/f1
    if model.num_classes == 2:
        precision, recall, f1, _ = precision_recall_fscore_support(all_labels, all_preds, average='binary')
        try:
            # For binary, probability of positive class is all_probs[:, 1]
            roc_auc = roc_auc_score(all_labels, all_probs[:, 1])
        except ValueError:
            roc_auc = 0.5
    else:
        precision, recall, f1, _ = precision_recall_fscore_support(all_labels, all_preds, average='weighted')
        try:
            roc_auc = roc_auc_score(all_labels, all_probs, multi_class='ovr', average='weighted')
        except ValueError:
            roc_auc = 0.5

    cm = confusion_matrix(all_labels, all_preds).tolist()

    return {
        "accuracy": float(accuracy),
        "precision": float(precision),
        "recall": float(recall),
        "f1_score": float(f1),
        "roc_auc": float(roc_auc),
        "confusion_matrix": cm
    }


def train_model(
    modality: str,
    backbone: str = "resnet18",
    data_dir: str = None,
    epochs: int = 5,
    batch_size: int = 16,
    lr: float = 1e-4,
    save_path: str = "weights"
) -> Tuple[nn.Module, Dict[str, Any]]:
    """
    Modular training runner. If data_dir is not provided, falls back to Synthetic Dataset for easy testing.
    """
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training on device: {device}")

    # Standard Medical Image transforms
    train_transforms = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(15),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    val_transforms = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    classes = get_classes_for_modality(modality)
    num_classes = len(classes)

    # Initialize datasets
    if data_dir and os.path.exists(data_dir):
        print(f"Loading datasets from {data_dir}...")
        train_dataset = LocalDirectoryDataset(os.path.join(data_dir, "train"), transform=train_transforms)
        val_dataset = LocalDirectoryDataset(os.path.join(data_dir, "val"), transform=val_transforms)
    else:
        print("Dataset directory not found. Creating synthetic dataset...")
        train_dataset = SyntheticMedicalDataset(size=80, num_classes=num_classes, transform=train_transforms)
        val_dataset = SyntheticMedicalDataset(size=20, num_classes=num_classes, transform=val_transforms)

    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, drop_last=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False)

    # Initialize model
    model = MedicalClassifier(backbone=backbone, num_classes=num_classes, pretrained=True)
    model.to(device)

    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=lr)

    best_val_acc = 0.0
    history = {"train_loss": [], "val_loss": [], "val_metrics": []}

    os.makedirs(save_path, exist_ok=True)

    for epoch in range(epochs):
        model.train()
        running_loss = 0.0
        
        for inputs, labels in train_loader:
            inputs, labels = inputs.to(device), labels.to(device)
            
            optimizer.zero_grad()
            outputs = model(inputs)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()
            
            running_loss += loss.item() * inputs.size(0)

        epoch_loss = running_loss / len(train_loader.dataset)
        history["train_loss"].append(epoch_loss)

        # Validation
        model.eval()
        val_loss = 0.0
        with torch.no_grad():
            for inputs, labels in val_loader:
                inputs, labels = inputs.to(device), labels.to(device)
                outputs = model(inputs)
                loss = criterion(outputs, labels)
                val_loss += loss.item() * inputs.size(0)
                
        epoch_val_loss = val_loss / len(val_loader.dataset)
        history["val_loss"].append(epoch_val_loss)

        # Evaluate performance metrics
        metrics = evaluate_model(model, val_loader, device)
        history["val_metrics"].append(metrics)
        print(f"Epoch {epoch+1}/{epochs} | Train Loss: {epoch_loss:.4f} | Val Loss: {epoch_val_loss:.4f} | Val Acc: {metrics['accuracy']:.4f}")

        # Checkpoint if best model
        if metrics["accuracy"] >= best_val_acc:
            best_val_acc = metrics["accuracy"]
            checkpoint_name = f"{modality}_{backbone}_best.pt"
            torch.save(model.state_dict(), os.path.join(save_path, checkpoint_name))
            
            # Save metadata/metrics of the best model
            metrics_file = os.path.join(save_path, f"{modality}_{backbone}_metrics.json")
            with open(metrics_file, "w") as f:
                json.dump(metrics, f, indent=4)

    print("Training Complete. Model & metrics saved successfully.")
    return model, history


if __name__ == "__main__":
    # Test execution
    train_model(modality="xray", backbone="simple_cnn", epochs=2)
