from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import HTMLResponse, Response
from html import escape
from datetime import datetime, timezone
import json

router = APIRouter()

@router.get("/{session_id}/html", response_class=HTMLResponse)
async def export_html(session_id: str, request: Request):
    session = await request.app.state.session_manager.get(session_id)
    if not session:
        raise HTTPException(404, "Project not found")
    meta = session.metadata or {}
    rows = "".join(
        f"<tr><td>{escape(str(item.get('agent','')))}</td><td>{escape(str(item.get('status','')))}</td><td>{escape(str(item.get('message','')))}</td><td>{escape(str(item.get('recorded_at','')))}</td></tr>"
        for item in session.history
    ) or '<tr><td colspan="4">No analysis events recorded yet.</td></tr>'
    generated = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    title = escape(session.name)
    from app.edition import EDITION
    edition_note = '<p style="color:#a16207;font-weight:700">DEMO EDITION · Evaluation report</p>' if EDITION == "demo" else ""
    reproducibility_rows = []
    for item in session.history:
        manifest = item.get("run_manifest")
        if not manifest and item.get("steps"):
            reproducibility_rows.extend(step.get("reproducibility", {}) for step in item.get("steps", []))
        elif manifest:
            reproducibility_rows.append(manifest)
    repro_html = "".join(f"<tr><td>{escape(str(m.get('analysis_type','')))}</td><td>{escape(str(m.get('random_seed','—')))}</td><td><code>{escape(str((m.get('dataset_sha256') or '—')[:16]))}</code></td><td>{escape(str(m.get('python_version','—')))}</td><td>{escape(str(m.get('finished_at','—')))}</td></tr>" for m in reproducibility_rows)
    if not repro_html: repro_html = '<tr><td colspan="5">No reproducibility manifests recorded yet.</td></tr>'
    return HTMLResponse(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Axiom report — {title}</title><style>
    :root{{color-scheme:light}}body{{font:15px/1.6 Inter,Arial,sans-serif;color:#172334;background:#f4f7fa;margin:0;padding:40px}}main{{max-width:980px;margin:auto;background:white;padding:48px;border-radius:18px;box-shadow:0 12px 40px #1c344011}}header{{border-bottom:1px solid #dce5ed;padding-bottom:24px;margin-bottom:28px}}.brand{{color:#087f86;font-weight:800;letter-spacing:.18em;font-size:12px}}h1{{font-size:32px;margin:10px 0}}.muted{{color:#607386}}.stats{{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:26px 0}}.stat{{background:#f2f7f8;padding:18px;border-radius:12px}}.stat b{{display:block;font-size:24px;color:#087f86}}table{{width:100%;border-collapse:collapse;margin-top:18px}}th,td{{text-align:left;padding:12px;border-bottom:1px solid #e6edf2;vertical-align:top}}th{{background:#f4f7fa;font-size:12px;text-transform:uppercase;letter-spacing:.08em}}footer{{margin-top:32px;color:#718096;font-size:12px}}@media print{{body{{padding:0;background:white}}main{{box-shadow:none;padding:20px}}}}</style></head><body><main><header><div class="brand">AXIOM · SCIENTIFIC WORKSTATION</div><h1>{title}</h1><div class="muted">Project report · Generated {generated}</div>{edition_note}</header><h2>Dataset overview</h2><div class="stats"><div class="stat"><b>{escape(str(meta.get('n_obs','—')))}</b>Cells</div><div class="stat"><b>{escape(str(meta.get('n_vars','—')))}</b>Genes</div><div class="stat"><b>{len(session.history)}</b>Recorded events</div></div><p><strong>Dataset:</strong> {escape(str(meta.get('filename') or 'Not attached'))}</p><p><strong>Project ID:</strong> {escape(session.id)}</p><h2>Reproducibility records</h2><p class="muted">Per-run parameters, random seed, dataset fingerprint and software environment.</p><table><thead><tr><th>Analysis</th><th>Seed</th><th>Dataset SHA-256</th><th>Python</th><th>Finished</th></tr></thead><tbody>{repro_html}</tbody></table><h2>Analysis activity</h2><table><thead><tr><th>Agent</th><th>Status</th><th>Summary</th><th>Recorded at</th></tr></thead><tbody>{rows}</tbody></table><footer>Generated locally by Axiom. This report summarizes recorded workflow activity; scientific interpretation should be reviewed by the researcher.</footer></main></body></html>""")

@router.get("/{session_id}/pdf")
async def export_pdf(session_id: str, request: Request):
    session = await request.app.state.session_manager.get(session_id)
    if not session:
        raise HTTPException(404, "Project not found")
    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import mm
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        from reportlab.lib.enums import TA_LEFT
        from io import BytesIO
    except ImportError as exc:
        raise HTTPException(503, "PDF export dependency is unavailable. Reinstall Axiom's backend dependencies.") from exc

    meta = session.metadata or {}
    from app.edition import EDITION
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=18*mm, leftMargin=18*mm, topMargin=18*mm, bottomMargin=18*mm)
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="AxiomTitle", parent=styles["Title"], textColor=colors.HexColor("#087f86"), alignment=TA_LEFT, spaceAfter=8))
    styles.add(ParagraphStyle(name="Small", parent=styles["BodyText"], fontSize=8, leading=11, textColor=colors.HexColor("#536579")))
    story = [Paragraph("AXIOM · SCIENTIFIC WORKSTATION", styles["Small"]), Spacer(1, 5*mm), Paragraph(escape(session.name), styles["AxiomTitle"]), Paragraph("Project report · " + datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"), styles["Small"])]
    if EDITION == "demo": story += [Paragraph("DEMO EDITION · Evaluation report", styles["Small"])]
    story += [Spacer(1, 8*mm), Paragraph("Dataset overview", styles["Heading2"])]
    stats = [["Cells", "Genes", "Recorded events"], [str(meta.get("n_obs", "—")), str(meta.get("n_vars", "—")), str(len(session.history))]]
    table = Table(stats, colWidths=[55*mm,55*mm,55*mm])
    table.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#eaf4f4")),("TEXTCOLOR",(0,0),(-1,0),colors.HexColor("#087f86")),("GRID",(0,0),(-1,-1),.4,colors.HexColor("#d9e3e9")),("PADDING",(0,0),(-1,-1),8)]))
    story += [table, Spacer(1,5*mm), Paragraph("Dataset: " + escape(str(meta.get("filename") or "Not attached")), styles["BodyText"]), Paragraph("Project ID: " + escape(session.id), styles["Small"]), Spacer(1,7*mm)]
    repro_data = [["Analysis", "Seed", "Dataset SHA-256", "Python"]]
    for item in session.history:
        manifests = [item.get("run_manifest")] if item.get("run_manifest") else [step.get("reproducibility") for step in item.get("steps", [])]
        for manifest in manifests:
            if manifest:
                repro_data.append([str(manifest.get("analysis_type", "workflow")), str(manifest.get("random_seed", "—")), str((manifest.get("dataset_sha256") or "—")[:16]), str(manifest.get("python_version", "—"))])
    if len(repro_data) == 1: repro_data.append(["—", "—", "—", "No run manifests"])
    repro_table = Table(repro_data, colWidths=[35*mm, 20*mm, 65*mm, 45*mm], repeatRows=1)
    repro_table.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#eaf4f4")),("TEXTCOLOR",(0,0),(-1,0),colors.HexColor("#087f86")),("GRID",(0,0),(-1,-1),.35,colors.HexColor("#d9e3e9")),("VALIGN",(0,0),(-1,-1),"TOP"),("PADDING",(0,0),(-1,-1),5)]))
    story += [Paragraph("Reproducibility records", styles["Heading2"]), Paragraph("Software versions, random seed and dataset fingerprint recorded for completed runs.", styles["Small"]), Spacer(1, 2*mm), repro_table, Spacer(1, 7*mm)]
    story += [Paragraph("Analysis activity", styles["Heading2"])]
    data = [["Agent", "Status", "Summary"]]
    for item in session.history:
        data.append([Paragraph(escape(str(item.get("agent", ""))), styles["Small"]), Paragraph(escape(str(item.get("status", ""))), styles["Small"]), Paragraph(escape(str(item.get("message", ""))), styles["Small"])])
    if len(data) == 1: data.append(["—", "—", "No analysis events recorded yet."])
    activity = Table(data, colWidths=[30*mm,28*mm,107*mm], repeatRows=1)
    activity.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#eaf4f4")),("TEXTCOLOR",(0,0),(-1,0),colors.HexColor("#087f86")),("GRID",(0,0),(-1,-1),.35,colors.HexColor("#d9e3e9")),("VALIGN",(0,0),(-1,-1),"TOP"),("PADDING",(0,0),(-1,-1),6)]))
    story += [activity, Spacer(1,8*mm), Paragraph("Generated locally by Axiom. This report summarizes recorded workflow activity; scientific interpretation should be reviewed by the researcher.", styles["Small"])]
    doc.build(story)
    return Response(buffer.getvalue(), media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="axiom-{session.id[:8]}-report.pdf"'})

@router.get("/{session_id}/reproducibility.json")
async def export_reproducibility(session_id: str, request: Request):
    session = await request.app.state.session_manager.get(session_id)
    if not session:
        raise HTTPException(404, "Project not found")
    manifests = []
    for item in session.history:
        if item.get("run_manifest"):
            manifests.append(item["run_manifest"])
        for step in item.get("steps", []):
            if step.get("reproducibility"):
                manifests.append(step["reproducibility"])
    payload = {
        "format": "axiom-reproducibility-records",
        "format_version": 1,
        "project_id": session.id,
        "project_name": session.name,
        "dataset": {
            "filename": (session.metadata or {}).get("filename"),
            "sha256": (session.metadata or {}).get("dataset_sha256"),
            "n_obs": (session.metadata or {}).get("n_obs"),
            "n_vars": (session.metadata or {}).get("n_vars"),
        },
        "runs": manifests,
    }
    return Response(json.dumps(payload, ensure_ascii=False, indent=2), media_type="application/json", headers={"Content-Disposition": f'attachment; filename="axiom-{session.id[:8]}-reproducibility.json"'})
