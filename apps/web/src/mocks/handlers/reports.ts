import { http } from 'msw';
import type {
  BarberRankingEntry,
  DayOfWeek,
  DaySchedule,
  HeatmapCell,
  InactiveClient,
  NewReturningByDay,
  NewReturningCounts,
  OccupancyByBarber,
  OccupancyReport,
  RevenueByBarber,
  RevenueByDay,
  RevenueByService,
  RevenueReport,
} from '@/lib/types';
import { getDb, formatLocalDate, type MockAppointment } from '../db';
import { apiUrl, errorResponse, jsonResponse, mockLatency } from '../http';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RANGE_DAYS = 366;
const WEEKDAY_KEY: DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function parseRange(request: Request): { from: string; to: string } | Response {
  const url = new URL(request.url);
  const from = url.searchParams.get('from') ?? '';
  const to = url.searchParams.get('to') ?? '';
  if (!DATE_RE.test(from) || !DATE_RE.test(to)) {
    return errorResponse(400, 'from e to devem ser YYYY-MM-DD.');
  }
  if (from > to) return errorResponse(400, 'from deve ser <= to.');
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
  if (days > MAX_RANGE_DAYS) return errorResponse(400, `janela máxima de ${MAX_RANGE_DAYS} dias.`);
  return { from, to };
}

function servicePrice(serviceId: string): number {
  return getDb().services.find((s) => s.id === serviceId)?.priceInCents ?? 0;
}

function appointmentsInRange(from: string, to: string): MockAppointment[] {
  return getDb().appointments.filter((a) => a.date >= from && a.date <= to);
}

function minutesBetween(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

function availableMinutesForRange(
  schedule: Record<DayOfWeek, DaySchedule>,
  from: string,
  to: string,
): number {
  let total = 0;
  const end = new Date(`${to}T00:00:00`);
  for (const d = new Date(`${from}T00:00:00`); d <= end; d.setDate(d.getDate() + 1)) {
    const day = schedule[WEEKDAY_KEY[d.getDay()]];
    if (day?.isWorking && day.startTime && day.endTime) {
      total += minutesBetween(day.startTime, day.endTime);
    }
  }
  return total;
}

function buildRevenueReport(from: string, to: string): RevenueReport {
  const db = getDb();
  const completed = appointmentsInRange(from, to).filter((a) => a.status === 'COMPLETED');

  const byDayMap = new Map<string, RevenueByDay>();
  const byServiceMap = new Map<string, RevenueByService>();
  const byBarberMap = new Map<string, RevenueByBarber>();
  let totalInCents = 0;

  for (const appt of completed) {
    const price = servicePrice(appt.serviceId);
    totalInCents += price;

    const day = byDayMap.get(appt.date) ?? { date: appt.date, totalInCents: 0, count: 0 };
    day.totalInCents += price;
    day.count += 1;
    byDayMap.set(appt.date, day);

    const serviceName = db.services.find((s) => s.id === appt.serviceId)?.name ?? appt.serviceId;
    const service = byServiceMap.get(appt.serviceId) ?? {
      serviceId: appt.serviceId,
      serviceName,
      totalInCents: 0,
      count: 0,
    };
    service.totalInCents += price;
    service.count += 1;
    byServiceMap.set(appt.serviceId, service);

    const barberName = db.barbers.find((b) => b.id === appt.barberId)?.name ?? appt.barberId;
    const barber = byBarberMap.get(appt.barberId) ?? {
      barberId: appt.barberId,
      barberName,
      totalInCents: 0,
      count: 0,
    };
    barber.totalInCents += price;
    barber.count += 1;
    byBarberMap.set(appt.barberId, barber);
  }

  const appointmentCount = completed.length;
  return {
    totalInCents,
    appointmentCount,
    averageTicketInCents: appointmentCount === 0 ? 0 : Math.round(totalInCents / appointmentCount),
    byDay: [...byDayMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
    byService: [...byServiceMap.values()].sort((a, b) => b.totalInCents - a.totalInCents),
    byBarber: [...byBarberMap.values()].sort((a, b) => b.totalInCents - a.totalInCents),
  };
}

function buildOccupancyReport(from: string, to: string): OccupancyReport {
  const db = getDb();
  const activeBarbers = db.barbers.filter((b) => b.isActive);
  const inRange = appointmentsInRange(from, to);
  const scheduledByBarber = new Map<string, number>();
  const heatmapMap = new Map<string, HeatmapCell>();
  let cancelled = 0;

  for (const appt of inRange) {
    if (appt.status === 'CANCELLED') cancelled += 1;
    if (appt.status !== 'CANCELLED') {
      scheduledByBarber.set(
        appt.barberId,
        (scheduledByBarber.get(appt.barberId) ?? 0) + appt.durationMinutes,
      );
      const weekday = new Date(`${appt.date}T00:00:00`).getDay();
      const hour = Number(appt.startTime.split(':')[0]);
      const key = `${weekday}-${hour}`;
      const cell = heatmapMap.get(key) ?? { weekday, hour, count: 0 };
      cell.count += 1;
      heatmapMap.set(key, cell);
    }
  }

  const byBarber: OccupancyByBarber[] = activeBarbers.map((barber) => {
    const availableMinutes = availableMinutesForRange(barber.workSchedule, from, to);
    const scheduledMinutes = scheduledByBarber.get(barber.id) ?? 0;
    return {
      barberId: barber.id,
      barberName: barber.name,
      rate: availableMinutes === 0 ? 0 : scheduledMinutes / availableMinutes,
      scheduledMinutes,
      availableMinutes,
    };
  });

  const scheduledMinutes = byBarber.reduce((sum, b) => sum + b.scheduledMinutes, 0);
  const availableMinutes = byBarber.reduce((sum, b) => sum + b.availableMinutes, 0);
  const total = inRange.length;

  return {
    overallRate: availableMinutes === 0 ? 0 : scheduledMinutes / availableMinutes,
    scheduledMinutes,
    availableMinutes,
    byBarber,
    heatmap: [...heatmapMap.values()].sort(
      (a, b) => a.weekday - b.weekday || a.hour - b.hour,
    ),
    cancellation: {
      cancelled,
      total,
      rate: total === 0 ? 0 : cancelled / total,
    },
  };
}

function buildNewReturning(from: string, to: string): NewReturningCounts {
  const completed = getDb().appointments.filter((a) => a.status === 'COMPLETED');
  const firstVisitByClient = new Map<string, string>();
  for (const appt of completed) {
    if (!appt.customerId) continue;
    const current = firstVisitByClient.get(appt.customerId);
    if (!current || appt.date < current) firstVisitByClient.set(appt.customerId, appt.date);
  }

  const byDayMap = new Map<string, NewReturningByDay>();
  for (const appt of completed) {
    if (!appt.customerId) continue;
    if (appt.date < from || appt.date > to) continue;
    const first = firstVisitByClient.get(appt.customerId) ?? appt.date;
    const day = byDayMap.get(appt.date) ?? { date: appt.date, newCount: 0, returningCount: 0 };
    if (first >= from) day.newCount += 1;
    else day.returningCount += 1;
    byDayMap.set(appt.date, day);
  }

  const byDay = [...byDayMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  return {
    newCount: byDay.reduce((sum, d) => sum + d.newCount, 0),
    returningCount: byDay.reduce((sum, d) => sum + d.returningCount, 0),
    byDay,
  };
}

function buildInactiveClients(days: number): InactiveClient[] {
  const db = getDb();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffDate = formatLocalDate(cutoff);

  const lastVisitByClient = new Map<string, string>();
  for (const appt of db.appointments) {
    if (!appt.customerId || appt.status !== 'COMPLETED') continue;
    const current = lastVisitByClient.get(appt.customerId);
    if (!current || appt.date > current) lastVisitByClient.set(appt.customerId, appt.date);
  }

  return [...lastVisitByClient.entries()]
    .filter(([, lastVisit]) => lastVisit < cutoffDate)
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([customerId, lastVisitDate]) => {
      const client = db.clients.find((c) => c.customerId === customerId);
      return {
        customerId,
        name: client?.name ?? null,
        phone: client?.phone ?? null,
        lastVisitDate,
        daysSinceLastVisit: Math.floor(
          (Date.now() - Date.parse(`${lastVisitDate}T00:00:00Z`)) / 86_400_000,
        ),
      };
    });
}

export const reportHandlers = [
  http.get(apiUrl('/reports/revenue'), async ({ request }) => {
    await mockLatency();
    const range = parseRange(request);
    if (range instanceof Response) return range;
    return jsonResponse(buildRevenueReport(range.from, range.to));
  }),

  http.get(apiUrl('/reports/occupancy'), async ({ request }) => {
    await mockLatency();
    const range = parseRange(request);
    if (range instanceof Response) return range;
    return jsonResponse(buildOccupancyReport(range.from, range.to));
  }),

  http.get(apiUrl('/reports/barbers/ranking'), async ({ request }) => {
    await mockLatency();
    const range = parseRange(request);
    if (range instanceof Response) return range;
    const revenue = buildRevenueReport(range.from, range.to);
    const occupancy = buildOccupancyReport(range.from, range.to);
    const revenueByBarber = new Map(revenue.byBarber.map((b) => [b.barberId, b]));
    const ranking: BarberRankingEntry[] = occupancy.byBarber.map((o) => {
      const rev = revenueByBarber.get(o.barberId);
      const totalInCents = rev?.totalInCents ?? 0;
      const appointmentCount = rev?.count ?? 0;
      return {
        barberId: o.barberId,
        barberName: o.barberName,
        totalInCents,
        appointmentCount,
        averageTicketInCents:
          appointmentCount === 0 ? 0 : Math.round(totalInCents / appointmentCount),
        occupancyRate: o.rate,
      };
    });
    return jsonResponse(ranking);
  }),

  http.get(apiUrl('/reports/clients/new-returning'), async ({ request }) => {
    await mockLatency();
    const range = parseRange(request);
    if (range instanceof Response) return range;
    return jsonResponse(buildNewReturning(range.from, range.to));
  }),

  http.get(apiUrl('/reports/clients/inactive'), async ({ request }) => {
    await mockLatency();
    const url = new URL(request.url);
    const days = Number(url.searchParams.get('days') ?? '60');
    if (![30, 60, 90].includes(days)) {
      return errorResponse(400, 'days deve ser 30, 60 ou 90.');
    }
    return jsonResponse(buildInactiveClients(days));
  }),
];
