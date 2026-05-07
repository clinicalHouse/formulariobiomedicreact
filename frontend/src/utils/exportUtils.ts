import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ReportItem } from '../types/adminForms';

// ── CSV ─────────────────────────────────────────────────────
export function exportReportToCSV(items: ReportItem[], filters: { fecha?: string; turno?: string; area?: string; responsable?: string }) {
  const BOM = '\uFEFF'; // Para que Excel lea bien los acentos
  const headers = ['Fecha', 'Turno', 'Área', 'Responsable', 'Fecha de Realización'];
  const rows = items.map(i => [
    i.fecha,
    i.turno,
    i.area || 'N/A',
    i.responsable,
    formatDateTime(i.created_at),
  ]);

  const csv = BOM + [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadBlob(csv, buildFilename('informe_limpieza', filters, 'csv'), 'text/csv;charset=utf-8');
}

// ── PDF ─────────────────────────────────────────────────────
export async function exportReportToPDF(
  items: ReportItem[],
  filters: { fecha?: string; turno?: string; area?: string; responsable?: string },
  logoBase64: string | null,
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });
  const pageW = doc.internal.pageSize.getWidth();

  // Header con fondo azul
  doc.setFillColor(0, 87, 180);
  doc.rect(0, 0, pageW, 32, 'F');

  // Logo
  if (logoBase64) {
    try { doc.addImage(logoBase64, 'PNG', 10, 5, 40, 22); } catch { /* logo fail silently */ }
  }

  // Título
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Informe de Limpieza Biomédica', logoBase64 ? 56 : 10, 16);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generado: ${new Date().toLocaleString('es-CO')}`, logoBase64 ? 56 : 10, 24);

  // Filtros aplicados
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(9);
  let y = 38;
  const filterParts: string[] = [];
  if (filters.fecha) filterParts.push(`Fecha: ${filters.fecha}`);
  if (filters.turno) filterParts.push(`Turno: ${filters.turno}`);
  if (filters.area) filterParts.push(`Área: ${filters.area}`);
  if (filters.responsable) filterParts.push(`Responsable: ${filters.responsable}`);
  if (filterParts.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.text('Filtros: ', 10, y);
    doc.setFont('helvetica', 'normal');
    doc.text(filterParts.join('  |  '), 30, y);
    y += 6;
  }
  doc.text(`Total de registros: ${items.length}`, 10, y);
  y += 4;

  // Tabla
  autoTable(doc, {
    startY: y + 2,
    head: [['#', 'Fecha', 'Turno', 'Área', 'Responsable', 'Fecha de Realización']],
    body: items.map((item, idx) => [
      idx + 1,
      item.fecha,
      item.turno,
      item.area || 'N/A',
      item.responsable,
      formatDateTime(item.created_at),
    ]),
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [0, 87, 180], textColor: 255, fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: 10, right: 10 },
    didDrawPage: (data) => {
      // Footer en cada página
      const pageH = doc.internal.pageSize.getHeight();
      doc.setFontSize(7);
      doc.setTextColor(150);
      doc.text('Clinical House — Sistema de Limpieza Biomédica', 10, pageH - 6);
      doc.text(`Página ${doc.getCurrentPageInfo().pageNumber}`, pageW - 30, pageH - 6);
    },
  });

  doc.save(buildFilename('informe_limpieza', filters, 'pdf'));
}

// ── Helpers ─────────────────────────────────────────────────
function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function buildFilename(prefix: string, filters: Record<string, string | undefined>, ext: string) {
  const date = filters.fecha || new Date().toISOString().slice(0, 10);
  return `${prefix}_${date}.${ext}`;
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

// ── Logo loader ─────────────────────────────────────────────
export async function loadLogoAsBase64(logoUrl: string): Promise<string | null> {
  try {
    const res = await fetch(logoUrl);
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch { return null; }
}
