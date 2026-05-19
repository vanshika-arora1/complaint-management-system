import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiFileText, FiList, FiPlusCircle, FiLogOut, FiShield, FiCpu } from 'react-icons/fi';
import { useState } from 'react';

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };
  const isActive = (path) => location.pathname === path;

  const navLinks = [
    { to: '/dashboard', label: 'All Complaints', icon: <FiList /> },
    { to: '/ai-analysis', label: 'AI Hub', icon: <FiCpu /> },
    { to: '/complaint/new', label: 'New Complaint', icon: <FiPlusCircle /> },
  ];

  return (
    <nav style={{
      background: 'rgba(10,14,26,0.95)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
      position: 'sticky', top: 0, zIndex: 100,
      padding: '0 24px',
    }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
        {/* Logo */}
        <Link to="/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg,#6366f1,#a855f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <FiFileText color="#fff" size={18} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '1.1rem', background: 'linear-gradient(135deg,#6366f1,#a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            CMS<span style={{ WebkitTextFillColor: '#94a3b8', fontWeight: 400 }}> Portal</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="desktop-nav">
          {navLinks.map(({ to, label, icon }) => (
            <Link key={to} to={to} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px',
              borderRadius: 10, textDecoration: 'none',
              background: isActive(to) ? 'rgba(99,102,241,0.15)' : 'transparent',
              color: isActive(to) ? '#818cf8' : '#94a3b8',
              fontSize: '0.875rem', fontWeight: 500,
              border: isActive(to) ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
              transition: 'all 0.2s',
            }}>
              {icon} {label}
            </Link>
          ))}
        </div>

        {/* User info + Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: 8 }}>
            {isAdmin && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', color: '#f59e0b', background: 'rgba(245,158,11,0.1)', padding: '3px 8px', borderRadius: 99, border: '1px solid rgba(245,158,11,0.3)' }}>
                <FiShield size={10} /> Admin
              </span>
            )}
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{user?.name}</span>
          </div>
          <button onClick={handleLogout} className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <FiLogOut size={14} /> Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
