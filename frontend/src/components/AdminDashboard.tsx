import React, { useState } from 'react';
import styled from 'styled-components';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  Database, Upload, Code, CheckCircle, AlertCircle, LogOut, 
  Plus, Trash2, RotateCcw, Edit2, FileSpreadsheet,
  Shield, Terminal, Loader2, Sun, Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchDatabases, fetchDeletedDatabases, addDatabase, updateDatabase, deleteDatabase, restoreDatabase, uploadExcelDatabase } from '../api';
import type { TenantDatabase } from '../api';
import { SpotlightCard } from './SpotlightCard';

// ─── Layout ────────────────────────────────────────────────────────────────────

const Container = styled.div`
  display: flex;
  min-height: 100vh;
  width: 100vw;
  background: var(--bg-dark);
  padding: 1.5rem;
  gap: 1.5rem;
  position: relative;
  overflow-x: hidden;
`;

const Sidebar = styled(motion.aside)`
  width: 300px;
  background: var(--bg-panel);
  backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  border-radius: 24px;
  padding: 2.5rem;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-glass);
  z-index: 10;
`;

const MainContent = styled(motion.main)`
  flex: 1;
  background: var(--bg-panel);
  backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  border-radius: 24px;
  padding: 3rem;
  box-shadow: var(--shadow-glass);
  overflow-y: auto;
  position: relative;
`;

const Brand = styled.div`
  margin-bottom: 3.5rem;
  
  .label {
    font-size: 0.65rem;
    font-family: var(--font-heading);
    color: var(--text-dim);
    text-transform: uppercase;
    letter-spacing: 2px;
    margin-bottom: 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  
  h1 {
    font-size: 1.5rem;
    font-family: var(--font-heading);
    color: var(--text-primary);
    letter-spacing: 1px;
    background: linear-gradient(90deg, var(--text-primary), var(--primary));
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }
`;

const Nav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  flex: 1;
`;

const NavItem = styled(motion.button)<{ $active?: boolean }>`
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
  border-radius: 14px;
  border: 1px solid ${p => p.$active ? 'var(--primary)' : 'transparent'};
  background: ${p => p.$active ? 'rgba(0, 242, 255, 0.05)' : 'transparent'};
  color: ${p => p.$active ? 'var(--primary)' : 'var(--text-secondary)'};
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 500;
  transition: all 0.3s;
  
  &:hover {
    background: var(--glass);
    color: var(--text-primary);
  }
`;

const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2.5rem;
  
  h2 {
    font-size: 1.5rem;
    font-family: var(--font-heading);
    color: var(--text-primary);
    display: flex;
    align-items: center;
    gap: 1rem;
  }
`;

const ActionButton = styled(motion.button)`
  background: var(--primary);
  color: var(--text-on-primary);
  border: none;
  border-radius: 12px;
  padding: 0.85rem 1.5rem;
  font-weight: 700;
  font-family: var(--font-heading);
  text-transform: uppercase;
  font-size: 0.75rem;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  box-shadow: 0 0 20px var(--primary-glow);
  cursor: pointer;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 2rem;
`;

const Card = styled(SpotlightCard)`
  padding: 2rem;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
  
  &:hover {
    border-color: var(--primary);
    background: rgba(0, 242, 255, 0.02);
    box-shadow: 0 0 30px rgba(0, 242, 255, 0.05);
  }
  
  .card-icon {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.03);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--primary);
    margin-bottom: 1.5rem;
  }
  
  h3 {
    font-family: var(--font-heading);
    font-size: 1.1rem;
    color: var(--text-primary);
    margin-bottom: 0.5rem;
  }
  
  .meta {
    font-size: 0.75rem;
    color: var(--text-dim);
    font-family: var(--font-heading);
    margin-bottom: 2rem;
    span { color: var(--primary); }
  }
`;

const CardActions = styled.div`
  display: flex;
  gap: 0.75rem;
`;

const IconButton = styled(motion.button)<{ $danger?: boolean }>`
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--glass-border);
  color: ${p => p.$danger ? 'var(--error)' : 'var(--text-dim)'};
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  
  &:hover {
    color: ${p => p.$danger ? '#fff' : 'var(--primary)'};
    background: ${p => p.$danger ? 'var(--error)' : 'rgba(0, 242, 255, 0.05)'};
    border-color: ${p => p.$danger ? 'var(--error)' : 'var(--primary)'};
  }
`;

// ─── Modal Components ──────────────────────────────────────────────────────

const ModalOverlay = styled(motion.div)`
  position: fixed;
  inset: 0;
  background: rgba(2, 4, 10, 0.8);
  backdrop-filter: blur(30px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
`;

const ModalContainer = styled(motion.div)`
  background: var(--bg-panel);
  border: 1px solid var(--glass-border);
  border-radius: 32px;
  width: 100%;
  max-width: 700px;
  padding: 3rem;
  box-shadow: var(--shadow-glass);
`;

const InputGroup = styled.div`
  margin-bottom: 2rem;
  label {
    display: block;
    font-size: 0.65rem;
    font-family: var(--font-heading);
    color: var(--text-dim);
    margin-bottom: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  input, textarea {
    width: 100%;
    background: rgba(0, 0, 0, 0.1);
    border: 1px solid var(--glass-border);
    border-radius: 14px;
    padding: 1rem;
    color: var(--text-primary);
    font-family: var(--font-main);
    outline: none;
    transition: all 0.3s;
    
    &:focus {
      border-color: var(--primary);
      box-shadow: 0 0 15px var(--primary-glow);
    }
  }
  textarea { height: 200px; font-family: 'Fira Code', monospace; font-size: 0.85rem; }
`;

const TabBar = styled.div`
  display: flex;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 12px;
  padding: 0.25rem;
  gap: 0.25rem;
  margin-bottom: 2rem;
`;

const Tab = styled.button<{ $active: boolean }>`
  flex: 1;
  background: ${p => p.$active ? 'rgba(255, 255, 255, 0.05)' : 'transparent'};
  border: 1px solid ${p => p.$active ? 'var(--glass-border)' : 'transparent'};
  color: ${p => p.$active ? 'var(--text-primary)' : 'var(--text-dim)'};
  padding: 0.75rem;
  border-radius: 10px;
  font-family: var(--font-heading);
  font-size: 0.7rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  transition: all 0.3s;
`;

const DropZone = styled(motion.label)<{ $hasFile: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  border: 2px dashed ${p => p.$hasFile ? 'var(--primary)' : 'var(--glass-border)'};
  border-radius: 20px;
  padding: 3rem;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.02);
  
  p { color: var(--text-dim); font-size: 0.85rem; text-align: center; }
  .icon-box {
    width: 60px; height: 60px; border-radius: 50%;
    background: rgba(0, 242, 255, 0.05);
    display: flex; align-items: center; justify-content: center;
    color: var(--primary);
  }
`;

type ViewState = 'active' | 'recycle';
type UploadMode = 'sql' | 'excel';

export const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [view, setView] = useState<ViewState>('active');
  const [databases, setDatabases] = useState<TenantDatabase[]>([]);
  const [deletedDatabases, setDeletedDatabases] = useState<TenantDatabase[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', msg: string } | null>(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDb, setEditingDb] = useState<TenantDatabase | null>(null);
  const [dbName, setDbName] = useState('');
  const [sql, setSql] = useState('');
  const [uploadMode, setUploadMode] = useState<UploadMode>('sql');
  const [excelFile, setExcelFile] = useState<File | null>(null);

  const refreshData = async () => {
    try {
      const active = await fetchDatabases();
      const deleted = await fetchDeletedDatabases();
      setDatabases(active);
      setDeletedDatabases(deleted);
    } catch (err) { console.error(err); }
  };

  React.useEffect(() => { refreshData(); }, []);

  const openAddModal = () => {
    setEditingDb(null); setDbName(''); setSql(''); setExcelFile(null); setUploadMode('sql'); setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!dbName.trim()) return;
    setLoading(true); setStatus(null);
    try {
      if (uploadMode === 'excel') {
        if (!excelFile) throw new Error('NO_FILE_DETECTED');
        await uploadExcelDatabase(dbName, excelFile);
      } else if (editingDb) {
        await updateDatabase(editingDb.id, dbName, sql);
      } else {
        await addDatabase(dbName, sql);
      }
      setStatus({ type: 'success', msg: 'SYSTEM_SYNC_COMPLETE' });
      setIsModalOpen(false); refreshData();
    } catch (err: any) {
      setStatus({ type: 'error', msg: err?.message || 'PROTOCOL_FAILURE' });
    } finally { setLoading(false); }
  };

  return (
    <Container>
      <Sidebar
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
      >
        <Brand>
          <div className="label"><Shield size={12} /> CORE_ADMIN</div>
          <h1>{user?.org_name || 'WORKSPACE'}</h1>
        </Brand>
        
        <Nav>
          <NavItem $active={view === 'active'} onClick={() => setView('active')}>
            <Database size={18} /> WORKSPACES
          </NavItem>
          <NavItem $active={view === 'recycle'} onClick={() => setView('recycle')}>
            <Trash2 size={18} /> RECYCLE_BIN
          </NavItem>
          <NavItem onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            {theme === 'dark' ? 'LIGHT_MODE' : 'DARK_MODE'}
          </NavItem>
        </Nav>
        
        <NavItem onClick={logout} style={{ color: 'var(--error)', marginTop: 'auto' }}>
          <LogOut size={18} /> SHUTDOWN
        </NavItem>
      </Sidebar>
      
      <MainContent
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <AnimatePresence>
          {status && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{ 
                background: status.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                border: `1px solid ${status.type === 'error' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`,
                padding: '1rem 1.5rem', borderRadius: '14px', marginBottom: '2rem',
                color: status.type === 'error' ? '#ff4d4d' : '#10b981',
                fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.75rem'
              }}
            >
              {status.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
              {status.msg}
            </motion.div>
          )}
        </AnimatePresence>

        <SectionHeader>
          <h2>{view === 'active' ? 'ACTIVE_NODES' : 'DELETED_NODES'}</h2>
          {view === 'active' && (
            <ActionButton 
              onClick={openAddModal}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Plus size={18} /> INITIALIZE_DB
            </ActionButton>
          )}
        </SectionHeader>

        <Grid>
          {(view === 'active' ? databases : deletedDatabases).map(db => (
            <Card key={db.id} layout>
              <div className="card-icon">
                {db.name.includes('schema') ? <FileSpreadsheet size={20} /> : <Database size={20} />}
              </div>
              <h3>{db.name}</h3>
              <div className="meta">
                ID: <span>{db.id}</span> • CREATED: <span>{new Date(db.created_at).toLocaleDateString()}</span>
              </div>
              <CardActions>
                {view === 'active' ? (
                  <>
                    <IconButton onClick={() => { setEditingDb(db); setDbName(db.name); setIsModalOpen(true); }}><Edit2 size={14} /></IconButton>
                    <IconButton $danger onClick={async () => { await deleteDatabase(db.id); refreshData(); }}><Trash2 size={14} /></IconButton>
                  </>
                ) : (
                  <IconButton onClick={async () => { await restoreDatabase(db.id); refreshData(); }}><RotateCcw size={14} /></IconButton>
                )}
              </CardActions>
            </Card>
          ))}
        </Grid>
      </MainContent>

      <AnimatePresence>
        {isModalOpen && (
          <ModalOverlay
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setIsModalOpen(false)}
          >
            <ModalContainer
              onClick={e => e.stopPropagation()}
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
            >
              <Brand style={{ marginBottom: '2rem' }}>
                <div className="label"><Terminal size={12} /> PROTOCOL_INIT</div>
                <h2>{editingDb ? 'MODIFY_WORKSPACE' : 'CREATE_WORKSPACE'}</h2>
              </Brand>

              <InputGroup>
                <label>IDENTIFIER_NAME</label>
                <input type="text" value={dbName} onChange={e => setDbName(e.target.value)} placeholder="ENTER_NAME" />
              </InputGroup>

              {!editingDb && (
                <TabBar>
                  <Tab $active={uploadMode === 'sql'} onClick={() => setUploadMode('sql')}><Code size={14} /> SQL_SCHEMA</Tab>
                  <Tab $active={uploadMode === 'excel'} onClick={() => setUploadMode('excel')}><FileSpreadsheet size={14} /> EXCEL_UPLOAD</Tab>
                </TabBar>
              )}

              {uploadMode === 'sql' ? (
                <InputGroup>
                  <label>DDL_COMMANDS</label>
                  <textarea value={sql} onChange={e => setSql(e.target.value)} placeholder="CREATE TABLE...;" />
                </InputGroup>
              ) : (
                <DropZone $hasFile={!!excelFile} whileHover={{ scale: 1.02 }}>
                   <div className="icon-box"><FileSpreadsheet size={24} /></div>
                   <p>{excelFile ? excelFile.name : 'DRAG_FILE_OR_CLICK_TO_BROWSE'}</p>
                   <input type="file" style={{ display: 'none' }} onChange={e => setExcelFile(e.target.files?.[0] || null)} />
                </DropZone>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '2.5rem' }}>
                <ActionButton 
                  style={{ background: 'transparent', color: 'var(--text-dim)', boxShadow: 'none', border: '1px solid var(--glass-border)' }}
                  onClick={() => setIsModalOpen(false)}
                >CANCEL</ActionButton>
                <ActionButton onClick={handleSubmit} disabled={loading}>
                  {loading ? <Loader2 className="spin" size={16} /> : <Upload size={16} />}
                  EXECUTE_PROTOCOL
                </ActionButton>
              </div>
            </ModalContainer>
          </ModalOverlay>
        )}
      </AnimatePresence>

      <div style={{ position: 'absolute', bottom: '-10%', left: '-5%', width: '600px', height: '600px', background: 'var(--primary-glow)', filter: 'blur(200px)', opacity: 0.05 }} />
    </Container>
  );
};

