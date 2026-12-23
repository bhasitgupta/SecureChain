import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { initRealtimeLiveSync } from '../../lib/api';
import './AppLayout.css';

export default function AppLayout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const cleanup = initRealtimeLiveSync();
    return cleanup;
  }, []);

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">Skip to main content</a>

      {/* Mobile Drawer Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar with Desktop Collapse + Mobile Slide Drawer */}
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      <div className="app-main">
        <TopBar onToggleSidebar={() => setMobileSidebarOpen(prev => !prev)} />
        <main className="app-content" id="main-content" tabIndex={-1}>
          <div className="app-content-inner">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
