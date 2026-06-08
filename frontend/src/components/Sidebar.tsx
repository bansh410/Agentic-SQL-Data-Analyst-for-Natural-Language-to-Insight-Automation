import React from 'react';
import styled from 'styled-components';
import {
  LogOut, User as UserIcon, Database as DbIcon,
  ChevronDown, ChevronRight, FileSpreadsheet, TableProperties,
  Hash, Type, Calendar, Cpu, Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchDatabases } from '../api';
import type { TenantDatabase } from '../api';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api';

// ─── Layout ───────────────────────────────────────────────────────────────────

const SidebarContainer = styled(motion.aside)`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-panel);
  backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  border-radius: 24px;
  overflow: hidden;
  box-shadow: var(--shadow-glass);
`;

const SidebarHeader = styled.div`
  padding: 2rem 1.5rem;
  border-bottom: 1px solid var(--glass-border);
  position: relative;
  
  &::after {
    content: '';
    position: absolute;
    bottom: -1px;
    left: 0;
    width: 40px;
    height: 1px;
    background: var(--primary);
    box-shadow: 0 0 10px var(--primary-glow);
  }
`;

const Brand = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
  
  h2 {
    font-family: var(--font-heading);
    font-size: 1.1rem;
    background: linear-gradient(90deg, var(--text-primary), var(--primary));
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    letter-spacing: 1px;
  }
`;

const OrgTag = styled.div`
  font-size: 0.7rem;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 2px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const DBSection = styled.div`
  padding: 1.5rem;
`;

const Label = styled.div`
  font-size: 0.65rem;
  font-weight: 700;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 1.5px;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const SelectTrigger = styled(motion.div)<{ $isOpen: boolean }>`
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid ${p => p.$isOpen ? 'var(--primary)' : 'var(--glass-border)'};
  border-radius: 12px;
  padding: 0.85rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.3s;
  
  &:hover {
    background: rgba(255, 255, 255, 0.05);
    border-color: var(--primary-glow);
  }
`;

const DropdownList = styled(motion.div)`
  margin-top: 0.5rem;
  background: var(--bg-panel);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0,0,0,0.25);
  z-index: 50;
`;

const DropdownItem = styled(motion.div)<{ $active: boolean }>`
  padding: 0.75rem 1rem;
  font-size: 0.85rem;
  color: ${p => p.$active ? 'var(--primary)' : 'var(--text-secondary)'};
  background: ${p => p.$active ? 'rgba(0, 242, 255, 0.05)' : 'transparent'};
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
  
  &:hover {
    background: var(--glass);
    color: var(--text-primary);
  }
`;

const SchemaArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0 1.5rem 1.5rem;
`;

const TableItem = styled(motion.div)<{ $isOpen?: boolean }>`
  margin-bottom: 0.75rem;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid ${p => p.$isOpen ? 'var(--primary)' : 'var(--glass-border)'};
  transition: all 0.3s;
  
  &:hover {
    border-color: var(--primary-glow);
    box-shadow: 0 0 10px rgba(0, 242, 255, 0.05);
  }
`;

const TableHeader = styled(motion.div)<{ $isOpen: boolean }>`
  padding: 0.75rem 1rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: ${p => p.$isOpen ? 'rgba(255, 255, 255, 0.03)' : 'transparent'};
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 500;
  color: ${p => p.$isOpen ? 'var(--primary)' : 'var(--text-secondary)'};
`;

const ColumnList = styled(motion.div)`
  padding: 0.5rem 0;
  border-top: 1px solid var(--glass-border);
`;

const ColumnRow = styled.div`
  padding: 0.4rem 1rem 0.4rem 2.5rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.75rem;
  color: var(--text-dim);
  
  span { flex: 1; }
`;

const TypeTag = styled.span<{ $type: string }>`
  font-size: 0.6rem;
  font-family: var(--font-heading);
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-dim);
`;

const Footer = styled.div`
  padding: 1.5rem;
  border-top: 1px solid var(--glass-border);
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const UserBox = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  
  .avatar {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: linear-gradient(135deg, var(--primary), var(--secondary));
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-on-primary);
  }
  
  .details {
    display: flex;
    flex-direction: column;
    
    .name { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); }
    .role { font-size: 0.65rem; color: var(--text-dim); text-transform: uppercase; }
  }
`;

const ActionButton = styled(motion.button)`
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--glass-border);
  color: var(--text-dim);
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:hover {
    color: var(--error);
    border-color: rgba(239, 68, 68, 0.2);
    background: rgba(239, 68, 68, 0.05);
  }
`;

// ─── Data Types Helper ────────────────────────────────────────────────────────

function getColumnIcon(dataType: string) {
  const t = dataType.toUpperCase();
  if (t.includes('INT') || t.includes('FLOAT') || t.includes('DOUBLE')) return <Hash size={12} />;
  if (t.includes('DATE') || t.includes('TIME')) return <Calendar size={12} />;
  return <Type size={12} />;
}

interface SchemaTable {
  table_name: string;
  columns: { column_name: string; data_type: string }[];
}

async function fetchSchemaInfo(dbId: number): Promise<SchemaTable[]> {
  const saved = localStorage.getItem('auth_user');
  let token = '';
  if (saved) { try { token = JSON.parse(saved).token; } catch { /* */ } }
  const res = await fetch(`${API_URL}/databases/${dbId}/schema`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) return [];
  return await res.json();
}

interface SidebarProps {
  onSelectDatabase: (id: number) => void;
  selectedDatabaseId: number | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ onSelectDatabase, selectedDatabaseId }) => {
  const { user, logout } = useAuth();
  const [databases, setDatabases] = React.useState<TenantDatabase[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);
  const [schema, setSchema] = React.useState<SchemaTable[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [openTables, setOpenTables] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    fetchDatabases().then(data => {
      setDatabases(data);
      if (data.length > 0 && !selectedDatabaseId) {
        onSelectDatabase(data[0].id);
      }
    });
  }, []);

  React.useEffect(() => {
    if (!selectedDatabaseId) return;
    setLoading(true);
    fetchSchemaInfo(selectedDatabaseId)
      .then(s => { 
        setSchema(s); 
        if (s.length > 0) setOpenTables(new Set([s[0].table_name])); 
      })
      .finally(() => setLoading(false));
  }, [selectedDatabaseId]);

  const toggleTable = (name: string) => {
    setOpenTables(prev => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  };

  const selectedDb = databases.find(d => d.id === selectedDatabaseId);

  return (
    <SidebarContainer
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <SidebarHeader>
        <Brand>
          <Cpu size={20} color="var(--primary)" />
          <h2>CORE ENGINE</h2>
        </Brand>
        <OrgTag>
          <Layers size={10} />
          {user?.org_name || 'SYSTEM_NODE'}
        </OrgTag>
      </SidebarHeader>

      <DBSection>
        <Label>DATABASE_LINK</Label>
        <SelectTrigger 
          $isOpen={isDropdownOpen}
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          whileTap={{ scale: 0.98 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {selectedDb?.name.includes('schema') ? <FileSpreadsheet size={16} color="var(--success)" /> : <DbIcon size={16} color="var(--primary)" />}
            <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{selectedDb?.name || 'INITIALIZING...'}</span>
          </div>
          <ChevronDown size={14} style={{ transform: isDropdownOpen ? 'rotate(180deg)' : 'none' }} />
        </SelectTrigger>
        
        <AnimatePresence>
          {isDropdownOpen && (
            <DropdownList
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {databases.map(db => (
                <DropdownItem
                  key={db.id}
                  $active={db.id === selectedDatabaseId}
                  onClick={() => { onSelectDatabase(db.id); setIsDropdownOpen(false); }}
                >
                  <DbIcon size={14} />
                  {db.name}
                </DropdownItem>
              ))}
            </DropdownList>
          )}
        </AnimatePresence>
      </DBSection>

      <SchemaArea>
        <Label>SCHEMA_EXPLORER</Label>
        {loading ? (
          <div style={{ padding: '1rem', color: 'var(--text-dim)', fontSize: '0.8rem' }}>SYNCING...</div>
        ) : (
          schema.map(table => (
            <TableItem key={table.table_name} $isOpen={openTables.has(table.table_name)}>
              <TableHeader 
                $isOpen={openTables.has(table.table_name)}
                onClick={() => toggleTable(table.table_name)}
              >
                {openTables.has(table.table_name) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <TableProperties size={14} />
                {table.table_name}
              </TableHeader>
              
              <AnimatePresence>
                {openTables.has(table.table_name) && (
                  <ColumnList
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    {table.columns.map(col => (
                      <ColumnRow key={col.column_name}>
                        {getColumnIcon(col.data_type)}
                        <span>{col.column_name}</span>
                        <TypeTag $type={col.data_type}>{col.data_type.split('(')[0]}</TypeTag>
                      </ColumnRow>
                    ))}
                  </ColumnList>
                )}
              </AnimatePresence>
            </TableItem>
          ))
        )}
      </SchemaArea>

      <Footer>
        <UserBox>
          <div className="avatar">
            <UserIcon size={16} />
          </div>
          <div className="details">
            <span className="name">{user?.name}</span>
            <span className="role">{user?.role}</span>
          </div>
        </UserBox>
        <ActionButton 
          onClick={logout}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <LogOut size={16} />
        </ActionButton>
      </Footer>
    </SidebarContainer>
  );
};

