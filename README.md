# NeuroMed Vision: AI-Powered Medical Image Analysis & Prediction Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Python: 3.9](https://img.shields.io/badge/Python-3.9-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.95.0-emerald.svg)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-13.4.0-black.svg)](https://nextjs.org/)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.0.0-orange.svg)](https://pytorch.org/)

NeuroMed Vision is an industry-standard, portfolio-level AI platform for analyzing medical images (Chest X-rays, MRI scans, Ultrasound, and Skin Disease images). It integrates Deep Learning, Explainable AI (Grad-CAM), and a Full Stack Web Application to assist clinicians and researchers with prediction probabilities, confidence scores, visual interpretation maps, maternal care logs, and automated clinical reporting.

> **Disclaimer**: This platform is designed for educational, research, and portfolio purposes only. It is not intended for diagnostic use or clinical decision-making.

---

## 🔄 Platform Workflow Diagram

The diagram below outlines the end-to-end data flow, asynchronous processing pipeline, and modular microservice interactions:

```mermaid
graph TD
    %% User/Client Interactions
    User[Clinician / React App] -->|1. Authenticate & Log In| Gateway[FastAPI Backend Gateway]
    User -->|2. Register Patient & Submit Scan| Gateway
    User -->|3. Log Maternal Indicators| Gateway
    User -->|4. Request PDF Report| Gateway
    
    %% API Gateway Orchestration
    Gateway -->|Store Metadata| DB[(PostgreSQL Database)]
    Gateway -->|Save Scan Image| Storage[(Shared File Volume)]
    Gateway -->|Queue Inference Job| Broker[Redis Task Broker]
    
    %% Async Processing Pipeline
    Broker -->|Fetch Job| Worker[Celery Async ML Worker]
    Worker -->|Fetch Scan Details| DB
    Worker -->|Load Image| Storage
    
    %% Machine Learning Engine
    Worker -->|Run Forward Pass| PyTorch[AI Engine / PyTorch]
    PyTorch -->|Generate Predictions| Predict[Softmax Class Classifier]
    Predict -->|Calculate Gradients| GradCAM[Grad-CAM Interpreter]
    GradCAM -->|Apply Activation Overlays| Heatmap[Overlay Heatmap Generator]
    
    %% Output & Storage
    Heatmap -->|Save Heatmap Image| Storage
    Worker -->|Update Scan status: completed| DB
    
    %% Billing and Reporting
    Gateway -->|Check Payment Status| DB
    Gateway -->|Generate PDF Invoice| PDFGen[ReportLab PDF Engine]
```

---

## 🛠️ Core Technology Stack
- **Frontend**: Next.js (React) + TailwindCSS + Material UI (modern glassmorphism design)
- **Backend**: FastAPI + PostgreSQL + SQLAlchemy + Celery + Redis (decoupled task runner)
- **AI Engine**: PyTorch + torchvision (EfficientNet, ResNet backbones, Grad-CAM activation mapping)
- **Monitoring**: Prometheus + Grafana + custom model drift tracking
- **MLOps & DevOps**: Docker, Docker Compose, Git

---

## 📂 Codebase Directory Structure
```text
neuromed-vision/
├── backend/                  # FastAPI Backend Service
│   ├── app/
│   │   ├── api/              # API Endpoints (Auth, Scans, Maternal, Billing)
│   │   ├── core/             # Config, Database and JWT security
│   │   ├── models/           # SQLAlchemy DB Models (User, Patient, Scan, Invoice)
│   │   ├── schemas/          # Pydantic validation schemas
│   │   └── services/         # PDF clinical report generator
│   └── main.py           # FastAPI entrypoint
├── ai_engine/                # PyTorch ML & Explainable AI Module
│   ├── models/               # Model backbones (ResNet, EfficientNet)
│   ├── explainability/       # Grad-CAM PyTorch hooks implementation
│   ├── pipelines/            # Model training & validation workflows
│   └── worker.py             # Celery worker task runner
├── frontend/                 # React & Next.js client
│   ├── src/
│   │   ├── components/       # Layout sidebar and headers
│   │   └── pages/            # Next.js Pages (Dashboard, Upload, Maternal, Billing)
│   └── tailwind.config.js    # Tailwind layout config
├── monitoring/               # Prometheus metrics configuration
└── docker-compose.yml        # Multi-container local orchestration
```

---

## 🚀 Getting Started

### Prerequisites
- Docker and Docker Compose installed on your local host system.

### Launch local stack
1. Clone the repository and navigate to the directory:
   ```bash
   cd neuromed-vision
   ```
2. Build and start all services using Docker Compose:
   ```bash
   docker-compose up --build
   ```
3. Open your browser:
   - **Frontend portal**: `http://localhost:3000`
   - **Interactive API Swagger Docs**: `http://localhost:8000/docs`
   - **Prometheus Dashboard**: `http://localhost:9090`

### Seed Account Credentials
During container startup, the database is auto-seeded with an admin account:
* **Username**: `admin@neuromed.local`
* **Password**: `admin123`
