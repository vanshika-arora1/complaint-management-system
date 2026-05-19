import { Link } from 'react-router-dom';

const NotFound = () => (
  <div style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 20 }}>
    <div style={{ fontSize: '5rem', fontWeight: 900, background: 'linear-gradient(135deg,#6366f1,#a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1 }}>404</div>
    <h2 style={{ fontSize: '1.5rem', marginTop: 16, color: '#f1f5f9', fontWeight: 700 }}>Page Not Found</h2>
    <p style={{ color: '#94a3b8', marginTop: 8, marginBottom: 24 }}>The page you are looking for doesn't exist.</p>
    <Link to="/dashboard" className="btn btn-primary">Go to Dashboard</Link>
  </div>
);

export default NotFound;
