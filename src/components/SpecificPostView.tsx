import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { ApprovalStatus, ContentPost, Workspace } from '../types';
import {
  buildCopyPasteText,
  formatDateTimeLabel,
  formatIndonesianDate,
  getApprovalLabel,
  getApprovalTone,
  getStatusTone,
} from '../utils';

interface SpecificPostViewProps {
  workspace: Workspace;
  posts: ContentPost[];
  selectedPostId: string | null;
  canApprove: boolean;
  onSelectPost: (postId: string) => void;
  onEditPost: (post: ContentPost) => void;
  onToggleCheck: (post: ContentPost, index: number) => Promise<void>;
  onApprovePost: (
    post: ContentPost,
    approvalStatus: ApprovalStatus,
    kepalaNotes: string,
    markStatusRevision?: boolean
  ) => Promise<void>;
  onCopyText: (text: string, label: string) => void;
}

export const SpecificPostView: React.FC<SpecificPostViewProps> = ({
  workspace,
  posts,
  selectedPostId,
  canApprove,
  onSelectPost,
  onEditPost,
  onToggleCheck,
  onApprovePost,
  onCopyText,
}) => {
  const { fieldLabels, checkboxLabels } = workspace.settings;

  const sortedPosts = [...posts].sort((a, b) => a.postNumber - b.postNumber);
  const currentIndex = Math.max(
    0,
    sortedPosts.findIndex((p) => p.id === selectedPostId)
  );
  const post = sortedPosts[currentIndex] || null;

  const [kepalaNoteInput, setKepalaNoteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setKepalaNoteInput(post?.kepalaNotes || '');
  }, [post?.id, post?.kepalaNotes]);

  if (!post) {
    return (
      <section className="surface-card">
        <div className="empty-state">
          <h4>Belum Ada Postingan untuk Ditampilkan</h4>
          <p>
            Tambahkan konten terlebih dahulu di menu Jadwal Konten untuk melihat
            Tampilan Detail (Specific Post View).
          </p>
        </div>
      </section>
    );
  }

  const copyPaste = buildCopyPasteText(post.caption, post.cta, post.hashtags);

  const handleReviewSubmit = async (
    decision: ApprovalStatus,
    markStatusRevision = false
  ) => {
    setSubmitting(true);
    try {
      await onApprovePost(
        post,
        decision,
        kepalaNoteInput.trim(),
        markStatusRevision
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Selector Bar */}
      <div className="surface-card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <label className="field-label" htmlFor="specific-post-selector">
              Set the post #:
            </label>
            <select
              id="specific-post-selector"
              className="select"
              style={{ width: 'auto', minWidth: 280, maxWidth: 460 }}
              value={post.id}
              onChange={(e) => onSelectPost(e.target.value)}
            >
              {sortedPosts.map((item) => (
                <option key={item.id} value={item.id}>
                  #{item.postNumber} — {item.idea.slice(0, 65)}
                </option>
              ))}
            </select>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentIndex <= 0}
                onClick={() => onSelectPost(sortedPosts[currentIndex - 1].id)}
              >
                <ChevronLeft size={14} />
                Sebelumnya
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentIndex >= sortedPosts.length - 1}
                onClick={() => onSelectPost(sortedPosts[currentIndex + 1].id)}
              >
                Berikutnya
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onEditPost(post)}
          >
            <Edit3 size={15} />
            Edit Postingan
          </button>
        </div>
      </div>

      {/* Three-Column Specific Post View Layout (mirroring PDF Page 3) */}
      <div className="detail-grid">
        {/* Left Metadata Column */}
        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>Ringkasan Postingan #{post.postNumber}</h3>
              <p>Metadata &amp; daftar ceklis produksi</p>
            </div>
          </div>
          <div className="card-body">
            <div className="meta-kv-list">
              <div className="meta-kv-row">
                <span className="meta-kv-key">Date</span>
                <span className="meta-kv-val">{formatIndonesianDate(post.date)}</span>
              </div>
              <div className="meta-kv-row">
                <span className="meta-kv-key">Time</span>
                <span
                  className="meta-kv-val"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {post.time || '—'}
                </span>
              </div>
              <div className="meta-kv-row">
                <span className="meta-kv-key">{fieldLabels.status || 'Status'}</span>
                <span className={`badge ${getStatusTone(post.status)}`}>
                  {post.status || 'RENCANA'}
                </span>
              </div>
              <div className="meta-kv-row">
                <span className="meta-kv-key">Content Pillar</span>
                <span className="meta-kv-val">{post.contentPillar || '—'}</span>
              </div>
              <div className="meta-kv-row">
                <span className="meta-kv-key">Format</span>
                <span className="meta-kv-val">{post.format || '—'}</span>
              </div>
              <div className="meta-kv-row">
                <span className="meta-kv-key">Goal</span>
                <span className="meta-kv-val">{post.goal || '—'}</span>
              </div>
              <div className="meta-kv-row">
                <span className="meta-kv-key">Persetujuan</span>
                <span className={`badge ${getApprovalTone(post.approvalStatus)}`}>
                  {getApprovalLabel(post.approvalStatus)}
                </span>
              </div>
            </div>

            <div className="detail-section">
              <h4>Checklist Publikasi (1–7)</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {checkboxLabels.map((lbl, idx) => {
                  const checked = Boolean(post.checks[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      className="chip-row"
                      style={{
                        width: '100%',
                        justifyContent: 'space-between',
                        background: checked ? 'var(--brand-soft)' : '#faf8f4',
                        borderColor: checked
                          ? 'var(--brand-border)'
                          : 'var(--border-subtle)',
                      }}
                      onClick={() => onToggleCheck(post, idx)}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {idx + 1}. {lbl || `Cek ${idx + 1}`}
                      </span>
                      <span className={`check-btn ${checked ? 'checked' : ''}`}>
                        {checked && <Check size={13} strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </article>

        {/* Center Copy/Paste + Caption Column */}
        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>{fieldLabels.copyPaste || 'Copy/Paste'}</h3>
              <p>Gabungan otomatis Caption, CTA &amp; Hashtags siap unggah</p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!copyPaste}
              onClick={() =>
                onCopyText(copyPaste, `Teks Copy/Paste konten #${post.postNumber}`)
              }
            >
              <Copy size={14} />
              Salin Teks
            </button>
          </div>
          <div className="card-body">
            <div style={{ marginBottom: 14 }}>
              <span className="field-label">Idea / Judul Konten</span>
              <h4 style={{ margin: '4px 0 0', fontSize: 16 }}>{post.idea}</h4>
            </div>

            <div className="copypaste-box">
              {copyPaste || (
                <span style={{ color: 'var(--ink-muted)' }}>
                  Belum ada teks caption, CTA, atau hashtag yang diisi.
                </span>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 8,
                fontSize: 12,
                color: 'var(--ink-muted)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              <span>Total karakter: {copyPaste.length}</span>
              <span>Diperbarui: {formatDateTimeLabel(post.updatedAt)}</span>
            </div>

            <div className="detail-section">
              <h4>{fieldLabels.caption || 'Caption'}</h4>
              <div className="detail-text-box">{post.caption || '—'}</div>
            </div>
          </div>
        </article>

        {/* Right CTA, Hashtags, Notes, Custom Text 2 + Kepala Review */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <article className="surface-card">
            <div className="card-header">
              <div>
                <h3>Elemen Pelengkap</h3>
                <p>CTA, Hashtags &amp; catatan produksi</p>
              </div>
            </div>
            <div className="card-body" style={{ paddingTop: 4 }}>
              <div className="detail-section">
                <h4>{fieldLabels.cta || 'CTA'}</h4>
                <div className="detail-text-box">{post.cta || '—'}</div>
              </div>
              <div className="detail-section">
                <h4>{fieldLabels.hashtags || 'Hashtags'}</h4>
                <div
                  className="detail-text-box"
                  style={{ color: 'var(--brand)', fontWeight: 500 }}
                >
                  {post.hashtags || '—'}
                </div>
              </div>
              <div className="detail-section">
                <h4>{fieldLabels.notes || 'Notes'}</h4>
                <div className="detail-text-box">{post.notes || '—'}</div>
              </div>
              <div className="detail-section">
                <h4>{fieldLabels.customText2 || 'Custom Text 2'}</h4>
                <div className="detail-text-box">{post.customText2 || '—'}</div>
              </div>
            </div>
          </article>

          {/* Kepala Approval Card */}
          <article className="surface-card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={18} color="var(--brand)" />
                <div>
                  <h3>Review &amp; Persetujuan Kepala</h3>
                  <p>
                    {post.reviewedByName
                      ? `Terakhir direview oleh ${post.reviewedByName} · ${formatDateTimeLabel(
                          post.reviewedAt
                        )}`
                      : 'Belum direview oleh Kepala'}
                  </p>
                </div>
              </div>
            </div>
            <div className="card-body">
              {canApprove ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="field-group">
                    <label className="field-label" htmlFor="kepala-notes-detail">
                      Catatan / Arahan Kepala
                    </label>
                    <textarea
                      id="kepala-notes-detail"
                      className="textarea"
                      placeholder="Tuliskan arahan, persetujuan, atau poin revisi untuk Tim Media..."
                      value={kepalaNoteInput}
                      onChange={(e) => setKepalaNoteInput(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={submitting}
                      onClick={() => handleReviewSubmit('DISETUJUI', false)}
                    >
                      <CheckCircle2 size={15} />
                      Setujui Konten
                    </button>
                    <button
                      type="button"
                      className="btn btn-rose"
                      disabled={submitting}
                      onClick={() => handleReviewSubmit('PERLU_REVISI', true)}
                    >
                      <RotateCcw size={15} />
                      Minta Revisi (Status → REVISI)
                    </button>
                    {post.approvalStatus !== 'MENUNGGU' && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={submitting}
                        onClick={() => handleReviewSubmit('MENUNGGU', false)}
                      >
                        Reset Menunggu
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <span className={`badge ${getApprovalTone(post.approvalStatus)}`}>
                    {getApprovalLabel(post.approvalStatus)}
                  </span>
                  <div className="detail-text-box" style={{ marginTop: 10 }}>
                    {post.kepalaNotes ||
                      'Belum ada catatan dari Kepala untuk konten ini.'}
                  </div>
                </div>
              )}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
