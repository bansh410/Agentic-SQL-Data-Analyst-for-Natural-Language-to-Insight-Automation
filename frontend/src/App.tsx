import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { GlobalStyle } from './GlobalStyle';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Login } from './components/Login';
import { AdminSignup } from './components/AdminSignup';
import { UserSignup } from './components/UserSignup';
import { AdminDashboard } from './components/AdminDashboard';
import { UserDashboard } from './components/UserDashboard';
import { AnimatePresence, motion } from 'framer-motion';
import { BackgroundOrbs } from './components/BackgroundOrbs';

// Helper to protect routes
const ProtectedRoute = ({ children, role }: { children: React.ReactNode, role?: 'admin' | 'user' }) => {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) return <div style={{ color: 'white', padding: '2rem', fontFamily: 'Orbitron' }}>INITIALIZING SYSTEM...</div>;
  if (!isAuthenticated) return <Navigate to="/login" />;
  if (role && user?.role !== role) return <Navigate to={user?.role === 'admin' ? '/admin' : '/dashboard'} />;

  return <>{children}</>;
};

const AnimatedRoutes = () => {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Routes */}
        <Route path="/login" element={
          <motion.div 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          >
            <Login />
          </motion.div>
        } />
        <Route path="/signup-admin" element={
          <motion.div 
            initial={{ opacity: 0, x: 30 }} 
            animate={{ opacity: 1, x: 0 }} 
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          >
            <AdminSignup />
          </motion.div>
        } />
        <Route path="/signup-user" element={
          <motion.div 
            initial={{ opacity: 0, x: 30 }} 
            animate={{ opacity: 1, x: 0 }} 
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          >
            <UserSignup />
          </motion.div>
        } />
        
        {/* Admin Protected Routes */}
        <Route path="/admin" element={
          <ProtectedRoute role="admin">
            <motion.div 
              initial={{ opacity: 0, scale: 0.97 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 1.03 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
            >
              <AdminDashboard />
            </motion.div>
          </ProtectedRoute>
        } />
        
        {/* User Protected Routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute role="user">
            <motion.div 
              initial={{ opacity: 0, scale: 0.97 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 1.03 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
            >
              <UserDashboard />
            </motion.div>
          </ProtectedRoute>
        } />

        {/* Fallback */}
        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <GlobalStyle />
          <BackgroundOrbs />
          <AnimatedRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

