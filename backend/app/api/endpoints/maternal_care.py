from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any

# Import local modules
from backend.app.core.database import get_db
from backend.app.models.maternal_care import MaternalHealthLog
from backend.app.models.patient import Patient
from backend.app.schemas.maternal_care import MaternalHealthLogCreate, MaternalHealthLogResponse
from backend.app.api.deps import get_current_user

router = APIRouter()

def evaluate_health_status(log: MaternalHealthLogCreate) -> str:
    """
    Simulates clinical rule-based check to flag maternal/fetal risk thresholds.
    """
    sys = log.systolic_bp or 120
    dia = log.diastolic_bp or 80
    fhr = log.fetal_heart_rate_bpm or 140
    glucose = log.blood_glucose_mgdl or 90

    # High blood pressure check (Preeclampsia risk)
    if sys >= 140 or dia >= 90:
        return "High Risk (Preeclampsia Alert)"
    
    # Gestational diabetes check
    if glucose >= 140:
        return "High Risk (Hyperglycemia Alert)"
    
    # Fetal heart rate check (normal range: 110-160 bpm)
    if fhr < 110 or fhr > 160:
        return "High Risk (Fetal Distress Alert)"
        
    if sys >= 130 or dia >= 85 or glucose >= 120:
        return "Borderline (Close Monitoring Required)"
        
    return "Normal"


@router.post("/", response_model=MaternalHealthLogResponse, status_code=status.HTTP_201_CREATED)
def create_maternal_log(
    log_in: MaternalHealthLogCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Log a maternal-fetal health record and retrieve risk classifications.
    """
    patient = db.query(Patient).filter(Patient.id == log_in.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    health_status = evaluate_health_status(log_in)

    db_log = MaternalHealthLog(
        patient_id=log_in.patient_id,
        gestational_age_months=log_in.gestational_age_months,
        maternal_blood_pressure=log_in.maternal_blood_pressure,
        maternal_weight_kg=log_in.maternal_weight_kg,
        fetal_heart_rate_bpm=log_in.fetal_heart_rate_bpm,
        systolic_bp=log_in.systolic_bp,
        diastolic_bp=log_in.diastolic_bp,
        blood_glucose_mgdl=log_in.blood_glucose_mgdl,
        health_status_rating=health_status
    )
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    return db_log


@router.get("/patient/{patient_id}", response_model=List[MaternalHealthLogResponse])
def get_patient_logs(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Fetch all historical health logs recorded for a specific patient.
    """
    return db.query(MaternalHealthLog).filter(MaternalHealthLog.patient_id == patient_id).order_by(MaternalHealthLog.created_at.desc()).all()


@router.get("/advice/{log_id}")
def get_clinical_advice_and_products(
    log_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get customized medical recommendations and product suggestions based on a patient's health parameters.
    """
    log = db.query(MaternalHealthLog).filter(MaternalHealthLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Health log not found")

    gestational_age = log.gestational_age_months
    status = log.health_status_rating

    # Core recommendations based on trimester/gestational age
    dos = []
    donts = []
    products = []

    # Recommendations based on month
    if gestational_age <= 3:
        dos.extend([
            "Take daily prenatal vitamins containing folic acid (400 mcg).",
            "Stay well hydrated to combat morning sickness (8-10 glasses of water daily).",
            "Get plenty of rest as your body builds the placenta."
        ])
        donts.extend([
            "Do not consume raw seafood, undercooked eggs, or unpasteurized dairy.",
            "Avoid high-impact exercises or heavy lifting.",
            "Avoid alcohol, smoking, and self-medicating."
        ])
        products.extend([
            {"name": "Organic Prenatal Multivitamin (with Folate & DHA)", "price": "$29.99", "category": "Supplements"},
            {"name": "Natural Ginger Morning Sickness Relief Tea", "price": "$12.95", "category": "Nutrition"},
            {"name": "Maternity Body Pillow (First Trimester comfort)", "price": "$45.00", "category": "Lifestyle"}
        ])
    elif 4 <= gestational_age <= 6:
        dos.extend([
            "Ensure diet is rich in calcium and iron to support bone development.",
            "Perform light exercises like prenatal yoga or daily walking (20-30 mins).",
            "Monitor fetal movement kicks daily."
        ])
        donts.extend([
            "Avoid lying flat on your back for extended periods (sleep on your side).",
            "Avoid hot tubs, saunas, or activities that raise core temperature too high."
        ])
        products.extend([
            {"name": "Organic Stretch Mark & Belly Butter", "price": "$18.50", "category": "Skin Care"},
            {"name": "Prenatal Calcium & Iron Complex", "price": "$22.00", "category": "Supplements"},
            {"name": "Over-The-Belly Support Maternity Leggings", "price": "$35.00", "category": "Apparel"}
        ])
    else:
        dos.extend([
            "Prepare your hospital bag and finalize birth preferences.",
            "Perform pelvic floor exercises (Kegels) to prepare for delivery.",
            "Attend pre-birth and breastfeeding education classes."
        ])
        donts.extend([
            "Do not stand for long periods without breaks (elevate feet to reduce swelling).",
            "Avoid long-distance travel."
        ])
        products.extend([
            {"name": "Ultrasonic Fetal Doppler Monitor (Home listening)", "price": "$59.99", "category": "Devices"},
            {"name": "Maternity & Nursing Bra Set (Pack of 3)", "price": "$28.00", "category": "Apparel"},
            {"name": "Organic Herbal Postpartum Soothing Recovery Spray", "price": "$16.00", "category": "Personal Care"}
        ])

    # Extra recommendations based on risk classification
    if "Preeclampsia" in status:
        dos.append("IMMEDIATE: Restrict salt intake and monitor blood pressure twice daily. Contact your OB-GYN.")
        donts.append("Avoid physical exertion, stress, and high-sodium processed foods.")
        products.append({"name": "Automatic Bluetooth Upper Arm Blood Pressure Monitor", "price": "$39.99", "category": "Medical Devices"})
    elif "Fetal Distress" in status:
        dos.append("URGENT: Arrange for an immediate clinical assessment/ultrasound scan at your local clinic.")
    elif "Hyperglycemia" in status:
        dos.append("Schedule a glucose tolerance consultation and maintain a low-glycemic diet.")
        donts.append("Do not consume sugary drinks, white bread, or processed sweets.")
        products.append({"name": "Blood Glucose Monitor Test Kit (with Lancets & Strips)", "price": "$24.99", "category": "Medical Devices"})

    return {
        "log_id": log.id,
        "health_status_rating": status,
        "clinical_guidelines": {
            "dos": dos,
            "donts": donts
        },
        "recommended_products": products
    }
