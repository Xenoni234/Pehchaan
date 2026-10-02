'use client';

export function RatingText({ avg, count }) {
  if (!count) return <span className="badge badge-blue">New</span>;
  return (
    <span>
      ⭐ {Number(avg).toFixed(1)} <span className="muted">({count})</span>
    </span>
  );
}

export default function StarRating({ value, onChange }) {
  return (
    <div className="stars" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={`star-btn ${n <= value ? 'on' : ''}`}
          onClick={() => onChange(n)}
        >
          ★
        </button>
      ))}
    </div>
  );
}
