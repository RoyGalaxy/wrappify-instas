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
    // 3-tier strict font size system: 14px (body/ui), 20px (title/metric), 56px (display/hero)
    '--font-size-4xs': '0.875rem',
    '--font-size-3xs': '0.875rem',
    '--font-size-2xs': '0.875rem',
    '--font-size-xs': '0.875rem',
    '--font-size-sm': '0.875rem',
    '--font-size-base': '0.875rem',
    '--font-size-lg': '1.25rem',
    '--font-size-xl': '1.25rem',
    '--font-size-2xl': '1.25rem',
    '--font-size-3xl': '3.5rem',
    '--font-size-4xl': '3.5rem',
    '--font-size-5xl': '3.5rem',

    '--text-display-1-size': '3.5rem',
    '--text-display-1-leading': '1.02',
    '--text-display-2-size': '3.5rem',
    '--text-display-2-leading': '1.02',
    '--text-display-3-size': '3.5rem',
    '--text-display-3-leading': '1.02',

    '--text-heading-1-size': '3.5rem',
    '--text-heading-1-leading': '1.02',
    '--text-heading-2-size': '1.25rem',
    '--text-heading-2-leading': '1.25',
    '--text-heading-3-size': '1.25rem',
    '--text-heading-3-leading': '1.25',
    '--text-heading-4-size': '1.25rem',
    '--text-heading-4-leading': '1.25',
    '--text-heading-5-size': '0.875rem',
    '--text-heading-5-leading': '1.45',
    '--text-heading-6-size': '0.875rem',
    '--text-heading-6-leading': '1.45',

    '--text-body-size': '0.875rem',
    '--text-body-leading': '1.5',
    '--text-large-size': '1.25rem',
    '--text-large-leading': '1.35',
    '--text-label-size': '0.875rem',
    '--text-label-leading': '1.45',
    '--text-code-size': '0.875rem',
    '--text-code-leading': '1.45',
    '--text-supporting-size': '0.875rem',
    '--text-supporting-leading': '1.45',

    // Calm tonal slate-obsidian surface ladder (depth via color, zero shadows)
    '--color-background-body': ['#0f121a', '#0f121a'],
    '--color-background-surface': ['#0e1118', '#0e1118'],
    '--color-background-card': ['#1c2230', '#1c2230'],
    '--color-background-popover': ['#2a3246', '#2a3246'],
    '--color-background-muted': ['#252c3e', '#252c3e'],

    '--color-text-primary': ['#eef0f6', '#eef0f6'],
    '--color-text-secondary': ['#a6acbe', '#a6acbe'],
    '--color-text-disabled': ['#7d8499', '#7d8499'],
    '--color-text-accent': ['#eef0f6', '#eef0f6'],
    '--color-text-info': ['#c8cede', '#c8cede'],
    '--color-text-success': ['#abc5b5', '#abc5b5'],
    '--color-text-warning': ['#cbc0aa', '#cbc0aa'],
    '--color-text-error': ['#e29a9a', '#e29a9a'],

    '--color-icon-primary': ['#eef0f6', '#eef0f6'],
    '--color-icon-secondary': ['#a1a7b8', '#a1a7b8'],
    '--color-icon-disabled': ['#7d8499', '#7d8499'],
    '--color-icon-accent': ['#eef0f6', '#eef0f6'],

    // One strong color reserved for primary buttons (and focus outline)
    '--color-accent': ['#e8634c', '#e8634c'],
    '--color-accent-muted': ['rgba(232, 99, 76, 0.14)', 'rgba(232, 99, 76, 0.14)'],
    '--color-on-accent': ['#111216', '#111216'],

    '--color-info': ['#5f6678', '#5f6678'],
    '--color-info-muted': ['rgba(238, 240, 246, 0.06)', 'rgba(238, 240, 246, 0.06)'],
    '--color-on-info': ['#eef0f6', '#eef0f6'],
    '--color-on-info-muted': ['#cfd4e2', '#cfd4e2'],

    '--color-success': ['#6e917b', '#6e917b'],
    '--color-success-muted': ['rgba(110, 145, 123, 0.16)', 'rgba(110, 145, 123, 0.16)'],
    '--color-on-success': ['#0f1210', '#0f1210'],
    '--color-on-success-muted': ['#b8d0be', '#b8d0be'],

    '--color-warning': ['#8b7f6c', '#8b7f6c'],
    '--color-warning-muted': ['rgba(139, 127, 108, 0.16)', 'rgba(139, 127, 108, 0.16)'],
    '--color-on-warning': ['#111110', '#111110'],
    '--color-on-warning-muted': ['#d2c8b6', '#d2c8b6'],

    '--color-error': ['#b85252', '#b85252'],
    '--color-error-muted': ['rgba(184, 82, 82, 0.16)', 'rgba(184, 82, 82, 0.16)'],
    '--color-on-error': ['#eef0f6', '#eef0f6'],
    '--color-on-error-muted': ['#e4a6a6', '#e4a6a6'],

    '--color-border': ['rgba(238, 240, 246, 0.11)', 'rgba(238, 240, 246, 0.11)'],
    '--color-border-emphasized': ['rgba(238, 240, 246, 0.20)', 'rgba(238, 240, 246, 0.20)'],
    '--color-track': ['#2d3548', '#2d3548'],
    '--color-skeleton': ['#283042', '#283042'],
    '--color-overlay': ['rgba(8, 10, 15, 0.76)', 'rgba(8, 10, 15, 0.76)'],
    '--color-overlay-hover': ['rgba(238, 240, 246, 0.05)', 'rgba(238, 240, 246, 0.05)'],
    '--color-overlay-pressed': ['rgba(238, 240, 246, 0.10)', 'rgba(238, 240, 246, 0.10)'],
    '--focus-outline-color': '#e8634c',

    // Flat color-driven depth: no shadows
    '--shadow-low': 'none',
    '--shadow-med': 'none',
    '--shadow-high': 'none',
  },

  localTokens: {
    '--series-1': '#eceef4',
    '--series-2': '#848ba0',
    '--series-3': '#3a4052',
    '--accent-soft': 'rgba(238, 240, 246, 0.07)',
    '--accent-line': 'rgba(238, 240, 246, 0.18)',
    '--highlight-top': 'none',
  },

  components: {
    button: {
      base: {
        borderRadius: 'var(--radius-element)',
        fontWeight: 'var(--font-weight-medium)',
        boxShadow: 'none',
      },
      'variant:primary': {
        boxShadow: 'none',
      },
    },
    card: {
      base: {
        borderRadius: 'var(--radius-container)',
        border: '1px solid var(--color-border)',
        padding: 'var(--spacing-6)',
        boxShadow: 'none',
      },
    },
    'side-nav-item': {
      base: {
        borderRadius: 'var(--radius-element)',
        boxShadow: 'none',
      },
      selected: {
        backgroundColor: 'var(--color-background-card)',
        boxShadow: 'none',
      },
    },
    badge: {
      base: {
        fontFamily: 'var(--font-family-code)',
      },
    },
    heading: {
      'level:1': {
        letterSpacing: '-0.025em',
      },
      'level:2': {
        letterSpacing: '-0.01em',
      },
    },
  },
});
