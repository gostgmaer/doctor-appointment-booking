'use client';

import { useEffect, useState } from 'react';
import { getPatients } from '../../../lib/api';
import { useAuth } from '../../../contexts/AuthContext';
import { Patient } from '../../../types';

export default function PatientsPage() {
  const { accessToken } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!accessToken) return;
    void getPatients(accessToken, search).then((result) => setPatients(result.data));
  }, [accessToken, search]);

  return (
    <div className="dashboard-page stack">
      <section className="card">
        <div className="section-head">
          <div>
            <p className="eyebrow">Clinic records</p>
            <h2>Patient list</h2>
          </div>
          <label className="field" style={{ maxWidth: 320 }}>
            <span>Search</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or phone" />
          </label>
        </div>

        {patients.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Visits</th>
                  <th>Last appointment</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((patient) => (
                  <tr key={patient._id}>
                    <td>
                      <strong>{patient.name}</strong>
                      {patient.email ? <div className="muted">{patient.email}</div> : null}
                    </td>
                    <td>{patient.phone}</td>
                    <td>{patient.appointmentsCount}</td>
                    <td>{patient.lastAppointmentAt ? new Date(patient.lastAppointmentAt).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">Patients will appear here after the first successful booking.</div>
        )}
      </section>
    </div>
  );
}