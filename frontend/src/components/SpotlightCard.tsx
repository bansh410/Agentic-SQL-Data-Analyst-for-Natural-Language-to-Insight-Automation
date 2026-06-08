import React, { useRef } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';

const CardWrapper = styled(motion.div)`
  position: relative;
  background: var(--bg-panel);
  border-radius: 24px;
  border: 1px solid var(--glass-border);
  overflow: hidden;
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  box-shadow: var(--shadow-glass);
  
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    background: radial-gradient(
      800px circle at var(--mouse-x, 0px) var(--mouse-y, 0px),
      rgba(255, 255, 255, 0.08),
      transparent 40%
    );
    -webkit-mask: 
      linear-gradient(#fff 0 0) content-box, 
      linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
            mask-composite: exclude;
    pointer-events: none;
    z-index: 2;
  }
`;

const SpotlightEffect = styled.div`
  position: absolute;
  inset: 0;
  background: radial-gradient(
    600px circle at var(--mouse-x, 0px) var(--mouse-y, 0px),
    rgba(0, 242, 255, 0.025),
    transparent 40%
  );
  z-index: 1;
  pointer-events: none;
  
  html[data-theme='light'] & {
    background: radial-gradient(
      600px circle at var(--mouse-x, 0px) var(--mouse-y, 0px),
      rgba(2, 132, 199, 0.015),
      transparent 40%
    );
  }
`;

const ContentContainer = styled.div`
  position: relative;
  z-index: 2;
`;

interface SpotlightCardProps extends React.ComponentProps<typeof motion.div> {
  children: React.ReactNode;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({ children, ...props }) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Set local custom properties for CSS gradient
    cardRef.current.style.setProperty('--mouse-x', `${x}px`);
    cardRef.current.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <CardWrapper
      ref={cardRef}
      onMouseMove={handleMouseMove}
      {...props}
    >
      <SpotlightEffect />
      <ContentContainer>
        {children}
      </ContentContainer>
    </CardWrapper>
  );
};
