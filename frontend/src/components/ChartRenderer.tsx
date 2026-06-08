import React, { useMemo } from 'react';
import styled from 'styled-components';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Bar, Line, Doughnut, Scatter } from 'react-chartjs-2';
import { motion } from 'framer-motion';
import { type ChatResponse } from '../api';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
);

const ChartWrapper = styled(motion.div)`
  height: 100%;
  width: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
`;

const CYBER_PALETTE = [
  'rgba(0, 242, 255, 0.7)',  // Cyan
  'rgba(255, 0, 255, 0.7)',  // Magenta
  'rgba(0, 255, 136, 0.7)',  // Green
  'rgba(255, 238, 0, 0.7)',  // Yellow
  'rgba(255, 102, 0, 0.7)',  // Orange
  'rgba(187, 0, 255, 0.7)',  // Purple
];

const CYBER_BORDER = [
  'rgba(0, 242, 255, 1)',
  'rgba(255, 0, 255, 1)',
  'rgba(0, 255, 136, 1)',
  'rgba(255, 238, 0, 1)',
  'rgba(255, 102, 0, 1)',
  'rgba(187, 0, 255, 1)',
];

const LIGHT_PALETTE = [
  'rgba(2, 132, 199, 0.7)',   // Sky Blue
  'rgba(219, 39, 119, 0.7)',  // Pink
  'rgba(5, 150, 105, 0.7)',   // Emerald
  'rgba(217, 119, 6, 0.7)',   // Amber
  'rgba(79, 70, 229, 0.7)',   // Indigo
  'rgba(147, 51, 234, 0.7)',  // Purple
];

const LIGHT_BORDER = [
  'rgba(2, 132, 199, 1)',
  'rgba(219, 39, 119, 1)',
  'rgba(5, 150, 105, 1)',
  'rgba(217, 119, 6, 1)',
  'rgba(79, 70, 229, 1)',
  'rgba(147, 51, 234, 1)',
];

interface Props {
  data: ChatResponse;
}

export const ChartRenderer: React.FC<Props> = ({ data }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const chartConfig = useMemo(() => {
    if (!data.chart_labels_col || !data.chart_data_col || data.chart_type === 'none') return null;

    const labelsIdx = data.data_columns.indexOf(data.chart_labels_col);
    const dataIdx   = data.data_columns.indexOf(data.chart_data_col);
    if (labelsIdx === -1 || dataIdx === -1) return null;

    const labels    = data.data_rows.map(row => String(row[labelsIdx] ?? ''));
    const chartData = data.data_rows.map(row => Number(row[dataIdx]) || 0);
    const isPie     = data.chart_type === 'pie';
    const isScatter = data.chart_type === 'scatter';

    const palette = isLight ? LIGHT_PALETTE : CYBER_PALETTE;
    const border = isLight ? LIGHT_BORDER : CYBER_BORDER;

    if (isScatter) {
      const scatterData = data.data_rows.map(row => ({
        x: Number(row[labelsIdx]) || 0,
        y: Number(row[dataIdx])   || 0,
      }));
      return {
        datasets: [{
          label: `${data.chart_labels_col} vs ${data.chart_data_col}`,
          data: scatterData,
          backgroundColor: palette[0],
          borderColor: border[0],
          pointRadius: 6,
          pointHoverRadius: 9,
          showLine: false,
        }]
      };
    }

    return {
      labels,
      datasets: [{
        label: data.chart_data_col,
        data: chartData,
        backgroundColor: isPie ? palette : palette[0],
        borderColor:     isPie ? border : border[0],
        borderWidth: data.chart_type === 'line' ? 3 : 1,
        tension: 0.4,
        fill: data.chart_type === 'line',
        ...(data.chart_type === 'line' ? {
          backgroundColor: isLight ? 'rgba(2, 132, 199, 0.05)' : 'rgba(0, 242, 255, 0.05)',
          pointBackgroundColor: isLight ? 'rgba(2, 132, 199, 1)' : 'rgba(0, 242, 255, 1)',
          pointBorderColor: isLight ? '#fff' : '#000',
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 8,
        } : {}),
        ...(data.chart_type === 'bar' ? {
          borderRadius: 8,
          hoverBackgroundColor: isLight ? 'rgba(2, 132, 199, 1)' : 'rgba(0, 242, 255, 1)',
        } : {}),
      }]
    };
  }, [data, isLight]);

  if (!chartConfig) return null;

  const isPie = data.chart_type === 'pie';

  const baseOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 1000, easing: 'easeOutQuart' },
    plugins: {
      legend: {
        labels: {
          color: isLight ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.5)',
          font: { size: 10, family: 'Orbitron, sans-serif' },
          padding: 20,
        },
        display: isPie,
        position: 'right',
      },
      tooltip: {
        backgroundColor: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(2, 4, 10, 0.9)',
        titleColor: isLight ? '#0284c7' : '#00f2ff',
        bodyColor: isLight ? '#0f172a' : '#fff',
        borderColor: isLight ? 'rgba(15, 23, 42, 0.1)' : 'rgba(0, 242, 255, 0.2)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        titleFont: { family: 'Orbitron, sans-serif' },
        bodyFont: { family: 'Inter, sans-serif' },
      },
    },
    scales: isPie ? {} : {
      x: {
        ticks: { color: isLight ? 'rgba(15, 23, 42, 0.5)' : 'rgba(255, 255, 255, 0.3)', font: { size: 10, family: 'Inter, sans-serif' } },
        grid:  { color: isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.03)', drawBorder: false },
      },
      y: {
        ticks: { color: isLight ? 'rgba(15, 23, 42, 0.5)' : 'rgba(255, 255, 255, 0.3)', font: { size: 10, family: 'Inter, sans-serif' } },
        grid:  { color: isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.05)', drawBorder: false },
        beginAtZero: true,
      },
    }
  };

  const renderChart = () => {
    const config = chartConfig as any;
    switch (data.chart_type) {
      case 'bar':     return <Bar     data={config} options={baseOptions} />;
      case 'line':    return <Line    data={config} options={baseOptions} />;
      case 'pie':     return <Doughnut data={config} options={baseOptions} />;
      case 'scatter': return <Scatter data={config} options={baseOptions} />;
      default:        return <Bar     data={config} options={baseOptions} />;
    }
  };

  return (
    <ChartWrapper initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {renderChart()}
    </ChartWrapper>
  );
};

