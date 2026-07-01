from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import uuid

# Import local modules
from backend.app.core.database import get_db
from backend.app.models.billing import Invoice
from backend.app.models.patient import Patient
from backend.app.models.scan import Scan
from backend.app.schemas.billing import InvoiceCreate, InvoiceResponse
from backend.app.api.deps import get_current_user

router = APIRouter()

PRICING_PLANS = [
    {
        "id": "starter",
        "name": "Clinical Starter",
        "price": "$0.00",
        "billing_cycle": "Free Tier",
        "description": "Perfect for research, testing, and independent clinicians.",
        "features": [
            "Up to 20 Scans / Month",
            "Core X-ray, MRI classifications",
            "Standard Grad-CAM Activation Heatmaps",
            "PDF Clinical Report Downloads"
        ]
    },
    {
        "id": "clinic_pro",
        "name": "Radiology Clinic Pro",
        "price": "$149.00",
        "billing_cycle": "per Month",
        "description": "Designed for private imaging clinics and small hospital labs.",
        "features": [
            "Unlimited Diagnostic Scans",
            "Maternal-Fetal Health Monitoring logs",
            "Advanced multi-backbone neural nets (ViT, EfficientNet)",
            "Automated audit logs & access logs",
            "High-priority Celery Worker inference queue"
        ],
        "popular": True
    },
    {
        "id": "enterprise",
        "name": "Hospital Enterprise",
        "price": "$599.00",
        "billing_cycle": "per Month",
        "description": "Tailored for large medical institutions requiring premium integrations.",
        "features": [
            "Multi-tenant hospital department access",
            "Direct PACS / DICOM integrations",
            "Dedicated model registry & drift thresholds configuration",
            "SLAs with 99.9% inference uptime guarantees",
            "24/7 dedicated clinical MLOps support"
        ]
    }
]


@router.get("/plans")
def get_plans(current_user = Depends(get_current_user)):
    """
    Get the clinical platform pricing plans catalog.
    """
    return PRICING_PLANS


@router.post("/invoice", response_model=InvoiceResponse, status_code=status.HTTP_201_CREATED)
def create_invoice(
    invoice_in: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Create a new invoice transaction for a patient diagnostic scan.
    """
    patient = db.query(Patient).filter(Patient.id == invoice_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    if invoice_in.scan_id:
        scan = db.query(Scan).filter(Scan.id == invoice_in.scan_id).first()
        if not scan:
            raise HTTPException(status_code=404, detail="Diagnostic scan not found")

    invoice_number = f"INV-2026-{uuid.uuid4().hex[:6].upper()}"

    db_invoice = Invoice(
        invoice_number=invoice_number,
        patient_id=invoice_in.patient_id,
        scan_id=invoice_in.scan_id,
        amount=invoice_in.amount,
        pricing_plan=invoice_in.pricing_plan,
        payment_method=invoice_in.payment_method,
        payment_status="unpaid"
    )
    db.add(db_invoice)
    db.commit()
    db.refresh(db_invoice)
    return db_invoice


@router.post("/invoice/{invoice_id}/pay", response_model=InvoiceResponse)
def simulate_payment(
    invoice_id: int,
    payment_method: str = "Credit Card",
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Simulate Stripe payment authorization for unpaid clinical invoices.
    """
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice record not found")

    invoice.payment_status = "paid"
    invoice.payment_method = payment_method
    db.commit()
    db.refresh(invoice)
    return invoice


@router.get("/history", response_model=List[InvoiceResponse])
def get_billing_history(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    List billing history and transaction logs for the entire clinic.
    """
    return db.query(Invoice).order_by(Invoice.created_at.desc()).offset(skip).limit(limit).all()
