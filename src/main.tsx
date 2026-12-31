import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './compact.css';
import App from './App';
import { preloadSprites } from './renderer/spriteAtlas';

preloadSprites();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
