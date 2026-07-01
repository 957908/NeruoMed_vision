from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class MaternalHealthLogBase(BaseModel):
    gestational_age_months: int
    maternal_blood_pressure: Optional[str] = None
    maternal_weight_kg: Optional[float] = None
    fetal_heart_rate_bpm: Optional[int] = None
    systolic_bp: Optional[int] = None
    diastolic_bp: Optional[int] = None
    blood_glucose_mgdl: Optional[float] = None

class MaternalHealthLogCreate(MaternalHealthLogBase):
    patient_id: int

class MaternalHealthLogResponse(MaternalHealthLogBase):
    id: int
    patient_id: int
    health_status_rating: str
    created_at: datetime

    class Config:
        from_attributes = True
