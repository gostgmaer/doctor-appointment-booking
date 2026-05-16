'use client';

import { useEffect, useState } from 'react';
import { callNextPatient, getAppointments, getDashboardSummary, getMyDoctorProfile, updateMyDoctorProfile, getAvailableSlots } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { Appointment, AppointmentSummary, DoctorProfile, QueueStatus } from '../../types';
import { StatCard } from '../../components/StatCard';
import { useSocket } from '../../hooks/useSocket';

const defaultProfile: DoctorProfile = {
  doctorId: '',
  fullName: '',
  specialization: '',
  clinicName: '',
  clinicAddress: '',
  city: '',
  phone: '',
  timezone: 'Asia/Kolkata',
  bookingEnabled: true,
};

export default function DashboardOverviewPage() {
  const { accessToken, user } = useAuth();
  const [profile, setProfile] = useState<DoctorProfile>(defaultProfile);
  const [summary, setSummary] = useState<AppointmentSummary | null>(null);
  const [upcoming, setUpcoming] = useState<Appointment[]>([]);
  const [queue, setQueue] = useState<QueueStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const socket = useSocket(user?.userId);

  const refreshData = () => {
    if (!accessToken) return;
    void getDashboardSummary(accessToken).then(setSummary);
    void getAppointments(accessToken, { limit: 5 }).then((result) => setUpcoming(result.data));
  };

  useEffect(() => {
    if (!accessToken) return;
    const today = new Date().toISOString().slice(0, 10);
    void Promise.all([
      getMyDoctorProfile(accessToken).then(setProfile),
      getDashboardSummary(accessToken).then(setSummary),
      getAppointments(accessToken, { limit: 5 }).then((result) => setUpcoming(result.data)),
      getMyDoctorProfile(accessToken).then(p => getAvailableSlots(p.doctorId, today).then(res => setQueue(res.queueStatus)))
    ]);
  }, [accessToken]);

  useEffect(() => {
    if (!socket) return;

    socket.on('newAppointment', (appointment) => {
      refreshData();
      setMessage(`New appointment booked by ${appointment.patientName}`);
      setTimeout(() => setMessage(null), 5000);
    });

    socket.on('queueUpdate', (update) => {
      setQueue((prev) => prev ? { ...prev, currentlyServingToken: update.currentlyServingToken } : null);
    });

    socket.on('statusUpdate', () => {
      refreshData();
    });

    return () => {
      socket.off('newAppointment');
      socket.off('queueUpdate');
      socket.off('statusUpdate');
    };
  }, [socket, accessToken]);

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;
    setBusy(true);
    setMessage(null);
    try {
      const updated = await updateMyDoctorProfile(accessToken, profile);
      setProfile(updated);
      setMessage('Clinic profile saved. Your booking link is live.');
    } finally {
      setBusy(false);
    }
  }

  async function handleNextPatient() {
    if (!accessToken) return;
    const today = new Date().toISOString().slice(0, 10);
    try {
      const status = await callNextPatient(accessToken, today);
      setQueue(status);
    } catch (error) {
      console.error('Failed to call next patient', error);
    }
  }

  return (
    <div className="dashboard-page stack">
      <section className="card card--gradient">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p className="eyebrow">Clinic command center</p>
            <h1>{profile.fullName || 'Set up your clinic dashboard'}</h1>
            <p className="hero-copy">
              Manage your clinic identity, publish your booking link, and stay ahead of today&apos;s queue.
            </p>
          </div>
          <div className="card" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white' }}>
            <p className="eyebrow" style={{ color: 'white' }}>Live Queue</p>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>Now Serving</span>
              <strong style={{ display: 'block', fontSize: '2.5rem' }}>#{queue?.currentlyServingToken ?? 0}</strong>
              <button type="button" className="button button--warm" style={{ marginTop: '0.5rem', width: '100%' }} onClick={handleNextPatient}>
                Call Next
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard label="Today" value={summary?.todayAppointments ?? 0} description="Active visits scheduled for today" />
        <StatCard label="Pending" value={summary?.pending ?? 0} description="Appointments waiting for review" />
        <StatCard label="Confirmed" value={summary?.confirmed ?? 0} description="Confirmed visits across future dates" />
        <StatCard label="Cancelled" value={summary?.cancelled ?? 0} description="Cancelled bookings kept for audit" />
      </section>

      <section className="dashboard-grid">
        <article className="card">
          <div className="section-head">
            <div>
              <p className="eyebrow">Clinic details</p>
              <h2>Doctor profile</h2>
            </div>
            <div className="actions-inline">
              {profile.bookingLink ? (
                <>
                  <button
                    type="button"
                    className="button button--ghost"
                    onClick={() => {
                      void navigator.clipboard.writeText(profile.bookingLink!);
                      setMessage('Booking link copied to clipboard!');
                      setTimeout(() => setMessage(null), 3000);
                    }}>
                    Copy Link
                  </button>
                  <a href={profile.bookingLink} target="_blank" rel="noreferrer" className="button button--ghost">
                    View Page
                  </a>
                </>
              ) : null}
            </div>
          </div>

          <form className="form-grid" onSubmit={handleSaveProfile}>
            <label className="field">
              <span>Full name</span>
              <input value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} required />
            </label>
            <label className="field">
              <span>Specialization</span>
              <input
                value={profile.specialization}
                onChange={(event) => setProfile({ ...profile, specialization: event.target.value })}
                required
              />
            </label>
            <label className="field">
              <span>Clinic name</span>
              <input value={profile.clinicName} onChange={(event) => setProfile({ ...profile, clinicName: event.target.value })} required />
            </label>
            <label className="field">
              <span>Phone</span>
              <input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} required />
            </label>
            <label className="field">
              <span>City</span>
              <input value={profile.city} onChange={(event) => setProfile({ ...profile, city: event.target.value })} required />
            </label>
            <label className="field">
              <span>Consultation fee</span>
              <input
                type="number"
                value={profile.consultationFee ?? 0}
                onChange={(event) => setProfile({ ...profile, consultationFee: Number(event.target.value) })}
              />
            </label>
            <label className="field" style={{ gridColumn: '1 / -1' }}>
              <span>Clinic address</span>
              <input
                value={profile.clinicAddress}
                onChange={(event) => setProfile({ ...profile, clinicAddress: event.target.value })}
                required
              />
            </label>
            <label className="field" style={{ gridColumn: '1 / -1' }}>
              <span>About</span>
              <textarea value={profile.about ?? ''} onChange={(event) => setProfile({ ...profile, about: event.target.value })} rows={4} />
            </label>

            {message ? <p className="notice notice--success" style={{ gridColumn: '1 / -1' }}>{message}</p> : null}

            <div className="actions-inline" style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="button" disabled={busy}>
                {busy ? 'Saving...' : 'Save clinic profile'}
              </button>
            </div>
          </form>
        </article>

        <article className="card">
          <div className="section-head">
            <div>
              <p className="eyebrow">Immediate queue</p>
              <h2>Upcoming appointments</h2>
            </div>
          </div>

          {upcoming.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Date</th>
                    <th>Token</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {upcoming.map((appointment) => (
                    <tr key={appointment._id}>
                      <td>
                        <strong>{appointment.patientName}</strong>
                        <div className="muted">{appointment.patientPhone}</div>
                      </td>
                      <td>
                        {appointment.appointmentDate}
                        <div className="muted">{appointment.appointmentStartTime}</div>
                      </td>
                      <td>#{appointment.tokenNumber}</td>
                      <td>
                        <span className={appointment.status === 'confirmed' ? 'pill' : appointment.status === 'pending' ? 'pill pill--warning' : 'pill pill--muted'}>
                          {appointment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No appointments yet. Publish your booking link after setting your schedule.</div>
          )}
        </article>
      </section>
    </div>
  );
}