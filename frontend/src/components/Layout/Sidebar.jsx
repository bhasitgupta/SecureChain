import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Fingerprint, Shield, Gem, ShieldCheck, FileText,
  ScrollText, KeyRound, Settings, ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS, NETWORK } from '../../utils/constants';
import useEscapeKey from '../../hooks/useEscapeKey';
import './Sidebar.css';

const ICONS = {
  LayoutDashboard, Fingerprint, Shield, Gem, ShieldCheck, FileText, ScrollText, KeyRound, Settings,
};

export default function Sidebar({ mobileOpen = false, onClose }) {
  const { role } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const allowedItems = NAV_ITEMS.filter(item => item.roles.includes(role || 'USER'));
  const compact = collapsed && !mobileOpen;

  useEscapeKey(mobileOpen, () => onClose?.());

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
      <div className="sidebar-header">
        {!compact && <img src="/logo-full.png" alt="SecureChain" className="sidebar-full-logo" />}

        <button
          type="button"
          className="sidebar-toggle desktop-only"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        <button
          type="button"
          className="sidebar-toggle mobile-only"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Main">
        <ul>
          {allowedItems.map(({ path, label, icon }) => {
            const Icon = ICONS[icon] || FileText;
            return (
              <li key={path}>
                <NavLink
                  to={path}
                  onClick={onClose}
                  title={compact ? label : undefined}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className={compact ? 'sr-only' : ''}>{label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {!compact && (
        <dl className="sidebar-network">
          <div><dt>Network</dt><dd>{NETWORK.name}</dd></div>
          <div><dt>Chain ID</dt><dd>{NETWORK.chainId}</dd></div>
        </dl>
      )}
    </aside>
  );
}
