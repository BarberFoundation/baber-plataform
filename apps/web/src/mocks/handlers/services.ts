import { http } from 'msw';
import type { Service } from '@/lib/types';
import { MOCK_TENANT_ID } from '../auth-session';
import { getDb, nowIso, updateDb } from '../db';
import { apiUrl, errorResponse, jsonResponse, mockLatency, newId, noContent, readJsonBody } from '../http';

interface ServiceBody {
  name?: string;
  description?: string | null;
  priceInCents?: number;
  durationMinutes?: number;
}

export const serviceHandlers = [
  http.get(apiUrl('/services/admin'), async ({ request }) => {
    await mockLatency();
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get('includeInactive') === 'true';
    const services = getDb().services.filter((s) => includeInactive || s.isActive);
    return jsonResponse(services);
  }),

  http.post(apiUrl('/services'), async ({ request }) => {
    await mockLatency();
    const body = await readJsonBody<ServiceBody>(request);
    if (!body.name?.trim()) return errorResponse(400, 'Nome é obrigatório.');
    if (!body.priceInCents || body.priceInCents <= 0) return errorResponse(400, 'Preço inválido.');
    if (!body.durationMinutes || body.durationMinutes <= 0) return errorResponse(400, 'Duração inválida.');
    const now = nowIso();
    const service: Service = {
      id: newId('service'),
      tenantId: MOCK_TENANT_ID,
      name: body.name.trim(),
      description: body.description ?? null,
      priceInCents: body.priceInCents,
      durationMinutes: body.durationMinutes,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    updateDb((db) => {
      db.services.push(service);
    });
    return jsonResponse(service, 201);
  }),

  http.put(apiUrl('/services/:id'), async ({ request, params }) => {
    await mockLatency();
    const id = String(params.id);
    const body = await readJsonBody<ServiceBody>(request);
    const db = getDb();
    const service = db.services.find((s) => s.id === id);
    if (!service) return errorResponse(404, 'Serviço não encontrado.');
    if (body.name !== undefined) service.name = body.name.trim();
    if (body.description !== undefined) service.description = body.description ?? null;
    if (body.priceInCents !== undefined) service.priceInCents = body.priceInCents;
    if (body.durationMinutes !== undefined) service.durationMinutes = body.durationMinutes;
    service.updatedAt = nowIso();
    updateDb((current) => {
      current.services = current.services.map((s) => (s.id === id ? service : s));
    });
    return jsonResponse(service);
  }),

  http.patch(apiUrl('/services/:id/deactivate'), async ({ params }) => {
    await mockLatency();
    const id = String(params.id);
    const db = getDb();
    const service = db.services.find((s) => s.id === id);
    if (!service) return errorResponse(404, 'Serviço não encontrado.');
    service.isActive = false;
    service.updatedAt = nowIso();
    updateDb((current) => {
      current.services = current.services.map((s) => (s.id === id ? service : s));
    });
    return noContent();
  }),
];
