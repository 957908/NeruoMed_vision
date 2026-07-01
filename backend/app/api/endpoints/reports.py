from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import os

# Import local modules
from backend.app.core.database import get_db
from backend.app.core.config import settings
from backend.app.models.scan import Scan
from backend.app.services.pdf_report import generate_medical_pdf
from backend.app.api.deps import get_current_user

router = APIRouter()

@router.get("/{scan_id}/download", response_class=FileResponse)
def download_scan_report(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Generate and stream the PDF clinical evaluation report for a completed scan.
    """
    # 1. Fetch scan
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
        
    if scan.status != "completed":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot download report. Scan status is {scan.status}."
        )

    # 2. Check if PDF already exists, if not generate it
    report_filename = f"report_scan_{scan.id}.pdf"
    report_path = os.path.join(settings.UPLOAD_DIR, report_filename)
    
    if not os.path.exists(report_path):
        try:
            generate_medical_pdf(scan, report_path)
            # Update scan table record
            scan.report_file_path = report_path
            db.commit()
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to generate clinical PDF report: {str(e)}"
            )

    # 3. Return the PDF file response
    return FileResponse(
        path=report_path,
        media_type="application/pdf",
        filename=report_filename
    )
