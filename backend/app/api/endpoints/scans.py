from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status, Form
from sqlalchemy.orm import Session
from typing import List
import os
import shutil
import uuid

# Import local modules
from backend.app.core.database import get_db
from backend.app.core.config import settings
from backend.app.models.scan import Scan
from backend.app.models.patient import Patient
from backend.app.schemas.scan import ScanResponse
from backend.app.api.deps import get_current_user
from ai_engine.worker import process_scan

router = APIRouter()

# Validate image type
ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/jpg"]
MAGIC_NUMBERS = {
    b"\x89PNG\r\n\x1a\n": "image/png",
    b"\xff\xd8\xff": "image/jpeg",
}

def validate_image_file(file: UploadFile):
    """
    OWASP Control: Validate file upload using both MIME type and file header magic bytes.
    """
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format {file.content_type}. Only PNG and JPEG are allowed."
        )
    
    # Read first 10 bytes for magic number validation
    header = file.file.read(10)
    file.file.seek(0)  # Reset pointer
    
    # Check magic numbers
    is_valid = False
    for magic, mime in MAGIC_NUMBERS.items():
        if header.startswith(magic):
            is_valid = True
            break
            
    if not is_valid:
        raise HTTPException(
            status_code=400,
            detail="File content does not match allowed image formats (Magic Bytes verification failed)."
        )


@router.post("/upload", response_model=ScanResponse, status_code=status.HTTP_201_CREATED)
def upload_scan(
    modality: str = Form(...),
    patient_uuid: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Upload a scan image for a patient, register in DB, and start Celery inference task.
    """
    # 1. Fetch Patient
    patient = db.query(Patient).filter(Patient.patient_id == patient_uuid).first()
    if not patient:
        raise HTTPException(
            status_code=404,
            detail=f"Patient with ID {patient_uuid} not found. Register patient first."
        )

    # 2. Validate Image Upload
    validate_image_file(file)

    # 3. Save File to uploads directory
    file_ext = os.path.splitext(file.filename)[1].lower()
    unique_filename = f"scan_{uuid.uuid4()}{file_ext}"
    dest_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    with open(dest_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 4. Create Scan record in DB
    db_scan = Scan(
        patient_id=patient.id,
        modality=modality.lower(),
        original_file_path=dest_path,
        status="pending",
        created_by=current_user.id
    )
    db.add(db_scan)
    db.commit()
    db.refresh(db_scan)

    # 5. Trigger Async ML Prediction Task via Celery
    try:
        process_scan.delay(db_scan.id)
    except Exception as e:
        # Fallback to synchronous execution if Celery broker is offline
        print(f"Celery broker error: {str(e)}. Running inference synchronously.")
        process_scan(db_scan.id)
        db.refresh(db_scan)

    return db_scan


@router.get("/", response_model=List[ScanResponse])
def get_scans(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get a list of all medical scans.
    """
    return db.query(Scan).order_by(Scan.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/{scan_id}", response_model=ScanResponse)
def get_scan_by_id(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get detailed prediction status and metrics for a specific scan.
    """
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    return scan
