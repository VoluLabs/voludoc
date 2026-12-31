import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { themeRegistry } from '../generator/theme-registry.js';
import { defineTheme } from '../generator/theme-sdk.js';
import { landingTheme, magazineTheme, changelogTheme } from '../../packages/voludoc-themes/src/index.js';

// Register optional @volulabs/voludoc-themes pack in Studio for instant live preview
for (const packTheme of [landingTheme, magazineTheme, changelogTheme]) {
  if (!themeRegistry.get(packTheme.id)) {
    themeRegistry.register(defineTheme(packTheme));
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
