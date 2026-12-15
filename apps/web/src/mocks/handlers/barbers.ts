import { http } from 'msw';
import type { Barber } from '@/lib/types';
import { MOCK_TENANT_ID } from '../auth-session';
import { defaultBarberSchedule, getDb, nowIso, updateDb } from '../db';
import { apiUrl, errorResponse, jsonResponse, mockLatency, newId, noContent, readJsonBody } from '../http';

export const barberHandlers = [
  http.get(apiUrl('/barbers/admin'), async ({ request }) => {
    await mockLatency();
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get('includeInactive') === 'true';
    const barbers = getDb().barbers.filter((b) => includeInactive || b.isActive);
    return jsonResponse(barbers);
  }),

  http.post(apiUrl('/barbers'), async ({ request }) => {
    await mockLatency();
    const body = await readJsonBody<{ name?: string; phone?: string | null }>(request);
    if (!body.name?.trim()) return errorResponse(400, 'Nome é obrigatório.');
    const now = nowIso();
    const barber: Barber = {
      id: newId('barber'),
      tenantId: MOCK_TENANT_ID,
      name: body.name.trim(),
      phone: body.phone ?? null,
      isActive: true,
      workSchedule: defaultBarberSchedule(),
      createdAt: now,
      updatedAt: now,
    };
    updateDb((db) => {
      db.barbers.push(barber);
    });
    return jsonResponse(barber, 201);
  }),

  http.put(apiUrl('/barbers/:id'), async ({ request, params }) => {
    await mockLatency();
    const id = String(params.id);
    const body = await readJsonBody<{ name?: string; phone?: string | null }>(request);
    const db = getDb();
    const barber = db.barbers.find((b) => b.id === id);
    if (!barber) return errorResponse(404, 'Barbeiro não encontrado.');
    if (body.name !== undefined) barber.name = body.name.trim();
    if (body.phone !== undefined) barber.phone = body.phone ?? null;
    barber.updatedAt = nowIso();
    updateDb((current) => {
      current.barbers = current.barbers.map((b) => (b.id === id ? barber : b));
    });
    return jsonResponse(barber);
  }),

  http.patch(apiUrl('/barbers/:id/deactivate'), async ({ params }) => {
    await mockLatency();
    const id = String(params.id);
    const db = getDb();
    const barber = db.barbers.find((b) => b.id === id);
    if (!barber) return errorResponse(404, 'Barbeiro não encontrado.');
    barber.isActive = false;
    barber.updatedAt = nowIso();
    updateDb((current) => {
      current.barbers = current.barbers.map((b) => (b.id === id ? barber : b));
    });
    return noContent();
  }),
];
