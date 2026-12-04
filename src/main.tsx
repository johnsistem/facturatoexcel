import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App';
import { debeIgnorarAnalytics } from './lib/analytics';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Analytics
      beforeSend={(event) => {
        if (debeIgnorarAnalytics()) {
          return null;
        }
        return event;
      }}
    />
  </StrictMode>
);
