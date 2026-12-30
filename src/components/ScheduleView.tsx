import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ContentPost, Workspace } from '../types';
import {
  buildCopyPasteText,
  formatIndonesianDate,
  getApprovalLabel,
  getApprovalTone,
  getStatusTone,
} from '../utils';

interface ScheduleViewProps {
  workspace: Workspace;
  posts: ContentPost[];
  isSignedIn: boolean;
  onAddPost: () => void;
  onEditPost: (post: ContentPost) => void;
  onDeletePost: (post: ContentPost) => Promise<void>;
  onOpenDetail: (postId: string) => void;
  onQuickUpdateStatus: (post: ContentPost, newStatus: string) => Promise<void>;
  onToggleCheck: (post: ContentPost, index: number) => Promise<void>;
  onCopyText: (text: string, label: string) => void;
  onSeedSampleData: () => Promise<void>;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  workspace,
  posts,
  isSignedIn,
  onAddPost,
  onEditPost,
  onDeletePost,
  onOpenDetail,
  onQuickUpdateStatus,
  onToggleCheck,
  onCopyText,
  onSeedSampleData,
}) => {
  const [search, setSearch] = useState('');
  const [pillarFilter, setPillarFilter] = useState('ALL');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [approvalFilter, setApprovalFilter] = useState('ALL');
  const [seeding, setSeeding] = useState(false);

  const { fieldLabels, checkboxLabels, contentPillars, formats, statuses } =
    workspace.settings;

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (pillarFilter !== 'ALL' && p.contentPillar !== pillarFilter) return false;
      if (formatFilter !== 'ALL' && p.format !== formatFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (approvalFilter !== 'ALL' && p.approvalStatus !== approvalFilter)
        return false;
      if (!q) return true;
      return (
        String(p.postNumber).includes(q) ||
        p.idea.toLowerCase().includes(q) ||
        p.caption.toLowerCase().includes(q) ||
        p.hashtags.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q) ||
        p.contentPillar.toLowerCase().includes(q) ||
        p.goal.toLowerCase().includes(q)
      );
    });
  }, [posts, search, pillarFilter, formatFilter, statusFilter, approvalFilter]);

  return (
    <section className="surface-card">
      <div className="card-header">
        <div>
          <h3>Jadwal Konten Media Sosial</h3>
          <p>
            Struktur kolom lengkap sesuai kalender konten ({filteredPosts.length} dari{' '}
            {posts.length} baris)
          </p>
        </div>

        <div className="topbar-actions">
          {isSignedIn && posts.length === 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  await onSeedSampleData();
                } finally {
                  setSeeding(false);
                }
              }}
            >
              <Sparkles size={15} />
              {seeding ? 'Memuat Contoh...' : 'Muat Data Contoh'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            id="btn-add-post-table"
            onClick={onAddPost}
          >
            <Plus size={15} />
            Tambah Konten
          </button>
        </div>
      </div>

      <div
        style={{
          padding: '14px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          background: '#faf8f4',
        }}
      >
        <div className="toolbar">
          <div className="toolbar-filters">
            <div className="search-box">
              <Search size={15} />
              <input
                type="search"
                className="input"
                id="schedule-search-input"
                placeholder="Cari #, ide, caption, hashtag..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select filter-select"
              aria-label="Filter Content Pillar"
              value={pillarFilter}
              onChange={(e) => setPillarFilter(e.target.value)}
            >
              <option value="ALL">Semua Content Pillar</option>
              {contentPillars.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              className="select filter-select"
              aria-label="Filter Format"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
            >
              <option value="ALL">Semua Format</option>
              {formats.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <select
              className="select filter-select"
              aria-label="Filter Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              className="select filter-select"
              aria-label="Filter Persetujuan Kepala"
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value)}
            >
              <option value="ALL">Semua Persetujuan</option>
              <option value="MENUNGGU">Menunggu Review</option>
              <option value="DISETUJUI">Disetujui Kepala</option>
              <option value="PERLU_REVISI">Perlu Revisi</option>
            </select>
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Content Pillar</th>
              <th>Format</th>
              <th>Goal</th>
              <th>Idea</th>
              <th>Date</th>
              <th>Time</th>
              <th>{fieldLabels.status || 'Status'}</th>
              <th>Review Kepala</th>
              <th>{fieldLabels.caption || 'Caption'}</th>
              <th>{fieldLabels.cta || 'CTA'}</th>
              <th>{fieldLabels.hashtags || 'Hashtags'}</th>
              <th>{fieldLabels.copyPaste || 'Copy/Paste'}</th>
              <th>{fieldLabels.notes || 'Notes'}</th>
              <th>{fieldLabels.customText2 || 'Custom Text 2'}</th>
              {checkboxLabels.map((lbl, idx) => (
                <th key={idx} className="check-cell" title={`Checkbox ${idx + 1}: ${lbl}`}>
                  {lbl || idx + 1}
                </th>
              ))}
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredPosts.length === 0 ? (
              <tr>
                <td colSpan={23}>
                  <div className="empty-state">
                    <h4>Belum Ada Baris Konten</h4>
                    <p>
                      Tambahkan jadwal konten baru atau ubah filter pencarian di atas.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={onAddPost}
                    >
                      <Plus size={15} />
                      Tambah Konten Pertama
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredPosts.map((post) => {
                const assembled = buildCopyPasteText(
                  post.caption,
                  post.cta,
                  post.hashtags
                );
                return (
                  <tr key={post.id}>
                    <td className="col-num">#{post.postNumber}</td>
                    <td className="cell-nowrap">{post.contentPillar || '—'}</td>
                    <td className="cell-nowrap">{post.format || '—'}</td>
                    <td className="cell-nowrap">{post.goal || '—'}</td>
                    <td>
                      <div className="cell-clamp" style={{ fontWeight: 600 }}>
                        {post.idea}
                      </div>
                    </td>
                    <td className="cell-nowrap">
                      {formatIndonesianDate(post.date)}
                    </td>
                    <td className="cell-nowrap" style={{ fontFamily: 'var(--font-mono)' }}>
                      {post.time || '—'}
                    </td>
                    <td>
                      <select
                        className={`inline-select ${getStatusTone(post.status)}`}
                        aria-label={`Status konten #${post.postNumber}`}
                        value={post.status}
                        onChange={(e) => onQuickUpdateStatus(post, e.target.value)}
                      >
                        {statuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                        {post.status && !statuses.includes(post.status) && (
                          <option value={post.status}>{post.status}</option>
                        )}
                      </select>
                    </td>
                    <td className="cell-nowrap">
                      <span
                        className={`badge ${getApprovalTone(post.approvalStatus)}`}
                        title={post.kepalaNotes || ''}
                      >
                        {getApprovalLabel(post.approvalStatus)}
                      </span>
                    </td>
                    <td>
                      <div className="cell-clamp">{post.caption || '—'}</div>
                    </td>
                    <td>
                      <div className="cell-clamp">{post.cta || '—'}</div>
                    </td>
                    <td>
                      <div
                        className="cell-clamp"
                        style={{ color: 'var(--brand)', fontSize: 12 }}
                      >
                        {post.hashtags || '—'}
                      </div>
                    </td>
                    <td className="cell-nowrap">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={!assembled}
                        onClick={() =>
                          onCopyText(
                            assembled,
                            `Teks Copy/Paste konten #${post.postNumber}`
                          )
                        }
                      >
                        <Copy size={13} />
                        Salin
                      </button>
                    </td>
                    <td>
                      <div className="cell-clamp">{post.notes || '—'}</div>
                    </td>
                    <td>
                      <div className="cell-clamp">{post.customText2 || '—'}</div>
                    </td>
                    {post.checks.map((checked, idx) => (
                      <td key={idx} className="check-cell">
                        <button
                          type="button"
                          className={`check-btn ${checked ? 'checked' : ''}`}
                          aria-label={`Ceklis ${checkboxLabels[idx] || idx + 1} untuk #${post.postNumber}`}
                          aria-pressed={checked}
                          onClick={() => onToggleCheck(post, idx)}
                        >
                          {checked && <Check size={13} strokeWidth={3} />}
                        </button>
                      </td>
                    ))}
                    <td className="cell-nowrap">
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Buka Detail Postingan"
                          onClick={() => onOpenDetail(post.id)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Ubah Konten"
                          onClick={() => onEditPost(post)}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-icon"
                          title="Hapus Konten"
                          onClick={() => onDeletePost(post)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
