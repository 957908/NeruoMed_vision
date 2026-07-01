import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from datetime import datetime

# Import local database models
from backend.app.models.scan import Scan

def generate_medical_pdf(scan: Scan, output_path: str) -> str:
    """
    Generates a professional, print-ready PDF clinical report for an AI scan evaluation.
    """
    # Create the document template
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )
    
    story = []
    
    # Base Styles
    styles = getSampleStyleSheet()
    
    # Custom Palette
    primary_color = colors.HexColor("#0f172a") # Deep Slate
    secondary_color = colors.HexColor("#0284c7") # Cyan / Teal accent
    text_color = colors.HexColor("#334155")
    border_color = colors.HexColor("#cbd5e1")
    
    # Typography Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=primary_color,
        spaceAfter=6
    )
    
    subtitle_style = ParagraphStyle(
        'DocSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=secondary_color,
        spaceAfter=15
    )
    
    heading_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=primary_color,
        spaceBefore=10,
        spaceAfter=6,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=text_color
    )
    
    bold_body_style = ParagraphStyle(
        'BodyTextBold',
        parent=body_style,
        fontName='Helvetica-Bold'
    )
    
    disclaimer_style = ParagraphStyle(
        'DisclaimerText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#64748b")
    )

    # 1. Header (Logo / Title Block)
    story.append(Paragraph("NeuroMed Vision™", title_style))
    story.append(Paragraph("AI-Assisted Diagnostic Explanation & Inference Report", subtitle_style))
    
    # Horizontal line
    story.append(Table([['']], colWidths=[530], rowHeights=[2], style=TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), secondary_color),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ])))
    story.append(Spacer(1, 15))

    # 2. Patient & Scan Metadata Table
    patient = scan.patient
    meta_data = [
        [
            Paragraph("Patient Name:", bold_body_style),
            Paragraph(f"{patient.last_name}, {patient.first_name}", body_style),
            Paragraph("Patient ID:", bold_body_style),
            Paragraph(patient.patient_id, body_style)
        ],
        [
            Paragraph("Age / Gender:", bold_body_style),
            Paragraph(f"{patient.age} yrs / {patient.gender}", body_style),
            Paragraph("Date of Scan:", bold_body_style),
            Paragraph(scan.created_at.strftime("%Y-%m-%d %H:%M:%S UTC"), body_style)
        ],
        [
            Paragraph("Modality:", bold_body_style),
            Paragraph(scan.modality.upper(), body_style),
            Paragraph("Evaluation Status:", bold_body_style),
            Paragraph(scan.status.upper(), body_style)
        ]
    ]
    
    meta_table = Table(meta_data, colWidths=[100, 165, 100, 165])
    meta_table.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, border_color),
        ('PADDING', (0,0), (-1,-1), 6),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#f8fafc")),
        ('BACKGROUND', (2,0), (2,-1), colors.HexColor("#f8fafc")),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 15))

    # 3. AI Prediction Results Table
    story.append(Paragraph("AI Classifier Metrics", heading_style))
    
    # Sort prediction probabilities
    raw_probs = scan.predictions_raw or {}
    sorted_probs = sorted(raw_probs.items(), key=lambda x: x[1], reverse=True)
    
    pred_data = [
        [Paragraph("Classification Class", bold_body_style), Paragraph("Confidence Probability", bold_body_style)]
    ]
    for cls_name, prob in sorted_probs:
        is_pred = " (PREDICTED)" if cls_name == scan.prediction_class else ""
        style = bold_body_style if cls_name == scan.prediction_class else body_style
        pred_data.append([
            Paragraph(f"{cls_name}{is_pred}", style),
            Paragraph(f"{prob * 100:.2f}%", style)
        ])
        
    pred_table = Table(pred_data, colWidths=[265, 265])
    pred_table.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, border_color),
        ('PADDING', (0,0), (-1,-1), 6),
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
        ('TEXTCOLOR', (0,0), (-1,0), primary_color),
    ]))
    story.append(pred_table)
    story.append(Spacer(1, 15))

    # 4. Images Section (Original Scan & Grad-CAM side by side)
    story.append(Paragraph("Visual Explanations (Grad-CAM Heatmap)", heading_style))
    story.append(Paragraph(
        "Below is a side-by-side visualization of the original uploaded medical image and the "
        "AI Grad-CAM activation heatmap overlay. Warm colors (red, orange) represent regions that the neural network "
        "strongly focused on to arrive at its final classification.",
        body_style
    ))
    story.append(Spacer(1, 10))

    # Compile images if they exist
    images_flowable = []
    
    orig_img_flow = None
    heat_img_flow = None

    if scan.original_file_path and os.path.exists(scan.original_file_path):
        orig_img_flow = Image(scan.original_file_path, width=2.4*inch, height=2.4*inch)
    if scan.heatmap_file_path and os.path.exists(scan.heatmap_file_path):
        heat_img_flow = Image(scan.heatmap_file_path, width=2.4*inch, height=2.4*inch)

    if orig_img_flow and heat_img_flow:
        img_table = Table([[orig_img_flow, heat_img_flow]], colWidths=[265, 265])
        img_table.setStyle(TableStyle([
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('GRID', (0,0), (-1,-1), 0.5, border_color),
            ('PADDING', (0,0), (-1,-1), 6),
        ]))
        images_flowable.append(img_table)
    elif orig_img_flow:
        images_flowable.append(orig_img_flow)
        
    if images_flowable:
        story.append(KeepTogether(images_flowable))
    
    story.append(Spacer(1, 20))

    # 5. Disclaimer / Notes
    disclaimer_box = Table(
        [[
            Paragraph(
                "<b>CONFIDENTIAL MEDICAL DATA</b><br/>"
                "IMPORTANT NOTICE: This report is generated automatically by an AI algorithm for educational and portfolio demonstration "
                "purposes only. It has NOT been reviewed by a board-certified radiologist or clinician. It should NOT be used for "
                "clinical diagnostics, treatment planning, or direct patient care. NeuroMed Vision makes no guarantees of 100% diagnostic accuracy.",
                disclaimer_style
            )
        ]],
        colWidths=[530]
    )
    disclaimer_box.setStyle(TableStyle([
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#f87171")), # Red warning border
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#fef2f2")), # Soft red background
        ('PADDING', (0,0), (-1,-1), 10),
    ]))
    
    story.append(Spacer(1, 10))
    story.append(disclaimer_box)

    # Build the document
    doc.build(story)
    return output_path
