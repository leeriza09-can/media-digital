import React, { useMemo } from 'react';
import { Calendar as CalendarIcon, Plus } from 'lucide-react';
import type { ContentPost, ImportantDate, Workspace } from '../types';
import { getOffsetDate } from '../defaults';
import {
  formatDayShort,
  formatIndonesianDate,
  getStatusTone,
  truncateText,
} from '../utils';

interface Calendar12WeeksViewProps {
  workspace: Workspace;
  posts: ContentPost[];
  importantDates: ImportantDate[];
  onUpdateCalendarControls: (patch: {
    calendarStartDate?: string;
    highlightDate?: string;
    addExtraLineSpace?: boolean;
  }) => Promise<void>;
  onOpenPostDetail: (postId: string) => void;
  onAddPostForDate: (isoDate: string) => void;
}

export const Calendar12WeeksView: React.FC<Calendar12WeeksViewProps> = ({
  workspace,
  posts,
  importantDates,
  onUpdateCalendarControls,
  onOpenPostDetail,
  onAddPostForDate,
}) => {
  const { settings } = workspace;

  const postsByDate = useMemo(() => {
    const map = new Map<string, ContentPost[]>();
    for (const p of posts) {
      if (!p.date) continue;
      const list = map.get(p.date) || [];
      list.push(p);
      map.set(p.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    }
    return map;
  }, [posts]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, ImportantDate[]>();
    for (const ev of importantDates) {
      if (!ev.date) continue;
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [importantDates]);

  const weeks = useMemo(() => {
    const start = settings.calendarStartDate || new Date().toISOString().slice(0, 10);
    return Array.from({ length: 12 }, (_, weekIdx) => {
      const days = Array.from({ length: 7 }, (_, dayIdx) => {
        return getOffsetDate(start, weekIdx * 7 + dayIdx);
      });
      return {
        weekNumber: weekIdx + 1,
        startLabel: formatIndonesianDate(days[0]),
        endLabel: formatIndonesianDate(days[6]),
        days,
      };
    });
  }, [settings.calendarStartDate]);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="surface-card">
        <div className="card-header">
          <div>
            <h3>Kalender Visual 12 Minggu</h3>
            <p>
              Menampilkan jadwal konten (batas {settings.ideaCharLimit} karakter ide) &amp;
              tanggal penting secara otomatis
            </p>
          </div>
          <span className="badge status-plan">
            <CalendarIcon size={13} />
            Week 1 – Week 12
          </span>
        </div>

        <div className="card-body">
          <div className="calendar-controls">
            <div className="field-group" style={{ minWidth: 190 }}>
              <label className="field-label" htmlFor="cal-start-date">
                Set Calendar Start Date
              </label>
              <input
                id="cal-start-date"
                type="date"
                className="input"
                value={settings.calendarStartDate}
                onChange={(e) => {
                  if (e.target.value) {
                    void onUpdateCalendarControls({
                      calendarStartDate: e.target.value,
                    });
                  }
                }}
              />
            </div>

            <div className="field-group" style={{ minWidth: 190 }}>
              <label className="field-label" htmlFor="cal-highlight-date">
                Highlight Date
              </label>
              <input
                id="cal-highlight-date"
                type="date"
                className="input"
                value={settings.highlightDate}
                onChange={(e) =>
                  void onUpdateCalendarControls({
                    highlightDate: e.target.value,
                  })
                }
              />
            </div>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 600,
                fontSize: 13,
                paddingBottom: 9,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                id="cal-extra-space"
                checked={settings.addExtraLineSpace}
                onChange={(e) =>
                  void onUpdateCalendarControls({
                    addExtraLineSpace: e.target.checked,
                  })
                }
              />
              Add extra space between lines
            </label>
          </div>
        </div>
      </div>

      <div>
        {weeks.map((week) => (
          <div key={week.weekNumber} className="calendar-week-block">
            <div className="calendar-week-header">
              <span>Week {week.weekNumber}</span>
              <span style={{ fontWeight: 500, fontSize: 12 }}>
                {week.startLabel} — {week.endLabel}
              </span>
            </div>
            <div className="calendar-scroll">
              <div className="calendar-days-row">
                {week.days.map((isoDate) => {
                  const dayPosts = postsByDate.get(isoDate) || [];
                  const dayEvents = eventsByDate.get(isoDate) || [];
                  const isHighlighted =
                    Boolean(settings.highlightDate) &&
                    settings.highlightDate === isoDate;

                  return (
                    <div
                      key={isoDate}
                      className={`calendar-day-cell ${
                        isHighlighted ? 'highlighted' : ''
                      } ${settings.addExtraLineSpace ? 'extra-space' : ''}`}
                    >
                      <div className="calendar-day-top">
                        <span className="calendar-day-label">
                          {formatDayShort(isoDate)}, {isoDate.slice(8, 10)}/
                          {isoDate.slice(5, 7)}
                        </span>
                        <button
                          type="button"
                          className="cal-add-btn"
                          title={`Tambah konten pada ${formatIndonesianDate(isoDate)}`}
                          onClick={() => onAddPostForDate(isoDate)}
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      {dayEvents.map((ev) => (
                        <div key={ev.id} className="cal-event-chip">
                          {ev.time ? `${ev.time} · ` : ''}
                          {ev.event}
                        </div>
                      ))}

                      {dayPosts.map((post) => {
                        const tagParts: string[] = [];
                        if (settings.includePillarInCalendar && post.contentPillar) {
                          tagParts.push(post.contentPillar);
                        }
                        if (settings.includeFormatInCalendar && post.format) {
                          tagParts.push(post.format);
                        }
                        if (settings.includeGoalInCalendar && post.goal) {
                          tagParts.push(post.goal);
                        }

                        return (
                          <button
                            key={post.id}
                            type="button"
                            className="cal-post-chip"
                            onClick={() => onOpenPostDetail(post.id)}
                          >
                            <div className="cal-post-meta">
                              <span>
                                #{post.postNumber}
                                {post.time ? ` · ${post.time}` : ''}
                              </span>
                              <span
                                className={`badge ${getStatusTone(post.status)}`}
                                style={{ padding: '1px 6px', fontSize: 10 }}
                              >
                                {post.status}
                              </span>
                            </div>
                            {tagParts.length > 0 && (
                              <div className="cal-post-tags">
                                {tagParts.join(' · ')}
                              </div>
                            )}
                            <div className="cal-post-idea">
                              {truncateText(post.idea, settings.ideaCharLimit)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
