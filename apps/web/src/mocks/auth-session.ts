import type { User } from '@/lib/types';
import { MOCK_TENANT_SLUG } from './config';
import { newId } from './http';

const SESSION_KEY = 'baber-mock-session';

export interface MockSession {
  sessionId: string;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

export const MOCK_USER: User = {
  userId: 'user-mock-admin',
  tenantId: 'tenant-barbearia-do-amigo',
  role: 'ADMIN',
};

export const MOCK_TENANT_ID = MOCK_USER.tenantId;
export const MOCK_TENANT_SUMMARY = {
  id: MOCK_TENANT_ID,
  slug: MOCK_TENANT_SLUG,
  name: 'Barbearia do Amigo',
};

export function loadMockSession(): MockSession | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MockSession;
  } catch {
    return null;
  }
}

export function saveMockSession(session: MockSession): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // localStorage indisponível (ex.: modo privado restrito) — sessão fica só em memória.
  }
}

export function clearMockSession(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignorado
  }
}

export function createMockSession(sessionId?: string, tenantId = MOCK_TENANT_ID): MockSession {
  const id = sessionId ?? newId('session');
  const session: MockSession = {
    sessionId: id,
    accessToken: newId('mock-access-token'),
    refreshToken: newId('mock-refresh-token'),
    expiresIn: 900,
    user: { ...MOCK_USER, tenantId },
  };
  saveMockSession(session);
  return session;
}
