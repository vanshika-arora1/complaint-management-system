import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { FiArrowLeft, FiCpu, FiAlertCircle, FiHome, FiMessageSquare, FiFileText, FiEdit, FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';

const STATUSES = ['Pending', 'In Progress', 'Resolved', 'Rejected'];
const PRIORITY_COLORS = { Low: '#10b981', Medium: '#f59e0b', High: '#ef4444', Critical: '#dc2626' };
const STATUS_COLORS = { Pending: 'badge-pending', 'In Progress': 'badge-progress', Resolved: 'badge-resolved', Rejected: 'badge-rejected' };

const ComplaintDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get(`/complaints/${id}`);
        const data = res.data.data;
        setComplaint(data);
        setNewStatus(data.status);
        if (data.aiPriority) setAiResult({ priority: data.aiPriority, department: data.aiDepartment, autoResponse: data.aiResponse, summary: data.aiSummary });
      } catch { toast.error('Complaint not found'); navigate('/dashboard'); }
      finally { setLoading(false); }
    };
    fetch();
  }, [id, navigate]);

  const runAI = async () => {
    setAiLoading(true);
    try {
      const res = await api.post('/ai/analyze', {
        complaintId: id, title: complaint.title, description: complaint.description,
        category: complaint.category, location: complaint.location,
      });
      const result = res.data.data;
      setAiResult(result);
      setComplaint(c => ({ ...c, aiPriority: result.priority, aiDepartment: result.department, aiResponse: result.autoResponse, aiSummary: result.summary }));
      toast.success(`AI analysis complete (via ${res.data.modelUsed?.split('/')[1] || 'AI'})`);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'AI analysis failed. Please try again.';
      toast.error(msg);
      console.error('AI Error:', err.response?.data || err.message);
    } finally { setAiLoading(false); }
  };

  const updateStatus = async () => {
    if (newStatus === complaint.status) return;
    setUpdating(true);
    try {
      await api.put(`/complaints/${id}`, { status: newStatus });
      setComplaint(c => ({ ...c, status: newStatus }));
      toast.success(`Status updated to ${newStatus}`);
    } catch { toast.error('Failed to update status'); }
    finally { setUpdating(false); }
  };

  if (loading) return (
    <div className="page"><div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 80 }} />)}
    </div></div>
  );
  if (!complaint) return null;

  return (
    <div className="page">
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button onClick={() => navigate('/dashboard')} className="btn btn-secondary btn-sm"><FiArrowLeft size={14} /></button>
        <div style={{ flex: 1 }}>
          <h1 className="page-title" style={{ fontSize: '1.4rem' }}>{complaint.title}</h1>
          <p className="page-subtitle">#{complaint._id.slice(-8).toUpperCase()} · {new Date(complaint.createdAt).toLocaleString()}</p>
        </div>
        <span className={`badge ${STATUS_COLORS[complaint.status]}`} style={{ fontSize: '0.85rem' }}>{complaint.status}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
        {/* Main */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Complaint Info */}
          <div className="glass" style={{ padding: 24 }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>Complaint Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              {[['Name', complaint.name], ['Email', complaint.email], ['Category', complaint.category], ['Location', complaint.location]].map(([k, v]) => (
                <div key={k}>
                  <div style={{ fontSize: '0.75rem', color: '#475569', marginBottom: 3 }}>{k}</div>
                  <div style={{ fontSize: '0.9rem', color: '#f1f5f9', fontWeight: 500 }}>{v}</div>
                </div>
              ))}
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#475569', marginBottom: 6 }}>Description</div>
              <p style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.7, background: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
                {complaint.description}
              </p>
            </div>
          </div>

          {/* AI Analysis Results */}
          <div className="glass" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 8 }}>
                <FiCpu size={14} /> AI Analysis Results
              </h3>
              <button id="run-ai-btn" onClick={runAI} className="btn btn-primary btn-sm" disabled={aiLoading}>
                {aiLoading ? <><span className="spinner" /> Analyzing...</> : <><FiCpu size={13} /> {aiResult ? 'Re-analyze' : 'Run AI Analysis'}</>}
              </button>
            </div>

            {!aiResult ? (
              <div className="empty-state" style={{ padding: '32px 20px' }}>
                <div style={{ fontSize: '2rem', marginBottom: 8 }}>🤖</div>
                <p style={{ fontSize: '0.875rem', color: '#475569' }}>Click "Run AI Analysis" to get AI-powered insights about this complaint.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} className="animate-in">
                {/* Priority */}
                <div style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: `1px solid ${PRIORITY_COLORS[aiResult.priority]}33` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <FiAlertCircle color={PRIORITY_COLORS[aiResult.priority]} size={16} />
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Priority Level</span>
                  </div>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700, color: PRIORITY_COLORS[aiResult.priority] }}>{aiResult.priority}</span>
                </div>
                {/* Department */}
                <div style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(99,102,241,0.2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <FiHome color="#818cf8" size={16} />
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Responsible Department</span>
                  </div>
                  <span style={{ fontSize: '1rem', fontWeight: 600, color: '#818cf8' }}>{aiResult.department}</span>
                </div>
                {/* Summary */}
                <div style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <FiFileText color="#94a3b8" size={16} />
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>AI Summary</span>
                  </div>
                  <p style={{ fontSize: '0.875rem', color: '#cbd5e1', lineHeight: 1.6 }}>{aiResult.summary}</p>
                </div>
                {/* Auto Response */}
                <div style={{ padding: 16, borderRadius: 12, background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <FiMessageSquare color="#10b981" size={16} />
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Auto-Generated Response</span>
                  </div>
                  <p style={{ fontSize: '0.875rem', color: '#6ee7b7', lineHeight: 1.6, fontStyle: 'italic' }}>{aiResult.autoResponse}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar — Status Update */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="glass" style={{ padding: 24 }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FiEdit size={14} /> Update Status
            </h3>
            <div className="form-group" style={{ marginBottom: 12 }}>
              <select id="status-select" className="form-select" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <button id="update-status-btn" onClick={updateStatus} className="btn btn-primary" style={{ width: '100%' }} disabled={updating || newStatus === complaint.status}>
              {updating ? <><span className="spinner" /> Updating...</> : <><FiCheck size={14} /> Save Status</>}
            </button>
          </div>

          {/* Quick Info */}
          <div className="glass" style={{ padding: 20 }}>
            <h3 style={{ fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Quick Info</h3>
            {[['Category', complaint.category], ['Location', complaint.location], ['Submitted', new Date(complaint.createdAt).toLocaleDateString()], ['Status', complaint.status]].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ fontSize: '0.8rem', color: '#475569' }}>{k}</span>
                <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplaintDetail;
