import { createGlobalStyle } from 'styled-components';

export const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Orbitron:wght@400;700&display=swap');

  @keyframes scanline {
    0% { transform: translateY(-100%); }
    100% { transform: translateY(100%); }
  }

  @keyframes float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-10px); }
  }

  @keyframes pulse {
    0%, 100% { opacity: 0.5; box-shadow: 0 0 20px rgba(0, 242, 255, 0.2); }
    50% { opacity: 1; box-shadow: 0 0 40px rgba(0, 242, 255, 0.4); }
  }

  :root {
    --bg-dark: #02040a;
    --bg-panel: rgba(10, 12, 20, 0.7);
    --glass: rgba(255, 255, 255, 0.03);
    --glass-border: rgba(255, 255, 255, 0.08);
    
    --primary: #00f2ff;
    --primary-glow: rgba(0, 242, 255, 0.5);
    --secondary: #ff00e5;
    --secondary-glow: rgba(255, 0, 229, 0.5);
    
    --text-primary: #ffffff;
    --text-secondary: #94a3b8;
    --text-dim: #64748b;
    --text-on-primary: #000000;
    
    --success: #10b981;
    --error: #ef4444;
    
    --sidebar-width: 280px;
    --sidebar-collapsed: 80px;
    
    --font-main: 'Inter', system-ui, sans-serif;
    --font-heading: 'Orbitron', sans-serif;
    
    --shadow-neon: 0 0 15px var(--primary-glow);
    --shadow-glass: 0 8px 32px 0 rgba(0, 0, 0, 0.8);

    --mesh-1: rgba(0, 242, 255, 0.05);
    --mesh-2: rgba(255, 0, 229, 0.05);
    --mesh-3: rgba(15, 23, 42, 1);
    --mesh-4: #02040a;

    --scanline-color: rgba(0, 0, 0, 0.1);
  }

  html[data-theme='light'] {
    --bg-dark: #f8fafc;
    --bg-panel: rgba(255, 255, 255, 0.75);
    --glass: rgba(0, 0, 0, 0.02);
    --glass-border: rgba(15, 23, 42, 0.08);
    
    --primary: #0284c7;
    --primary-glow: rgba(2, 132, 199, 0.25);
    --secondary: #db2777;
    --secondary-glow: rgba(219, 39, 119, 0.25);
    
    --text-primary: #0f172a;
    --text-secondary: #475569;
    --text-dim: #64748b;
    --text-on-primary: #ffffff;
    
    --shadow-neon: 0 0 10px var(--primary-glow);
    --shadow-glass: 0 8px 32px 0 rgba(15, 23, 42, 0.06);

    --mesh-1: rgba(2, 132, 199, 0.04);
    --mesh-2: rgba(219, 39, 119, 0.04);
    --mesh-3: #f1f5f9;
    --mesh-4: #e2e8f0;

    --scanline-color: rgba(0, 0, 0, 0.02);
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    cursor: default;
  }

  html {
    scroll-behavior: smooth;
  }

  body {
    font-family: var(--font-main);
    background-color: var(--bg-dark);
    color: var(--text-primary);
    min-height: 100vh;
    overflow-y: auto;
    overflow-x: hidden;
    position: relative;
    
    /* Mesh Background */
    background: 
      radial-gradient(circle at 10% 10%, var(--mesh-1) 0%, transparent 40%),
      radial-gradient(circle at 90% 90%, var(--mesh-2) 0%, transparent 40%),
      radial-gradient(circle at 50% 50%, var(--mesh-3) 0%, var(--mesh-4) 100%);
  }

  /* Scanline Effect */
  body::before {
    content: "";
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      rgba(18, 16, 16, 0) 50%,
      var(--scanline-color) 50%
    ),
    linear-gradient(
      90deg,
      rgba(255, 0, 0, 0.015),
      rgba(0, 255, 0, 0.007),
      rgba(0, 0, 255, 0.015)
    );
    background-size: 100% 4px, 3px 100%;
    pointer-events: none;
    z-index: 100;
  }

  h1, h2, h3, .heading-font {
    font-family: var(--font-heading);
    letter-spacing: 2px;
    text-transform: uppercase;
  }

  button, a {
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* Glass Utility */
  .glass {
    background: var(--glass);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid var(--glass-border);
    border-radius: 16px;
    box-shadow: var(--shadow-glass);
  }

  /* Scrollbar */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  ::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.2);
  }
  ::-webkit-scrollbar-thumb {
    background: var(--glass-border);
    border-radius: 10px;
    border: 2px solid transparent;
    background-clip: content-box;
    transition: all 0.3s;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: var(--primary);
    border: 2px solid transparent;
    background-clip: content-box;
    box-shadow: 0 0 10px var(--primary-glow);
  }

  @keyframes scan {
    from { background-position: 0 0; }
    to { background-position: 0 100%; }
  }
`;

