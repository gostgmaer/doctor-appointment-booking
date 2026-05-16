'use client';

import { useEffect, useState } from 'react';
import { getAppointments, updateAppointmentStatus } from '../../../lib/api';
import { useAuth } from '../../../contexts/AuthContext';
import { Appointment } from '../../../types';
import { useSocket } from '../../../hooks/useSocket';

export default function AppointmentsPage() {
  const { accessToken, user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const socket = useSocket(user?.userId);

  async function load() {
    if (!accessToken) return;
    setLoading(true);
    try {
      const result = await getAppointments(accessToken, { date, status, limit: 50 });
      setAppointments(result.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [accessToken, date, status]);

  useEffect(() => {
    if (!socket) return;

    socket.on('newAppointment', () => {
      void load();
    });

    socket.on('statusUpdate', () => {
      void load();
    });

    return () => {
      socket.off('newAppointment');
      socket.off('statusUpdate');
    };
  }, [socket, accessToken]);

  async function handleStatus(appointmentId: string, nextStatus: 'confirmed' | 'cancelled') {
    if (!accessToken) return;
    await updateAppointmentStatus(accessToken, appointmentId, nextStatus);
    await load();
  }

  return (
    <div className="dashboard-page stack">
      <section className="card">
        <div className="section-head">
          <div>
            <p className="eyebrow">Booking pipeline</p>
            <h2>Appointment list</h2>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Date</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
          <label className="field">
            <span>Status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
        </div>
      </section>

      <section className="card">
        {loading ? (
          <p className="muted">Loading appointments...</p>
        ) : appointments.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Schedule</th>
                  <th>Token</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appointment) => (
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
                    <td>
                      <div className="actions-inline">
                        <button type="button" className="button button--ghost" onClick={() => handleStatus(appointment._id, 'confirmed')}>
                          Confirm
                        </button>
                        <button type="button" className="button button--ghost" onClick={() => handleStatus(appointment._id, 'cancelled')}>
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">No appointments match the current filters.</div>
        )}
      </section>
    </div>
  );
}