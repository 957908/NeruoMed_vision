from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from backend.app.core.database import Base

class AuditLog(Base):
    """
    SQLAlchemy model for auditing security and medical data accesses (compliance / HIPAA requirements).
    """
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String, nullable=False) # e.g. "VIEW_PATIENT", "UPLOAD_SCAN", "DOWNLOAD_REPORT"
    details = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
