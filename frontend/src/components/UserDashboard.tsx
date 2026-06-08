import React, { useState } from 'react';
import styled from 'styled-components';
import { Sidebar } from './Sidebar';
import { Chat } from './Chat';
import {
  LayoutDashboard, TrendingUp,
  Settings, LogOut, BrainCircuit, Bell, MessageSquare,
  Shield, Cpu, Globe, Sun, Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

// ─── Layout ────────────────────────────────────────────────────────────────────

const AppShell = styled.div`
  display: flex;
  min-height: 100vh;
  width: 100vw;
  background: var(--bg-dark);
  overflow-x: hidden;
  position: relative;
`;

const NavRail = styled(motion.aside)`
  width: 80px;
  background: rgba(0, 0, 0, 0.2);
  border-right: 1px solid var(--glass-border);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem 0;
  gap: 1rem;
  z-index: 100;
`;

const Logo = styled(motion.div)`
  width: 48px;
  height: 48px;
  background: var(--primary);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #000;
  margin-bottom: 2rem;
  box-shadow: 0 0 20px var(--primary-glow);
  cursor: pointer;
`;

const NavItem = styled(motion.button)<{ $active?: boolean }>`
  width: 48px;
  height: 48px;
  border-radius: 14px;
  border: 1px solid ${p => p.$active ? 'var(--primary)' : 'transparent'};
  background: ${p => p.$active ? 'rgba(0, 242, 255, 0.05)' : 'transparent'};
  color: ${p => p.$active ? 'var(--primary)' : 'var(--text-dim)'};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;

  &:hover {
    color: var(--text-primary);
    background: var(--glass);
  }
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  gap: 1.5rem;
  min-width: 0;
  position: relative;
`;

const TopBar = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 1rem;
`;

const StatusIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 1.5rem;

  .status-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.7rem;
    font-family: var(--font-heading);
    color: var(--text-dim);
    text-transform: uppercase;
    letter-spacing: 1px;

    span {
      color: var(--success);
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;

      &::before {
        content: '';
        width: 6px; height: 6px;
        border-radius: 50%;
        background-color: var(--success);
        box-shadow: 0 0 8px var(--success);
        animation: pulseDot 2s infinite;
      }
    }
  }

  @keyframes pulseDot {
    0%, 100% { opacity: 0.4; transform: scale(0.9); }
    50% { opacity: 1; transform: scale(1.15); }
  }
`;

const UserActions = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

const IconButton = styled(motion.button)`
  width: 40px; height: 40px;
  border-radius: 10px;
  background: var(--glass);
  border: 1px solid var(--glass-border);
  color: var(--text-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    color: var(--text-primary);
    border-color: var(--primary-glow);
  }
`;

const DashboardLayout = styled(motion.div)`
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 1.5rem;
  flex: 1;
  min-height: 0;
`;

const GlassPanel = styled(motion.div)`
  background: var(--bg-panel);
  backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  border-radius: 24px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

type ActiveView = 'dashboard' | 'trending' | 'globe' | 'settings';

export const UserDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [selectedDatabaseId, setSelectedDatabaseId] = useState<number | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const { theme, toggleTheme } = useTheme();

  return (
    <AppShell>
      <NavRail initial={{ x: -80 }} animate={{ x: 0 }}>
        <Logo whileHover={{ rotate: 90 }} onClick={() => setActiveView('dashboard')}>
          <BrainCircuit size={24} />
        </Logo>

        <NavItem $active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
          <LayoutDashboard size={20} />
        </NavItem>

        <NavItem $active={activeView === 'trending'} onClick={() => setActiveView('trending')} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
          <TrendingUp size={20} />
        </NavItem>

        <NavItem $active={activeView === 'globe'} onClick={() => setActiveView('globe')} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
          <Globe size={20} />
        </NavItem>

        <NavItem $active={activeView === 'settings'} onClick={() => setActiveView('settings')} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
          <Settings size={20} />
        </NavItem>

        <div style={{ flex: 1 }} />

        <NavItem onClick={logout} whileHover={{ color: 'var(--error)' }}>
          <LogOut size={20} />
        </NavItem>
      </NavRail>

      <MainContent>
        <TopBar>
          <StatusIndicator>
            <div className="status-item">
              <Cpu size={14} />
              SYSTEM_LEVEL: <span>OPTIMAL</span>
            </div>
            <div className="status-item">
              <Shield size={14} />
              SECURE_LINK: <span>ENCRYPTED</span>
            </div>
          </StatusIndicator>

          <UserActions>
            <IconButton onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
            <IconButton><Bell size={18} /></IconButton>
            <IconButton><MessageSquare size={18} /></IconButton>
            <motion.div
              style={{
                width: 40, height: 40, borderRadius: 10,
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-on-primary)', fontWeight: 700, fontSize: '0.8rem'
              }}
              whileHover={{ scale: 1.1 }}
            >
              {(user?.name || 'U')[0].toUpperCase()}
            </motion.div>
          </UserActions>
        </TopBar>

        <AnimatePresence mode="wait">
          {activeView === 'dashboard' ? (
            <DashboardLayout
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <GlassPanel initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}>
                <Sidebar onSelectDatabase={id => setSelectedDatabaseId(id)} selectedDatabaseId={selectedDatabaseId} />
              </GlassPanel>

              <GlassPanel initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
                <Chat databaseId={selectedDatabaseId} />
              </GlassPanel>
            </DashboardLayout>
          ) : (
            <motion.div
              key="other"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2rem' }}
            >
              <div style={{ position: 'relative' }}>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                  style={{ position: 'absolute', inset: -30, border: '1px dashed var(--primary-glow)', borderRadius: '50%' }}
                />
                <Cpu size={64} color="var(--primary)" />
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', letterSpacing: '4px', color: 'var(--text-dim)' }}>
                PROTOCOL_{activeView.toUpperCase()}_OFFLINE
              </h2>
              <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>ACCESS_RESTRICTED: MODULE_STILL_IN_INITIALIZATION_PHASE</p>
            </motion.div>
          )}
        </AnimatePresence>
      </MainContent>

      <div style={{ position: 'absolute', top: '10%', right: '5%', width: '400px', height: '400px', background: 'var(--primary-glow)', filter: 'blur(150px)', opacity: 0.1, zIndex: 0 }} />
    </AppShell>
  );
};
