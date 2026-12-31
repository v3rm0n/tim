import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './compact.css';
import App from './App';
import { applyInterfaceColors } from './interfaceColors';
import { preloadSprites } from './renderer/spriteAtlas';

applyInterfaceColors(document.documentElement.style);
preloadSprites();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
