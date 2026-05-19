import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { FiCpu, FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiZap, FiHome, FiMessageSquare, FiFileText, FiRefreshCw, FiChevronDown, FiChevronUp, FiBarChart2, FiFilter } from 'react-icons/fi';
import toast from 'react-hot-toast';

// Priority config
const PRIORITY_CONFIG = {
  Critical: { color: '#dc2626', bg: 'rgba(220,38,38,0.12)', border: 'rgba(220,38,38,0.35)', icon: <FiAlertCircle />, order: 0 },
  High:     { color: '#ef4444', bg: 'rgba(239,68,68,0.10)', border: 'rgba(239,68,68,0.30)', icon: <FiAlertTriangle />, order: 1 },
  Medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.10)', border: 'rgba(245,158,11,0.30)', icon: <FiZap />, order: 2 },
  Low:      { color: '#10b981', bg: 'rgba(16,185,129,0.10)', border: 'rgba(16,185,129,0.30)', icon: <FiCheckCircle />, order: 3 },
  Unanalyzed: { color: '#475569', bg: 'rgba(71,85,105,0.10)', border: 'rgba(71,85,105,0.25)', icon: <FiInfo />, order: 4 },
};

const getPriority = (c) => c.aiPriority || 'Unanalyzed';

const AIAnalysis = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzingIds, setAnalyzingIds] = useState(new Set());
  const [bulkAnalyzing, setBulkAnalyzing] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [filterPriority, setFilterPriority] = useState('All');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints', { params: { limit: 1000 } });
      const sorted = res.data.data.sort((a, b) => {
        const ao = PRIORITY_CONFIG[getPriority(a)]?.order ?? 4;
        const bo = PRIORITY_CONFIG[getPriority(b)]?.order ?? 4;
        return ao - bo;
      });
      setComplaints(sorted);
    } catch { toast.error('Failed to load complaints'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Analyze a single complaint
  const analyzeOne = async (complaint) => {
    setAnalyzingIds(s => new Set([...s, complaint._id]));
    try {
      const res = await api.post('/ai/analyze', {
        complaintId: complaint._id,
        title: complaint.title,
        description: complaint.description,
        category: complaint.category,
        location: complaint.location,
      });
      const result = res.data.data;
      setComplaints(prev => {
        const updated = prev.map(c => c._id === complaint._id
          ? { ...c, aiPriority: result.priority, aiDepartment: result.department, aiResponse: result.autoResponse, aiSummary: result.summary }
          : c
        );
        return updated.sort((a, b) => (PRIORITY_CONFIG[getPriority(a)]?.order ?? 4) - (PRIORITY_CONFIG[getPriority(b)]?.order ?? 4));
      });
      setExpandedId(complaint._id);
      toast.success(`✅ Analyzed: ${result.priority} priority`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Analysis failed');
    } finally {
      setAnalyzingIds(s => { const n = new Set(s); n.delete(complaint._id); return n; });
    }
  };

  // Bulk analyze all unanalyzed
  const bulkAnalyze = async () => {
    const unanalyzed = complaints.filter(c => !c.aiPriority);
    if (!unanalyzed.length) return toast('All complaints already analyzed!', { icon: '✅' });
    setBulkAnalyzing(true);
    toast(`Analyzing ${unanalyzed.length} complaints...`, { icon: '🤖' });
    for (const c of unanalyzed) {
      await analyzeOne(c);
      await new Promise(r => setTimeout(r, 800)); // small gap between requests
    }
    setBulkAnalyzing(false);
    toast.success('Bulk analysis complete!');
  };

  // Stats
  const stats = complaints.reduce((acc, c) => {
    const p = getPriority(c);
    acc[p] = (acc[p] || 0) + 1;
    return acc;
  }, {});

  const total = complaints.length;
  const analyzed = complaints.filter(c => c.aiPriority).length;
  const analysisPercent = total ? Math.round((analyzed / total) * 100) : 0;

  // Department distribution
  const deptMap = complaints.reduce((acc, c) => {
    if (c.aiDepartment) acc[c.aiDepartment] = (acc[c.aiDepartment] || 0) + 1;
    return acc;
  }, {});
  const topDepts = Object.entries(deptMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Filtered list
  const filtered = filterPriority === 'All' ? complaints : complaints.filter(c => getPriority(c) === filterPriority);

  return (
    <div className="page" style={{ maxWidth: 1200 }}>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FiCpu size={28} style={{ color: '#6366f1' }} /> AI Analysis Hub
          </h1>
          <p className="page-subtitle">Priority-sorted complaints with AI-powered insights</p>
        </div>
        <button onClick={bulkAnalyze} className="btn btn-primary" disabled={bulkAnalyzing || loading}>
          {bulkAnalyzing
            ? <><span className="spinner" /> Analyzing all...</>
            : <><FiZap size={14} /> Analyze Unanalyzed ({complaints.filter(c => !c.aiPriority).length})</>}
        </button>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 24 }}>
        {/* Analysis Progress */}
        <div className="glass" style={{ padding: 18, gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>ANALYSIS COVERAGE</span>
            <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#6366f1' }}>{analysisPercent}%</span>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 99, height: 8, overflow: 'hidden' }}>
            <div style={{ width: `${analysisPercent}%`, height: '100%', background: 'linear-gradient(90deg,#6366f1,#a855f7)', borderRadius: 99, transition: 'width 0.5s ease' }} />
          </div>
          <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 6 }}>{analyzed} of {total} complaints analyzed</div>
        </div>

        {/* Priority breakdown */}
        {['Critical','High','Medium','Low','Unanalyzed'].map(p => {
          const cfg = PRIORITY_CONFIG[p];
          const count = stats[p] || 0;
          return (
            <div key={p} className="glass" style={{ padding: 16, border: `1px solid ${cfg.border}`, background: cfg.bg, cursor: 'pointer' }}
              onClick={() => setFilterPriority(f => f === p ? 'All' : p)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: cfg.color, fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase' }}>{p}</span>
                <span style={{ color: cfg.color }}>{cfg.icon}</span>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: cfg.color, marginTop: 4 }}>{count}</div>
            </div>
          );
        })}
      </div>

      {/* Department Distribution */}
      {topDepts.length > 0 && (
        <div className="glass" style={{ padding: 20, marginBottom: 24 }}>
          <h3 style={{ fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <FiBarChart2 size={13} /> Department Distribution
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topDepts.map(([dept, count]) => (
              <div key={dept} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '0.8rem', color: '#94a3b8', width: 200, flexShrink: 0 }}>{dept}</span>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 99, height: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${(count / analyzed) * 100}%`, height: '100%', background: 'linear-gradient(90deg,#6366f1,#a855f7)', borderRadius: 99, transition: 'width 0.5s ease' }} />
                </div>
                <span style={{ fontSize: '0.75rem', color: '#475569', width: 24, textAlign: 'right' }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        <FiFilter size={14} color="#475569" />
        {['All', 'Critical', 'High', 'Medium', 'Low', 'Unanalyzed'].map(p => (
          <button key={p} onClick={() => setFilterPriority(p)}
            style={{
              padding: '6px 14px', borderRadius: 99, border: 'none', cursor: 'pointer',
              fontSize: '0.8rem', fontWeight: 600, transition: 'all 0.2s',
              background: filterPriority === p
                ? (p === 'All' ? 'linear-gradient(135deg,#6366f1,#a855f7)' : PRIORITY_CONFIG[p]?.bg)
                : 'rgba(255,255,255,0.04)',
              color: filterPriority === p
                ? (p === 'All' ? '#fff' : PRIORITY_CONFIG[p]?.color)
                : '#94a3b8',
              border: filterPriority === p
                ? `1px solid ${p === 'All' ? '#6366f1' : PRIORITY_CONFIG[p]?.border}`
                : '1px solid rgba(255,255,255,0.06)',
            }}>
            {p} {p !== 'All' && `(${stats[p] || 0})`}
          </button>
        ))}
        <button onClick={fetchAll} className="btn btn-secondary btn-sm" style={{ marginLeft: 'auto' }}>
          <FiRefreshCw size={12} /> Refresh
        </button>
      </div>

      {/* Complaints List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 80 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state glass"><div className="empty-state-icon">🤖</div><h3>No complaints found</h3></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((c) => {
            const priority = getPriority(c);
            const cfg = PRIORITY_CONFIG[priority];
            const isExpanded = expandedId === c._id;
            const isAnalyzing = analyzingIds.has(c._id);

            return (
              <div key={c._id} className="glass animate-in"
                style={{ border: `1px solid ${cfg.border}`, overflow: 'hidden', transition: 'all 0.3s' }}>
                {/* Card Header */}
                <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                  {/* Priority badge */}
                  <div style={{ width: 56, height: 56, borderRadius: 14, background: cfg.bg, border: `1px solid ${cfg.border}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0, gap: 2 }}>
                    <span style={{ color: cfg.color, fontSize: '1rem' }}>{cfg.icon}</span>
                    <span style={{ color: cfg.color, fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase' }}>{priority === 'Unanalyzed' ? 'N/A' : priority}</span>
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#f1f5f9', fontSize: '0.95rem', marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}</div>
                    <div style={{ display: 'flex', gap: 12, fontSize: '0.78rem', color: '#94a3b8', flexWrap: 'wrap' }}>
                      <span>{c.category}</span>
                      <span>·</span>
                      <span>{c.location}</span>
                      <span>·</span>
                      <span>{c.name}</span>
                      {c.aiDepartment && <><span>·</span><span style={{ color: '#818cf8' }}>🏢 {c.aiDepartment}</span></>}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    <button onClick={() => analyzeOne(c)} className="btn btn-primary btn-sm" disabled={isAnalyzing}>
                      {isAnalyzing ? <><span className="spinner" style={{ width: 12, height: 12 }} /> Analyzing...</> : <><FiCpu size={12} /> {c.aiPriority ? 'Re-analyze' : 'Analyze'}</>}
                    </button>
                    {c.aiPriority && (
                      <button onClick={() => setExpandedId(isExpanded ? null : c._id)}
                        className="btn btn-secondary btn-sm">
                        {isExpanded ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded AI Results */}
                {isExpanded && c.aiPriority && (
                  <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 12, borderTop: `1px solid ${cfg.border}`, paddingTop: 16, marginTop: 0 }} className="animate-in">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      {/* Priority */}
                      <div style={{ padding: 14, borderRadius: 10, background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                        <div style={{ fontSize: '0.7rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <FiAlertCircle size={11} /> Priority Level
                        </div>
                        <div style={{ fontWeight: 700, color: cfg.color, fontSize: '1rem' }}>{c.aiPriority}</div>
                      </div>
                      {/* Department */}
                      <div style={{ padding: 14, borderRadius: 10, background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
                        <div style={{ fontSize: '0.7rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <FiHome size={11} /> Responsible Dept.
                        </div>
                        <div style={{ fontWeight: 700, color: '#818cf8', fontSize: '0.9rem' }}>{c.aiDepartment}</div>
                      </div>
                    </div>
                    {/* Summary */}
                    <div style={{ padding: 14, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FiFileText size={11} /> AI Summary
                      </div>
                      <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>{c.aiSummary}</p>
                    </div>
                    {/* Auto Response */}
                    <div style={{ padding: 14, borderRadius: 10, background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FiMessageSquare size={11} /> Auto-Generated Response
                      </div>
                      <p style={{ fontSize: '0.85rem', color: '#6ee7b7', lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>{c.aiResponse}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AIAnalysis;
