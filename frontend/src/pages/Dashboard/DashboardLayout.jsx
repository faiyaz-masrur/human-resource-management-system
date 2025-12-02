// DashboardLayout.jsx
import { useState, useEffect, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

// Layout components
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import NotificationSidebar from './NotificationSidebar';

const DashboardLayout = () => {
  const [showSidebar, setShowSidebar] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { token } = useAuth();
  const ws = useRef(null);

  useEffect(() => {
    if (!token) return;

    // Replace with your backend WebSocket URL
    const wsUrl = `${import.meta.env.VITE_WS_URL}/notifications/?token=${token}`;
    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      console.log("WebSocket connected");
    };

    ws.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "unread_count") {
          setUnreadCount(data.count);
        }
      } catch (err) {
        console.error("Error parsing WebSocket message", err);
        setUnreadCount(0);
      }
    };

    ws.current.onclose = () => {
      console.log("WebSocket disconnected");
    };

    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [token]); 

  // Toggle handlers
  const toggleSidebar = () => setShowSidebar(v => !v);
  const toggleRightPanel = () => setShowRightPanel(v => !v);

  // Close panels when clicking on overlay
  const handleOverlayClick = () => {
    setShowSidebar(false);
    setShowRightPanel(false);
  };

  // Close panels when pressing Escape key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowSidebar(false);
        setShowRightPanel(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Prevent body scroll when panels are open
  useEffect(() => {
    if (showSidebar || showRightPanel) {
      document.body.style.overflow = 'hidden';
    } else {
      // Use a brief timeout to let CSS transitions finish before resetting overflow
      const timer = setTimeout(() => {
        document.body.style.overflow = 'unset';
      }, 300);
      return () => clearTimeout(timer);
    }
    // Cleanup on component unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showSidebar, showRightPanel]);

  return (
    <div className="dashboard-layout">
      
      
      {/* The className prop is crucial for applying the 'show' state to the sidebars */}
      <Sidebar
        className={`sidebar-container ${showSidebar ? 'show' : ''}`}
        onClose={() => setShowSidebar(false)}
      />
      
      <main className="main-content">
        <Outlet />
      </main>
      
      
      {showRightPanel && (
        <NotificationSidebar
          className={`notification-sidebar ${showRightPanel ? 'show' : ''}`}
          onClose={() => setShowRightPanel(false)}
          unreadCount={unreadCount}
        />
      )}

      <Navbar
        onMenuClick={toggleSidebar}
        onRightPanelClick={toggleRightPanel}
        unreadCount={unreadCount}
      />

      {/* Panel overlay for mobile/overlay mode */}
      <div
        className={`panel-overlay${showSidebar || showRightPanel ? ' active' : ''}`}
        onClick={handleOverlayClick}
      />
    </div>
  );
};

export default DashboardLayout;