/**
 * SeatMap.jsx — Interactive Seat Selection for a Single Event
 *
 * Features:
 *   - Fetches seat availability on mount and after each booking.
 *   - Clicking an available seat selects it (turns teal immediately).
 *   - A "Book This Seat" panel appears when a seat is selected.
 *   - Booking is confirmed via POST /api/book-seat (JWT-protected).
 *   - Success shows a ConfirmModal popup.
 *   - userId comes from AuthContext JWT — no hardcoded values.
 */

import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate }      from 'react-router-dom';
import { useAuth }                            from '../context/AuthContext';
import ConfirmModal                           from './ConfirmModal';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

function groupByRow(seats) {
  return seats.reduce((acc, seat) => {
    if (!acc[seat.seat_row]) acc[seat.seat_row] = [];
    acc[seat.seat_row].push(seat);
    return acc;
  }, {});
}

/* ── Seat Button ─────────────────────────────────────────────── */
function SeatButton({ seat, isSelected, onSelect, isBooking }) {
  const isAvailable = seat.status === 'Available';

  let cls = 'seat';
  if (isSelected)            cls += ' selected';
  else if (seat.status === 'Booked') cls += ' booked';
  else if (seat.status === 'Locked') cls += ' locked';
  else                               cls += ' available';

  return (
    <button
      id={`seat-${seat.seat_id}`}
      className={cls}
      onClick={() => isAvailable && !isBooking && onSelect(seat)}
      disabled={!isAvailable || isBooking}
      title={`Row ${seat.seat_row}, Seat ${seat.seat_number} — ${seat.status}`}
      aria-label={`Seat ${seat.seat_row}${seat.seat_number}, ${isSelected ? 'selected' : seat.status}`}
      aria-pressed={isSelected}
    >
      {seat.seat_number}
    </button>
  );
}

function Stage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '32px' }}>
      <div className="stage-banner">⬛ STAGE / SCREEN ⬛</div>
    </div>
  );
}

function SeatLegend() {
  const items = [
    { label: 'Available', bg: '#FFFFFF' },
    { label: 'Selected',  bg: '#4ECDC4' },
    { label: 'Booked',    bg: '#1A1A2E' },
    { label: 'Locked',    bg: '#FFE66D' },
  ];
  return (
    <div className="legend" aria-label="Seat status legend">
      {items.map(({ label, bg }) => (
        <div key={label} className="legend-item">
          <div className="legend-dot" style={{ background: bg }} />
          {label}
        </div>
      ))}
    </div>
  );
}

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M10 3L5 8l5 5" stroke="#1A1A2E" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── SeatMap Main ────────────────────────────────────────────── */
export default function SeatMap() {
  const { eventId }       = useParams();
  const navigate          = useNavigate();
  const { user, token }   = useAuth();

  if (!token) { navigate('/login', { replace: true }); return null; }

  const [seats,        setSeats]        = useState([]);
  const [eventInfo,    setEventInfo]    = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState(null);
  const [isBooking,    setIsBooking]    = useState(false);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [errorMsg,     setErrorMsg]     = useState('');
  const [confirmData,  setConfirmData]  = useState(null);

  /* ── Fetch seats ─────────────────────────────────────────── */
  const fetchSeats = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const res = await fetch(`${API_BASE}/api/seats/${eventId}`);
      if (res.status === 404) { setError('❌ No seats found for this event.'); return; }
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setSeats(await res.json());
    } catch (err) {
      setError(`❌ Couldn't load seats. Is the backend running? (${err.message})`);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  /* ── Fetch event info ────────────────────────────────────── */
  useEffect(() => {
    fetch(`${API_BASE}/api/events`)
      .then(r => r.json())
      .then(data => setEventInfo(data.find(e => String(e.event_id) === String(eventId)) || null))
      .catch(() => {});
  }, [eventId]);

  useEffect(() => { fetchSeats(); }, [fetchSeats]);

  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(''), 5000);
    return () => clearTimeout(t);
  }, [errorMsg]);

  /* ── Select seat (immediate teal feedback) ───────────────── */
  function handleSelectSeat(seat) {
    setErrorMsg('');
    setSelectedSeat(prev => prev?.seat_id === seat.seat_id ? null : seat);
  }

  /* ── Book the selected seat ──────────────────────────────── */
  async function handleBookSeat() {
    if (!selectedSeat || isBooking) return;
    setIsBooking(true); setErrorMsg('');

    try {
      const res = await fetch(`${API_BASE}/api/book-seat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ eventId: parseInt(eventId, 10), seatId: selectedSeat.seat_id }),
      });
      const data = await res.json();

      if (res.status === 201) {
        setConfirmData({
          bookingId:  data.bookingId,
          seatRow:    selectedSeat.seat_row,
          seatNumber: selectedSeat.seat_number,
          eventName:  eventInfo?.title || `Event #${eventId}`,
          userName:   user?.name || 'You',
        });
        setSelectedSeat(null);
      } else if (res.status === 409) {
        setErrorMsg(data.error || '❌ Seat already taken. Choose another.');
        setSelectedSeat(null);
      } else {
        setErrorMsg(data.error || '❌ Booking failed. Please try again.');
      }
    } catch (err) {
      setErrorMsg(`❌ Network error: ${err.message}`);
    } finally {
      setIsBooking(false);
      await fetchSeats();
    }
  }

  const rowsMap     = groupByRow(seats);
  const rowKeys     = Object.keys(rowsMap).sort();
  const totalSeats  = seats.length;
  const bookedSeats = seats.filter(s => s.status !== 'Available').length;

  return (
    <>
      {confirmData && <ConfirmModal booking={confirmData} onClose={() => setConfirmData(null)} />}

      <div className="section" style={{ paddingTop: '32px' }}>
        <div className="container">

          <Link to="/" className="btn-sticker btn-outline" id="back-to-events-btn"
            style={{ display: 'inline-flex', marginBottom: '28px' }}>
            <BackIcon /> Back to events
          </Link>

          {/* Event header */}
          {eventInfo && (
            <div style={{ marginBottom: '32px' }}>
              <h1 className="section-heading" style={{ fontSize: 'clamp(24px, 4vw, 36px)', marginBottom: '8px' }}>
                {eventInfo.title}
              </h1>
              <p className="body-text mono" style={{ fontSize: '13px' }}>
                📍 {eventInfo.venue_name} — {eventInfo.venue_location} &nbsp;|&nbsp;
                🗓 {new Date(eventInfo.event_date).toLocaleString('en-IN')}
              </p>
            </div>
          )}

          {/* Stats bar */}
          {!loading && seats.length > 0 && (
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '24px', alignItems: 'center' }}>
              <span className="doodle-pill" style={{ borderColor: 'var(--teal)', color: 'var(--ink)', cursor: 'default', pointerEvents: 'none' }}>
                {totalSeats - bookedSeats} available
              </span>
              <span className="doodle-pill" style={{ cursor: 'default', pointerEvents: 'none' }}>
                {bookedSeats} booked
              </span>
              <span className="tag-text" style={{ color: 'var(--muted)', marginLeft: 'auto' }}>
                {selectedSeat
                  ? `✓ Row ${selectedSeat.seat_row}, Seat ${selectedSeat.seat_number} selected`
                  : 'Click a seat to select it'}
              </span>
            </div>
          )}

          {/* Error banner */}
          {errorMsg && (
            <div className="error-card fade-slide-up" role="alert"
              style={{ marginBottom: '24px', maxWidth: '520px', margin: '0 auto 24px' }}>
              {errorMsg}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '60px 0' }}>
              <div className="doodle-spinner" />
              <p className="mono" style={{ color: 'var(--muted)' }}>⚙️ Loading seat map…</p>
            </div>
          )}

          {/* Fetch error */}
          {!loading && error && (
            <div className="error-card fade-slide-up" role="alert" style={{ maxWidth: '480px', margin: '0 auto' }}>
              <p>{error}</p>
              <button className="btn-sticker btn-coral" style={{ marginTop: '12px' }} onClick={fetchSeats}>
                Try Again
              </button>
            </div>
          )}

          {/* Seat map + booking panel */}
          {!loading && !error && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>

              <div className="doodle-card" style={{ maxWidth: '700px', width: '100%', transform: 'none', paddingBottom: '36px', textAlign: 'center' }}>
                <Stage />
                <div className="seat-grid" role="group" aria-label="Seat map">
                  {rowKeys.map(row => (
                    <div key={row} className="seat-row">
                      <span className="seat-row-label" aria-hidden="true">{row}</span>
                      {rowsMap[row].map(seat => (
                        <SeatButton
                          key={seat.seat_id}
                          seat={seat}
                          isSelected={selectedSeat?.seat_id === seat.seat_id}
                          onSelect={handleSelectSeat}
                          isBooking={isBooking}
                        />
                      ))}
                    </div>
                  ))}
                </div>
                <SeatLegend />

                {isBooking && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', alignItems: 'center', marginTop: '20px' }}>
                    <div className="doodle-spinner" style={{ width: '22px', height: '22px', borderWidth: '2px' }} />
                    <span className="mono" style={{ color: 'var(--muted)', fontSize: '12px' }}>⚙️ Processing…</span>
                  </div>
                )}
              </div>

              {/* Book panel — slides in when a seat is selected */}
              {selectedSeat && !isBooking && (
                <div className="fade-slide-up" style={{
                  background: '#FFFFFF',
                  border: '2.5px solid #1A1A2E',
                  borderRadius: '14px',
                  boxShadow: '5px 5px 0px #4ECDC4',
                  padding: '24px 28px',
                  maxWidth: '700px', width: '100%',
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap', gap: '16px',
                }}>
                  <div>
                    <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '18px', color: '#1A1A2E', marginBottom: '4px' }}>
                      Row {selectedSeat.seat_row}, Seat {selectedSeat.seat_number}
                    </p>
                    <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '12px', color: 'rgba(26,26,46,0.55)' }}>
                      {eventInfo?.title} — booking as <strong>{user?.name}</strong>
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button id="deselect-seat-btn" className="btn-sticker btn-outline" onClick={() => setSelectedSeat(null)}>
                      ✕ Cancel
                    </button>
                    <button id="book-seat-btn" className="btn-sticker btn-teal" onClick={handleBookSeat} style={{ fontWeight: 800 }}>
                      🎟 Book This Seat
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </>
  );
}
