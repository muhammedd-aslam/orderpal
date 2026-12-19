import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import App from './App';
import './index.css';
import Nav from './Nav';
import { loadSavedAccent } from './theme';

loadSavedAccent();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Nav />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);