import type { ApprovalStatus, ContentPost } from './types';

export function buildCopyPasteText(
  caption: string,
  cta: string,
  hashtags: string
): string {
  return [caption.trim(), cta.trim(), hashtags.trim()]
    .filter((segment) => segment.length > 0)
    .join('\n\n');
}

export function truncateText(text: string, limit: number): string {
  const safeLimit = Math.max(10, Math.min(200, limit || 50));
  const clean = text.trim();
  if (clean.length <= safeLimit) return clean;
  return `${clean.slice(0, safeLimit).trimEnd()}…`;
}

export function formatIndonesianDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDayShort(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(date);
}

export function formatDateTimeLabel(isoTimestamp: string): string {
  if (!isoTimestamp) return '—';
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

export function getStatusTone(status: string): string {
  const normalized = status.trim().toUpperCase();
  if (normalized === 'SUDAH DI UPLOAD' || normalized.includes('SUDAH') || normalized.includes('UPLOADED') || normalized.includes('SELESAI')) {
    return 'status-uploaded';
  }
  if (normalized === 'REVISI' || normalized.includes('REVISI')) {
    return 'status-revision';
  }
  if (normalized === 'EDIT' || normalized.includes('EDIT') || normalized.includes('PROSES')) {
    return 'status-edit';
  }
  if (normalized === 'BELUM DI UPLOAD' || normalized.includes('BELUM') || normalized.includes('DRAFT')) {
    return 'status-pending';
  }
  return 'status-plan';
}

export function getApprovalLabel(status: ApprovalStatus): string {
  switch (status) {
    case 'DISETUJUI':
      return 'Disetujui Kepala';
    case 'PERLU_REVISI':
      return 'Perlu Revisi';
    default:
      return 'Menunggu Review';
  }
}

export function getApprovalTone(status: ApprovalStatus): string {
  switch (status) {
    case 'DISETUJUI':
      return 'approval-approved';
    case 'PERLU_REVISI':
      return 'approval-revision';
    default:
      return 'approval-waiting';
  }
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function exportPostsToCsv(
  posts: ContentPost[],
  checkboxLabels: string[],
  fieldLabels: { notes: string; customText2: string },
  filename = 'laporan-media-digital.csv'
): void {
  const escapeCsv = (val: string | number | boolean): string => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const headers = [
    '#',
    'Content Pillar',
    'Format',
    'Goal',
    'Idea',
    'Date',
    'Time',
    'Status',
    'Persetujuan Kepala',
    'Catatan Kepala',
    'Caption',
    'CTA',
    'Hashtags',
    'Copy/Paste',
    fieldLabels.notes || 'Notes',
    fieldLabels.customText2 || 'Custom Text 2',
    ...checkboxLabels.map((lbl, idx) => `Cek ${idx + 1}: ${lbl}`),
  ];

  const rows = posts.map((p) => [
    p.postNumber,
    p.contentPillar,
    p.format,
    p.goal,
    p.idea,
    p.date,
    p.time,
    p.status,
    getApprovalLabel(p.approvalStatus),
    p.kepalaNotes,
    p.caption,
    p.cta,
    p.hashtags,
    buildCopyPasteText(p.caption, p.cta, p.hashtags),
    p.notes,
    p.customText2,
    ...p.checks.map((c) => (c ? '✔' : '')),
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
