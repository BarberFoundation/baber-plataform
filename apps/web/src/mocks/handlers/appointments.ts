import { http } from 'msw';
import type { AppointmentStatus } from '@/lib/types';
import { getDb, nowIso, updateDb, type MockAppointment } from '../db';
import { apiUrl, errorResponse, jsonResponse, mockLatency, noContent } from '../http';

const STATUSES: AppointmentStatus[] = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

export const appointmentHandlers = [
  http.get(apiUrl('/appointments'), async ({ request }) => {
    await mockLatency();
    const url = new URL(request.url);
    const date = url.searchParams.get('date');
    const barberId = url.searchParams.get('barberId');
    const statusParam = url.searchParams.get('status');
    const status = STATUSES.includes(statusParam as AppointmentStatus)
      ? (statusParam as AppointmentStatus)
      : undefined;

    const appointments = getDb().appointments.filter((a) => {
      if (date && a.date !== date) return false;
      if (barberId && a.barberId !== barberId) return false;
      if (status && a.status !== status) return false;
      return true;
    });
    return jsonResponse(appointments);
  }),

  http.patch(apiUrl('/appointments/:id/confirm'), async ({ params }) => {
    await mockLatency();
    const id = String(params.id);
    const db = getDb();
    const appointment = db.appointments.find((a) => a.id === id);
    if (!appointment) return errorResponse(404, 'Agendamento não encontrado.');
    if (appointment.status !== 'PENDING') {
      return errorResponse(400, 'Somente agendamentos pendentes podem ser confirmados.');
    }
    appointment.status = 'CONFIRMED';
    appointment.updatedAt = nowIso();
    updateDb((current) => {
      current.appointments = current.appointments.map((a) =>
        a.id === id ? (appointment as MockAppointment) : a,
      );
    });
    return noContent();
  }),

  http.patch(apiUrl('/appointments/:id/cancel'), async ({ params }) => {
    await mockLatency();
    const id = String(params.id);
    const db = getDb();
    const appointment = db.appointments.find((a) => a.id === id);
    if (!appointment) return errorResponse(404, 'Agendamento não encontrado.');
    if (appointment.status === 'COMPLETED' || appointment.status === 'CANCELLED') {
      return errorResponse(400, 'Este agendamento não pode ser cancelado.');
    }
    appointment.status = 'CANCELLED';
    appointment.updatedAt = nowIso();
    updateDb((current) => {
      current.appointments = current.appointments.map((a) =>
        a.id === id ? (appointment as MockAppointment) : a,
      );
    });
    return noContent();
  }),

  http.patch(apiUrl('/appointments/:id/complete'), async ({ params }) => {
    await mockLatency();
    const id = String(params.id);
    const db = getDb();
    const appointment = db.appointments.find((a) => a.id === id);
    if (!appointment) return errorResponse(404, 'Agendamento não encontrado.');
    if (appointment.status !== 'CONFIRMED') {
      return errorResponse(400, 'Somente agendamentos confirmados podem ser concluídos.');
    }
    appointment.status = 'COMPLETED';
    appointment.updatedAt = nowIso();
    updateDb((current) => {
      current.appointments = current.appointments.map((a) =>
        a.id === id ? (appointment as MockAppointment) : a,
      );
    });
    return noContent();
  }),
];
