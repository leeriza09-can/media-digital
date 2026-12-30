import React, { useMemo, useState } from 'react';
import {
  ArrowRightCircle,
  Check,
  Edit3,
  ExternalLink,
  Lightbulb,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { BrainDumpIdea, Workspace } from '../types';
import { isSafeHttpUrl } from '../utils';

interface BrainDumpViewProps {
  workspace: Workspace;
  ideas: BrainDumpIdea[];
  onSaveIdea: (
    data: {
      contentPillar: string;
      format: string;
      goal: string;
      idea: string;
      linksToInspo: string;
      used: boolean;
    },
    editing?: BrainDumpIdea | null
  ) => Promise<void>;
  onToggleUsed: (item: BrainDumpIdea) => Promise<void>;
  onDeleteIdea: (item: BrainDumpIdea) => Promise<void>;
  onPromoteToSchedule: (item: BrainDumpIdea) => Promise<void>;
}

export const BrainDumpView: React.FC<BrainDumpViewProps> = ({
  workspace,
  ideas,
  onSaveIdea,
  onToggleUsed,
  onDeleteIdea,
  onPromoteToSchedule,
}) => {
  const { contentPillars, formats, goals } = workspace.settings;

  const [contentPillar, setContentPillar] = useState(contentPillars[0] || '');
  const [format, setFormat] = useState(formats[0] || '');
  const [goal, setGoal] = useState(goals[0] || '');
  const [ideaText, setIdeaText] = useState('');
  const [linksToInspo, setLinksToInspo] = useState('');
  const [editing, setEditing] = useState<BrainDumpIdea | null>(null);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [usedFilter, setUsedFilter] = useState<'ALL' | 'UNUSED' | 'USED'>('ALL');
  const [pillarFilter, setPillarFilter] = useState('ALL');

  const filteredIdeas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ideas.filter((item) => {
      if (usedFilter === 'UNUSED' && item.used) return false;
      if (usedFilter === 'USED' && !item.used) return false;
      if (pillarFilter !== 'ALL' && item.contentPillar !== pillarFilter)
        return false;
      if (!q) return true;
      return (
        item.idea.toLowerCase().includes(q) ||
        item.contentPillar.toLowerCase().includes(q) ||
        item.goal.toLowerCase().includes(q) ||
        item.linksToInspo.toLowerCase().includes(q)
      );
    });
  }, [ideas, search, usedFilter, pillarFilter]);

  const startEdit = (item: BrainDumpIdea) => {
    setEditing(item);
    setContentPillar(item.contentPillar);
    setFormat(item.format);
    setGoal(item.goal);
    setIdeaText(item.idea);
    setLinksToInspo(item.linksToInspo);
  };

  const resetForm = () => {
    setEditing(null);
    setContentPillar(contentPillars[0] || '');
    setFormat(formats[0] || '');
    setGoal(goals[0] || '');
    setIdeaText('');
    setLinksToInspo('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaText.trim()) return;
    setSaving(true);
    try {
      await onSaveIdea(
        {
          contentPillar,
          format,
          goal,
          idea: ideaText.trim(),
          linksToInspo: linksToInspo.trim(),
          used: editing ? editing.used : false,
        },
        editing
      );
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <article className="surface-card">
        <div className="card-header">
          <div>
            <h3>
              {editing
                ? `Ubah Ide #${editing.ideaNumber}`
                : 'Tambah ke Idea Brain Dump'}
            </h3>
            <p>
              Kumpulkan semua ide konten, tautan referensi/inspirasi, lalu
              pindahkan ke Jadwal Konten dalam 1 klik
            </p>
          </div>
          {editing && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={resetForm}
            >
              <X size={14} />
              Batal Ubah
            </button>
          )}
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid-3">
              <div className="field-group">
                <label className="field-label" htmlFor="bd-pillar">
                  Content Pillar
                </label>
                <select
                  id="bd-pillar"
                  className="select"
                  value={contentPillar}
                  onChange={(e) => setContentPillar(e.target.value)}
                >
                  {contentPillars.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="bd-format">
                  Format
                </label>
                <select
                  id="bd-format"
                  className="select"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                >
                  {formats.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="bd-goal">
                  Goal
                </label>
                <select
                  id="bd-goal"
                  className="select"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                >
                  {goals.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="bd-idea">
                  Idea
                </label>
                <input
                  id="bd-idea"
                  type="text"
                  className="input"
                  required
                  maxLength={480}
                  placeholder="Tuliskan konsep atau judul ide konten..."
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="bd-inspo">
                  Links to Inspo (opsional)
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="bd-inspo"
                    type="text"
                    className="input"
                    maxLength={900}
                    placeholder="https://instagram.com/... atau referensi lain"
                    value={linksToInspo}
                    onChange={(e) => setLinksToInspo(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving}
                  >
                    <Plus size={15} />
                    {editing ? 'Simpan' : 'Simpan Ide'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </article>

      <article className="surface-card">
        <div className="card-header">
          <div>
            <h3>Daftar Idea Brain Dump</h3>
            <p>
              {ideas.filter((i) => !i.used).length} ide siap dipakai ·{' '}
              {ideas.filter((i) => i.used).length} sudah digunakan
            </p>
          </div>
          <span className="badge status-plan">
            <Lightbulb size={13} />
            {ideas.length} Ide
          </span>
        </div>

        <div
          style={{
            padding: '12px 20px',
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
                  placeholder="Cari ide atau referensi..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="select filter-select"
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
                value={usedFilter}
                onChange={(e) =>
                  setUsedFilter(e.target.value as 'ALL' | 'UNUSED' | 'USED')
                }
              >
                <option value="ALL">Semua Status</option>
                <option value="UNUSED">Belum Dipakai</option>
                <option value="USED">Sudah Dipakai (Used)</option>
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
                <th>Links to Inspo</th>
                <th className="check-cell">Used</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredIdeas.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="empty-state">
                      <h4>Belum Ada Ide Konten</h4>
                      <p>
                        Mulai catat inspirasi konten Anda di kolom Idea Brain
                        Dump di atas.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredIdeas.map((item) => (
                  <tr
                    key={item.id}
                    style={{ opacity: item.used ? 0.68 : 1 }}
                  >
                    <td className="col-num">#{item.ideaNumber}</td>
                    <td className="cell-nowrap">{item.contentPillar || '—'}</td>
                    <td className="cell-nowrap">{item.format || '—'}</td>
                    <td className="cell-nowrap">{item.goal || '—'}</td>
                    <td
                      style={{
                        fontWeight: 600,
                        textDecoration: item.used ? 'line-through' : 'none',
                      }}
                    >
                      {item.idea}
                    </td>
                    <td>
                      {item.linksToInspo ? (
                        isSafeHttpUrl(item.linksToInspo) ? (
                          <a
                            href={item.linksToInspo}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontWeight: 600,
                            }}
                          >
                            Buka Tautan
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span>{item.linksToInspo}</span>
                        )
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="check-cell">
                      <button
                        type="button"
                        className={`check-btn ${item.used ? 'checked' : ''}`}
                        aria-label={`Tandai ide #${item.ideaNumber} sudah dipakai`}
                        aria-pressed={item.used}
                        onClick={() => onToggleUsed(item)}
                      >
                        {item.used && <Check size={13} strokeWidth={3} />}
                      </button>
                    </td>
                    <td className="cell-nowrap">
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {!item.used && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            title="Buat jadwal konten baru dari ide ini"
                            onClick={() => onPromoteToSchedule(item)}
                          >
                            <ArrowRightCircle size={13} />
                            Jadwalkan
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Ubah"
                          onClick={() => startEdit(item)}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-icon"
                          title="Hapus"
                          onClick={() => onDeleteIdea(item)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
};
