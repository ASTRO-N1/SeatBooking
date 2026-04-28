/**
 * Home.jsx — Event Listing Page
 *
 * Fetches all events from GET /api/events and renders them
 * as doodle-styled cards with venue info and a "Book Seats" CTA.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

/* ── Ticket SVG illustration on each card ────────────────── */
function MiniTicketIcon({ color = '#4ECDC4' }) {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="3" y="11" width="34" height="18" rx="4"
        fill={color} stroke="#1A1A2E" strokeWidth="2" strokeLinejoin="round" />
      <line x1="14" y1="11" x2="14" y2="29"
        stroke="#1A1A2E" strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="27" cy="20" r="4" fill="#FFE66D" stroke="#1A1A2E" strokeWidth="1.5" />
    </svg>
  );
}

/* ── Calendar Icon ───────────────────────────────────────── */
function CalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1" y="2" width="12" height="11" rx="2"
        stroke="#1A1A2E" strokeWidth="1.5" />
      <line x1="1" y1="5" x2="13" y2="5" stroke="#1A1A2E" strokeWidth="1.5" />
      <line x1="4" y1="1" x2="4" y2="4" stroke="#1A1A2E" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="10" y1="1" x2="10" y2="4" stroke="#1A1A2E" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/* ── Single Event Card ───────────────────────────────────── */
function EventCard({ event, index }) {
  const colors = ['#4ECDC4', '#FF6B6B', '#FFE66D', '#95E1D3'];
  const color  = colors[index % colors.length];

  const rotations = ['rotate(-0.8deg)', 'rotate(0.6deg)', 'rotate(-0.4deg)', 'rotate(0.9deg)'];
  const rotation  = rotations[index % rotations.length];

  const dateStr = new Date(event.event_date).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div
      className="doodle-card"
      style={{ transform: rotation, paddingBottom: '52px' }}
    >
      {/* Card icon */}
      <div style={{ marginBottom: '16px' }}>
        <MiniTicketIcon color={color} />
      </div>

      {/* Title */}
      <h2 className="card-heading" style={{ marginBottom: '10px' }}>
        {event.title}
      </h2>

      {/* Venue & date */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '20px' }}>
        <p className="body-text" style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          📍 {event.venue_name} — {event.venue_location}
        </p>
        <p className="body-text" style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <CalIcon /> {dateStr}
        </p>
        <p className="body-text" style={{ fontSize: '13px' }}>
          🪑 {event.total_capacity} seats total
        </p>
      </div>

      {/* CTA */}
      <Link
        to={`/book/${event.event_id}`}
        id={`book-event-${event.event_id}-btn`}
        className="btn-sticker btn-dark"
        style={{ width: '100%', justifyContent: 'center' }}
      >
        🎟 Book Seats
      </Link>

      {/* Corner tag */}
      <div className="corner-tag">event #{event.event_id}</div>
    </div>
  );
}

/* ── Hero Section ────────────────────────────────────────── */
function Hero() {
  return (
    <div style={{ textAlign: 'center', marginBottom: '56px' }}>
      {/* Big doodle heading */}
      <h1 className="section-heading" style={{ marginBottom: '16px' }}>
        Pick your seat.{' '}
        <span style={{ color: '#4ECDC4' }}>Own your spot.</span>
      </h1>
      <p className="body-text" style={{ maxWidth: '480px', margin: '0 auto', fontSize: '16px' }}>
        Browse upcoming events, choose exactly where you want to sit,
        and book in seconds — no queues, no fuss.
      </p>
    </div>
  );
}

/* ── Home Component ──────────────────────────────────────── */
export default function Home() {
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    async function fetchEvents() {
      try {
        const res = await fetch(`${API_BASE}/api/events`);
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        const data = await res.json();
        setEvents(data);
      } catch (err) {
        setError(`❌ Couldn't load events. Is the backend running? (${err.message})`);
      } finally {
        setLoading(false);
      }
    }
    fetchEvents();
  }, []);

  return (
    <div className="section">
      <div className="container">
        <Hero />

        {/* Loading */}
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '60px 0' }}>
            <div className="doodle-spinner" aria-label="Loading events…" />
            <p className="mono" style={{ color: 'var(--muted)' }}>⚙️ Loading events…</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="error-card fade-slide-up" role="alert" style={{ maxWidth: '480px', margin: '0 auto' }}>
            {error}
          </div>
        )}

        {/* Event grid */}
        {!loading && !error && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '28px',
          }}>
            {events.map((event, i) => (
              <EventCard key={event.event_id} event={event} index={i} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && events.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <p className="body-text">No events found. Check back soon!</p>
          </div>
        )}
      </div>
    </div>
  );
}
