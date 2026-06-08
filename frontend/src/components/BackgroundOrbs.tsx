import React from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';

const OrbContainer = styled.div`
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
`;

const Orb = styled(motion.div)<{ $color: string; $size: number }>`
  position: absolute;
  width: ${props => props.$size}px;
  height: ${props => props.$size}px;
  border-radius: 50%;
  background: ${props => props.$color};
  filter: blur(120px);
  opacity: 0.15;
  mix-blend-mode: screen;
  
  html[data-theme='light'] & {
    opacity: 0.08;
    mix-blend-mode: multiply;
    filter: blur(100px);
  }
`;

export const BackgroundOrbs: React.FC = () => {
  // Let's define the dimensions of our floating orbs
  const orbs = [
    {
      id: 1,
      color: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)',
      size: 450,
      animate: {
        x: ['-20%', '80%', '20%', '-20%'],
        y: ['-10%', '60%', '10%', '-10%'],
      },
      transition: {
        duration: 25,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      }
    },
    {
      id: 2,
      color: 'radial-gradient(circle, var(--secondary) 0%, transparent 70%)',
      size: 550,
      animate: {
        x: ['110%', '10%', '70%', '110%'],
        y: ['30%', '90%', '10%', '30%'],
      },
      transition: {
        duration: 35,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      }
    },
    {
      id: 3,
      color: 'radial-gradient(circle, #3b82f6 0%, transparent 70%)',
      size: 350,
      animate: {
        x: ['40%', '90%', '-10%', '40%'],
        y: ['90%', '20%', '60%', '90%'],
      },
      transition: {
        duration: 30,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      }
    }
  ];

  return (
    <OrbContainer>
      {orbs.map(orb => (
        <Orb
          key={orb.id}
          $color={orb.color}
          $size={orb.size}
          animate={orb.animate}
          transition={orb.transition}
        />
      ))}
    </OrbContainer>
  );
};
