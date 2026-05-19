import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ComplaintCard from '../components/ComplaintCard';
import { FiSearch, FiFilter, FiPlus, FiRefreshCw } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const CATEGORIES = ['All','Water Supply','Electricity','Sanitation','Roads & Infrastructure','Public Safety','Healthcare','Education','Environment','Other'];
const STATUSES = ['All','Pending','In Progress','Resolved','Rejected'];

const Dashboard = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, pending: 0, resolved: 0, critical: 0 });
  const [filters, setFilters] = useState({ category: 'All', status: 'All', location: '' });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page };
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.status !== 'All') params.status = filters.status;

      let res;
      if (filters.location.trim()) {
        res = await api.get(`/complaints/search?location=${encodeURIComponent(filters.location.trim())}`);
        setComplaints(res.data.data);
        setPages(1);
      } else {
        res = await api.get('/complaints', { params });
        setComplaints(res.data.data);
        setPages(res.data.pages || 1);
        // Compute stats from page-1 full data
        if (page === 1) {
          const all = await api.get('/complaints', { params: { limit: 1000 } });
          const d = all.data.data;
          setStats({
            total: all.data.total,
            pending: d.filter(c => c.status === 'Pending').length,
            resolved: d.filter(c => c.status === 'Resolved').length,
            critical: d.filter(c => c.aiPriority === 'Critical').length,
          });
        }
      }
    } catch (err) {
      toast.error('Failed to load complaints');
    } finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => { fetchComplaints(); }, [fetchComplaints]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this complaint?')) return;
    try {
      await api.delete(`/complaints/${id}`);
      toast.success('Complaint deleted');
      setComplaints(prev => prev.filter(c => c._id !== id));
      setStats(s => ({ ...s, total: s.total - 1 }));
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title">Complaints Dashboard</h1>
          <p className="page-subtitle">Hello, {user?.name} 👋 — Manage and track all complaints</p>
        </div>
        <Link to="/complaint/new" className="btn btn-primary">
          <FiPlus /> New Complaint
        </Link>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        {[['Total', stats.total, '#6366f1'], ['Pending', stats.pending, '#f59e0b'], ['Resolved', stats.resolved, '#10b981'], ['Critical', stats.critical, '#ef4444']].map(([label, val, color]) => (
          <div key={label} className="stat-card">
            <div style={{ fontSize: '2rem', fontWeight: 800, color }}>{val}</div>
            <div className="stat-label">{label} Complaints</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="glass" style={{ padding: '16px 20px', marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <FiSearch style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
          <input
            className="form-input" placeholder="Search by location..." value={filters.location}
            onChange={e => { setFilters(f => ({ ...f, location: e.target.value })); setPage(1); }}
            style={{ paddingLeft: 38 }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FiFilter size={14} color="#475569" />
          <select className="form-select" style={{ width: 'auto' }} value={filters.category}
            onChange={e => { setFilters(f => ({ ...f, category: e.target.value })); setPage(1); }}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={filters.status}
            onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1); }}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button onClick={fetchComplaints} className="btn btn-secondary btn-sm"><FiRefreshCw size={13} /></button>
      </div>

      {/* Complaint Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 16 }}>
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 200 }} />)}
        </div>
      ) : complaints.length === 0 ? (
        <div className="empty-state glass">
          <div className="empty-state-icon">📋</div>
          <h3 style={{ fontWeight: 600, marginBottom: 8 }}>No complaints found</h3>
          <p style={{ fontSize: '0.875rem' }}>Try adjusting your filters or submit a new complaint.</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 16 }}>
            {complaints.map(c => <ComplaintCard key={c._id} complaint={c} onDelete={handleDelete} />)}
          </div>
          {/* Pagination */}
          {pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span style={{ padding: '6px 14px', color: '#94a3b8', fontSize: '0.875rem' }}>Page {page} of {pages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === pages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Dashboard;
