import './StatusBadge.css';

function StatusBadge({ status }) {
  const normalized = (status || '').trim().toLowerCase();
  let label, className;

  if (normalized === 'approve' || normalized === 'approved') {
    label = 'Approved';
    className = 'status-badge approved';
  } else if (normalized === 'reject') {
    label = 'Rejected';
    className = 'status-badge rejected';
  } else {
    label = 'Pending';
    className = 'status-badge pending';
  }

  return <span className={className}>{label}</span>;
}

export default StatusBadge;
