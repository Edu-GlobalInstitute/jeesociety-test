import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
// Before styles.css, so the paper's own rules win where they overlap KaTeX's.
// Bundled rather than loaded from a CDN: the exam must render the same with the
// network gone, and a webfont request that fails mid-paper would reflow every
// formula on the page.
import 'katex/dist/katex.min.css';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('root element missing');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
