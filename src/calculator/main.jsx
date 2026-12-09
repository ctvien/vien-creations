import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './calculator.css';
import CalculatorApp from './CalculatorApp.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CalculatorApp />
  </StrictMode>
);
