/**
 * Design Tokens for SafetyBeach
 * Centralized theme colors, typography, elevations, and radii.
 * All team members can reference these values or corresponding CSS variables.
 */
export const theme = {
  colors: {
    primary: {
      deep: '#0F2B48',       // Ocean Abyss
      navy: '#1A4269',       // Deep Marine
      cobalt: '#0284C7',     // Coastal Azure
      cyan: '#06B6D4',       // Tropical Wave
      foam: '#E0F2FE',       // Sea Spray
      glow: '#38BDF8'        // Horizon Glow
    },
    safety: {
      emerald: '#10B981',    // Safe Condition
      amber: '#F59E0B',      // Moderate Warning / Caution
      rose: '#EF4444',       // High Hazard / Danger
      coral: '#F97316'       // Rip Current Alert
    },
    neutral: {
      darkest: '#0A1420',
      dark: '#162334',
      cardBg: '#1B2C42',
      surface: '#243A56',
      border: '#334E72',
      borderMuted: '#243C5E',
      textMuted: '#94A3B8',
      textDim: '#CBD5E1',
      textLight: '#F8FAFC',
      white: '#FFFFFF'
    }
  },
  borderRadius: {
    sm: '6px',
    md: '10px',
    lg: '16px',
    xl: '24px',
    full: '9999px'
  },
  shadows: {
    card: '0 10px 30px -5px rgba(0, 0, 0, 0.3), 0 0 15px rgba(2, 132, 199, 0.08)',
    glow: '0 0 25px rgba(6, 182, 212, 0.35)',
    subtle: '0 4px 12px rgba(0, 0, 0, 0.15)'
  }
};
