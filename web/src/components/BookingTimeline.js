const STEPS = [
  { status: 'REQUESTED', label: 'Requested' },
  { status: 'ACCEPTED', label: 'Accepted' },
  { status: 'IN_PROGRESS', label: 'In progress' },
  { status: 'COMPLETED', label: 'Completed' },
];

export const STATUS_BADGE = {
  REQUESTED: 'badge-amber',
  ACCEPTED: 'badge-blue',
  IN_PROGRESS: 'badge-blue',
  COMPLETED: 'badge-green',
  DECLINED: 'badge-red',
  CANCELLED: 'badge-gray',
};

export function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_BADGE[status] || 'badge-gray'}`}>{status.replace('_', ' ')}</span>;
}

export default function BookingTimeline({ status }) {
  const index = STEPS.findIndex((s) => s.status === status);
  return (
    <div className="timeline" aria-label={`Booking status: ${status}`}>
      {STEPS.map((step, i) => (
        <div key={step.status} className={`timeline-step ${i <= index ? 'done' : ''}`}>{step.label}</div>
      ))}
    </div>
  );
}
