import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { FiSend, FiArrowLeft } from 'react-icons/fi';
import toast from 'react-hot-toast';

const CATEGORIES = ['Water Supply','Electricity','Sanitation','Roads & Infrastructure','Public Safety','Healthcare','Education','Environment','Other'];

const ComplaintForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', title: '', description: '', category: '', location: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handle = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors(er => ({ ...er, [e.target.name]: '' }));
  };

  const validate = () => {
    const err = {};
    if (!form.name.trim()) err.name = 'Name is required';
    if (!form.email.match(/^\S+@\S+\.\S+$/)) err.email = 'Valid email required';
    if (!form.title.trim()) err.title = 'Title is required';
    if (form.description.trim().length < 10) err.description = 'Description must be at least 10 characters';
    if (!form.category) err.category = 'Please select a category';
    if (!form.location.trim()) err.location = 'Location is required';
    return err;
  };

  const submit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (Object.keys(err).length) return setErrors(err);
    setLoading(true);
    try {
      const res = await api.post('/complaints', form);
      toast.success('Complaint submitted successfully!');
      navigate(`/complaint/${res.data.data._id}`);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Failed to submit complaint';
      toast.error(msg);
    } finally { setLoading(false); }
  };

  return (
    <div className="page">
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button onClick={() => navigate('/dashboard')} className="btn btn-secondary btn-sm">
          <FiArrowLeft size={14} />
        </button>
        <div>
          <h1 className="page-title">Register a Complaint</h1>
          <p className="page-subtitle">Fill in the details below to submit your complaint</p>
        </div>
      </div>

      <div className="glass" style={{ maxWidth: 720, padding: '36px 32px' }}>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="c-name">Full Name *</label>
              <input id="c-name" className="form-input" name="name" placeholder="Rahul Kumar" value={form.name} onChange={handle} />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="c-email">Email Address *</label>
              <input id="c-email" className="form-input" name="email" type="email" placeholder="rahul@gmail.com" value={form.email} onChange={handle} />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="c-title">Complaint Title *</label>
            <input id="c-title" className="form-input" name="title" placeholder="e.g. Water Leakage Issue" value={form.title} onChange={handle} />
            {errors.title && <span className="form-error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="c-description">Complaint Description *</label>
            <textarea id="c-description" className="form-textarea" name="description" placeholder="Describe your complaint in detail (minimum 10 characters)..." value={form.description} onChange={handle} style={{ minHeight: 140 }} />
            {errors.description && <span className="form-error">{errors.description}</span>}
            <span style={{ fontSize: '0.75rem', color: '#475569', marginTop: 4 }}>{form.description.length} characters</span>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="c-category">Category *</label>
              <select id="c-category" className="form-select" name="category" value={form.category} onChange={handle}>
                <option value="">Select category</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <span className="form-error">{errors.category}</span>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="c-location">Location *</label>
              <input id="c-location" className="form-input" name="location" placeholder="e.g. Ghaziabad" value={form.location} onChange={handle} />
              {errors.location && <span className="form-error">{errors.location}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', paddingTop: 8 }}>
            <button type="button" onClick={() => navigate('/dashboard')} className="btn btn-secondary">Cancel</button>
            <button id="submit-complaint" type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" /> Submitting...</> : <><FiSend size={14} /> Submit Complaint</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ComplaintForm;
