import torch
import torch.nn as nn
import torchvision.models as models
from typing import Dict, Any

class SimpleCNN(nn.Module):
    """
    A lightweight Convolutional Neural Network for quick testing and CPU-only execution.
    """
    def __init__(self, num_classes: int = 2):
        super(SimpleCNN, self).__init__()
        self.features = nn.Sequential(
            nn.Conv2d(3, 16, kernel_size=3, padding=1),
            nn.BatchNorm2d(16),
            nn.ReLU(),
            nn.MaxPool2d(2, 2),
            
            nn.Conv2d(16, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d(2, 2),
            
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.MaxPool2d(2, 2)
        )
        self.classifier = nn.Sequential(
            nn.AdaptiveAvgPool2d((7, 7)),
            nn.Flatten(),
            nn.Linear(64 * 7 * 7, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, num_classes)
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.features(x)
        x = self.classifier(x)
        return x


class MedicalClassifier(nn.Module):
    """
    Unified classification engine wrapper that configures backbone networks (ResNet, EfficientNet, or SimpleCNN)
    for different medical modalities.
    """
    def __init__(self, backbone: str = "resnet18", num_classes: int = 2, pretrained: bool = True):
        super(MedicalClassifier, self).__init__()
        self.backbone_name = backbone.lower()
        self.num_classes = num_classes

        if self.backbone_name == "resnet18":
            weights = models.ResNet18_Weights.DEFAULT if pretrained else None
            self.backbone = models.resnet18(weights=weights)
            in_features = self.backbone.fc.in_features
            # Replace final classification head
            self.backbone.fc = nn.Sequential(
                nn.Dropout(0.2),
                nn.Linear(in_features, num_classes)
            )
        elif self.backbone_name == "efficientnet_b0":
            weights = models.EfficientNet_B0_Weights.DEFAULT if pretrained else None
            self.backbone = models.efficientnet_b0(weights=weights)
            in_features = self.backbone.classifier[1].in_features
            # Replace final classification head
            self.backbone.classifier[1] = nn.Sequential(
                nn.Dropout(0.2),
                nn.Linear(in_features, num_classes)
            )
        elif self.backbone_name == "simple_cnn":
            self.backbone = SimpleCNN(num_classes=num_classes)
        else:
            raise ValueError(f"Unsupported backbone: {backbone}. Choose resnet18, efficientnet_b0, or simple_cnn.")

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        if self.backbone_name == "simple_cnn":
            return self.backbone(x)
        return self.backbone(x)

    def get_last_conv_layer(self) -> nn.Module:
        """
        Helper method to get the final convolutional layer of the model backbone.
        Crucial for Grad-CAM activation mapping.
        """
        if self.backbone_name == "resnet18":
            # For ResNet18, layer4 is the final convolutional block
            return self.backbone.layer4[-1]
        elif self.backbone_name == "efficientnet_b0":
            # For EfficientNet-B0, features[8] is the final conv block (conv2d + batchnorm + silu)
            return self.backbone.features[8]
        elif self.backbone_name == "simple_cnn":
            # For SimpleCNN, features[8] is the last conv layer before pool
            return self.backbone.features[8]
        else:
            raise NotImplementedError(f"Grad-CAM layer selection not implemented for {self.backbone_name}")


def get_classes_for_modality(modality: str) -> list:
    """
    Returns the target classification classes for a given medical modality.
    """
    classes = {
        "ultrasound": ["Normal", "Benign", "Malignant"],
        "xray": ["Normal", "Pneumonia"],
        "mri": ["Normal", "Glioma", "Meningioma", "Pituitary"],
        "skin": ["Normal", "Melanoma", "Nevus", "Basal_Cell_Carcinoma"]
    }
    return classes.get(modality.lower(), ["Normal", "Abnormal"])
