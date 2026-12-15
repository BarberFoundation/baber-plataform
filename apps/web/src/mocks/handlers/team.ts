import { http } from 'msw';
import type { TeamMember } from '@/lib/types';
import { getDb, nowIso, updateDb } from '../db';
import { apiUrl, errorResponse, jsonResponse, mockLatency, newId, noContent, readJsonBody } from '../http';

interface InviteBody {
  name?: string;
  phone?: string;
  role?: 'ADMIN' | 'RECEPTIONIST';
}

export const teamHandlers = [
  http.get(apiUrl('/team-members'), async () => {
    await mockLatency();
    return jsonResponse(getDb().teamMembers);
  }),

  http.post(apiUrl('/team-members/invite'), async ({ request }) => {
    await mockLatency();
    const body = await readJsonBody<InviteBody>(request);
    if (!body.name?.trim() || !body.phone?.trim()) {
      return errorResponse(400, 'Nome e telefone são obrigatórios.');
    }
    const member: TeamMember = {
      id: newId('team-member'),
      name: body.name.trim(),
      phone: body.phone.trim(),
      role: body.role === 'ADMIN' ? 'ADMIN' : 'RECEPTIONIST',
      isActive: true,
      createdAt: nowIso(),
    };
    updateDb((db) => {
      db.teamMembers.push(member);
    });
    return jsonResponse(member, 201);
  }),

  http.patch(apiUrl('/team-members/:id/deactivate'), async ({ params }) => {
    await mockLatency();
    const id = String(params.id);
    const db = getDb();
    const member = db.teamMembers.find((m) => m.id === id);
    if (!member) return errorResponse(404, 'Membro não encontrado.');
    member.isActive = false;
    updateDb((current) => {
      current.teamMembers = current.teamMembers.map((m) => (m.id === id ? member : m));
    });
    return noContent();
  }),
];
