import cv2
import numpy as np
import torch
import torch.nn as nn
from PIL import Image

class GradCAM:
    """
    Grad-CAM (Gradient-weighted Class Activation Mapping) implementation in PyTorch.
    Generates visual explanation heatmaps highlighting decision-making regions.
    """
    def __init__(self, model: nn.Module, target_layer: nn.Module):
        self.model = model
        self.target_layer = target_layer
        self.gradients = None
        self.activations = None

        # Register forward and backward hooks to capture layer outputs and gradients
        self.forward_hook = self.target_layer.register_forward_hook(self.save_activation)
        self.backward_hook = self.target_layer.register_full_backward_hook(self.save_gradient)

    def save_activation(self, module, input, output):
        # Save output of the target layer
        self.activations = output.detach()

    def save_gradient(self, module, grad_input, grad_output):
        # Save gradient of loss w.r.t the target layer output
        self.gradients = grad_output[0].detach()

    def __call__(self, input_tensor: torch.Tensor, target_category: int = None) -> np.ndarray:
        """
        Runs the forward and backward pass to extract Grad-CAM heatmaps.
        Args:
            input_tensor (torch.Tensor): Preprocessed input tensor [1, 3, H, W]
            target_category (int): Target class index for generating explanation.
                                   If None, uses the highest scoring class.
        Returns:
            np.ndarray: Normalised heatmap of shape [H, W]
        """
        self.model.eval()
        
        # Forward pass
        output = self.model(input_tensor)
        
        if target_category is None:
            target_category = int(torch.argmax(output, dim=1).item())

        # Zero gradients
        self.model.zero_grad()
        
        # Target score for backpropagation
        score = output[0, target_category]
        score.backward()

        # Compute weights: average gradient of target category score w.r.t layer features
        # gradients shape: [1, Channels, H, W]
        gradients = self.gradients.cpu().numpy()[0]
        activations = self.activations.cpu().numpy()[0]

        # Global average pooling of gradients
        weights = np.mean(gradients, axis=(1, 2))  # shape: [Channels]

        # Linear combination of weights and activations
        cam = np.zeros(activations.shape[1:], dtype=np.float32)
        for i, w in enumerate(weights):
            cam += w * activations[i]

        # ReLU activation (keep only positive features contributing to the class)
        cam = np.maximum(cam, 0)
        
        # Resize to input tensor spatial dimensions
        h, w = input_tensor.shape[2:]
        cam = cv2.resize(cam, (w, h))

        # Normalise heatmap
        cam_min, cam_max = np.min(cam), np.max(cam)
        if cam_max - cam_min > 1e-8:
            cam = (cam - cam_min) / (cam_max - cam_min)
        else:
            cam = np.zeros_like(cam)

        return cam

    def remove_hooks(self):
        """
        Removes hooks to free up memory and prevent duplicate hook registration.
        """
        self.forward_hook.remove()
        self.backward_hook.remove()


def generate_gradcam_overlay(image_path: str, heatmap: np.ndarray, alpha: float = 0.5) -> np.ndarray:
    """
    Overlays the Grad-CAM heatmap on the original medical image.
    Args:
        image_path (str): Path to original image file.
        heatmap (np.ndarray): Grad-CAM heatmap of shape [H, W], normalized to [0, 1]
        alpha (float): Opacity of the original image relative to the heatmap overlay (0 to 1).
    Returns:
        np.ndarray: Color image with overlaid heatmap.
    """
    # Load original image
    img = cv2.imread(image_path)
    h, w, c = img.shape

    # Upscale heatmap to match original image dimensions if necessary
    heatmap_resized = cv2.resize(heatmap, (w, h))
    
    # Scale heatmap to [0, 255] and convert to uint8
    heatmap_colored = np.uint8(255 * heatmap_resized)
    
    # Apply JET color map
    heatmap_colored = cv2.applyColorMap(heatmap_colored, cv2.COLORMAP_JET)

    # Superimpose heatmap onto original image
    overlay = cv2.addWeighted(img, alpha, heatmap_colored, 1 - alpha, 0)
    
    return overlay
