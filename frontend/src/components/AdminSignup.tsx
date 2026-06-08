import React, { useState } from 'react';
import styled from 'styled-components';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { adminSignup } from '../api';
import { Loader2, Shield, Mail, Lock, User, Building2, Globe, Sparkles, Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import { SpotlightCard } from './SpotlightCard';

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-dark);
  padding: 2rem;
  position: relative;
  overflow: hidden;
`;

const Card = styled(SpotlightCard)`
  width: 100%;
  max-width: 500px;
  padding: 3rem;
  position: relative;
  z-index: 10;
`;

const Title = styled.h2`
  font-size: 2rem;
  font-family: var(--font-heading);
  color: var(--text-primary);
  text-align: center;
  margin-bottom: 0.5rem;
  letter-spacing: 2px;
`;

const Subtitle = styled.p`
  color: var(--text-dim);
  text-align: center;
  margin-bottom: 2.5rem;
  font-size: 0.85rem;
  letter-spacing: 1px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const InputWrapper = styled.div`
  position: relative;
  
  .icon {
    position: absolute;
    left: 1rem;
    top: 50%;
    transform: translateY(-50%);
    color: var(--text-dim);
    transition: all 0.3s;
  }
  
  &:focus-within .icon {
    color: var(--primary);
  }
`;

const Input = styled.input`
  width: 100%;
  background: rgba(0, 0, 0, 0.1);
  border: 1px solid var(--glass-border);
  border-radius: 14px;
  padding: 0.85rem 1rem 0.85rem 3rem;
  color: var(--text-primary);
  outline: none;
  font-size: 0.9rem;
  transition: all 0.3s;
  
  &:focus {
    border-color: var(--primary);
    box-shadow: 0 0 15px var(--primary-glow);
  }
  
  &::placeholder { color: var(--text-dim); }
`;

const Button = styled(motion.button)`
  background: var(--primary);
  color: var(--text-on-primary);
  border: none;
  border-radius: 14px;
  padding: 1rem;
  font-weight: 700;
  font-family: var(--font-heading);
  text-transform: uppercase;
  font-size: 0.8rem;
  letter-spacing: 1px;
  cursor: pointer;
  margin-top: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  box-shadow: 0 0 20px var(--primary-glow);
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

const ErrorMsg = styled(motion.div)`
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  color: #ff4d4d;
  padding: 1rem;
  border-radius: 12px;
  font-size: 0.85rem;
  margin-bottom: 1.5rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const FooterText = styled.p`
  text-align: center;
  margin-top: 2rem;
  font-size: 0.85rem;
  color: var(--text-dim);
  
  a {
    color: var(--primary);
    text-decoration: none;
    font-weight: 600;
    &:hover { text-decoration: underline; }
  }
`;

export const AdminSignup: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', org_name: '', org_domain: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{8,72}$/;
    if (!passwordRegex.test(formData.password)) {
      setError('REQUISITE_FAILURE: Password complexity not met.');
      return;
    }
    setLoading(true); setError('');
    try {
      const res = await adminSignup(formData);
      if (res.detail) setError(res.detail);
      else {
        login(res.access_token, res.name, res.role, res.org_name);
        navigate('/admin');
      }
    } catch (err) { setError('LINK_FAILURE: Uplink unreachable.'); }
    finally { setLoading(false); }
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
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Title>ADMIN_INIT</Title>
        <Subtitle>ESTABLISH NEW CORE ORGANIZATION</Subtitle>
        
        {error && (
          <ErrorMsg initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <Shield size={16} />
            {error}
          </ErrorMsg>
        )}
        
        <Form onSubmit={handleSubmit}>
          <InputWrapper>
            <User className="icon" size={18} />
            <Input 
              required
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="OPERATOR_NAME"
            />
          </InputWrapper>

          <InputWrapper>
            <Mail className="icon" size={18} />
            <Input 
              type="email" 
              required
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              placeholder="UPLINK_EMAIL"
            />
          </InputWrapper>
          
          <InputWrapper>
            <Lock className="icon" size={18} />
            <Input 
              type="password" 
              required
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              placeholder="SECURITY_PHRASE"
            />
          </InputWrapper>

          <InputWrapper>
            <Building2 className="icon" size={18} />
            <Input 
              required
              value={formData.org_name}
              onChange={(e) => setFormData({...formData, org_name: e.target.value})}
              placeholder="ORG_IDENTIFIER"
            />
          </InputWrapper>

          <InputWrapper>
            <Globe className="icon" size={18} />
            <Input 
              required
              value={formData.org_domain}
              onChange={(e) => setFormData({...formData, org_domain: e.target.value})}
              placeholder="ORG_DOMAIN (e.g. acme.com)"
            />
          </InputWrapper>
          
          <Button 
            type="submit" 
            disabled={loading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {loading ? <Loader2 size={18} className="spin" /> : <Sparkles size={18} />}
            INITIALIZE_ORG
          </Button>
        </Form>
        
        <FooterText>
          LINKED_IDENTITY_EXISTS? <Link to="/login">ACCESS_PORTAL</Link>
        </FooterText>
      </Card>

      <div style={{ position: 'absolute', top: '10%', right: '10%', width: '400px', height: '400px', background: 'var(--primary-glow)', filter: 'blur(150px)', opacity: 0.1 }} />
      <div style={{ position: 'absolute', bottom: '10%', left: '10%', width: '300px', height: '300px', background: 'var(--secondary-glow)', filter: 'blur(150px)', opacity: 0.05 }} />
    </Container>
  );
};

