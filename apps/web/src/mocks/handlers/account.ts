import { http } from 'msw';
import type { DayOfWeek, DaySchedule, TenantSettings } from '@/lib/types';
import { MOCK_TENANT_SUMMARY } from '../auth-session';
import { getDb, updateDb } from '../db';
import { apiUrl, errorResponse, jsonResponse, mockLatency, readJsonBody } from '../http';

interface ProfileBody {
  name?: string;
  phone?: string;
}

interface TenantBody {
  name?: string;
  phone?: string;
  address?: string;
  logoUrl?: string;
  businessHours?: Record<DayOfWeek, DaySchedule>;
}

export const accountHandlers = [
  http.get(apiUrl('/me'), async () => {
    await mockLatency();
    return jsonResponse(getDb().profile);
  }),

  http.patch(apiUrl('/me'), async ({ request }) => {
    await mockLatency();
    const body = await readJsonBody<ProfileBody>(request);
    const db = getDb();
    const profile = {
      ...db.profile,
      name: body.name ?? db.profile.name,
      phone: body.phone ?? db.profile.phone,
    };
    updateDb((current) => {
      current.profile = profile;
    });
    return jsonResponse(profile);
  }),

  http.get(apiUrl('/tenants/me'), async () => {
    await mockLatency();
    return jsonResponse(getDb().tenant);
  }),

  http.patch(apiUrl('/tenants/me'), async ({ request }) => {
    await mockLatency();
    const body = await readJsonBody<TenantBody>(request);
    const db = getDb();
    const tenant: TenantSettings = {
      ...db.tenant,
      name: body.name ?? db.tenant.name,
      phone: body.phone ?? db.tenant.phone,
      address: body.address ?? db.tenant.address,
      logoUrl: body.logoUrl ?? db.tenant.logoUrl,
      businessHours: body.businessHours ?? db.tenant.businessHours,
    };
    updateDb((current) => {
      current.tenant = tenant;
    });
    return jsonResponse(tenant);
  }),

  http.get(apiUrl('/tenants/:slug'), async ({ params }) => {
    await mockLatency();
    const slug = String(params.slug);
    if (slug !== MOCK_TENANT_SUMMARY.slug) {
      return errorResponse(404, 'Tenant não encontrado.');
    }
    return jsonResponse(MOCK_TENANT_SUMMARY);
  }),
];
