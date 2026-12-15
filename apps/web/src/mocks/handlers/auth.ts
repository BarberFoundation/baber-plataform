import { http } from 'msw';
import {
  clearMockSession,
  createMockSession,
  loadMockSession,
  MOCK_TENANT_ID,
} from '../auth-session';
import { getDb, nowIso, saveDb } from '../db';
import { apiUrl, errorResponse, jsonResponse, mockLatency, noContent, readJsonBody } from '../http';

const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

export const authHandlers = [
  http.post(apiUrl('/auth/admin/exchange'), async ({ request }) => {
    await mockLatency();
    const body = await readJsonBody<{ tenantId?: string }>(request);
    const tenantId = body.tenantId ?? MOCK_TENANT_ID;
    const db = getDb();
    const sessionId = `session-${Date.now()}`;
    const createdAt = nowIso();
    const expiresAt = new Date(Date.now() + thirtyDaysMs).toISOString();

    db.sessions = [
      { id: sessionId, createdAt, expiresAt, isCurrent: true },
      ...db.sessions.map((s) => ({ ...s, isCurrent: false })),
    ];
    saveDb(db);

    const session = createMockSession(sessionId, tenantId);
    return jsonResponse({
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
      user: session.user,
    });
  }),

  http.post(apiUrl('/auth/refresh'), async () => {
    await mockLatency();
    const current = loadMockSession();
    if (!current) return errorResponse(401, 'Refresh token ausente.');
    const db = getDb();
    const persisted = db.sessions.find((s) => s.id === current.sessionId);
    if (!persisted) return errorResponse(401, 'Sessão expirada.');

    const renewed = createMockSession(current.sessionId, current.user.tenantId);
    return jsonResponse({
      accessToken: renewed.accessToken,
      expiresIn: renewed.expiresIn,
      user: renewed.user,
    });
  }),

  http.post(apiUrl('/auth/logout'), async () => {
    await mockLatency();
    const current = loadMockSession();
    if (current) {
      const db = getDb();
      db.sessions = db.sessions.filter((s) => s.id !== current.sessionId);
      saveDb(db);
    }
    clearMockSession();
    return noContent();
  }),

  http.get(apiUrl('/auth/sessions'), async () => {
    await mockLatency();
    const current = loadMockSession();
    if (!current) return errorResponse(401, 'Sessão não encontrada.');
    const db = getDb();
    const sessions = db.sessions.map((s) => ({ ...s, isCurrent: s.id === current.sessionId }));
    return jsonResponse(sessions);
  }),

  http.delete(apiUrl('/auth/sessions/:id'), async ({ params }) => {
    await mockLatency();
    const id = String(params.id);
    const current = loadMockSession();
    if (current && id === current.sessionId) {
      return errorResponse(400, 'Não é possível encerrar a sessão atual.');
    }
    const db = getDb();
    db.sessions = db.sessions.filter((s) => s.id !== id);
    saveDb(db);
    return noContent();
  }),

  http.delete(apiUrl('/auth/sessions'), async () => {
    await mockLatency();
    const current = loadMockSession();
    const db = getDb();
    db.sessions = current
      ? db.sessions
          .filter((s) => s.id === current.sessionId)
          .map((s) => ({ ...s, isCurrent: true }))
      : db.sessions.filter((s) => s.isCurrent);
    saveDb(db);
    return noContent();
  }),
];
