# NeuroMed Vision: AI-Powered Medical Image Analysis & Prediction Platform

NeuroMed Vision is an industry-standard, portfolio-level AI platform for analyzing medical images (Chest X-rays, MRI scans, Ultrasound, and Skin Disease images). It integrates Deep Learning, Explainable AI (Grad-CAM), and a Full Stack Web Application to assist clinicians and researchers with prediction probabilities, confidence scores, visual interpretation maps, and PDF reporting.

> **Disclaimer**: This platform is designed for educational, research, and portfolio purposes only. It is not intended for diagnostic use or clinical decision-making.

## Core Architecture
- **Frontend**: Next.js (React) + TailwindCSS + Material UI (modern glassmorphism UI)
- **Backend**: FastAPI + PostgreSQL + SQLAlchemy + Celery + Redis
- **AI Engine**: PyTorch + torchvision (EfficientNet, ResNet, Grad-CAM)
- **Monitoring**: Prometheus + Grafana + custom model drift tracking
- **MLOps & DevOps**: Docker, Docker Compose, MLflow

## Getting Started
1. Clone the repository or navigate to this folder.
2. Spin up the entire stack using Docker Compose:
   ```bash
   docker-compose up --build
   ```
3. Open the frontend at `http://localhost:3000` and backend documentation at `http://localhost:8000/docs`.
