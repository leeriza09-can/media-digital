import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Printer,
  RotateCcw,
} from 'lucide-react';
import type {
  ApprovalStatus,
  ContentPost,
  ImportantDate,
  Workspace,
} from '../types';
import {
  exportPostsToCsv,
  formatIndonesianDate,
  getApprovalLabel,
  getApprovalTone,
  getStatusTone,
} from '../utils';

interface ReportViewProps {
  workspace: Workspace;
  posts: ContentPost[];
  importantDates: ImportantDate[];
  canApprove: boolean;
  onOpenPostDetail: (postId: string) => void;
  onQuickApprove: (
    post: ContentPost,
    approvalStatus: ApprovalStatus,
    kepalaNotes?: string,
    markStatusRevision?: boolean
  ) => Promise<void>;
  onNavigateTab: (tab: 'schedule' | 'calendar' | 'dates' | 'braindump') => void;
}

export const ReportView: React.FC<ReportViewProps> = ({
  workspace,
  posts,
  importantDates,
  canApprove,
  onOpenPostDetail,
  onQuickApprove,
  onNavigateTab,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [revisionNoteTarget, setRevisionNoteTarget] = useState<string | null>(null);
  const [revisionDraft, setRevisionDraft] = useState<string>('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const p of posts) {
      if (p.date && p.date.length >= 7) {
        months.add(p.date.slice(0, 7));
      }
    }
    return Array.from(months).sort();
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (selectedMonth === 'ALL') return posts;
    return posts.filter((p) => p.date.startsWith(selectedMonth));
  }, [posts, selectedMonth]);

  const stats = useMemo(() => {
    const total = filteredPosts.length;
    const uploaded = filteredPosts.filter(
      (p) => p.status.trim().toUpperCase() === 'SUDAH DI UPLOAD'
    ).length;
    const revision = filteredPosts.filter(
      (p) =>
        p.status.trim().toUpperCase() === 'REVISI' ||
        p.approvalStatus === 'PERLU_REVISI'
    ).length;
    const inProgress = filteredPosts.filter((p) => {
      const s = p.status.trim().toUpperCase();
      return s === 'BELUM DI UPLOAD' || s === 'EDIT' || s === 'RENCANA';
    }).length;
    const approved = filteredPosts.filter(
      (p) => p.approvalStatus === 'DISETUJUI'
    ).length;
    const waitingApproval = filteredPosts.filter(
      (p) => p.approvalStatus === 'MENUNGGU'
    ).length;
    const uploadRate = total > 0 ? Math.round((uploaded / total) * 100) : 0;
    const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;

    return {
      total,
      uploaded,
      revision,
      inProgress,
      approved,
      waitingApproval,
      uploadRate,
      approvalRate,
    };
  }, [filteredPosts]);

  const buildBreakdown = (
    keys: string[],
    extractor: (post: ContentPost) => string
  ) => {
    const counts = new Map<string, number>();
    for (const k of keys) {
      if (k.trim()) counts.set(k, 0);
    }
    for (const p of filteredPosts) {
      const val = extractor(p).trim() || '(Belum diisi)';
      counts.set(val, (counts.get(val) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count > 0 || keys.length <= 12)
      .sort((a, b) => b[1] - a[1]);
  };

  const statusBreakdown = useMemo(
    () => buildBreakdown(workspace.settings.statuses, (p) => p.status),
    [filteredPosts, workspace.settings.statuses]
  );

  const pillarBreakdown = useMemo(
    () =>
      buildBreakdown(workspace.settings.contentPillars, (p) => p.contentPillar),
    [filteredPosts, workspace.settings.contentPillars]
  );

  const formatBreakdown = useMemo(
    () => buildBreakdown(workspace.settings.formats, (p) => p.format),
    [filteredPosts, workspace.settings.formats]
  );

  const goalBreakdown = useMemo(
    () => buildBreakdown(workspace.settings.goals, (p) => p.goal),
    [filteredPosts, workspace.settings.goals]
  );

  const pendingReviewPosts = useMemo(
    () =>
      filteredPosts
        .filter((p) => p.approvalStatus !== 'DISETUJUI')
        .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999')),
    [filteredPosts]
  );

  const upcomingSchedule = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const items: Array<{
      id: string;
      type: 'post' | 'event';
      date: string;
      time: string;
      title: string;
      subtitle: string;
      status?: string;
    }> = [];

    for (const p of filteredPosts) {
      if (p.date && p.date >= today) {
        items.push({
          id: p.id,
          type: 'post',
          date: p.date,
          time: p.time,
          title: `#${p.postNumber} ${p.idea}`,
          subtitle: `${p.contentPillar} · ${p.format}`,
          status: p.status,
        });
      }
    }
    for (const d of importantDates) {
      if (d.date && d.date >= today) {
        items.push({
          id: d.id,
          type: 'event',
          date: d.date,
          time: d.time,
          title: d.event,
          subtitle: 'Tanggal Penting',
        });
      }
    }
    return items
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      .slice(0, 8);
  }, [filteredPosts, importantDates]);

  const formatMonthLabel = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return ym;
    return new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(y, m - 1, 1));
  };

  const handleAction = async (
    post: ContentPost,
    approval: ApprovalStatus,
    notes?: string,
    markRevision = false
  ) => {
    setBusyId(post.id);
    try {
      await onQuickApprove(post, approval, notes, markRevision);
      setRevisionNoteTarget(null);
      setRevisionDraft('');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      {/* Formal Printable Letterhead */}
      <div className="print-only">
        <div className="print-letterhead">
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>
              LAPORAN KINERJA MEDIA DIGITAL
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13 }}>
              {workspace.institutionName} — {workspace.name}
            </p>
          </div>
          <div style={{ textAlign: 'right', fontSize: 12 }}>
            <div>
              Periode:{' '}
              <strong>
                {selectedMonth === 'ALL'
                  ? 'Seluruh Jadwal'
                  : formatMonthLabel(selectedMonth)}
              </strong>
            </div>
            <div>
              Tanggal Cetak: {formatIndonesianDate(new Date().toISOString().slice(0, 10))}
            </div>
          </div>
        </div>
      </div>

      {/* Period & Export Controls */}
      <div className="toolbar no-print">
        <div className="toolbar-filters">
          <label className="field-label" htmlFor="report-period-select">
            Periode Laporan:
          </label>
          <select
            id="report-period-select"
            className="select filter-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            <option value="ALL">Semua Periode ({posts.length} konten)</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
          </select>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            id="btn-export-csv"
            onClick={() =>
              exportPostsToCsv(
                filteredPosts,
                workspace.settings.checkboxLabels,
                workspace.settings.fieldLabels
              )
            }
          >
            <Download size={15} />
            Export CSV
          </button>
          <button
            type="button"
            className="btn btn-primary"
            id="btn-print-report"
            onClick={() => window.print()}
          >
            <Printer size={15} />
            Cetak / Simpan PDF Laporan
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="kpi-grid" aria-label="Ringkasan Capaian Konten">
        <article className="kpi-card">
          <span className="kpi-label">Total Konten</span>
          <span className="kpi-value">{stats.total}</span>
          <span className="kpi-meta">
            {importantDates.length} tanggal penting tercatat
          </span>
        </article>

        <article className="kpi-card">
          <span className="kpi-label">Sudah Diupload</span>
          <span className="kpi-value">{stats.uploaded}</span>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${stats.uploadRate}%` }}
            />
          </div>
          <span className="kpi-meta">{stats.uploadRate}% terealisasi</span>
        </article>

        <article className="kpi-card">
          <span className="kpi-label">Dalam Proses / Rencana</span>
          <span className="kpi-value">{stats.inProgress}</span>
          <span className="kpi-meta">Belum diupload, edit &amp; rencana</span>
        </article>

        <article className="kpi-card">
          <span className="kpi-label">Perlu Revisi</span>
          <span className="kpi-value">{stats.revision}</span>
          <span className="kpi-meta">Menunggu perbaikan tim media</span>
        </article>

        <article className="kpi-card">
          <span className="kpi-label">Disetujui Kepala</span>
          <span className="kpi-value">{stats.approved}</span>
          <div className="progress-track">
            <div
              className="progress-fill rose"
              style={{ width: `${stats.approvalRate}%` }}
            />
          </div>
          <span className="kpi-meta">
            {stats.waitingApproval} menunggu review
          </span>
        </article>
      </section>

      {/* Breakdown Analytics */}
      <section className="report-grid-2">
        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>Distribusi Status Publikasi</h3>
              <p>Pantauan progres produksi &amp; unggahan konten tim media</p>
            </div>
          </div>
          <div className="card-body">
            <div className="bar-list">
              {statusBreakdown.map(([label, count]) => {
                const pct =
                  stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={label} className="bar-row">
                    <div className="bar-row-head">
                      <span className={`badge ${getStatusTone(label)}`}>
                        {label}
                      </span>
                      <span className="bar-row-count">
                        {count} konten ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </article>

        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>Distribusi Content Pillar</h3>
              <p>Keseimbangan tema publikasi sesuai pilar konten lembaga</p>
            </div>
          </div>
          <div className="card-body">
            <div className="bar-list">
              {pillarBreakdown.map(([label, count]) => {
                const pct =
                  stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={label} className="bar-row">
                    <div className="bar-row-head">
                      <span className="bar-row-name">{label}</span>
                      <span className="bar-row-count">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill rose"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </article>

        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>Distribusi Format Konten</h3>
              <p>Proporsi Reels, Carrousel, Post, Story, dan Video</p>
            </div>
          </div>
          <div className="card-body">
            <div className="bar-list">
              {formatBreakdown.map(([label, count]) => {
                const pct =
                  stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={label} className="bar-row">
                    <div className="bar-row-head">
                      <span className="bar-row-name">{label}</span>
                      <span className="bar-row-count">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </article>

        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>Distribusi Goal Konten</h3>
              <p>Target capaian setiap materi publikasi</p>
            </div>
          </div>
          <div className="card-body">
            <div className="bar-list">
              {goalBreakdown.filter(([, c]) => c > 0).length === 0 ? (
                <p style={{ color: 'var(--ink-muted)', margin: 0 }}>
                  Belum ada data goal pada periode ini.
                </p>
              ) : (
                goalBreakdown
                  .filter(([, c]) => c > 0)
                  .map(([label, count]) => {
                    const pct =
                      stats.total > 0
                        ? Math.round((count / stats.total) * 100)
                        : 0;
                    return (
                      <div key={label} className="bar-row">
                        <div className="bar-row-head">
                          <span className="bar-row-name">{label}</span>
                          <span className="bar-row-count">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill rose"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </article>
      </section>

      {/* Review Queue & Upcoming Agenda */}
      <section className="report-grid-2 no-print">
        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>Antrean Review &amp; Persetujuan Kepala</h3>
              <p>
                {canApprove
                  ? 'Tinjau materi konten dan berikan persetujuan atau catatan revisi'
                  : 'Status review Kepala untuk setiap materi tim media'}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigateTab('schedule')}
            >
              Lihat Semua
            </button>
          </div>
          <div className="card-body">
            {pendingReviewPosts.length === 0 ? (
              <div className="empty-state">
                <CheckCircle2 size={28} color="var(--brand)" />
                <h4>Semua Konten Telah Disetujui</h4>
                <p>Tidak ada materi yang menunggu persetujuan pada periode ini.</p>
              </div>
            ) : (
              <div className="stack-list">
                {pendingReviewPosts.slice(0, 6).map((post) => (
                  <div key={post.id} className="queue-item">
                    <div className="queue-item-top">
                      <div>
                        <strong style={{ fontSize: 13.5 }}>
                          #{post.postNumber} · {post.idea}
                        </strong>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--ink-secondary)',
                            marginTop: 2,
                          }}
                        >
                          {post.contentPillar} · {post.format} ·{' '}
                          {formatIndonesianDate(post.date)} {post.time}
                        </div>
                      </div>
                      <span className={`badge ${getApprovalTone(post.approvalStatus)}`}>
                        {getApprovalLabel(post.approvalStatus)}
                      </span>
                    </div>

                    {post.kepalaNotes && (
                      <div
                        style={{
                          fontSize: 12.5,
                          padding: '8px 10px',
                          background: '#ffffff',
                          border: '1px solid var(--rose-border)',
                          borderRadius: 6,
                          color: '#7c3529',
                        }}
                      >
                        <strong>Catatan Kepala:</strong> {post.kepalaNotes}
                      </div>
                    )}

                    {revisionNoteTarget === post.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <textarea
                          className="textarea"
                          style={{ minHeight: 68 }}
                          placeholder="Tulis catatan revisi yang jelas untuk Tim Media..."
                          value={revisionDraft}
                          onChange={(e) => setRevisionDraft(e.target.value)}
                        />
                        <div className="queue-item-actions">
                          <button
                            type="button"
                            className="btn btn-rose btn-sm"
                            disabled={busyId === post.id}
                            onClick={() =>
                              handleAction(
                                post,
                                'PERLU_REVISI',
                                revisionDraft.trim() ||
                                  'Mohon dilakukan revisi sesuai arahan.',
                                true
                              )
                            }
                          >
                            Kirim Permintaan Revisi
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setRevisionNoteTarget(null);
                              setRevisionDraft('');
                            }}
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="queue-item-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenPostDetail(post.id)}
                        >
                          <ExternalLink size={13} />
                          Buka Detail
                        </button>
                        {canApprove && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={busyId === post.id}
                              onClick={() =>
                                handleAction(
                                  post,
                                  'DISETUJUI',
                                  post.kepalaNotes || 'Disetujui untuk publikasi.'
                                )
                              }
                            >
                              <CheckCircle2 size={13} />
                              Setujui
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setRevisionNoteTarget(post.id);
                                setRevisionDraft(post.kepalaNotes || '');
                              }}
                            >
                              <RotateCcw size={13} />
                              Minta Revisi
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>

        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>Agenda Konten &amp; Tanggal Penting Terdekat</h3>
              <p>Jadwal tayang dan momen penting yang akan datang</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigateTab('calendar')}
            >
              Kalender 12 Minggu
            </button>
          </div>
          <div className="card-body">
            {upcomingSchedule.length === 0 ? (
              <div className="empty-state">
                <CalendarClock size={28} color="var(--ink-muted)" />
                <h4>Belum Ada Agenda Mendatang</h4>
                <p>Tambahkan jadwal konten atau tanggal penting baru.</p>
              </div>
            ) : (
              <div className="stack-list">
                {upcomingSchedule.map((item) => (
                  <div
                    key={`${item.type}-${item.id}`}
                    className="queue-item"
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 11.5,
                          color:
                            item.type === 'event'
                              ? 'var(--rose-accent)'
                              : 'var(--brand)',
                          fontWeight: 700,
                        }}
                      >
                        {formatIndonesianDate(item.date)}
                        {item.time ? ` · ${item.time}` : ''}
                      </div>
                      <strong style={{ fontSize: 13.5 }}>{item.title}</strong>
                      <div
                        style={{ fontSize: 12, color: 'var(--ink-secondary)' }}
                      >
                        {item.subtitle}
                      </div>
                    </div>
                    {item.type === 'post' ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenPostDetail(item.id)}
                      >
                        Detail
                      </button>
                    ) : (
                      <span className="badge approval-revision">Agenda</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>
      </section>

      {/* Formal Summary Table (Visible on Screen & Print) */}
      <section className="surface-card">
        <div className="card-header">
          <div>
            <h3>Rekapitulasi Laporan Jadwal Konten</h3>
            <p>Daftar ringkas materi publikasi sebagai lampiran laporan untuk Kepala</p>
          </div>
          <span className="badge status-plan">
            <ClipboardList size={13} />
            {filteredPosts.length} Materi
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Tanggal</th>
                <th>Content Pillar</th>
                <th>Format</th>
                <th>Goal</th>
                <th>Idea / Judul Konten</th>
                <th>Status</th>
                <th>Persetujuan Kepala</th>
                <th>Catatan Kepala</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 28 }}>
                    Belum ada konten terjadwal pada periode ini.
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => (
                  <tr key={post.id}>
                    <td className="col-num">#{post.postNumber}</td>
                    <td className="cell-nowrap">
                      {formatIndonesianDate(post.date)}
                      {post.time ? (
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                          {post.time}
                        </div>
                      ) : null}
                    </td>
                    <td>{post.contentPillar || '—'}</td>
                    <td>{post.format || '—'}</td>
                    <td>{post.goal || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{
                          border: 0,
                          padding: 0,
                          textAlign: 'left',
                          fontWeight: 600,
                          color: 'var(--ink-primary)',
                        }}
                        onClick={() => onOpenPostDetail(post.id)}
                      >
                        {post.idea}
                      </button>
                    </td>
                    <td>
                      <span className={`badge ${getStatusTone(post.status)}`}>
                        {post.status || 'RENCANA'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${getApprovalTone(post.approvalStatus)}`}
                      >
                        {getApprovalLabel(post.approvalStatus)}
                      </span>
                    </td>
                    <td style={{ maxWidth: 220, fontSize: 12.5 }}>
                      {post.kepalaNotes || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Printable Signature Block */}
      <div className="print-only">
        <div className="print-signatures">
          <div>
            <div>Dilaporkan oleh,</div>
            <div>Koordinator Tim Media Digital</div>
            <div className="print-sign-line">{workspace.ownerName}</div>
          </div>
          <div>
            <div>Mengetahui &amp; Menyetujui,</div>
            <div>Kepala {workspace.institutionName}</div>
            <div className="print-sign-line">( ........................................ )</div>
          </div>
        </div>
      </div>
    </>
  );
};
