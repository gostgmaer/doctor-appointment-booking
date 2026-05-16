import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="hero card card--gradient">
        <div>
          <p className="eyebrow">EasyDev Health Product</p>
          <h1>Doctor booking built for solo clinics, not enterprise bloat.</h1>
          <p className="hero-copy">
            Publish your clinic link, accept appointments instantly, manage your queue, and upload
            prescriptions from one focused dashboard.
          </p>
        </div>
        <div className="hero-actions">
          <Link href="/login" className="button">
            Sign in to dashboard
          </Link>
          <Link href="/register" className="button button--warm">
            Create doctor account
          </Link>
          <Link href="/book/demo-doctor" className="button button--ghost">
            Preview booking page
          </Link>
        </div>
      </section>

      <section className="stats-grid">
        <article className="stat-card">
          <span className="stat-card__label">Public booking</span>
          <strong className="stat-card__value">/book/{'{doctorId}'}</strong>
          <p className="stat-card__description">Shareable, mobile-first booking page for each doctor.</p>
        </article>
        <article className="stat-card">
          <span className="stat-card__label">Queue tokens</span>
          <strong className="stat-card__value">Per-day sequence</strong>
          <p className="stat-card__description">Each booking gets a unique token number for clinic flow.</p>
        </article>
        <article className="stat-card">
          <span className="stat-card__label">Tenant model</span>
          <strong className="stat-card__value">Doctor = tenant</strong>
          <p className="stat-card__description">Every clinic record is isolated by doctorId from EasyDev Auth.</p>
        </article>
        <article className="stat-card">
          <span className="stat-card__label">Prescriptions</span>
          <strong className="stat-card__value">File URL only</strong>
          <p className="stat-card__description">Uploads stream to the shared file service and store metadata only.</p>
        </article>
      </section>
    </main>
  );
}