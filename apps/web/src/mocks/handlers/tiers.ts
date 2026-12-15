import { http } from 'msw';
import type { SubscriptionTier, SubscriptionTierServiceItem } from '@/lib/types';
import { getDb, nowIso, updateDb } from '../db';
import { apiUrl, errorResponse, jsonResponse, mockLatency, newId, noContent, readJsonBody } from '../http';

interface TierBody {
  name?: string;
  services?: SubscriptionTierServiceItem[];
  discountPercentage?: number;
}

export const tierHandlers = [
  http.get(apiUrl('/loyalty/club-subscription/tiers'), async () => {
    await mockLatency();
    return jsonResponse(getDb().tiers);
  }),

  http.post(apiUrl('/loyalty/club-subscription/tiers'), async ({ request }) => {
    await mockLatency();
    const body = await readJsonBody<TierBody>(request);
    if (!body.name?.trim()) return errorResponse(400, 'Nome é obrigatório.');
    if (!body.services || body.services.length === 0) {
      return errorResponse(400, 'Selecione ao menos 1 serviço.');
    }
    const tier: SubscriptionTier = {
      id: newId('tier'),
      name: body.name.trim(),
      services: body.services,
      discountPercentage: body.discountPercentage ?? 0,
      isActive: true,
      updatedAt: nowIso(),
    };
    updateDb((db) => {
      db.tiers.push(tier);
    });
    return jsonResponse(tier, 201);
  }),

  http.put(apiUrl('/loyalty/club-subscription/tiers/:id'), async ({ request, params }) => {
    await mockLatency();
    const id = String(params.id);
    const body = await readJsonBody<TierBody>(request);
    const db = getDb();
    const tier = db.tiers.find((t) => t.id === id);
    if (!tier) return errorResponse(404, 'Plano não encontrado.');
    if (body.name !== undefined) tier.name = body.name.trim();
    if (body.services !== undefined) tier.services = body.services;
    if (body.discountPercentage !== undefined) tier.discountPercentage = body.discountPercentage;
    tier.updatedAt = nowIso();
    updateDb((current) => {
      current.tiers = current.tiers.map((t) => (t.id === id ? tier : t));
    });
    return jsonResponse(tier);
  }),

  http.patch(apiUrl('/loyalty/club-subscription/tiers/:id/deactivate'), async ({ params }) => {
    await mockLatency();
    const id = String(params.id);
    const db = getDb();
    const tier = db.tiers.find((t) => t.id === id);
    if (!tier) return errorResponse(404, 'Plano não encontrado.');
    tier.isActive = false;
    tier.updatedAt = nowIso();
    updateDb((current) => {
      current.tiers = current.tiers.map((t) => (t.id === id ? tier : t));
    });
    return noContent();
  }),
];
