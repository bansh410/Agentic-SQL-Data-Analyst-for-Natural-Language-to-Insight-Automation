import React, { useState, useRef, useMemo } from 'react';
import styled from 'styled-components';
import {
  Send, Loader2,
  Lightbulb, X, TrendingUp, Activity,
  ChevronRight, LayoutDashboard,
  Bot, User, Sparkles, Terminal, Table2, Hash, Columns3,
  FileText, Zap, BarChart2, PieChart, LineChart, ScatterChart, BarChart
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { type ChatResponse, fetchChat } from '../api';
import { ChartRenderer } from './ChartRenderer';
import { SpotlightCard } from './SpotlightCard';

// ─── Layout ──────────────────────────────────────────────────────────────────

const ChatContainer = styled.main`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: transparent;
  position: relative;
  overflow: hidden;
`;

const MessagesArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 2.5rem;
  scroll-behavior: smooth;
`;

// ─── Message Bubbles ─────────────────────────────────────────────────────────

const MessageWrapper = styled(motion.div)<{ $sender: 'user' | 'ai' }>`
  align-self: ${p => p.$sender === 'user' ? 'flex-end' : 'flex-start'};
  max-width: 85%;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const BubbleHeader = styled.div<{ $sender: 'user' | 'ai' }>`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.7rem;
  font-family: var(--font-heading);
  color: var(--text-dim);
  flex-direction: ${p => p.$sender === 'user' ? 'row-reverse' : 'row'};
  text-transform: uppercase;
  letter-spacing: 1.5px;
`;

const Bubble = styled.div<{ $sender: 'user' | 'ai' }>`
  padding: 1.25rem 1.75rem;
  border-radius: ${p => p.$sender === 'user' ? '24px 24px 4px 24px' : '4px 24px 24px 24px'};
  background: ${p => p.$sender === 'user' ? 'rgba(0, 242, 255, 0.05)' : 'rgba(255, 255, 255, 0.02)'};
  border: 1px solid ${p => p.$sender === 'user' ? 'rgba(0, 242, 255, 0.2)' : 'var(--glass-border)'};
  color: var(--text-primary);
  font-size: 0.95rem;
  line-height: 1.6;
  position: relative;
  box-shadow: ${p => p.$sender === 'user' ? '0 0 20px rgba(0, 242, 255, 0.05)' : 'none'};
  
  &::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0; bottom: 0;
    background: radial-gradient(circle at top left, ${p => p.$sender === 'user' ? 'rgba(0, 242, 255, 0.1)' : 'rgba(255, 255, 255, 0.05)'} 0%, transparent 100%);
    pointer-events: none;
    border-radius: inherit;
  }
`;

const ActionButton = styled(motion.button)`
  background: linear-gradient(135deg, rgba(0, 242, 255, 0.08), rgba(255, 0, 229, 0.04));
  border: 1px solid var(--primary-glow);
  border-radius: 12px;
  padding: 0.75rem 1.25rem;
  color: var(--primary);
  font-family: var(--font-heading);
  font-size: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
  margin-top: 0.5rem;
  align-self: flex-start;
  transition: all 0.3s;
  letter-spacing: 1px;
  
  &:hover {
    background: rgba(0, 242, 255, 0.12);
    border-color: var(--primary);
    box-shadow: 0 0 20px var(--primary-glow);
    color: #fff;
  }
`;

// ─── Modal Components ─────────────────────────────────────────────────────────

const ModalOverlay = styled(motion.div)`
  position: fixed;
  inset: 0;
  background: rgba(2, 4, 10, 0.85);
  backdrop-filter: blur(40px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
`;

const ModalContainer = styled(motion.div)`
  width: 100%;
  max-width: 1400px;
  height: 94vh;
  background: var(--bg-panel);
  border: 1px solid var(--glass-border);
  border-radius: 32px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 60px 120px rgba(0,0,0,0.9), 0 0 0 1px rgba(0,242,255,0.05);
`;

const ModalHeader = styled.div`
  padding: 1.5rem 2.5rem;
  border-bottom: 1px solid var(--glass-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(0,0,0,0.2);
  flex-shrink: 0;

  .title-area {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;

    .label {
      font-size: 0.6rem;
      font-family: var(--font-heading);
      color: var(--primary);
      text-transform: uppercase;
      letter-spacing: 2px;
      display: flex;
      align-items: center;
      gap: 0.5rem;

      &::before {
        content: '';
        width: 6px; height: 6px;
        border-radius: 50%;
        background: var(--primary);
        box-shadow: 0 0 8px var(--primary-glow);
        animation: pulse 2s infinite;
      }

      @keyframes pulse {
        0%,100% { opacity: 0.4; } 50% { opacity: 1; }
      }
    }

    h2 {
      font-family: var(--font-heading);
      font-size: 1.4rem;
      color: var(--text-primary);
      letter-spacing: 1px;
    }

    .intent {
      font-size: 0.8rem;
      color: var(--text-dim);
      letter-spacing: 0.5px;
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 1rem;
  }
`;

const StatPill = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  border: 1px solid var(--glass-border);
  background: rgba(255,255,255,0.03);
  font-size: 0.7rem;
  font-family: var(--font-heading);
  color: var(--text-dim);
  letter-spacing: 1px;

  strong {
    color: var(--primary);
    font-size: 0.9rem;
  }
`;

const CloseButton = styled(motion.button)`
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  width: 40px; height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
  cursor: pointer;

  &:hover {
    background: rgba(239, 68, 68, 0.15);
    border-color: var(--error);
    color: #fff;
    box-shadow: 0 0 15px rgba(239, 68, 68, 0.3);
  }
`;

// ─── Single-Page Report Body ──────────────────────────────────────────────────

const ReportBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 2.5rem;

  &::-webkit-scrollbar { width: 6px; }
  &::-webkit-scrollbar-track { background: transparent; }
  &::-webkit-scrollbar-thumb { background: var(--glass-border); border-radius: 6px; }
  &::-webkit-scrollbar-thumb:hover { background: var(--primary); }
`;

// ── Section Label ──
const SectionLabel = styled.div`
  font-size: 0.6rem;
  font-family: var(--font-heading);
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 2px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--glass-border);
`;

// ── Summary Stats Row ──
const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.25rem;
`;

const StatCard = styled(SpotlightCard)`
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;

  .s-label {
    font-size: 0.6rem;
    font-family: var(--font-heading);
    color: var(--text-dim);
    text-transform: uppercase;
    letter-spacing: 1.5px;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .s-value {
    font-size: 2rem;
    font-family: var(--font-heading);
    color: var(--text-primary);
    text-shadow: 0 0 20px var(--primary-glow);
    line-height: 1;
  }

  .s-sub {
    font-size: 0.72rem;
    color: var(--text-secondary);
    line-height: 1.5;
  }
`;

// ── Insight + Explanation Row ──
const InsightRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
`;

const InsightBlock = styled(SpotlightCard)`
  padding: 1.75rem;

  .text {
    font-size: 0.92rem;
    color: var(--text-secondary);
    line-height: 1.8;
  }
`;

// ── Charts Section ──
const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
`;

const ChartCard = styled(SpotlightCard)`
  padding: 1.75rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 320px;

  .chart-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;

    .chart-title {
      font-size: 0.65rem;
      font-family: var(--font-heading);
      color: var(--text-dim);
      text-transform: uppercase;
      letter-spacing: 1.5px;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .chart-badge {
      font-size: 0.55rem;
      font-family: var(--font-heading);
      color: var(--primary);
      background: rgba(0,242,255,0.08);
      border: 1px solid rgba(0,242,255,0.2);
      border-radius: 20px;
      padding: 0.25rem 0.75rem;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
  }

  .chart-inner {
    flex: 1;
    min-height: 0;
    position: relative;
  }
`;

const WideChartCard = styled(ChartCard)`
  grid-column: span 2;
  height: 340px;
`;

// ── Data Table ──
const TableScrollArea = styled.div`
  overflow: auto;
  border-radius: 16px;
  border: 1px solid var(--glass-border);
  max-height: 420px;

  &::-webkit-scrollbar { width: 6px; height: 6px; }
  &::-webkit-scrollbar-track { background: transparent; }
  &::-webkit-scrollbar-thumb { background: var(--glass-border); border-radius: 6px; }
  &::-webkit-scrollbar-thumb:hover { background: var(--primary); }
`;

const DataTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;

  thead {
    position: sticky;
    top: 0;
    z-index: 5;
    background: rgba(10, 12, 20, 0.95);
    backdrop-filter: blur(10px);
  }

  thead th {
    text-align: left;
    padding: 0.85rem 1.5rem;
    font-family: var(--font-heading);
    font-size: 0.58rem;
    color: var(--text-dim);
    text-transform: uppercase;
    letter-spacing: 1.5px;
    border-bottom: 1px solid var(--glass-border);
    white-space: nowrap;

    &:first-child {
      color: var(--primary);
      padding-left: 2rem;
    }
  }

  tbody tr {
    border-bottom: 1px solid rgba(255,255,255,0.03);
    transition: background 0.15s;

    &:hover { background: rgba(0, 242, 255, 0.025); }
    &:last-child { border-bottom: none; }
  }

  tbody td {
    padding: 0.7rem 1.5rem;
    color: var(--text-secondary);
    white-space: nowrap;
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;

    &:first-child {
      color: var(--text-primary);
      font-weight: 500;
      padding-left: 2rem;
    }
  }
`;

// ── SQL Block ──
const SqlBlock = styled(SpotlightCard)`
  padding: 2rem;

  pre {
    background: #000;
    border: 1px solid var(--primary-glow);
    border-radius: 16px;
    padding: 1.75rem;
    font-size: 0.85rem;
    color: var(--primary);
    overflow-x: auto;
    line-height: 1.8;
    font-family: 'Fira Code', 'Courier New', monospace;
    white-space: pre-wrap;
    word-break: break-word;
    box-shadow: 0 0 30px rgba(0,242,255,0.05) inset;
    margin: 0;
  }
`;

// ─── Input Area ──────────────────────────────────────────────────────────────

const InputContainer = styled.div`
  padding: 2rem 2.5rem;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid var(--glass-border);
`;

const Form = styled.form`
  display: flex;
  gap: 1rem;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--glass-border);
  border-radius: 20px;
  padding: 0.75rem 1rem;
  transition: all 0.3s;

  &:focus-within {
    background: rgba(255, 255, 255, 0.05);
    border-color: var(--primary-glow);
    box-shadow: 0 0 20px rgba(0, 242, 255, 0.05);
  }
`;

const InputField = styled.input`
  flex: 1;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 1rem;
  padding: 0.5rem 1rem;
  outline: none;

  &::placeholder { color: var(--text-dim); }
`;

const SendButton = styled(motion.button)`
  width: 48px; height: 48px;
  border-radius: 16px;
  background: var(--primary);
  color: var(--text-on-primary);
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 0 15px var(--primary-glow);

  &:disabled { opacity: 0.5; filter: grayscale(1); box-shadow: none; }
`;

// ─── Mini ChartRenderer (single chart forced to a type) ───────────────────────

import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Bar, Line, Doughnut, Scatter } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const CYBER_PALETTE = [
  'rgba(0, 242, 255, 0.7)', 'rgba(255, 0, 255, 0.7)', 'rgba(0, 255, 136, 0.7)',
  'rgba(255, 238, 0, 0.7)', 'rgba(255, 102, 0, 0.7)', 'rgba(187, 0, 255, 0.7)',
];
const CYBER_BORDER = [
  'rgba(0, 242, 255, 1)', 'rgba(255, 0, 255, 1)', 'rgba(0, 255, 136, 1)',
  'rgba(255, 238, 0, 1)', 'rgba(255, 102, 0, 1)', 'rgba(187, 0, 255, 1)',
];
const LIGHT_PALETTE = [
  'rgba(2, 132, 199, 0.7)', 'rgba(219, 39, 119, 0.7)', 'rgba(5, 150, 105, 0.7)',
  'rgba(217, 119, 6, 0.7)', 'rgba(79, 70, 229, 0.7)', 'rgba(147, 51, 234, 0.7)',
];
const LIGHT_BORDER = [
  'rgba(2, 132, 199, 1)', 'rgba(219, 39, 119, 1)', 'rgba(5, 150, 105, 1)',
  'rgba(217, 119, 6, 1)', 'rgba(79, 70, 229, 1)', 'rgba(147, 51, 234, 1)',
];

type ChartKind = 'bar' | 'line' | 'pie' | 'scatter';

interface MiniChartProps {
  data: ChatResponse;
  forceType: ChartKind;
  labelCol?: string;
  dataCol?: string;
}

const MiniChart: React.FC<MiniChartProps> = ({ data, forceType, labelCol, dataCol }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const palette = isLight ? LIGHT_PALETTE : CYBER_PALETTE;
  const border  = isLight ? LIGHT_BORDER  : CYBER_BORDER;

  const cols = data.data_columns || [];
  const rows = data.data_rows || [];

  const lCol = labelCol || data.chart_labels_col || cols[0] || '';
  const dCol = dataCol  || data.chart_data_col   || cols[1] || '';

  const labelsIdx = cols.indexOf(lCol);
  const dataIdx   = cols.indexOf(dCol);

  const chartConfig = useMemo(() => {
    if (labelsIdx === -1 || dataIdx === -1 || rows.length === 0) return null;
    const labels    = rows.map(r => String(r[labelsIdx] ?? ''));
    const chartData = rows.map(r => Number(r[dataIdx]) || 0);
    const isPie = forceType === 'pie';
    const isScatter = forceType === 'scatter';

    if (isScatter) {
      return {
        datasets: [{
          label: `${lCol} vs ${dCol}`,
          data: rows.map(r => ({ x: Number(r[labelsIdx]) || 0, y: Number(r[dataIdx]) || 0 })),
          backgroundColor: palette[0], borderColor: border[0],
          pointRadius: 5, pointHoverRadius: 8,
        }]
      };
    }
    return {
      labels,
      datasets: [{
        label: dCol,
        data: chartData,
        backgroundColor: isPie ? palette : palette[0],
        borderColor:     isPie ? border  : border[0],
        borderWidth: forceType === 'line' ? 2 : 1,
        tension: 0.4,
        fill: forceType === 'line',
        borderRadius: forceType === 'bar' ? 6 : 0,
        ...(forceType === 'line' ? {
          backgroundColor: isLight ? 'rgba(2,132,199,0.05)' : 'rgba(0,242,255,0.05)',
          pointBackgroundColor: isLight ? 'rgba(2,132,199,1)' : 'rgba(0,242,255,1)',
          pointBorderColor: isLight ? '#fff' : '#000',
          pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 7,
        } : {}),
      }]
    };
  }, [rows, labelsIdx, dataIdx, forceType, isLight]);

  const baseOptions: any = {
    responsive: true, maintainAspectRatio: false,
    animation: { duration: 800, easing: 'easeOutQuart' },
    plugins: {
      legend: {
        display: forceType === 'pie',
        position: 'right',
        labels: { color: isLight ? 'rgba(15,23,42,0.6)' : 'rgba(255,255,255,0.5)', font: { size: 9, family: 'Orbitron, sans-serif' }, padding: 12 }
      },
      tooltip: {
        backgroundColor: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(2,4,10,0.9)',
        titleColor: isLight ? '#0284c7' : '#00f2ff',
        bodyColor:  isLight ? '#0f172a' : '#fff',
        borderColor: isLight ? 'rgba(15,23,42,0.1)' : 'rgba(0,242,255,0.2)',
        borderWidth: 1, padding: 10, cornerRadius: 10,
        titleFont: { family: 'Orbitron, sans-serif', size: 10 },
        bodyFont:  { family: 'Inter, sans-serif',    size: 11 },
      },
    },
    scales: forceType === 'pie' ? {} : {
      x: {
        ticks: { color: isLight ? 'rgba(15,23,42,0.5)' : 'rgba(255,255,255,0.3)', font: { size: 9, family: 'Inter' }, maxRotation: 30 },
        grid:  { color: isLight ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.03)' },
      },
      y: {
        ticks: { color: isLight ? 'rgba(15,23,42,0.5)' : 'rgba(255,255,255,0.3)', font: { size: 9, family: 'Inter' } },
        grid:  { color: isLight ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.05)' },
        beginAtZero: true,
      },
    }
  };

  if (!chartConfig) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-dim)', fontSize: '0.75rem', fontFamily: 'var(--font-heading)' }}>
      NO DATA
    </div>
  );

  const cfg = chartConfig as any;
  switch (forceType) {
    case 'bar':     return <Bar     data={cfg} options={baseOptions} />;
    case 'line':    return <Line    data={cfg} options={baseOptions} />;
    case 'pie':     return <Doughnut data={cfg} options={baseOptions} />;
    case 'scatter': return <Scatter data={cfg} options={baseOptions} />;
    default:        return <Bar     data={cfg} options={baseOptions} />;
  }
};

// ─── Charts Config: 5 charts with varying types / axes ───────────────────────

function buildChartVariants(data: ChatResponse): Array<{
  type: ChartKind; labelCol: string; dataCol: string; title: string; badge: string; wide?: boolean;
}> {
  const cols = data.data_columns || [];
  const rows = data.data_rows    || [];
  if (cols.length < 2 || rows.length === 0) return [];

  const lCol = data.chart_labels_col || cols[0];
  const dCol = data.chart_data_col   || cols[1];

  // pick a second numeric col if available
  const numericCols = cols.filter(c => rows.some(r => {
    const idx = cols.indexOf(c);
    return !isNaN(Number(r[idx]));
  }));
  const alt = numericCols.find(c => c !== dCol && c !== lCol) || dCol;

  return [
    { type: 'bar',     labelCol: lCol, dataCol: dCol, title: 'Bar Distribution',   badge: 'BAR' },
    { type: 'line',    labelCol: lCol, dataCol: dCol, title: 'Trend Line',          badge: 'LINE' },
    { type: 'pie',     labelCol: lCol, dataCol: dCol, title: 'Composition',         badge: 'DONUT' },
    { type: 'scatter', labelCol: dCol, dataCol: alt,  title: 'Scatter Correlation', badge: 'SCATTER' },
    { type: 'bar',     labelCol: lCol, dataCol: alt,  title: 'Alternate Metric',    badge: 'BAR-2', wide: true },
  ].slice(0, 5);
}

// ─── AI Response Component ────────────────────────────────────────────────────

const AIAssistantResponse: React.FC<{ data: ChatResponse }> = ({ data }) => {
  const [isOpen, setIsOpen] = useState(false);
  const cols = data.data_columns || [];
  const rows = data.data_rows    || [];
  const chartVariants = useMemo(() => buildChartVariants(data), [data]);

  return (
    <>
      <MessageWrapper $sender="ai" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
        <BubbleHeader $sender="ai">
          <Bot size={14} />
          CORE_ANALYST.EXE
        </BubbleHeader>
        <Bubble $sender="ai">{data.insight_summary}</Bubble>
        {cols.length > 0 && (
          <ActionButton
            onClick={() => setIsOpen(true)}
            whileHover={{ x: 5 }}
          >
            <LayoutDashboard size={16} />
            VIEW INTELLIGENCE REPORT
            <ChevronRight size={14} />
          </ActionButton>
        )}
      </MessageWrapper>

      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <ModalOverlay
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
            >
              <ModalContainer
                onClick={e => e.stopPropagation()}
                initial={{ scale: 0.92, y: 30, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.92, y: 30, opacity: 0 }}
                transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              >
                {/* ── Header ── */}
                <ModalHeader>
                  <div className="title-area">
                    <span className="label">Intelligence Report</span>
                    <h2>Query Analysis</h2>
                    <span className="intent">{data.intent}</span>
                  </div>
                  <div className="header-right">
                    <StatPill><Hash size={12} /> Rows <strong>{rows.length.toLocaleString()}</strong></StatPill>
                    <StatPill><Columns3 size={12} /> Cols <strong>{cols.length}</strong></StatPill>
                    <CloseButton
                      onClick={e => { e.stopPropagation(); setIsOpen(false); }}
                      whileHover={{ rotate: 90, scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <X size={18} />
                    </CloseButton>
                  </div>
                </ModalHeader>

                {/* ── Single Scrollable Report Body ── */}
                <ReportBody>

                  {/* 1. Summary Stats */}
                  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                    <SectionLabel><Zap size={12} /> Overview Metrics</SectionLabel>
                    <StatsRow>
                      <StatCard>
                        <div className="s-label"><Hash size={11} /> Row Count</div>
                        <div className="s-value">{rows.length.toLocaleString()}</div>
                        <div className="s-sub">Total records returned by the query</div>
                      </StatCard>
                      <StatCard>
                        <div className="s-label"><Columns3 size={11} /> Columns</div>
                        <div className="s-value">{cols.length}</div>
                        <div className="s-sub">{cols.slice(0, 4).join(', ')}{cols.length > 4 ? '…' : ''}</div>
                      </StatCard>
                      <StatCard>
                        <div className="s-label"><Activity size={11} /> Chart Type</div>
                        <div className="s-value" style={{ fontSize: '1.3rem', textTransform: 'uppercase' }}>{data.chart_type || 'bar'}</div>
                        <div className="s-sub">AI-recommended visualization</div>
                      </StatCard>
                      <StatCard>
                        <div className="s-label"><TrendingUp size={11} /> Query Intent</div>
                        <div className="s-value" style={{ fontSize: '0.85rem', paddingTop: '0.4rem', lineHeight: 1.4 }}>{(data.intent || 'ANALYSIS').substring(0, 30)}</div>
                        <div className="s-sub">Classified query category</div>
                      </StatCard>
                    </StatsRow>
                  </motion.div>

                  {/* 2. AI Insight + Explanation */}
                  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <SectionLabel><Lightbulb size={12} /> AI Insights & Explanation</SectionLabel>
                    <InsightRow>
                      <InsightBlock>
                        <SectionLabel style={{ borderBottom: 'none', marginBottom: '0.75rem', paddingBottom: 0 }}>
                          <Sparkles size={11} /> Insight Summary
                        </SectionLabel>
                        <div className="text">{data.insight_summary}</div>
                      </InsightBlock>
                      <InsightBlock>
                        <SectionLabel style={{ borderBottom: 'none', marginBottom: '0.75rem', paddingBottom: 0 }}>
                          <FileText size={11} /> Detailed Explanation
                        </SectionLabel>
                        <div className="text">{data.explanation}</div>
                      </InsightBlock>
                    </InsightRow>
                  </motion.div>

                  {/* 3. Charts — 4 in grid + 1 wide */}
                  {chartVariants.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                      <SectionLabel><BarChart2 size={12} /> Data Visualizations ({chartVariants.length} Charts)</SectionLabel>
                      <ChartsGrid>
                        {chartVariants.map((cv, i) => {
                          if (cv.wide) {
                            return (
                              <WideChartCard key={i}>
                                <div className="chart-header">
                                  <div className="chart-title">
                                    {cv.type === 'bar'     && <BarChart size={13} />}
                                    {cv.type === 'line'    && <LineChart size={13} />}
                                    {cv.type === 'pie'     && <PieChart size={13} />}
                                    {cv.type === 'scatter' && <ScatterChart size={13} />}
                                    {cv.title}
                                  </div>
                                  <span className="chart-badge">{cv.badge}</span>
                                </div>
                                <div className="chart-inner">
                                  <MiniChart data={data} forceType={cv.type} labelCol={cv.labelCol} dataCol={cv.dataCol} />
                                </div>
                              </WideChartCard>
                            );
                          }
                          return (
                            <ChartCard key={i}>
                              <div className="chart-header">
                                <div className="chart-title">
                                  {cv.type === 'bar'     && <BarChart size={13} />}
                                  {cv.type === 'line'    && <LineChart size={13} />}
                                  {cv.type === 'pie'     && <PieChart size={13} />}
                                  {cv.type === 'scatter' && <ScatterChart size={13} />}
                                  {cv.title}
                                </div>
                                <span className="chart-badge">{cv.badge}</span>
                              </div>
                              <div className="chart-inner">
                                <MiniChart data={data} forceType={cv.type} labelCol={cv.labelCol} dataCol={cv.dataCol} />
                              </div>
                            </ChartCard>
                          );
                        })}
                      </ChartsGrid>
                    </motion.div>
                  )}

                  {/* 4. Data Table */}
                  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <SectionLabel>
                      <Table2 size={12} /> Raw Data — {rows.length.toLocaleString()} Rows × {cols.length} Columns
                    </SectionLabel>
                    <TableScrollArea>
                      {rows.length > 0 ? (
                        <DataTable>
                          <thead>
                            <tr>{cols.map(c => <th key={c}>{c}</th>)}</tr>
                          </thead>
                          <tbody>
                            {rows.map((row, i) => (
                              <motion.tr
                                key={i}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: Math.min(i * 0.01, 0.3) }}
                              >
                                {row.map((cell: any, ci: number) => (
                                  <td key={ci} title={String(cell ?? '')}>{String(cell ?? '—')}</td>
                                ))}
                              </motion.tr>
                            ))}
                          </tbody>
                        </DataTable>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3rem', color: 'var(--text-dim)', gap: '1rem' }}>
                          <Table2 size={36} />
                          <span style={{ fontFamily: 'var(--font-heading)', fontSize: '0.75rem', letterSpacing: '2px' }}>NO ROWS RETURNED</span>
                        </div>
                      )}
                    </TableScrollArea>
                  </motion.div>

                  {/* 5. SQL Query */}
                  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                    <SectionLabel><Terminal size={12} /> Generated SQL Query</SectionLabel>
                    <SqlBlock>
                      <pre>{data.sql}</pre>
                    </SqlBlock>
                  </motion.div>

                </ReportBody>
              </ModalContainer>
            </ModalOverlay>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

// ─── Main Chat Component ──────────────────────────────────────────────────────

export const Chat: React.FC<{ databaseId: number | null; onNewResponse?: (data: ChatResponse) => void }> = ({ databaseId, onNewResponse }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading || !databaseId) return;

    const query = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text: query }]);
    setLoading(true);

    try {
      const data = await fetchChat(query, databaseId);
      setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'ai', data }]);
      if (onNewResponse && data.data_rows) onNewResponse(data);
      setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }), 100);
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now() + 2, sender: 'ai', data: { insight_summary: 'CORE FAILURE: Unable to process request. Check engine link.', error: true } }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ChatContainer>
      <MessagesArea ref={scrollRef}>
        <AnimatePresence initial={false}>
          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2rem' }}
            >
              <div style={{ position: 'relative' }}>
                <motion.div
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  style={{ position: 'absolute', inset: -20, background: 'var(--primary-glow)', filter: 'blur(30px)', borderRadius: '50%' }}
                />
                <div style={{ width: 80, height: 80, borderRadius: '24px', background: 'var(--primary)', color: 'var(--text-on-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={40} />
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', letterSpacing: '2px', marginBottom: '1rem' }}>SYSTEM ACTIVE</h1>
                <p style={{ color: 'var(--text-dim)', maxWidth: 400 }}>AWAITING DATA QUERY PROTOCOL. SELECT WORKSPACE TO BEGIN ANALYSIS.</p>
              </div>
            </motion.div>
          ) : (
            messages.map(msg => (
              <React.Fragment key={msg.id}>
                {msg.sender === 'user' ? (
                  <MessageWrapper $sender="user" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                    <BubbleHeader $sender="user">
                      <User size={14} />
                      OPERATOR_LOG
                    </BubbleHeader>
                    <Bubble $sender="user">{msg.text}</Bubble>
                  </MessageWrapper>
                ) : (
                  <AIAssistantResponse data={msg.data} />
                )}
              </React.Fragment>
            ))
          )}
        </AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--primary)', fontSize: '0.8rem', fontFamily: 'var(--font-heading)' }}
          >
            <Loader2 className="spin" size={16} />
            PROCESS_QUERY...
          </motion.div>
        )}
      </MessagesArea>

      <InputContainer>
        <Form onSubmit={handleSubmit}>
          <InputField
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={databaseId ? 'ENTER DATA QUERY PROTOCOL...' : 'AWAITING WORKSPACE SELECTION...'}
            disabled={!databaseId}
          />
          <SendButton
            type="submit"
            disabled={!input.trim() || loading || !databaseId}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Send size={20} />
          </SendButton>
        </Form>
      </InputContainer>
    </ChatContainer>
  );
};
