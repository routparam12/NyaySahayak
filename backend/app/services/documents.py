from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO
from typing import Any, Dict, List, Optional

from app.services.proctor import verify_document_draft

MANDATORY_PDF_DISCLAIMER = (
    "This document was generated for informational purposes using template software. "
    "It is not legal advice. Consult a qualified advocate before submitting to any court or authority."
)

TEMPLATES_CATALOG: Dict[str, Dict[str, Any]] = {
    "challan-contest-letter": {
        "id": "challan-contest-letter",
        "name": "Traffic Challan Contest / Dispute Letter",
        "tier": "SELF-SERVE",
        "whatThisDoes": "Formal request to the Traffic Police / e-Challan Grievance Cell asking them to review and rectify an incorrect challan.",
        "whatYouMustStillDo": "Attach RC, DL, and photo proof; sign and upload on echallan.parivahan.gov.in or submit at Traffic HQ.",
        "requiredFields": ["applicantName", "vehicleNumber", "challanNumber", "grounds"],
        "defaults": {
            "grounds": "The photograph on the e-challan portal does not match my vehicle / the vehicle was not at the stated location."
        },
        "templateLines": [
            "To,",
            "The Traffic Police Grievance Redressal Officer / In-Charge,",
            "{{ cityState | default('[City / Traffic Police Jurisdiction]', true) }}",
            "",
            "Subject: Request for Review and Rectification of Challan No. {{ challanNumber | default('[Challan No.]', true) }} (Vehicle No. {{ vehicleNumber | default('[Vehicle No.]', true) }})",
            "",
            "Respected Sir/Madam,",
            "1. I, {{ applicantName | default('[Applicant Name]', true) }}, am the registered owner/driver of vehicle {{ vehicleNumber | default('[Vehicle No.]', true) }}.",
            "2. I received e-Challan No. {{ challanNumber | default('[Challan No.]', true) }} dated {{ challanDate | default('[Date]', true) }}.",
            "3. Factual grounds: {{ grounds | default('[State facts clearly]', true) }}",
            "4. Copies of RC, Driving Licence, and supporting evidence are enclosed.",
            "",
            "Yours faithfully,",
            "{{ applicantName | default('[Signature & Full Name]', true) }}",
        ],
    },
    "echallan-grievance-text": {
        "id": "echallan-grievance-text",
        "name": "Parivahan e-Challan Portal Grievance Text",
        "tier": "SELF-SERVE",
        "whatThisDoes": "Ready-to-paste grievance text for the Parivahan e-Challan Grievance Portal.",
        "whatYouMustStillDo": "Visit echallan.parivahan.gov.in/gsticket, paste this text, and attach photo proof.",
        "requiredFields": ["vehicleNumber", "challanNumber", "grounds"],
        "defaults": {
            "grounds": "The uploaded violation image does not show my vehicle clearly or reflects an incorrect location."
        },
        "templateLines": [
            "GRIEVANCE SUBMISSION TEXT (PARIVAHAN PORTAL)",
            "Challan No.: {{ challanNumber }} | Vehicle No.: {{ vehicleNumber }} | Date: {{ challanDate | default('[Date]', true) }}",
            "Factual Statement: {{ grounds }}",
        ],
    },
    "authority-letter-vehicle": {
        "id": "authority-letter-vehicle",
        "name": "Authority Letter to Collect Vehicle / Documents",
        "tier": "SELF-SERVE",
        "whatThisDoes": "Authorises a trusted representative to collect your released vehicle or documents.",
        "whatYouMustStillDo": "Sign, attach self-attested IDs of both parties, original RC, and release receipt.",
        "requiredFields": ["ownerName", "authorisedPersonName", "vehicleNumber", "policeStation"],
        "defaults": {"relationship": "Family member / Authorised representative"},
        "templateLines": [
            "LETTER OF AUTHORITY",
            "To, The Officer-in-Charge / Traffic Inspector, {{ policeStation }}",
            "Subject: Authority to collect Vehicle / Documents Reg. No. {{ vehicleNumber }}",
            "I, {{ ownerName }}, authorise {{ authorisedPersonName }} ({{ relationship | default('Representative', true) }}) to take delivery of vehicle {{ vehicleNumber }} (Memo: {{ seizureMemoNo | default('[Memo No.]', true) }}).",
            "Signature of Owner: ____________________",
        ],
    },
    "vehicle-release-request": {
        "id": "vehicle-release-request",
        "name": "Application for Release of Seized Vehicle / Licence",
        "tier": "ADVOCATE REVIEW RECOMMENDED",
        "whatThisDoes": "Application requesting release of a detained vehicle or impounded driving licence upon verification of valid papers.",
        "whatYouMustStillDo": "Have an advocate verify court jurisdiction and stamp fee before filing. Attach RC, Insurance, PUC, and seizure slip.",
        "requiredFields": ["applicantName", "courtOrStation", "vehicleNumber", "seizureMemoNo"],
        "defaults": {
            "facts": "The vehicle was detained during checking. Valid registration, insurance, and PUC papers are ready for inspection."
        },
        "templateLines": [
            "BEFORE THE HONOURABLE TRAFFIC MAGISTRATE / OFFICER-IN-CHARGE",
            "{{ courtOrStation }}",
            "Subject: Release Application for Vehicle / Licence No. {{ vehicleNumber }} (Memo No. {{ seizureMemoNo }})",
            "1. I, {{ applicantName }}, am the lawful registered owner of vehicle {{ vehicleNumber }}.",
            "2. {{ facts }}",
            "Prayer: Kindly order release of the above vehicle/licence in accordance with law.",
        ],
    },
    "undertaking-traffic": {
        "id": "undertaking-traffic",
        "name": "Vehicle Custody & Production Undertaking",
        "tier": "ADVOCATE REVIEW RECOMMENDED",
        "whatThisDoes": "Written promise to maintain the released vehicle and produce it if directed by court.",
        "whatYouMustStillDo": "Confirm with an advocate whether non-judicial stamp paper is required in your state.",
        "requiredFields": ["applicantName", "vehicleNumber"],
        "defaults": {},
        "templateLines": [
            "UNDERTAKING",
            "I, {{ applicantName }}, registered owner of vehicle {{ vehicleNumber }} (Ref: {{ seizureMemoNo | default('[Ref No.]', true) }}), undertake to produce the vehicle before the Court/Authority whenever lawfully directed.",
        ],
    },
    "family-contact-message": {
        "id": "family-contact-message",
        "name": "Family Alert & Police Station Record Note",
        "tier": "SELF-SERVE",
        "whatThisDoes": "Clear written record of who was stopped/detained, which police station, and officers present.",
        "whatYouMustStillDo": "Share immediately via WhatsApp or SMS with family and your advocate.",
        "requiredFields": ["personName", "policeStation"],
        "defaults": {},
        "templateLines": [
            "URGENT FAMILY & LEGAL AID RECORD",
            "Person Name: {{ personName }}",
            "Police Station: {{ policeStation }}, {{ cityState | default('', true) }}",
            "Officer Details: {{ officerDetails | default('Not yet noted', true) }}",
            "Please contact an advocate or NALSA Free Legal Aid (15100) / Tele-Law (14454) and request the written Arrest Memo (BNSS Section 36).",
        ],
    },
    "authority-letter-police": {
        "id": "authority-letter-police",
        "name": "Authority Letter for Family / Representative Inquiry",
        "tier": "ADVOCATE REVIEW RECOMMENDED",
        "whatThisDoes": "Allows a relative to submit a written inquiry at the police station seeking grounds of detention or FIR/GD number.",
        "whatYouMustStillDo": "Consult an advocate before submitting any formal police station letter.",
        "requiredFields": ["personName", "authorisedPersonName", "policeStation"],
        "defaults": {},
        "templateLines": [
            "To, The Station House Officer (SHO), {{ policeStation }}",
            "Subject: Request for Information under BNSS Sections 36, 47 & 48",
            "I, {{ authorisedPersonName }}, am a relative/representative of {{ personName }}. Kindly provide written grounds / FIR or GD entry number and permit consultation with our advocate.",
        ],
    },
    "bail-bond-checklist": {
        "id": "bail-bond-checklist",
        "name": "Bail Bond Format & Surety Checklist (Advocate Required)",
        "tier": "ADVOCATE REQUIRED",
        "whatThisDoes": "Explains what a bail bond and surety checklist look like so your advocate can prepare documents faster.",
        "whatYouMustStillDo": "Download the Case Brief for Advocate instead. Bail bonds must be executed through an advocate.",
        "requiredFields": ["accusedName", "policeStation"],
        "defaults": {},
        "templateLines": [
            "ADVOCATE REQUIRED — DO NOT FILE ALONE",
            "Person: {{ accusedName }} | Station/Court: {{ policeStation }}",
            "Hand the Case Brief for Advocate PDF to your lawyer or DLSA duty counsel.",
        ],
    },
    "case-brief-advocate": {
        "id": "case-brief-advocate",
        "name": "Case Brief for Advocate (Structured Summary)",
        "tier": "SELF-SERVE",
        "whatThisDoes": "Summarises your structured answers, dates, state jurisdiction, and flags on one page for your advocate.",
        "whatYouMustStillDo": "Download this PDF and share it with your advocate or NALSA/Tele-Law duty counsel.",
        "requiredFields": ["applicantName"],
        "defaults": {"summaryNotes": "Prepared via NyaySahayak intake summary."},
        "templateLines": [
            "STRUCTURED CASE BRIEF FOR ADVOCATE",
            "Prepared By: {{ applicantName }} | Phone: {{ phone | default('[Phone]', true) }}",
            "Additional Facts: {{ summaryNotes }}",
        ],
    },
}


def _render_lines_with_jinja(lines: List[str], fields: Dict[str, str]) -> List[str]:
    try:
        from jinja2 import Template  # type: ignore

        return [Template(line).render(**fields) for line in lines]
    except Exception:
        out: List[str] = []
        for line in lines:
            rendered = line
            for k, v in fields.items():
                rendered = rendered.replace(f"{{{{ {k} }}}}", str(v or f"[{k}]"))
            out.append(rendered)
        return out


def generate_document_draft(
    *,
    module_id: str,
    template_id: str,
    answers: Dict[str, Any],
    user_fields: Dict[str, str],
    severity: str,
) -> Optional[Dict[str, Any]]:
    tpl = TEMPLATES_CATALOG.get(template_id)
    if not tpl:
        return None

    merged: Dict[str, str] = {}
    for k, default_val in tpl.get("defaults", {}).items():
        merged[k] = str(default_val)
    if "challan_date" in answers and "challanDate" not in user_fields:
        merged["challanDate"] = str(answers["challan_date"])
    if "city" in answers and "cityState" not in user_fields:
        merged["cityState"] = f"{answers.get('city', '')} {answers.get('state', '')}".strip()
    for k, v in user_fields.items():
        merged[k] = str(v)

    check_c = verify_document_draft(
        template_id=template_id,
        tier=tpl["tier"],
        severity=severity,
        required_fields=tpl["requiredFields"],
        field_values=merged,
    )

    body_lines = _render_lines_with_jinja(tpl["templateLines"], merged)
    return {
        "templateId": template_id,
        "name": tpl["name"],
        "tier": tpl["tier"],
        "whatThisDoes": tpl["whatThisDoes"],
        "whatYouMustStillDo": tpl["whatYouMustStillDo"],
        "fields": merged,
        "renderedText": "\n".join(body_lines),
        "proctor": check_c,
    }


def _minimal_pdf_bytes(lines: List[str]) -> bytes:
    """Pure-Python minimal valid PDF fallback when ReportLab is not installed in test envs."""
    escaped = "\\n".join(
        line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        for line in lines[:45]
    )
    stream_body = f"BT /F1 10 Tf 40 780 Td 14 TL ({escaped}) Tj ET".encode("latin-1", "replace")
    objs = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj\n",
        b"4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
        b"5 0 obj << /Length " + str(len(stream_body)).encode() + b" >> stream\n" + stream_body + b"\nendstream endobj\n",
    ]
    header = b"%PDF-1.4\n"
    offsets: List[int] = []
    pos = len(header)
    body = bytearray(header)
    for o in objs:
        offsets.append(pos)
        body.extend(o)
        pos += len(o)
    xref_pos = pos
    body.extend(f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode())
    for off in offsets:
        body.extend(f"{off:010d} 00000 n \n".encode())
    body.extend(f"trailer << /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode())
    return bytes(body)


def render_template_pdf(
    template_id: str,
    fields: Dict[str, str],
    language: str = "en",
) -> Optional[bytes]:
    tpl = TEMPLATES_CATALOG.get(template_id)
    if not tpl:
        return None

    lines = _render_lines_with_jinja(tpl["templateLines"], fields)
    generated_ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    try:
        from reportlab.lib.pagesizes import A4  # type: ignore
        from reportlab.pdfgen import canvas  # type: ignore

        buf = BytesIO()
        c = canvas.Canvas(buf, pagesize=A4)
        width, height = A4

        def draw_header_footer(page_num: int) -> None:
            c.setFont("Helvetica-Bold", 13)
            c.drawString(42, height - 42, f"NyaySahayak — {tpl['name']}")
            c.setFont("Helvetica", 8)
            c.drawString(42, height - 56, f"Tier: {tpl['tier']} | Language: {language.upper()} | Generated: {generated_ts}")
            c.line(42, height - 64, width - 42, height - 64)

            c.line(42, 54, width - 42, 54)
            c.setFont("Helvetica", 7)
            c.drawString(42, 40, MANDATORY_PDF_DISCLAIMER[:105])
            c.drawString(42, 30, MANDATORY_PDF_DISCLAIMER[105:] + f"   (Page {page_num})")

        page = 1
        draw_header_footer(page)
        y = height - 86
        c.setFont("Helvetica", 10)
        for line in lines:
            if y < 80:
                c.showPage()
                page += 1
                draw_header_footer(page)
                y = height - 86
                c.setFont("Helvetica", 10)
            c.drawString(42, y, line[:95])
            y -= 16

        y -= 10
        if y < 120:
            c.showPage()
            page += 1
            draw_header_footer(page)
            y = height - 86
        c.setFont("Helvetica-Bold", 9)
        c.drawString(42, y, f"What this document does: {tpl['whatThisDoes'][:85]}")
        y -= 14
        c.drawString(42, y, f"What you must still do: {tpl['whatYouMustStillDo'][:85]}")

        c.save()
        return buf.getvalue()
    except Exception:
        all_lines = [
            f"NyaySahayak — {tpl['name']} ({tpl['tier']})",
            f"Generated: {generated_ts}",
            "",
            *lines,
            "",
            f"What this document does: {tpl['whatThisDoes']}",
            f"What you must still do: {tpl['whatYouMustStillDo']}",
            "",
            MANDATORY_PDF_DISCLAIMER,
        ]
        return _minimal_pdf_bytes(all_lines)
