import React from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';

import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './themes/darkroom-noir.css';
import './app.css';

import { Analytics } from '@vercel/analytics/react';

import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Analytics />
  </React.StrictMode>
);
