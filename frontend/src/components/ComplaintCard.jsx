import { Link } from 'react-router-dom';
import { FiMapPin, FiClock, FiUser, FiTrash2, FiEye, FiAlertCircle } from 'react-icons/fi';

const PRIORITY_COLORS = {
  Low: 'badge-low', Medium: 'badge-medium', High: 'badge-high', Critical: 'badge-critical',
};
const STATUS_COLORS = {
  Pending: 'badge-pending', 'In Progress': 'badge-progress', Resolved: 'badge-resolved', Rejected: 'badge-rejected',
};

const ComplaintCard = ({ complaint, onDelete }) => {
  const { _id, title, name, location, category, status, aiPriority, createdAt } = complaint;

  return (
    <div className="glass animate-in" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f1f5f9', flex: 1, lineHeight: 1.4 }}>{title}</h3>
        <span className={`badge ${STATUS_COLORS[status] || 'badge-pending'}`}>{status}</span>
      </div>

      {/* Meta */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.8rem', color: '#94a3b8' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><FiUser size={12} /> {name}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><FiMapPin size={12} /> {location}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><FiClock size={12} /> {new Date(createdAt).toLocaleDateString()}</span>
      </div>

      {/* Category + AI Priority */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: '0.75rem', background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
          {category}
        </span>
        {aiPriority && (
          <span className={`badge ${PRIORITY_COLORS[aiPriority] || 'badge-medium'}`} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <FiAlertCircle size={10} /> {aiPriority}
          </span>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <Link to={`/complaint/${_id}`} className="btn btn-secondary btn-sm" style={{ flex: 1, textDecoration: 'none' }}>
          <FiEye size={13} /> View Details
        </Link>
        {onDelete && (
          <button onClick={() => onDelete(_id)} className="btn btn-danger btn-sm">
            <FiTrash2 size={13} />
          </button>
        )}
      </div>
    </div>
  );
};

export default ComplaintCard;
