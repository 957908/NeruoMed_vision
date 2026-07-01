from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.app.core.database import Base

class MaternalHealthLog(Base):
    """
    SQLAlchemy model representing maternal health logs for prenatal monitoring.
    """
    __tablename__ = "maternal_health_logs"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    gestational_age_months = Column(Integer, nullable=False) # e.g. 3, 4, 5
    maternal_blood_pressure = Column(String, nullable=True) # e.g. "120/80"
    maternal_weight_kg = Column(Float, nullable=True)
    fetal_heart_rate_bpm = Column(Integer, nullable=True) # e.g. 140
    systolic_bp = Column(Integer, nullable=True)
    diastolic_bp = Column(Integer, nullable=True)
    blood_glucose_mgdl = Column(Float, nullable=True)
    health_status_rating = Column(String, default="Normal") # Normal, High Risk, Borderline
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship
    patient = relationship("Patient")
