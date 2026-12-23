import { lazy, Suspense, useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { initRealtimeLiveSync } from '../../lib/api';
import './AppLayout.css';

const ThreeBackground = lazy(() => import('../Common/ThreeBackground'));

export default function AppLayout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const cleanup = initRealtimeLiveSync();
    return cleanup;
  }, []);

  return (
    <div className="app-layout">
      {/* Quiet network backdrop */}
      <Suspense fallback={null}><ThreeBackground opacity={0.4} core={false} /></Suspense>
      
      {/* Mobile Drawer Backdrop */}
      {mobileSidebarOpen && (
        <div 
          className="sidebar-backdrop" 
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close navigation overlay"
        />
      )}

      {/* Sidebar with Desktop Collapse + Mobile Slide Drawer */}
      <Sidebar 
        mobileOpen={mobileSidebarOpen} 
        onClose={() => setMobileSidebarOpen(false)} 
      />

      <div className="app-main">
        <TopBar onToggleSidebar={() => setMobileSidebarOpen(prev => !prev)} />
        <main className="app-content">
          <div className="app-content-inner">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
