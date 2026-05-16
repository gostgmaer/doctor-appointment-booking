'use client';

import { useEffect, useMemo, useState } from 'react';
import { bookAppointment, getAvailableSlots, getPublicDoctorProfile } from '../lib/api';
import { AvailableSlotsResponse, DoctorProfile, QueueStatus } from '../types';
import { useSocket } from '../hooks/useSocket';

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

export function BookingPageClient({ doctorId }: { doctorId: string }) {
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [slots, setSlots] = useState<AvailableSlotsResponse | null>(null);
  const [queue, setQueue] = useState<QueueStatus | null>(null);
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [selectedSlot, setSelectedSlot] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ token: number; date: string; time: string } | null>(null);

  const socket = useSocket(doctorId);

  useEffect(() => {
    void getPublicDoctorProfile(doctorId)
      .then(setProfile)
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Failed to load doctor profile'));
  }, [doctorId]);

  useEffect(() => {
    setSelectedSlot('');
    setError(null);
    void getAvailableSlots(doctorId, selectedDate)
      .then((res) => {
        setSlots(res);
        setQueue(res.queueStatus);
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Failed to load slots'));
  }, [doctorId, selectedDate]);

  useEffect(() => {
    if (!socket) return;
    
    const queueEvent = `publicQueueUpdate_${doctorId}`;
    const slotEvent = `publicSlotUpdate_${doctorId}`;

    socket.on(queueEvent, (update) => {
      if (update.date === selectedDate) {
        setQueue((prev) => prev ? { ...prev, currentlyServingToken: update.currentlyServingToken } : null);
      }
    });

    socket.on(slotEvent, (update: { date: string; slotTime: string }) => {
      if (update.date === selectedDate) {
        setSlots((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            availableSlots: prev.availableSlots.filter((s) => s !== update.slotTime),
            remainingSlots: Math.max(0, prev.remainingSlots - 1),
          };
        });
      }
    });

    return () => {
      socket.off(queueEvent);
      socket.off(slotEvent);
    };
  }, [socket, doctorId, selectedDate]);

  const slotLabel = useMemo(() => {
    if (!slots) return 'Checking live availability';
    if (!slots.availableSlots.length) return 'No open slots for this date';
    return `${slots.availableSlots.length} live slots available`;
  }, [slots]);

  async function handleBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!/^\d{10,15}$/.test(patientPhone.replace(/\+/g, ''))) {
      setError('Please enter a valid phone number (10-15 digits)');
      return;
    }

    if (patientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patientEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const result = await bookAppointment(doctorId, {
        patientName,
        patientPhone,
        patientEmail: patientEmail || undefined,
        date: selectedDate,
        slotTime: selectedSlot,
        reason: reason || undefined,
      });

      setSuccess({
        token: result.appointment.tokenNumber,
        date: result.appointment.appointmentDate,
        time: result.appointment.appointmentStartTime,
      });
      setPatientName('');
      setPatientPhone('');
      setPatientEmail('');
      setReason('');
      setSelectedSlot('');
      const refreshed = await getAvailableSlots(doctorId, selectedDate);
      setSlots(refreshed);
      setQueue(refreshed.queueStatus);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not complete booking');
    } finally {
      setBusy(false);
    }
  }

  if (success) {
    return (
      <div className="centered-shell">
        <div className="card card--glass" style={{ textAlign: 'center', padding: '3rem' }}>
          <div className="notice notice--success" style={{ display: 'inline-block', marginBottom: '2rem', padding: '1rem 2rem', borderRadius: '999px' }}>
            🎉 Booking Confirmed
          </div>
          <h1 style={{ marginBottom: '1rem' }}>Token #{success.token}</h1>
          <p className="hero-copy" style={{ marginBottom: '2rem' }}>
            Your appointment for <strong>{success.date}</strong> at <strong>{success.time}</strong> has been secured. 
            Please arrive 10 minutes before your slot.
          </p>
          <button type="button" className="button" onClick={() => setSuccess(null)}>
            Book another appointment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-page">
      <section className="booking-hero card card--gradient">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
          <div style={{ flex: 1 }}>
            <p className="eyebrow">Online Appointment Booking</p>
            <h1>{profile?.fullName ?? 'Doctor Booking'}</h1>
            <p className="hero-copy">
              {profile?.specialization ?? 'Clinic appointment system'} at {profile?.clinicName ?? 'your clinic'}.
              Book in under ten seconds with live slot validation.
            </p>
          </div>
          {queue && selectedDate === getToday() && (
            <div className="card" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', minWidth: '180px' }}>
              <p className="eyebrow" style={{ color: 'white' }}>Live Status</p>
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>Now Serving</span>
                <strong style={{ display: 'block', fontSize: '2.5rem' }}>#{queue.currentlyServingToken}</strong>
                <span style={{ fontSize: '0.7rem', opacity: 0.7 }}>Last Token: #{queue.lastTokenNumber}</span>
              </div>
            </div>
          )}
        </div>
        <div className="hero-kpis">
          <div>
            <span>Location</span>
            <strong>{profile?.city ?? 'Loading'}</strong>
          </div>
          <div>
            <span>Consultation</span>
            <strong>
              {profile?.consultationFee ? `₹${profile.consultationFee.toFixed(0)}` : 'Contact clinic'}
            </strong>
          </div>
        </div>
      </section>

      <div className="booking-grid">
        <section className="card">
          <div className="section-head">
            <div>
              <p className="eyebrow">Step 1</p>
              <h2>Choose your day</h2>
            </div>
            <p className="muted">{slotLabel}</p>
          </div>

          <label className="field">
            <span>Date</span>
            <input type="date" value={selectedDate} min={getToday()} onChange={(event) => setSelectedDate(event.target.value)} />
          </label>

          <div className="slot-grid">
            {slots?.availableSlots.map((slot) => (
              <button
                key={slot}
                type="button"
                className={selectedSlot === slot ? 'slot-chip slot-chip--active' : 'slot-chip'}
                onClick={() => setSelectedSlot(slot)}>
                {slot}
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <p className="eyebrow">Step 2</p>
              <h2>Confirm your booking</h2>
            </div>
          </div>

          <form className="form-stack" onSubmit={handleBooking}>
            <label className="field">
              <span>Patient name</span>
              <input value={patientName} onChange={(event) => setPatientName(event.target.value)} required />
            </label>
            <label className="field">
              <span>Phone number</span>
              <input value={patientPhone} onChange={(event) => setPatientPhone(event.target.value)} required />
            </label>
            <label className="field">
              <span>Email</span>
              <input type="email" value={patientEmail} onChange={(event) => setPatientEmail(event.target.value)} />
            </label>
            <label className="field">
              <span>Reason for visit</span>
              <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} />
            </label>

            {error ? <p className="notice notice--error">{error}</p> : null}

            <button type="submit" className="button" disabled={busy || !selectedSlot}>
              {busy ? 'Booking appointment...' : 'Book appointment'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}