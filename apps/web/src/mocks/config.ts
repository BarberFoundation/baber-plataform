const rawFlag = import.meta.env.VITE_USE_MOCKS as string | undefined;

function resolveUseMocks(): boolean {
  if (rawFlag === 'true') return true;
  if (rawFlag === 'false') return false;
  // Testes unitários não devem usar MSW por default.
  if (import.meta.env.MODE === 'test') return false;
  // Default em desenvolvimento: mocks ativos. Produção: backend real, a menos
  // que VITE_USE_MOCKS=true seja definido explicitamente no build.
  return import.meta.env.DEV;
}

export const USE_MOCKS = resolveUseMocks();

export const API_BASE_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000/api/v1'
).replace(/\/$/, '');

export const MOCK_TENANT_SLUG =
  (import.meta.env.VITE_TENANT_SLUG as string | undefined) || 'barbearia-do-amigo';
