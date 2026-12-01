import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { SITE_CONFIG } from '../content/site-config.ts';
import type {
  AnswersMap,
  ComputedDeadline,
  DocumentTemplate,
  Language,
  LegalModule,
  ResultEvaluation,
} from '../content/rules/types.ts';
import { pickText } from './i18n.ts';

/**
 * Generates a clean, printable A4 PDF in the browser (zero server storage)
 * with mandatory disclaimer on EVERY page, "What this document does",
 * "What you must still do", and advocate review attribution.
 */
export async function generateTemplatePdf(params: {
  template: DocumentTemplate;
  fields: Record<string, string>;
  lang: Language;
}): Promise<Uint8Array> {
  const { template, fields } = params;
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;

  const pages: ReturnType<typeof pdfDoc.addPage>[] = [];
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  pages.push(page);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin + 48) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      pages.push(page);
      y = pageHeight - margin;
    }
  };

  const wrapAndDraw = (
    text: string,
    opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; lineGap?: number } = {}
  ) => {
    const size = opts.size ?? 10.5;
    const font = opts.bold ? fontBold : fontRegular;
    const color = opts.color ?? rgb(0.12, 0.16, 0.22);
    const lineGap = opts.lineGap ?? 4;

    // Sanitize non-WinAnsi chars for Helvetica fallback so PDF generation never throws on Hindi inputs
    const safeText = text.replace(/[^\x20-\x7E\n\r₹]/g, '?').replace(/₹/g, 'INR ');
    const words = safeText.split(/\s+/);
    let line = '';

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      const width = font.widthOfTextAtSize(candidate, size);
      if (width > maxWidth && line) {
        ensureSpace(size + lineGap);
        page.drawText(line, { x: margin, y, size, font, color });
        y -= size + lineGap;
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) {
      ensureSpace(size + lineGap);
      page.drawText(line, { x: margin, y, size, font, color });
      y -= size + lineGap;
    }
  };

  // Header
  wrapAndDraw(`${SITE_CONFIG.siteName.toUpperCase()} · ${template.tier}`, {
    size: 9,
    bold: true,
    color: rgb(0.12, 0.23, 0.54),
  });
  y -= 4;
  wrapAndDraw(template.name.en, {
    size: 16,
    bold: true,
    color: rgb(0.07, 0.09, 0.15),
    lineGap: 6,
  });
  wrapAndDraw(
    `Last reviewed: ${template.lastReviewedDate} · Reviewed by: ${template.reviewedBy}`,
    { size: 8.5, color: rgb(0.4, 0.45, 0.52), lineGap: 8 }
  );

  // Divider line
  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 0.75,
    color: rgb(0.85, 0.88, 0.92),
  });
  y -= 14;

  // Guidance Boxes
  wrapAndDraw('WHAT THIS DOCUMENT DOES:', { size: 9.5, bold: true, color: rgb(0.12, 0.23, 0.54) });
  wrapAndDraw(template.whatThisDoes.en, { size: 9.5, lineGap: 5 });
  y -= 6;

  wrapAndDraw('WHAT YOU MUST STILL DO:', { size: 9.5, bold: true, color: rgb(0.7, 0.33, 0.04) });
  wrapAndDraw(template.whatYouMustStillDo.en, { size: 9.5, lineGap: 5 });
  if (template.stampPaperNote) {
    wrapAndDraw(`Stamp Paper / Notary Note: ${template.stampPaperNote.en}`, {
      size: 9,
      color: rgb(0.35, 0.38, 0.44),
      lineGap: 6,
    });
  }
  y -= 10;

  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 0.75,
    color: rgb(0.85, 0.88, 0.92),
  });
  y -= 18;

  // Body Lines (English formal court/police wording)
  const lines = template.renderBody(fields, 'en');
  for (const line of lines) {
    if (line.trim() === '') {
      y -= 8;
    } else {
      wrapAndDraw(line, { size: 10.5, lineGap: 5 });
    }
  }

  // Stamp mandatory disclaimer footer on EVERY page
  for (let idx = 0; idx < pages.length; idx++) {
    const p = pages[idx];
    p.drawLine({
      start: { x: margin, y: 42 },
      end: { x: pageWidth - margin, y: 42 },
      thickness: 0.5,
      color: rgb(0.82, 0.85, 0.9),
    });
    const footerText = `DISCLAIMER: ${SITE_CONFIG.disclaimer.en} (Page ${idx + 1} of ${pages.length})`;
    p.drawText(footerText.slice(0, 128), {
      x: margin,
      y: 28,
      size: 7.5,
      font: fontRegular,
      color: rgb(0.42, 0.46, 0.52),
    });
    if (footerText.length > 128) {
      p.drawText(footerText.slice(128), {
        x: margin,
        y: 18,
        size: 7.5,
        font: fontRegular,
        color: rgb(0.42, 0.46, 0.52),
      });
    }
  }

  return pdfDoc.save();
}

/**
 * Generates the universal "Case Brief for Advocate" PDF summarizing all user answers,
 * severity assessment, cited provisions, and deadlines.
 */
export async function generateCaseBriefPdf(params: {
  module: LegalModule;
  answers: AnswersMap;
  evaluation: ResultEvaluation;
  extraFields?: Record<string, string>;
}): Promise<Uint8Array> {
  const { module, answers, evaluation, extraFields = {} } = params;
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  const pages: ReturnType<typeof pdfDoc.addPage>[] = [];
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  pages.push(page);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin + 48) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      pages.push(page);
      y = pageHeight - margin;
    }
  };

  const drawLineText = (text: string, size = 10, bold = false, color = rgb(0.12, 0.16, 0.22)) => {
    const font = bold ? fontBold : fontRegular;
    const safe = text.replace(/[^\x20-\x7E]/g, '?');
    const words = safe.split(/\s+/);
    let line = '';
    for (const word of words) {
      const cand = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(cand, size) > maxWidth && line) {
        ensureSpace(size + 4);
        page.drawText(line, { x: margin, y, size, font, color });
        y -= size + 4;
        line = word;
      } else {
        line = cand;
      }
    }
    if (line) {
      ensureSpace(size + 4);
      page.drawText(line, { x: margin, y, size, font, color });
      y -= size + 4;
    }
  };

  drawLineText(`${SITE_CONFIG.siteName.toUpperCase()} · CASE BRIEF FOR ADVOCATE`, 9, true, rgb(0.12, 0.23, 0.54));
  y -= 4;
  drawLineText(module.title.en, 15, true, rgb(0.07, 0.09, 0.15));
  drawLineText(
    `Generated: ${new Date().toISOString().slice(0, 10)} · Severity Gate: ${evaluation.severity} · Last reviewed: ${module.lastReviewedDate}`,
    8.5,
    false,
    rgb(0.4, 0.45, 0.52)
  );
  y -= 10;

  if (extraFields.applicantName || extraFields.phone) {
    drawLineText(`Client / Caller: ${extraFields.applicantName || 'Not provided'}  |  Phone: ${extraFields.phone || 'Not provided'}`, 10, true);
    y -= 6;
  }

  drawLineText('1. STRUCTURED INTAKE ANSWERS', 11, true, rgb(0.12, 0.23, 0.54));
  y -= 2;
  for (const q of module.questions) {
    const raw = answers[q.id];
    const displayVal = Array.isArray(raw) ? raw.join(', ') : raw || 'Not answered';
    const matchedOpt = q.options?.find((o) => o.value === displayVal);
    drawLineText(`- ${q.text.en}: ${matchedOpt ? matchedOpt.label.en : displayVal}`, 9.5);
  }
  if (extraFields.summaryNotes) {
    y -= 4;
    drawLineText(`Additional Facts: ${extraFields.summaryNotes}`, 9.5);
  }
  y -= 8;

  drawLineText('2. SEVERITY ASSESSMENT & REASON', 11, true, rgb(0.12, 0.23, 0.54));
  drawLineText(`${evaluation.severity}: ${evaluation.severityReason.en}`, 9.5);
  y -= 8;

  drawLineText('3. RELEVANT PROVISIONS REFERENCED', 11, true, rgb(0.12, 0.23, 0.54));
  for (const r of evaluation.citedRules) {
    const status = r.verified ? '[Verified]' : '[Pending Advocate Review]';
    drawLineText(`- ${r.act} ${r.section} ${status}: ${r.title.en}`, 9.5);
  }

  if (evaluation.deadlines.length > 0) {
    y -= 8;
    drawLineText('4. COMPUTED DEADLINES', 11, true, rgb(0.12, 0.23, 0.54));
    for (const d of evaluation.deadlines) {
      drawLineText(`- ${d.label.en}: Due ${d.dueDateIso} (${d.verified ? 'Verified' : 'Verify state rule'})`, 9.5);
    }
  }

  for (let idx = 0; idx < pages.length; idx++) {
    const p = pages[idx];
    p.drawLine({ start: { x: margin, y: 42 }, end: { x: pageWidth - margin, y: 42 }, thickness: 0.5, color: rgb(0.82, 0.85, 0.9) });
    const footerText = `DISCLAIMER: ${SITE_CONFIG.disclaimer.en} (Page ${idx + 1} of ${pages.length})`;
    p.drawText(footerText.slice(0, 128), { x: margin, y: 28, size: 7.5, font: fontRegular, color: rgb(0.42, 0.46, 0.52) });
    if (footerText.length > 128) {
      p.drawText(footerText.slice(128), { x: margin, y: 18, size: 7.5, font: fontRegular, color: rgb(0.42, 0.46, 0.52) });
    }
  }

  return pdfDoc.save();
}

export function generateICS(deadline: ComputedDeadline, lang: Language): string {
  const ymd = deadline.dueDateIso.replace(/-/g, '');
  const title = pickText(deadline.label, lang);
  const desc = pickText(deadline.reminderText, lang);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NyaySahayak//LegalReminder//EN',
    'BEGIN:VEVENT',
    `UID:${deadline.id}-${ymd}@nyaysahayak`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd}`,
    `DTEND;VALUE=DATE:${ymd}`,
    `SUMMARY:${title.replace(/\n/g, ' ')}`,
    `DESCRIPTION:${desc.replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
