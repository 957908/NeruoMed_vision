from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.app.core.database import Base

class Scan(Base):
    """
    SQLAlchemy model representing a medical image scan and its AI prediction results.
    """
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    modality = Column(String, nullable=False)  # xray, mri, ultrasound, skin
    original_file_path = Column(String, nullable=False)
    heatmap_file_path = Column(String, nullable=True)
    report_file_path = Column(String, nullable=True)
    
    # AI Prediction Metrics
    status = Column(String, default="pending", nullable=False) # pending, processing, completed, failed
    prediction_class = Column(String, nullable=True)
    confidence_score = Column(Float, nullable=True)
    predictions_raw = Column(JSON, nullable=True)  # dict of class: prob
    error_message = Column(String, nullable=True)
    
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="scans")
    creator = relationship("User")
