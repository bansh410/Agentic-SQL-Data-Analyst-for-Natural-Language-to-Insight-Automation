import React, { useState } from 'react';
import styled from 'styled-components';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { loginUser } from '../api';
import { Loader2, Shield, Lock, Mail, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SpotlightCard } from './SpotlightCard';

const Container = styled.div`
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1000px;
`;

const Card = styled(SpotlightCard)`
  width: 100%;
  max-width: 440px;
  padding: 3rem;
  position: relative;
  overflow: hidden;
`;

const ScanLine = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--primary), transparent);
  animation: scanLine 3s linear infinite;
  z-index: 5;
  pointer-events: none;

  @keyframes scanLine {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 2.5rem;
`;

const IconWrapper = styled(motion.div)`
  width: 60px;
  height: 60px;
  background: rgba(0, 242, 255, 0.1);
  border: 1px solid var(--primary-glow);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.5rem;
  color: var(--primary);
  box-shadow: 0 0 20px rgba(0, 242, 255, 0.2);
`;

const Title = styled.h2`
  font-size: 1.5rem;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
  font-family: var(--font-heading);
`;

const Subtitle = styled.p`
  color: var(--text-secondary);
  font-size: 0.85rem;
  letter-spacing: 1px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const InputGroup = styled.div`
  position: relative;
`;

const InputIcon = styled.div`
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
  display: flex;
  align-items: center;
`;

const Input = styled.input`
  width: 100%;
  background: rgba(0, 0, 0, 0.1);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  padding: 0.85rem 1rem 0.85rem 3rem;
  color: var(--text-primary);
  font-family: var(--font-main);
  font-size: 0.95rem;
  transition: all 0.3s;
  
  &:focus {
    outline: none;
    border-color: var(--primary);
    background: rgba(0, 242, 255, 0.02);
    box-shadow: 0 0 15px var(--primary-glow);
  }

  &::placeholder {
    color: var(--text-dim);
  }
`;

const SubmitButton = styled(motion.button)`
  background: var(--primary);
  color: var(--text-on-primary);
  border: none;
  border-radius: 12px;
  padding: 1rem;
  font-weight: 700;
  font-family: var(--font-heading);
  text-transform: uppercase;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  box-shadow: 0 4px 15px var(--primary-glow);
  
  &:disabled {
    opacity: 0.6;
    filter: grayscale(1);
  }
`;

const ThemeToggleFloating = styled(motion.button)`
  position: fixed;
  top: 1.5rem;
  right: 1.5rem;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--bg-panel);
  border: 1px solid var(--glass-border);
  color: var(--text-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 1000;
  box-shadow: var(--shadow-glass);
  
  &:hover {
    border-color: var(--primary);
    color: var(--primary);
    box-shadow: var(--shadow-neon);
  }
`;

const ErrorBox = styled(motion.div)`
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ff4d4d;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
`;

const Footer = styled.div`
  margin-top: 2rem;
  text-align: center;
  font-size: 0.85rem;
  color: var(--text-dim);
  
  a {
    color: var(--primary);
    text-decoration: none;
    font-weight: 600;
    margin: 0 0.25rem;
    
    &:hover {
      text-decoration: underline;
    }
  }
`;

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await loginUser(email, password);
      if (res.detail) {
        setError(res.detail);
      } else {
        login(res.access_token, res.name, res.role, res.org_name);
        navigate(res.role === 'admin' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      setError('CORE CONNECTION FAILURE. RETRY RECOMMENDED.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <ThemeToggleFloating
        type="button"
        onClick={toggleTheme}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </ThemeToggleFloating>
      <Card
        className="glass"
        initial={{ opacity: 0, y: 20, rotateX: -5 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <ScanLine />
        <Header>
          <IconWrapper
            animate={{ 
              boxShadow: ["0 0 20px rgba(0, 242, 255, 0.2)", "0 0 40px rgba(0, 242, 255, 0.4)", "0 0 20px rgba(0, 242, 255, 0.2)"] 
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Shield size={32} />
          </IconWrapper>
          <Title>Secure Auth</Title>
          <Subtitle>INITIALIZE SYSTEM ACCESS</Subtitle>
        </Header>
        
        <AnimatePresence>
          {error && (
            <ErrorBox
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Lock size={14} />
              {error}
            </ErrorBox>
          )}
        </AnimatePresence>
        
        <Form onSubmit={handleSubmit}>
          <InputGroup>
            <InputIcon><Mail size={18} /></InputIcon>
            <Input 
              type="email" 
              required 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="IDENTIFIER (EMAIL)"
            />
          </InputGroup>
          
          <InputGroup>
            <InputIcon><Lock size={18} /></InputIcon>
            <Input 
              type="password" 
              required 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="ACCESS KEY (PASSWORD)"
            />
          </InputGroup>
          
          <SubmitButton
            type="submit"
            disabled={loading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {loading ? <Loader2 size={18} className="spin" /> : 'AUTHORIZE'}
          </SubmitButton>
        </Form>
        
        <Footer>
          ACCESS PROTOCOL REQUIRED? <br/>
          JOIN AS <Link to="/signup-admin">ADMIN</Link> OR <Link to="/signup-user">USER</Link>
        </Footer>
      </Card>
    </Container>
  );
};

