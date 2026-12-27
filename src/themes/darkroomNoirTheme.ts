import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

export const darkroomNoirTheme = defineTheme({
  name: 'darkroom-noir',
  extends: neutralTheme,

  typography: {
    scale: { base: 14, ratio: 1.2 },
    body: {
      family: 'DM Sans',
      fallbacks: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      weight: 'normal',
    },
    heading: {
      family: 'Instrument Serif',
      fallbacks: 'Georgia, "Times New Roman", serif',
      weight: 'normal',
      weights: { 1: 'normal', 2: 'normal', 3: 'normal', 4: 'normal', 5: 'normal', 6: 'normal' },
    },
    code: {
      family: 'JetBrains Mono',
      fallbacks: 'ui-monospace, monospace',
    },
  },

  radius: { base: 4, multiplier: 1 },
  motion: { tempo: 0.9, character: 'crisp' },

  tokens: {
    '--color-background-body': ['#141415', '#141415'],
    '--color-background-surface': ['#0f0f10', '#0f0f10'],
    '--color-background-card': ['#19191b', '#19191b'],
    '--color-background-popover': ['#232325', '#232325'],
    '--color-background-muted': ['#232325', '#232325'],

    '--color-text-primary': ['#ededed', '#ededed'],
    '--color-text-secondary': ['#a1a1a6', '#a1a1a6'],
    '--color-text-disabled': ['#85858b', '#85858b'],
    '--color-text-accent': ['#f08b76', '#f08b76'],
    '--color-text-info': ['#9ec8cc', '#9ec8cc'],
    '--color-text-success': ['#69d4a0', '#69d4a0'],
    '--color-text-error': ['#ff8b8e', '#ff8b8e'],

    '--color-icon-primary': ['#ededed', '#ededed'],
    '--color-icon-secondary': ['#a1a1a6', '#a1a1a6'],
    '--color-icon-disabled': ['#85858b', '#85858b'],
    '--color-icon-accent': ['#e8725a', '#e8725a'],

    '--color-accent': ['#e8725a', '#e8725a'],
    '--color-accent-muted': ['rgba(232, 114, 90, 0.14)', 'rgba(232, 114, 90, 0.14)'],
    '--color-on-accent': ['#111112', '#111112'],

    '--color-info': ['#6ba3a8', '#6ba3a8'],
    '--color-info-muted': ['rgba(107, 163, 168, 0.14)', 'rgba(107, 163, 168, 0.14)'],
    '--color-on-info': ['#0f1415', '#0f1415'],
    '--color-on-info-muted': ['#b4d6d9', '#b4d6d9'],

    '--color-success': ['#4cc38a', '#4cc38a'],
    '--color-success-muted': ['rgba(76, 195, 138, 0.14)', 'rgba(76, 195, 138, 0.14)'],
    '--color-on-success': ['#0d1812', '#0d1812'],
    '--color-on-success-muted': ['#8be0b6', '#8be0b6'],

    '--color-error': ['#e5484d', '#e5484d'],
    '--color-error-muted': ['rgba(229, 72, 77, 0.14)', 'rgba(229, 72, 77, 0.14)'],
    '--color-on-error': ['#ffffff', '#ffffff'],
    '--color-on-error-muted': ['#ffa5a8', '#ffa5a8'],

    '--color-border': ['rgba(237, 237, 237, 0.08)', 'rgba(237, 237, 237, 0.08)'],
    '--color-border-emphasized': ['rgba(237, 237, 237, 0.16)', 'rgba(237, 237, 237, 0.16)'],
    '--color-track': ['#28282c', '#28282c'],
    '--color-skeleton': ['#2a2a2e', '#2a2a2e'],
    '--color-overlay': ['rgba(0, 0, 0, 0.72)', 'rgba(0, 0, 0, 0.72)'],
    '--color-overlay-hover': ['rgba(237, 237, 237, 0.05)', 'rgba(237, 237, 237, 0.05)'],
    '--color-overlay-pressed': ['rgba(237, 237, 237, 0.10)', 'rgba(237, 237, 237, 0.10)'],
    '--focus-outline-color': '#e8725a',
    '--shadow-low': '0 1px 2px rgba(0, 0, 0, 0.45)',
    '--shadow-med': '0 8px 24px rgba(0, 0, 0, 0.5)',
    '--shadow-high': '0 24px 64px rgba(0, 0, 0, 0.65)',
  },

  localTokens: {
    '--series-2': '#6ba3a8',
    '--accent-soft': 'rgba(232, 114, 90, 0.14)',
    '--accent-line': 'rgba(232, 114, 90, 0.34)',
    '--highlight-top': 'inset 0 1px 0 rgba(255, 255, 255, 0.07)',
  },

  components: {
    button: {
      base: {
        borderRadius: 'var(--radius-element)',
        fontWeight: 'var(--font-weight-medium)',
      },
      'variant:primary': {
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.18)',
      },
    },
    card: {
      base: {
        borderRadius: 'var(--radius-container)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      },
    },
    'side-nav-item': {
      base: {
        borderRadius: 'var(--radius-element)',
      },
      selected: {
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.07)',
      },
    },
    badge: {
      base: {
        fontFamily: 'var(--font-family-code)',
      },
    },
    heading: {
      'level:1': {
        letterSpacing: '-0.02em',
      },
      'level:2': {
        letterSpacing: '-0.015em',
      },
    },
  },
});
