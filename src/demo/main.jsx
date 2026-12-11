import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/styles.css';
import { DemoApp } from './DemoApp.jsx';

createRoot(document.getElementById('root')).render(<React.StrictMode><DemoApp /></React.StrictMode>);
