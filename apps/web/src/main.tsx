import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { USE_MOCKS } from './mocks/config';

async function enableMocking(): Promise<void> {
  if (!USE_MOCKS) return;
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledRequest: 'bypass' });
}

function renderApp() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void enableMocking()
  .catch((error) => {
    // Não bloqueia o app se o service worker falhar (ex.: contexto inseguro).
    console.error('[mocks] Falha ao iniciar o MSW:', error);
  })
  .finally(renderApp);
