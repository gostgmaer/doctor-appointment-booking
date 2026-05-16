'use client';

import { useEffect, useMemo, useState } from 'react';
import { getSchedule, updateSchedule } from '../../../lib/api';
import { useAuth } from '../../../contexts/AuthContext';
import { Schedule } from '../../../types';

const dayLabels = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function buildFallbackSchedule(): Schedule {
  return {
    doctorId: '',
    timezone: 'Asia/Kolkata',
    slotDurationMinutes: 30,
    bufferMinutes: 0,
    advanceBookingDays: 30,
    blockedDates: [],
    weeklyAvailability: dayLabels.map((_, dayOfWeek) => ({
      dayOfWeek,
      isActive: dayOfWeek !== 0,
      windows: [{ startTime: '09:00', endTime: '17:00' }],
    })),
  };
}

export default function SchedulePage() {
  const { accessToken } = useAuth();
  const [schedule, setSchedule] = useState<Schedule>(buildFallbackSchedule());
  const [blockedDatesText, setBlockedDatesText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    void getSchedule(accessToken).then((data) => {
      const nextSchedule = {
        ...buildFallbackSchedule(),
        ...data,
        weeklyAvailability: data.weeklyAvailability.length ? data.weeklyAvailability : buildFallbackSchedule().weeklyAvailability,
      };
      setSchedule(nextSchedule);
      setBlockedDatesText(nextSchedule.blockedDates.join(', '));
    });
  }, [accessToken]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;
    setBusy(true);
    setMessage(null);
    try {
      const normalized = await updateSchedule(accessToken, {
        ...schedule,
        blockedDates: blockedDatesText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      });
      setSchedule({
        ...schedule,
        ...normalized,
      });
      setBlockedDatesText(normalized.blockedDates.join(', '));
      setMessage('Schedule saved. Public booking will reflect these slots immediately.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dashboard-page stack">
      <section className="card">
        <div className="section-head">
          <div>
            <p className="eyebrow">Availability control</p>
            <h2>Schedule settings</h2>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSave}>
          <div className="form-grid">
            <label className="field">
              <span>Timezone</span>
              <input value={schedule.timezone} onChange={(event) => setSchedule({ ...schedule, timezone: event.target.value })} />
            </label>
            <label className="field">
              <span>Slot duration (minutes)</span>
              <input
                type="number"
                value={schedule.slotDurationMinutes}
                onChange={(event) => setSchedule({ ...schedule, slotDurationMinutes: Number(event.target.value) })}
              />
            </label>
            <label className="field">
              <span>Buffer (minutes)</span>
              <input
                type="number"
                value={schedule.bufferMinutes}
                onChange={(event) => setSchedule({ ...schedule, bufferMinutes: Number(event.target.value) })}
              />
            </label>
            <label className="field">
              <span>Advance booking days</span>
              <input
                type="number"
                value={schedule.advanceBookingDays}
                onChange={(event) => setSchedule({ ...schedule, advanceBookingDays: Number(event.target.value) })}
              />
            </label>
          </div>

          <div className="stack">
            {schedule.weeklyAvailability.map((entry, index) => (
              <div key={entry.dayOfWeek} className="card" style={{ padding: '1rem' }}>
                <div className="section-head">
                  <strong>{dayLabels[entry.dayOfWeek]}</strong>
                  <label className="actions-inline" style={{ alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={entry.isActive}
                      onChange={(event) => {
                        const next = [...schedule.weeklyAvailability];
                        next[index] = { ...entry, isActive: event.target.checked };
                        setSchedule({ ...schedule, weeklyAvailability: next });
                      }}
                    />
                    <span>Open for appointments</span>
                  </label>
                </div>

                <div className="form-grid">
                  <label className="field">
                    <span>Start time</span>
                    <input
                      type="time"
                      value={entry.windows[0]?.startTime ?? '09:00'}
                      onChange={(event) => {
                        const next = [...schedule.weeklyAvailability];
                        next[index] = {
                          ...entry,
                          windows: [{ startTime: event.target.value, endTime: entry.windows[0]?.endTime ?? '17:00' }],
                        };
                        setSchedule({ ...schedule, weeklyAvailability: next });
                      }}
                    />
                  </label>
                  <label className="field">
                    <span>End time</span>
                    <input
                      type="time"
                      value={entry.windows[0]?.endTime ?? '17:00'}
                      onChange={(event) => {
                        const next = [...schedule.weeklyAvailability];
                        next[index] = {
                          ...entry,
                          windows: [{ startTime: entry.windows[0]?.startTime ?? '09:00', endTime: event.target.value }],
                        };
                        setSchedule({ ...schedule, weeklyAvailability: next });
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <label className="field">
            <span>Blocked dates (comma separated YYYY-MM-DD)</span>
            <textarea value={blockedDatesText} onChange={(event) => setBlockedDatesText(event.target.value)} rows={3} />
          </label>

          {message ? <p className="notice notice--success">{message}</p> : null}

          <button type="submit" className="button" disabled={busy}>
            {busy ? 'Saving...' : 'Save schedule'}
          </button>
        </form>
      </section>
    </div>
  );
}