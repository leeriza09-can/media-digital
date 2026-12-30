import React, { useEffect, useState } from 'react';
import {
  Plus,
  Save,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  CalendarSettings,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
} from '../types';

interface SettingsViewProps {
  workspace: Workspace;
  members: WorkspaceMember[];
  outgoingInvites: WorkspaceInvite[];
  isOwner: boolean;
  onSaveWorkspaceMeta: (meta: {
    name: string;
    institutionName: string;
    mainGoal: string;
    settings: CalendarSettings;
  }) => Promise<void>;
  onInviteMember: (email: string, role: WorkspaceRole) => Promise<void>;
  onRevokeInvite: (invite: WorkspaceInvite) => Promise<void>;
  onChangeMemberRole: (uid: string, role: WorkspaceRole) => Promise<void>;
  onRemoveMember: (uid: string) => Promise<void>;
}

interface ListEditorProps {
  stepLabel: string;
  title: string;
  items: string[];
  includeInCalendar?: boolean;
  onToggleInclude?: (val: boolean) => void;
  onChangeItems: (next: string[]) => void;
  disabled: boolean;
}

const SettingsListEditor: React.FC<ListEditorProps> = ({
  stepLabel,
  title,
  items,
  includeInCalendar,
  onToggleInclude,
  onChangeItems,
  disabled,
}) => {
  const [newItem, setNewItem] = useState('');

  const addItem = () => {
    const trimmed = newItem.trim();
    if (!trimmed || items.length >= 50 || items.includes(trimmed)) return;
    onChangeItems([...items, trimmed]);
    setNewItem('');
  };

  return (
    <article className="surface-card">
      <div className="card-header">
        <div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--rose-accent)',
              letterSpacing: '0.06em',
            }}
          >
            {stepLabel}
          </span>
          <h3>{title}</h3>
        </div>
        {typeof includeInCalendar === 'boolean' && onToggleInclude && (
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: disabled ? 'default' : 'pointer',
            }}
          >
            <input
              type="checkbox"
              disabled={disabled}
              checked={includeInCalendar}
              onChange={(e) => onToggleInclude(e.target.checked)}
            />
            Include in calendar text
          </label>
        )}
      </div>

      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="chip-list">
          {items.map((item, idx) => (
            <div key={`${item}-${idx}`} className="chip-row">
              <span className="chip-index">{idx + 1}.</span>
              <input
                type="text"
                className="input"
                style={{ padding: '4px 8px', fontSize: 13 }}
                disabled={disabled}
                maxLength={100}
                value={item}
                onChange={(e) => {
                  const copy = [...items];
                  copy[idx] = e.target.value;
                  onChangeItems(copy);
                }}
              />
              {!disabled && (
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-icon"
                  title="Hapus opsi"
                  onClick={() =>
                    onChangeItems(items.filter((_, i) => i !== idx))
                  }
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
        </div>

        {!disabled && (
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              className="input"
              maxLength={100}
              placeholder={`Tambah opsi ${title} (maks. 50)...`}
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addItem();
                }
              }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={addItem}
            >
              <Plus size={14} />
              Tambah
            </button>
          </div>
        )}
      </div>
    </article>
  );
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  workspace,
  members,
  outgoingInvites,
  isOwner,
  onSaveWorkspaceMeta,
  onInviteMember,
  onRevokeInvite,
  onChangeMemberRole,
  onRemoveMember,
}) => {
  const [name, setName] = useState(workspace.name);
  const [institutionName, setInstitutionName] = useState(
    workspace.institutionName
  );
  const [mainGoal, setMainGoal] = useState(workspace.mainGoal);
  const [settings, setSettings] = useState<CalendarSettings>(workspace.settings);
  const [saving, setSaving] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>('tim_media');
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    setName(workspace.name);
    setInstitutionName(workspace.institutionName);
    setMainGoal(workspace.mainGoal);
    setSettings(workspace.settings);
  }, [workspace]);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanedSettings: CalendarSettings = {
        ...settings,
        contentPillars: settings.contentPillars
          .map((s) => s.trim())
          .filter(Boolean),
        formats: settings.formats.map((s) => s.trim()).filter(Boolean),
        goals: settings.goals.map((s) => s.trim()).filter(Boolean),
        statuses: settings.statuses.map((s) => s.trim()).filter(Boolean),
        ideaCharLimit: Math.max(
          15,
          Math.min(200, Number(settings.ideaCharLimit) || 50)
        ),
      };
      await onSaveWorkspaceMeta({
        name: name.trim() || 'MEDIA DIGITAL',
        institutionName: institutionName.trim() || 'Tim Media Digital',
        mainGoal: mainGoal.trim(),
        settings: cleanedSettings,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) return;
    setInviting(true);
    try {
      await onInviteMember(email, inviteRole);
      setInviteEmail('');
    } finally {
      setInviting(false);
    }
  };

  const memberByUid = new Map(members.map((m) => [m.uid, m]));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Team & Role Collaboration Panel */}
      <article className="surface-card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Users size={18} color="var(--brand)" />
            <div>
              <h3>Anggota Tim Media &amp; Kepala</h3>
              <p>
                Undang akun Google anggota Tim Media atau Kepala agar dapat
                mengelola jadwal dan memberikan persetujuan laporan secara langsung
              </p>
            </div>
          </div>
          <span className="badge status-plan">
            {workspace.memberUids.length} Anggota Aktif
          </span>
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {isOwner ? (
            <form
              onSubmit={handleInviteSubmit}
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                background: '#faf8f4',
                padding: 14,
                borderRadius: 10,
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="field-group" style={{ flex: 2, minWidth: 220 }}>
                <label className="field-label" htmlFor="invite-email">
                  Email Google Anggota Baru
                </label>
                <input
                  id="invite-email"
                  type="email"
                  className="input"
                  required
                  placeholder="contoh: kepala@gmail.com atau timmedia@gmail.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              <div className="field-group" style={{ minWidth: 160 }}>
                <label className="field-label" htmlFor="invite-role">
                  Peran di Ruang Kerja
                </label>
                <select
                  id="invite-role"
                  className="select"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as WorkspaceRole)}
                >
                  <option value="tim_media">Tim Media (Editor Jadwal)</option>
                  <option value="kepala">Kepala (Reviewer &amp; Approval)</option>
                </select>
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={inviting}
              >
                <UserPlus size={15} />
                {inviting ? 'Mengirim...' : 'Undang Anggota'}
              </button>
            </form>
          ) : (
            <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: 13 }}>
              Hanya pemilik ruang kerja ({workspace.ownerName}) yang dapat
              mengundang anggota atau mengubah konfigurasi master template.
            </p>
          )}

          <div className="table-wrap" style={{ border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nama Anggota</th>
                  <th>Peran</th>
                  {isOwner && <th>Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {workspace.memberUids.map((uid) => {
                  const info = memberByUid.get(uid);
                  const isWsOwner = uid === workspace.ownerId;
                  const role: WorkspaceRole =
                    isWsOwner || workspace.kepalaUids.includes(uid)
                      ? 'kepala'
                      : 'tim_media';
                  return (
                    <tr key={uid}>
                      <td style={{ fontWeight: 600 }}>
                        {info?.displayName ||
                          (isWsOwner ? workspace.ownerName : 'Anggota Tim')}
                        {isWsOwner && (
                          <span
                            className="badge status-uploaded"
                            style={{ marginLeft: 8 }}
                          >
                            Pemilik
                          </span>
                        )}
                      </td>
                      <td>
                        {isOwner && !isWsOwner ? (
                          <select
                            className="select"
                            style={{ width: 'auto', padding: '4px 8px' }}
                            value={role}
                            onChange={(e) =>
                              onChangeMemberRole(
                                uid,
                                e.target.value as WorkspaceRole
                              )
                            }
                          >
                            <option value="tim_media">Tim Media</option>
                            <option value="kepala">Kepala</option>
                          </select>
                        ) : (
                          <span className="badge status-edit">
                            <Shield size={12} />
                            {role === 'kepala' ? 'Kepala & Admin' : 'Tim Media'}
                          </span>
                        )}
                      </td>
                      {isOwner && (
                        <td>
                          {!isWsOwner ? (
                            <button
                              type="button"
                              className="btn btn-danger-ghost btn-sm"
                              onClick={() => onRemoveMember(uid)}
                            >
                              <Trash2 size={14} />
                              Hapus
                            </button>
                          ) : (
                            <span style={{ color: 'var(--ink-muted)', fontSize: 12 }}>
                              —
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {outgoingInvites.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: 13 }}>
                Undangan Menunggu Konfirmasi ({outgoingInvites.length})
              </h4>
              <div className="stack-list">
                {outgoingInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="chip-row"
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span>
                      <strong>{inv.inviteeEmail}</strong> — peran{' '}
                      <em>{inv.role === 'kepala' ? 'Kepala' : 'Tim Media'}</em>
                    </span>
                    {isOwner && (
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => onRevokeInvite(inv)}
                      >
                        Batalkan
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </article>

      {/* Template Settings Form (PDF Page 2: STEP 1 – STEP 7) */}
      <form
        onSubmit={handleSaveAll}
        style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <article className="surface-card">
          <div className="card-header">
            <div>
              <h3>Identitas Ruang Kerja &amp; Main Goal</h3>
              <p>Tampil pada kop laporan cetak dan header jadwal konten</p>
            </div>
            {isOwner && (
              <button
                type="submit"
                className="btn btn-primary"
                id="btn-save-settings"
                disabled={saving}
              >
                <Save size={15} />
                {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
              </button>
            )}
          </div>
          <div className="card-body">
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="ws-name">
                  Nama Portal / Ruang Kerja
                </label>
                <input
                  id="ws-name"
                  type="text"
                  className="input"
                  disabled={!isOwner}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="ws-institution">
                  Nama Lembaga / Sekolah / Instansi
                </label>
                <input
                  id="ws-institution"
                  type="text"
                  className="input"
                  disabled={!isOwner}
                  maxLength={120}
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                />
              </div>
            </div>
            <div className="field-group" style={{ marginTop: 14 }}>
              <label className="field-label" htmlFor="ws-main-goal">
                Main Goal
              </label>
              <input
                id="ws-main-goal"
                type="text"
                className="input"
                disabled={!isOwner}
                maxLength={380}
                value={mainGoal}
                onChange={(e) => setMainGoal(e.target.value)}
              />
            </div>
          </div>
        </article>

        <div className="settings-columns">
          <SettingsListEditor
            stepLabel="STEP 1"
            title="Content Pillar"
            items={settings.contentPillars}
            includeInCalendar={settings.includePillarInCalendar}
            onToggleInclude={(val) =>
              setSettings({ ...settings, includePillarInCalendar: val })
            }
            onChangeItems={(next) =>
              setSettings({ ...settings, contentPillars: next })
            }
            disabled={!isOwner}
          />

          <SettingsListEditor
            stepLabel="STEP 2"
            title="Format"
            items={settings.formats}
            includeInCalendar={settings.includeFormatInCalendar}
            onToggleInclude={(val) =>
              setSettings({ ...settings, includeFormatInCalendar: val })
            }
            onChangeItems={(next) => setSettings({ ...settings, formats: next })}
            disabled={!isOwner}
          />

          <SettingsListEditor
            stepLabel="STEP 3"
            title="Goal (Custom Label 3)"
            items={settings.goals}
            includeInCalendar={settings.includeGoalInCalendar}
            onToggleInclude={(val) =>
              setSettings({ ...settings, includeGoalInCalendar: val })
            }
            onChangeItems={(next) => setSettings({ ...settings, goals: next })}
            disabled={!isOwner}
          />

          <SettingsListEditor
            stepLabel="STEP 4"
            title="Status"
            items={settings.statuses}
            onChangeItems={(next) => setSettings({ ...settings, statuses: next })}
            disabled={!isOwner}
          />
        </div>

        <div className="settings-columns">
          {/* STEP 5 */}
          <article className="surface-card">
            <div className="card-header">
              <div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: 'var(--rose-accent)',
                  }}
                >
                  STEP 5
                </span>
                <h3>Label Kolom Teks Kustom</h3>
              </div>
            </div>
            <div className="card-body">
              <div className="form-grid-2">
                {(
                  [
                    ['status', 'Status'],
                    ['caption', 'Caption'],
                    ['cta', 'CTA'],
                    ['hashtags', 'Hashtags'],
                    ['copyPaste', 'Copy/Paste'],
                    ['notes', 'Custom Text 1 (Notes)'],
                    ['customText2', 'Custom Text 2'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="field-group">
                    <label className="field-label">{label}</label>
                    <input
                      type="text"
                      className="input"
                      disabled={!isOwner}
                      maxLength={40}
                      value={settings.fieldLabels[key]}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          fieldLabels: {
                            ...settings.fieldLabels,
                            [key]: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* STEP 6 & STEP 7 */}
          <article className="surface-card">
            <div className="card-header">
              <div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: 'var(--rose-accent)',
                  }}
                >
                  STEP 6 &amp; STEP 7
                </span>
                <h3>Label 7 Kolom Ceklis &amp; Batas Teks Kalender</h3>
              </div>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <span className="field-label">
                  Label 7 Checkbox Columns (mis. IG, TikTok, FB, YT, WA, Web, Arsip)
                </span>
                <div className="form-grid-2" style={{ marginTop: 8 }}>
                  {settings.checkboxLabels.map((lbl, idx) => (
                    <div key={idx} className="field-group">
                      <label className="field-label">Checkbox {idx + 1}</label>
                      <input
                        type="text"
                        className="input"
                        disabled={!isOwner}
                        maxLength={24}
                        value={lbl}
                        onChange={(e) => {
                          const next = [...settings.checkboxLabels] as CalendarSettings['checkboxLabels'];
                          next[idx] = e.target.value;
                          setSettings({ ...settings, checkboxLabels: next });
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="idea-char-limit">
                  STEP 7 — Number of characters shown in the calendar for the IDEA text
                </label>
                <input
                  id="idea-char-limit"
                  type="number"
                  min={15}
                  max={200}
                  className="input"
                  style={{ maxWidth: 160 }}
                  disabled={!isOwner}
                  value={settings.ideaCharLimit}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      ideaCharLimit: Number(e.target.value) || 50,
                    })
                  }
                />
              </div>
            </div>
          </article>
        </div>
      </form>
    </div>
  );
};
