/**
 * ConfirmModal.jsx — Booking Confirmation Modal
 */

export default function ConfirmModal({ booking, onClose }) {
  if (!booking) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(26,26,46,0.55)',
        backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, padding: '24px',
      }}
    >
      <div
        className="fade-slide-up"
        onClick={e => e.stopPropagation()}
        style={{
          background: '#FFFFFF',
          border: '2.5px solid #1A1A2E',
          borderRadius: '16px',
          boxShadow: '8px 8px 0px #1A1A2E',
          padding: '40px 36px',
          maxWidth: '420px', width: '100%',
          textAlign: 'center', position: 'relative',
        }}
      >
        <div className="corner-tag">booking confirmed</div>

        {/* Checkmark SVG */}
        <div style={{ marginBottom: '20px' }}>
          <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
            <circle cx="36" cy="36" r="32" fill="#4ECDC4" stroke="#1A1A2E" strokeWidth="2.5" />
            <path d="M20 37 L31 48 L53 26" stroke="#1A1A2E" strokeWidth="4"
              strokeLinecap="round" strokeLinejoin="round" />
            <path d="M60 12 L62 8 L64 12 L68 14 L64 16 L62 20 L60 16 L56 14 Z"
              fill="#FFE66D" stroke="#1A1A2E" strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="12" cy="20" r="3" fill="#FF6B6B" stroke="#1A1A2E" strokeWidth="1.5" />
          </svg>
        </div>

        <h2 style={{
          fontFamily: 'Nunito, sans-serif', fontWeight: 900,
          fontSize: '26px', color: '#1A1A2E',
          marginBottom: '8px', lineHeight: 1.1,
        }}>
          Seat booked! 🎉
        </h2>
        <p style={{
          fontFamily: 'Nunito, sans-serif', fontSize: '15px',
          color: 'rgba(26,26,46,0.6)', marginBottom: '28px', lineHeight: 1.6,
        }}>
          Your spot is confirmed and saved. See you there!
        </p>

        {/* Details card */}
        <div style={{
          background: '#FDFAF4', border: '2px solid #1A1A2E',
          borderRadius: '10px', padding: '16px 20px',
          marginBottom: '28px', textAlign: 'left',
          display: 'flex', flexDirection: 'column', gap: '10px',
        }}>
          <Row label="Event"      value={booking.eventName} />
          <Row label="Seat"       value={`Row ${booking.seatRow}, Seat ${booking.seatNumber}`} />
          <Row label="Booking ID" value={`#${booking.bookingId}`} mono />
          <Row label="Name"       value={booking.userName} />
        </div>

        <button
          id="modal-done-btn"
          className="btn-sticker btn-teal"
          onClick={onClose}
          style={{ width: '100%', justifyContent: 'center', fontSize: '16px', padding: '12px 18px' }}
        >
          ✓ Done
        </button>

        <p style={{
          marginTop: '14px',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '11px', color: 'rgba(26,26,46,0.35)',
        }}>
          click anywhere outside to close
        </p>
      </div>
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
      <span style={{
        fontFamily: 'Nunito, sans-serif', fontWeight: 700,
        fontSize: '13px', color: 'rgba(26,26,46,0.6)', flexShrink: 0,
      }}>
        {label}
      </span>
      <span style={{
        fontFamily: mono ? 'JetBrains Mono, monospace' : 'Nunito, sans-serif',
        fontWeight: 700, fontSize: mono ? '13px' : '14px',
        color: '#1A1A2E', textAlign: 'right',
      }}>
        {value}
      </span>
    </div>
  );
}
