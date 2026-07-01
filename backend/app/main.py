from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

# Import local modules
from backend.app.core.config import settings
from backend.app.core.database import SessionLocal
from backend.app.core.init_db import init_db
from backend.app.api.endpoints import auth, patients, scans, reports, analytics, maternal_care, billing

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Set up CORS middleware
# In production, specify actual frontend domains instead of "*"
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount upload directory as static files (so clients can fetch original and heatmap images)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include Routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication"])
app.include_router(patients.router, prefix=f"{settings.API_V1_STR}/patients", tags=["Patient Management"])
app.include_router(scans.router, prefix=f"{settings.API_V1_STR}/scans", tags=["Scan Predictions"])
app.include_router(reports.router, prefix=f"{settings.API_V1_STR}/reports", tags=["Clinical Reports"])
app.include_router(analytics.router, prefix=f"{settings.API_V1_STR}/analytics", tags=["Dashboard Analytics"])
app.include_router(maternal_care.router, prefix=f"{settings.API_V1_STR}/maternal-care", tags=["Maternal & Fetal Care"])
app.include_router(billing.router, prefix=f"{settings.API_V1_STR}/billing", tags=["Billing & Charges"])

@app.on_event("startup")
def on_startup():
    """
    Runs on backend startup to ensure database tables are created and seeded.
    """
    db = SessionLocal()
    try:
        init_db(db)
    finally:
        db.close()

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "NeuroMed Vision Core API Gateway",
        "docs_url": "/docs"
    }
