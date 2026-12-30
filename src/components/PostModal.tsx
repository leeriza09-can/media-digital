import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ContentPost, Workspace } from '../types';
import { buildCopyPasteText } from '../utils';

export interface PostFormValues {
  postNumber: number;
  contentPillar: string;
  format: string;
  goal: string;
  idea: string;
  date: string;
  time: string;
  status: string;
  caption: string;
  cta: string;
  hashtags: string;
  notes: string;
  customText2: string;
  checks: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
}

interface PostModalProps {
  open: boolean;
  workspace: Workspace;
  editingPost: ContentPost | null;
  defaultDate?: string;
  nextPostNumber: number;
  onClose: () => void;
  onSubmit: (values: PostFormValues, editing: ContentPost | null) => Promise<void>;
}

export const PostModal: React.FC<PostModalProps> = ({
  open,
  workspace,
  editingPost,
  defaultDate,
  nextPostNumber,
  onClose,
  onSubmit,
}) => {
  const { settings } = workspace;
  const [saving, setSaving] = useState(false);

  const [values, setValues] = useState<PostFormValues>({
    postNumber: nextPostNumber,
    contentPillar: settings.contentPillars[0] || '',
    format: settings.formats[0] || '',
    goal: settings.goals[0] || '',
    idea: '',
    date: defaultDate || new Date().toISOString().slice(0, 10),
    time: '09:00',
    status: settings.statuses[4] || settings.statuses[0] || 'RENCANA',
    caption: '',
    cta: '',
    hashtags: '',
    notes: '',
    customText2: '',
    checks: [false, false, false, false, false, false, false],
  });

  useEffect(() => {
    if (!open) return;
    if (editingPost) {
      setValues({
        postNumber: editingPost.postNumber,
        contentPillar: editingPost.contentPillar,
        format: editingPost.format,
        goal: editingPost.goal,
        idea: editingPost.idea,
        date: editingPost.date,
        time: editingPost.time,
        status: editingPost.status,
        caption: editingPost.caption,
        cta: editingPost.cta,
        hashtags: editingPost.hashtags,
        notes: editingPost.notes,
        customText2: editingPost.customText2,
        checks: [...editingPost.checks] as PostFormValues['checks'],
      });
    } else {
      setValues({
        postNumber: nextPostNumber,
        contentPillar: settings.contentPillars[0] || '',
        format: settings.formats[0] || '',
        goal: settings.goals[0] || '',
        idea: '',
        date: defaultDate || new Date().toISOString().slice(0, 10),
        time: '09:00',
        status: settings.statuses.includes('RENCANA')
          ? 'RENCANA'
          : settings.statuses[0] || 'RENCANA',
        caption: '',
        cta: '',
        hashtags: '',
        notes: '',
        customText2: '',
        checks: [false, false, false, false, false, false, false],
      });
    }
  }, [open, editingPost, defaultDate, nextPostNumber, settings]);

  if (!open) return null;

  const previewCopyPaste = buildCopyPasteText(
    values.caption,
    values.cta,
    values.hashtags
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.idea.trim()) return;
    setSaving(true);
    try {
      await onSubmit(
        {
          ...values,
          idea: values.idea.trim(),
          caption: values.caption.trim(),
          cta: values.cta.trim(),
          hashtags: values.hashtags.trim(),
          notes: values.notes.trim(),
          customText2: values.customText2.trim(),
        },
        editingPost
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h3 id="post-modal-title">
            {editingPost
              ? `Edit Konten #${editingPost.postNumber}`
              : `Tambah Konten Baru (#${values.postNumber})`}
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Tutup"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="modal-body">
            <div className="form-grid-3">
              <div className="field-group">
                <label className="field-label" htmlFor="pm-number">
                  Nomor Post (#)
                </label>
                <input
                  id="pm-number"
                  type="number"
                  min={1}
                  max={9999}
                  className="input"
                  required
                  value={values.postNumber}
                  onChange={(e) =>
                    setValues({
                      ...values,
                      postNumber: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="pm-date">
                  Date
                </label>
                <input
                  id="pm-date"
                  type="date"
                  className="input"
                  value={values.date}
                  onChange={(e) => setValues({ ...values, date: e.target.value })}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="pm-time">
                  Time
                </label>
                <input
                  id="pm-time"
                  type="time"
                  className="input"
                  value={values.time}
                  onChange={(e) => setValues({ ...values, time: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="pm-pillar">
                  Content Pillar
                </label>
                <select
                  id="pm-pillar"
                  className="select"
                  value={values.contentPillar}
                  onChange={(e) =>
                    setValues({ ...values, contentPillar: e.target.value })
                  }
                >
                  {settings.contentPillars.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  {values.contentPillar &&
                    !settings.contentPillars.includes(values.contentPillar) && (
                      <option value={values.contentPillar}>
                        {values.contentPillar}
                      </option>
                    )}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="pm-format">
                  Format
                </label>
                <select
                  id="pm-format"
                  className="select"
                  value={values.format}
                  onChange={(e) =>
                    setValues({ ...values, format: e.target.value })
                  }
                >
                  {settings.formats.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                  {values.format && !settings.formats.includes(values.format) && (
                    <option value={values.format}>{values.format}</option>
                  )}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="pm-goal">
                  Goal
                </label>
                <select
                  id="pm-goal"
                  className="select"
                  value={values.goal}
                  onChange={(e) =>
                    setValues({ ...values, goal: e.target.value })
                  }
                >
                  {settings.goals.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                  {values.goal && !settings.goals.includes(values.goal) && (
                    <option value={values.goal}>{values.goal}</option>
                  )}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="pm-status">
                  {settings.fieldLabels.status || 'Status'}
                </label>
                <select
                  id="pm-status"
                  className="select"
                  value={values.status}
                  onChange={(e) =>
                    setValues({ ...values, status: e.target.value })
                  }
                >
                  {settings.statuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  {values.status && !settings.statuses.includes(values.status) && (
                    <option value={values.status}>{values.status}</option>
                  )}
                </select>
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="pm-idea">
                Idea / Judul Konten
              </label>
              <input
                id="pm-idea"
                type="text"
                className="input"
                required
                maxLength={480}
                placeholder="Tuliskan ide atau judul konten yang akan diproduksi..."
                value={values.idea}
                onChange={(e) => setValues({ ...values, idea: e.target.value })}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="pm-caption">
                {settings.fieldLabels.caption || 'Caption'}
              </label>
              <textarea
                id="pm-caption"
                className="textarea"
                maxLength={3900}
                placeholder="Tulis teks caption lengkap di sini..."
                value={values.caption}
                onChange={(e) =>
                  setValues({ ...values, caption: e.target.value })
                }
              />
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="pm-cta">
                  {settings.fieldLabels.cta || 'CTA'}
                </label>
                <input
                  id="pm-cta"
                  type="text"
                  className="input"
                  maxLength={580}
                  placeholder="Ajakan bertindak (Call to Action)..."
                  value={values.cta}
                  onChange={(e) => setValues({ ...values, cta: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="pm-hashtags">
                  {settings.fieldLabels.hashtags || 'Hashtags'}
                </label>
                <input
                  id="pm-hashtags"
                  type="text"
                  className="input"
                  maxLength={980}
                  placeholder="#MediaDigital #SPMB #OneDayOneStory"
                  value={values.hashtags}
                  onChange={(e) =>
                    setValues({ ...values, hashtags: e.target.value })
                  }
                />
              </div>
            </div>

            {previewCopyPaste && (
              <div className="field-group">
                <span className="field-label">
                  Pratinjau {settings.fieldLabels.copyPaste || 'Copy/Paste'}
                </span>
                <div
                  className="detail-text-box"
                  style={{ fontSize: 12.5, maxHeight: 110, overflowY: 'auto' }}
                >
                  {previewCopyPaste}
                </div>
              </div>
            )}

            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="pm-notes">
                  {settings.fieldLabels.notes || 'Notes'}
                </label>
                <textarea
                  id="pm-notes"
                  className="textarea"
                  style={{ minHeight: 72 }}
                  maxLength={1400}
                  placeholder="Catatan tim produksi / desain..."
                  value={values.notes}
                  onChange={(e) =>
                    setValues({ ...values, notes: e.target.value })
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="pm-custom2">
                  {settings.fieldLabels.customText2 || 'Custom Text 2'}
                </label>
                <textarea
                  id="pm-custom2"
                  className="textarea"
                  style={{ minHeight: 72 }}
                  maxLength={1400}
                  placeholder="Platform target, tautan unggahan, atau informasi tambahan..."
                  value={values.customText2}
                  onChange={(e) =>
                    setValues({ ...values, customText2: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Checklist Publikasi (1–7)</span>
              <div className="checks-grid">
                {settings.checkboxLabels.map((lbl, idx) => (
                  <label key={idx} className="check-pill">
                    <input
                      type="checkbox"
                      checked={values.checks[idx]}
                      onChange={(e) => {
                        const next = [...values.checks] as PostFormValues['checks'];
                        next[idx] = e.target.checked;
                        setValues({ ...values, checks: next });
                      }}
                    />
                    <span>{lbl || idx + 1}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              id="btn-submit-post-modal"
              disabled={saving}
            >
              {saving
                ? 'Menyimpan...'
                : editingPost
                  ? 'Simpan Perubahan'
                  : 'Simpan ke Jadwal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
