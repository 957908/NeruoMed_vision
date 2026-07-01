from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.app.core.database import Base

class Invoice(Base):
    """
    SQLAlchemy model representing patient or clinic billing transactions (charges & invoices).
    """
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String, unique=True, index=True, nullable=False) # e.g. INV-2026-001
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    scan_id = Column(Integer, ForeignKey("scans.id", ondelete="SET NULL"), nullable=True)
    amount = Column(Float, nullable=False)
    payment_status = Column(String, default="unpaid") # paid, unpaid, refunded, pending
    pricing_plan = Column(String, default="Pay-Per-Scan") # Pay-Per-Scan, Clinic Subscription, Enterprise Custom
    payment_method = Column(String, nullable=True) # Credit Card, Insurance, Wire Transfer
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())

    # Relationships
    patient = relationship("Patient")
    scan = relationship("Scan")
