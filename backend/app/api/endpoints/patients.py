from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

# Import local modules
from backend.app.core.database import get_db
from backend.app.models.patient import Patient
from backend.app.schemas.patient import PatientCreate, PatientResponse
from backend.app.api.deps import get_current_user, RoleChecker

router = APIRouter()

# Restrict patient management to doctors and radiologists
medical_staff_only = RoleChecker(["admin", "doctor", "radiologist"])

@router.post("/", response_model=PatientResponse, status_code=status.HTTP_201_CREATED)
def create_patient(
    patient_in: PatientCreate,
    db: Session = Depends(get_db),
    current_user = Depends(medical_staff_only)
):
    """
    Register a new patient in the database.
    """
    existing_patient = db.query(Patient).filter(Patient.patient_id == patient_in.patient_id).first()
    if existing_patient:
        raise HTTPException(
            status_code=400,
            detail=f"Patient with ID {patient_in.patient_id} already exists."
        )
        
    db_patient = Patient(
        patient_id=patient_in.patient_id,
        first_name=patient_in.first_name,
        last_name=patient_in.last_name,
        age=patient_in.age,
        gender=patient_in.gender
    )
    db.add(db_patient)
    db.commit()
    db.refresh(db_patient)
    return db_patient


@router.get("/", response_model=List[PatientResponse])
def read_patients(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Retrieve list of patients.
    """
    patients = db.query(Patient).offset(skip).limit(limit).all()
    return patients


@router.get("/{patient_id}", response_model=PatientResponse)
def read_patient_by_id(
    patient_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get details of a specific patient.
    """
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    return patient
