from fastapi import APIRouter, Depends, Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import Dict, Any

# Import local modules
from backend.app.core.database import get_db
from backend.app.models.scan import Scan
from backend.app.models.patient import Patient
from backend.app.api.deps import get_current_user

router = APIRouter()

@router.get("/dashboard-stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get aggregated dashboard stats for the analytical graphs.
    """
    # Total Patient count
    total_patients = db.query(Patient).count()
    
    # Total Scan count
    total_scans = db.query(Scan).count()
    
    # Completed Scan count
    completed_scans = db.query(Scan).filter(Scan.status == "completed").count()
    
    # Failed Scan count
    failed_scans = db.query(Scan).filter(Scan.status == "failed").count()

    # Modality distributions
    modalities_raw = db.query(
        Scan.modality, func.count(Scan.id)
    ).group_by(Scan.modality).all()
    
    modality_distribution = {mod: count for mod, count in modalities_raw}

    # Prediction distributions
    predictions_raw = db.query(
        Scan.prediction_class, func.count(Scan.id)
    ).filter(Scan.status == "completed").group_by(Scan.prediction_class).all()
    
    prediction_distribution = {pred: count for pred, count in predictions_raw}

    # Average confidence score
    avg_confidence = db.query(
        func.avg(Scan.confidence_score)
    ).filter(Scan.status == "completed").scalar() or 0.0

    # Scan volume over last 7 days
    scan_volume_7days = []
    today = datetime.utcnow().date()
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        start = datetime.combine(day, datetime.min.time())
        end = datetime.combine(day, datetime.max.time())
        count = db.query(Scan).filter(Scan.created_at >= start, Scan.created_at <= end).count()
        scan_volume_7days.append({
            "date": day.strftime("%b %d"),
            "count": count
        })

    # ML Model Drift simulation: standard performance metrics
    # In a real environment, this calculates accuracy over ground-truth feedback
    drift_metrics = {
        "drift_detected": False,
        "p_value": 0.84,  # Kolmogorov-Smirnov test p-value simulation
        "last_checked": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        "baseline_accuracy": 0.945,
        "current_accuracy": 0.938
    }

    return {
        "summary": {
            "total_patients": total_patients,
            "total_scans": total_scans,
            "completed_scans": completed_scans,
            "failed_scans": failed_scans,
            "average_confidence": round(float(avg_confidence), 4)
        },
        "modality_distribution": modality_distribution,
        "prediction_distribution": prediction_distribution,
        "scan_volume_7days": scan_volume_7days,
        "drift_metrics": drift_metrics
    }
