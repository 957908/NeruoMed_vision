from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime

class ScanBase(BaseModel):
    modality: str

class ScanCreate(ScanBase):
    patient_id: int

class ScanResponse(ScanBase):
    id: int
    patient_id: int
    status: str
    prediction_class: Optional[str] = None
    confidence_score: Optional[float] = None
    predictions_raw: Optional[Dict[str, float]] = None
    error_message: Optional[str] = None
    original_file_path: str
    heatmap_file_path: Optional[str] = None
    report_file_path: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
