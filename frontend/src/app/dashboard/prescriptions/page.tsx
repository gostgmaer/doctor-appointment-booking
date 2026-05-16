'use client';

import { useEffect, useState } from 'react';
import { getPrescriptions, uploadPrescription } from '../../../lib/api';
import { useAuth } from '../../../contexts/AuthContext';
import { Prescription } from '../../../types';

export default function PrescriptionsPage() {
  const { accessToken } = useAuth();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    if (!accessToken) return;
    const items = await getPrescriptions(accessToken);
    setPrescriptions(items);
  }

  useEffect(() => {
    void load();
  }, [accessToken]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken || !file) return;
    setBusy(true);
    setMessage(null);
    try {
      await uploadPrescription(accessToken, file, { title, notes });
      setTitle('');
      setNotes('');
      setFile(null);
      setMessage('Prescription uploaded successfully.');
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dashboard-page stack">
      <section className="card">
        <div className="section-head">
          <div>
            <p className="eyebrow">Clinical follow-up</p>
            <h2>Upload prescription</h2>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span>Title</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} required />
          </label>
          <label className="field">
            <span>Notes</span>
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
          </label>
          <label className="field">
            <span>Prescription file</span>
            <input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required />
          </label>

          {message ? <p className="notice notice--success">{message}</p> : null}

          <button type="submit" className="button" disabled={busy || !file}>
            {busy ? 'Uploading...' : 'Upload prescription'}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="section-head">
          <div>
            <p className="eyebrow">Recent files</p>
            <h2>Prescription history</h2>
          </div>
        </div>

        {prescriptions.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>File</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {prescriptions.map((prescription) => (
                  <tr key={prescription._id}>
                    <td>
                      <strong>{prescription.title}</strong>
                      {prescription.notes ? <div className="muted">{prescription.notes}</div> : null}
                    </td>
                    <td>
                      <a href={prescription.fileUrl} target="_blank" rel="noreferrer" className="button button--ghost">
                        Open file
                      </a>
                    </td>
                    <td>{new Date(prescription.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">Uploaded prescriptions will appear here.</div>
        )}
      </section>
    </div>
  );
}