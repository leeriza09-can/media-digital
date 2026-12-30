import React, { useState } from 'react';
import { CalendarHeart, Edit3, Plus, Trash2, X } from 'lucide-react';
import type { ImportantDate } from '../types';
import { formatIndonesianDate } from '../utils';

interface ImportantDatesViewProps {
  importantDates: ImportantDate[];
  onSaveDate: (
    data: { date: string; time: string; event: string },
    editing?: ImportantDate | null
  ) => Promise<void>;
  onDeleteDate: (item: ImportantDate) => Promise<void>;
}

export const ImportantDatesView: React.FC<ImportantDatesViewProps> = ({
  importantDates,
  onSaveDate,
  onDeleteDate,
}) => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('08:00');
  const [event, setEvent] = useState('');
  const [editing, setEditing] = useState<ImportantDate | null>(null);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const startEdit = (item: ImportantDate) => {
    setEditing(item);
    setDate(item.date);
    setTime(item.time);
    setEvent(item.event);
  };

  const resetForm = () => {
    setEditing(null);
    setDate(new Date().toISOString().slice(0, 10));
    setTime('08:00');
    setEvent('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !event.trim()) return;
    setSaving(true);
    try {
      await onSaveDate({ date, time, event: event.trim() }, editing);
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const getRelativeTag = (isoDate: string) => {
    if (!isoDate) return null;
    if (isoDate === today) {
      return <span className="badge status-uploaded">Hari Ini</span>;
    }
    if (isoDate < today) {
      return <span className="badge status-plan">Selesai</span>;
    }
    const diffDays = Math.ceil(
      (new Date(isoDate).getTime() - new Date(today).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    return (
      <span className="badge approval-waiting">{diffDays} hari lagi</span>
    );
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <article className="surface-card">
        <div className="card-header">
          <div>
            <h3>
              {editing
                ? `Ubah Tanggal Penting #${editing.itemNumber}`
                : 'Tambah Tanggal Penting (Other Important Dates)'}
            </h3>
            <p>
              Setiap tanggal penting otomatis muncul pada Kalender 12 Minggu &amp;
              Laporan Kepala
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
          <form onSubmit={handleSubmit}>
            <div className="form-grid-3">
              <div className="field-group">
                <label className="field-label" htmlFor="imp-date-input">
                  Date
                </label>
                <input
                  id="imp-date-input"
                  type="date"
                  className="input"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="imp-time-input">
                  Time
                </label>
                <input
                  id="imp-time-input"
                  type="time"
                  className="input"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="imp-event-input">
                  Event / Nama Kegiatan
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="imp-event-input"
                    type="text"
                    className="input"
                    required
                    maxLength={280}
                    placeholder="Contoh: Pembukaan SPMB Gelombang 1"
                    value={event}
                    onChange={(e) => setEvent(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving}
                  >
                    <Plus size={15} />
                    {editing ? 'Simpan' : 'Tambah'}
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
            <h3>Daftar Other Important Dates</h3>
            <p>{importantDates.length} agenda penting tersimpan</p>
          </div>
          <span className="badge status-plan">
            <CalendarHeart size={13} />
            Sinkron Kalender
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Time</th>
                <th>Event</th>
                <th>Keterangan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {importantDates.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <h4>Belum Ada Tanggal Penting</h4>
                      <p>
                        Catat agenda hari besar, rapat, jadwal SPMB, atau acara
                        lembaga di formulir atas.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                importantDates.map((item) => (
                  <tr key={item.id}>
                    <td className="col-num">#{item.itemNumber}</td>
                    <td className="cell-nowrap">
                      {formatIndonesianDate(item.date)}
                    </td>
                    <td
                      className="cell-nowrap"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {item.time || '—'}
                    </td>
                    <td style={{ fontWeight: 600 }}>{item.event}</td>
                    <td className="cell-nowrap">{getRelativeTag(item.date)}</td>
                    <td className="cell-nowrap">
                      <div style={{ display: 'flex', gap: 4 }}>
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
                          onClick={() => onDeleteDate(item)}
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
