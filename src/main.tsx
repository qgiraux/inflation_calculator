import '@fontsource-variable/sofia-sans';
import '@fontsource-variable/sofia-sans-extra-condensed';
import './interface/style.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './interface/App.tsx';

createRoot(document.getElementById('racine')!).render(<StrictMode><App /></StrictMode>);
