import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { LanguageProvider } from './i18n.js';
import './styles.css';
import './quality-pass.css';
import './conversion-trust.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><LanguageProvider><App /></LanguageProvider></React.StrictMode>
);