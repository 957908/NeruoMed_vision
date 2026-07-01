from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class InvoiceBase(BaseModel):
    amount: float
    pricing_plan: Optional[str] = "Pay-Per-Scan"
    payment_method: Optional[str] = "Credit Card"

class InvoiceCreate(InvoiceBase):
    patient_id: int
    scan_id: Optional[int] = None

class InvoiceResponse(InvoiceBase):
    id: int
    invoice_number: str
    patient_id: int
    scan_id: Optional[int] = None
    payment_status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
