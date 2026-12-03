import { jsPDF } from 'jspdf';
import type { PlanResult } from './scheduler';
import type { AreaType, Course } from '../types';

// Short area labels that fit in the PDF's narrow Área column
const AREA_SHORT: Record<AreaType, string> = {
  proyectos: 'Proyectos',
  ciencias: 'C. Computación',
  software: 'Software',
  infraestructura: 'Infraestructura',
  negocios: 'Negocios',
  datos: 'Datos',
  ia: 'IA',
  complemento: 'Compl. Ing.',
  fundamentos: 'Fundamentos',
  educacion: 'Educ. General',
};

// Colors for semester header bands (cycling palette)
const SEM_COLORS: [number, number, number][] = [
  [13, 79, 107],   // teal-dark
  [21, 101, 192],  // blue
  [69, 39, 160],   // purple
  [46, 125, 50],   // green
  [56, 142, 60],   // green-light
  [106, 27, 154],  // deep-purple
  [180, 83, 9],    // amber
  [93, 64, 55],    // brown
  [84, 110, 122],  // blue-grey
  [0, 131, 143],   // cyan
  [21, 101, 192],  // blue (repeats)
  [69, 39, 160],   // purple (repeats)
];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function truncate(text: string, maxChars: number): string {
  return text.length > maxChars ? text.slice(0, maxChars - 1) + '…' : text;
}

// Returns updated y, adding a new page if the required height doesn't fit
function checkPageBreak(
  doc: jsPDF,
  y: number,
  needed: number,
  pageH: number,
  margin: number,
): number {
  if (y + needed > pageH - margin) {
    doc.addPage();
    return margin;
  }
  return y;
}

export function exportPlanToPdf(plan: PlanResult, maxCredits: number, curriculumLabel: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageW = 210;
  const pageH = 297;
  const marginL = 14;
  const marginR = 14;
  const marginB = 14;
  const contentW = pageW - marginL - marginR;

  // Column widths
  const colCode = 28;
  const colCr = 12;
  const colArea = 36;
  const colName = contentW - colCode - colCr - colArea;

  const rowH = 6.5;
  const headerBandH = 8;
  const tableHeaderH = 6;

  let y = 14;

  // ── Page header ──────────────────────────────────────────────────────────────

  // Title background
  doc.setFillColor(15, 23, 42);
  doc.rect(marginL, y, contentW, 10, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(241, 245, 249);
  doc.text('CURSUS — Plan de Estudios', marginL + 3, y + 7);
  y += 13;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Ingeniería de Sistemas y Computación · Universidad de los Andes · ${curriculumLabel}`, marginL, y);
  y += 5;

  const dateStr = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
  doc.text(`Generado: ${dateStr}  ·  Máx. ${maxCredits} cr/semestre`, marginL, y);
  y += 4;

  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.3);
  doc.line(marginL, y, marginL + contentW, y);
  y += 5;

  // ── Semester sections ─────────────────────────────────────────────────────────

  for (const sem of plan.semesters) {
    const estimatedH = headerBandH + tableHeaderH + sem.courses.length * rowH + 6;
    y = checkPageBreak(doc, y, estimatedH, pageH, marginB);

    // Semester header band
    const semColor = SEM_COLORS[(sem.semester - 1) % SEM_COLORS.length];
    doc.setFillColor(...semColor);
    doc.rect(marginL, y, contentW, headerBandH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text(`SEMESTRE ${sem.semester}`, marginL + 2.5, y + 5.5);

    const credText = `${sem.totalCredits} cr`;
    doc.setFontSize(8);
    const credW = doc.getTextWidth(credText);
    doc.text(credText, marginL + contentW - credW - 2.5, y + 5.5);
    y += headerBandH;

    // Table header row
    doc.setFillColor(241, 245, 249);
    doc.rect(marginL, y, contentW, tableHeaderH, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);

    let x = marginL;
    doc.text('Código', x + 1.5, y + 4.2);
    x += colCode;
    doc.text('Nombre', x + 1.5, y + 4.2);
    x += colName;
    doc.text('Cr', x + 1.5, y + 4.2);
    x += colCr;
    doc.text('Área', x + 1.5, y + 4.2);
    y += tableHeaderH;

    // Course rows
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);

    sem.courses.forEach((course: Course, i: number) => {
      y = checkPageBreak(doc, y, rowH + 2, pageH, marginB);

      // Alternating row background
      if (i % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginL, y, contentW, rowH, 'F');
      }

      // Area color accent bar
      const areaColor = getAreaColor(course.area);
      doc.setFillColor(...areaColor);
      doc.rect(marginL, y, 2, rowH, 'F');

      doc.setTextColor(30, 41, 59);
      x = marginL;
      doc.text(truncate(course.code, 16), x + 3, y + 4.5);
      x += colCode;
      doc.text(truncate(course.name, 45), x + 1.5, y + 4.5);
      x += colName;
      doc.text(String(course.credits), x + 1.5, y + 4.5);
      x += colCr;
      doc.text(truncate(AREA_SHORT[course.area] ?? course.area, 20), x + 1.5, y + 4.5);

      // Bottom border
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.15);
      doc.line(marginL, y + rowH, marginL + contentW, y + rowH);

      y += rowH;
    });

    y += 5;
  }

  // ── Unscheduled courses ───────────────────────────────────────────────────────

  if (plan.unscheduled.length > 0) {
    const estimatedH = headerBandH + plan.unscheduled.length * rowH + 6;
    y = checkPageBreak(doc, y, estimatedH, pageH, marginB);

    doc.setFillColor(154, 52, 18); // orange-dark
    doc.rect(marginL, y, contentW, headerBandH, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text('SIN PROGRAMAR', marginL + 2.5, y + 5.5);

    const countText = `${plan.unscheduled.length} cursos`;
    const cw = doc.getTextWidth(countText);
    doc.setFontSize(8);
    doc.text(countText, marginL + contentW - cw - 2.5, y + 5.5);
    y += headerBandH;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);

    plan.unscheduled.forEach((course: Course, i: number) => {
      y = checkPageBreak(doc, y, rowH + 2, pageH, marginB);

      if (i % 2 === 1) {
        doc.setFillColor(255, 247, 237);
        doc.rect(marginL, y, contentW, rowH, 'F');
      }

      doc.setTextColor(30, 41, 59);
      doc.text(
        `${course.code} — ${truncate(course.name, 55)}`,
        marginL + 3,
        y + 4.5,
      );
      const crLabel = `${course.credits} cr`;
      const crLabelW = doc.getTextWidth(crLabel);
      doc.text(crLabel, marginL + contentW - crLabelW - 2, y + 4.5);

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.15);
      doc.line(marginL, y + rowH, marginL + contentW, y + rowH);

      y += rowH;
    });

    y += 5;
  }

  // ── Footer summary ────────────────────────────────────────────────────────────

  y = checkPageBreak(doc, y, 10, pageH, marginB);

  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.3);
  doc.line(marginL, y, marginL + contentW, y);
  y += 5;

  const totalCredits = plan.semesters.reduce((s, sem) => s + sem.totalCredits, 0);
  const totalCourses = plan.semesters.reduce((s, sem) => s + sem.courses.length, 0);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Total: ${plan.semesters.length} semestres · ${totalCredits} créditos · ${totalCourses} materias`,
    marginL,
    y,
  );

  doc.save('plan-estudios-uniandes.pdf');
}

// Map area key to an RGB accent color for the left bar
function getAreaColor(area: AreaType): [number, number, number] {
  const map: Record<AreaType, string> = {
    proyectos: '#0d4f6b',
    ciencias: '#00838f',
    software: '#1565c0',
    infraestructura: '#4527a0',
    negocios: '#2e7d32',
    datos: '#388e3c',
    ia: '#6a1b9a',
    complemento: '#b45309',
    fundamentos: '#5d4037',
    educacion: '#546e7a',
  };
  return hexToRgb(map[area] ?? '#64748b');
}
