import type {
  AdminProfile,
  Appointment,
  AppointmentStatus,
  Barber,
  DayOfWeek,
  DaySchedule,
  Service,
  Session,
  SubscriptionTier,
  TeamMember,
  TenantSettings,
} from '@/lib/types';
import { MOCK_TENANT_ID } from './auth-session';

const DB_KEY = 'baber-mock-db-v1';
const CLOSED: DaySchedule = { isWorking: false, startTime: null, endTime: null };

export interface MockAppointment extends Appointment {
  customerId: string | null;
}

export interface MockClient {
  customerId: string;
  name: string;
  phone: string;
}

export interface MockDb {
  tenant: TenantSettings;
  profile: AdminProfile;
  barbers: Barber[];
  services: Service[];
  appointments: MockAppointment[];
  teamMembers: TeamMember[];
  tiers: SubscriptionTier[];
  sessions: Session[];
  clients: MockClient[];
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dateWithOffset(base: Date, days: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return formatLocalDate(d);
}

function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
}

function defaultWorkSchedule(): Record<DayOfWeek, DaySchedule> {
  return {
    mon: { isWorking: true, startTime: '09:00', endTime: '19:00' },
    tue: { isWorking: true, startTime: '09:00', endTime: '19:00' },
    wed: { isWorking: true, startTime: '09:00', endTime: '19:00' },
    thu: { isWorking: true, startTime: '09:00', endTime: '19:00' },
    fri: { isWorking: true, startTime: '09:00', endTime: '20:00' },
    sat: { isWorking: true, startTime: '09:00', endTime: '17:00' },
    sun: { ...CLOSED },
  };
}

export function defaultBarberSchedule(): Record<DayOfWeek, DaySchedule> {
  return defaultWorkSchedule();
}

function businessHours(): Record<DayOfWeek, DaySchedule> {
  return {
    mon: { isWorking: true, startTime: '09:00', endTime: '20:00' },
    tue: { isWorking: true, startTime: '09:00', endTime: '20:00' },
    wed: { isWorking: true, startTime: '09:00', endTime: '20:00' },
    thu: { isWorking: true, startTime: '09:00', endTime: '20:00' },
    fri: { isWorking: true, startTime: '09:00', endTime: '21:00' },
    sat: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    sun: { ...CLOSED },
  };
}

export function seedDb(): MockDb {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const createdAt = '2025-01-15T12:00:00.000Z';
  const updatedAt = '2025-02-01T12:00:00.000Z';
  const tenantId = MOCK_TENANT_ID;

  const services: Service[] = [
    {
      id: 'service-corte-classico',
      tenantId,
      name: 'Corte Clássico',
      description: 'Corte na tesoura e máquina com acabamento na navalha.',
      priceInCents: 4500,
      durationMinutes: 30,
      isActive: true,
      createdAt,
      updatedAt,
    },
    {
      id: 'service-corte-barba',
      tenantId,
      name: 'Corte + Barba',
      description: 'Corte completo com barba feita na navalha e toalha quente.',
      priceInCents: 7500,
      durationMinutes: 60,
      isActive: true,
      createdAt,
      updatedAt,
    },
    {
      id: 'service-barba',
      tenantId,
      name: 'Barba Completa',
      description: 'Modelagem, navalha e hidratação da barba.',
      priceInCents: 3500,
      durationMinutes: 30,
      isActive: true,
      createdAt,
      updatedAt,
    },
    {
      id: 'service-degrade',
      tenantId,
      name: 'Degradê',
      description: 'Degradê baixo, médio ou alto com finalização.',
      priceInCents: 5000,
      durationMinutes: 45,
      isActive: true,
      createdAt,
      updatedAt,
    },
    {
      id: 'service-pezinho',
      tenantId,
      name: 'Pezinho',
      description: 'Retoque rápido de contorno e pezinho.',
      priceInCents: 2000,
      durationMinutes: 15,
      isActive: true,
      createdAt,
      updatedAt,
    },
    {
      id: 'service-coloracao',
      tenantId,
      name: 'Coloração',
      description: 'Coloração completa com produtos profissionais.',
      priceInCents: 9000,
      durationMinutes: 60,
      isActive: false,
      createdAt,
      updatedAt,
    },
  ];

  const barberNames = [
    ['barber-joao', 'João Pedro Almeida', '+5511988881001', true],
    ['barber-carlos', 'Carlos Eduardo Souza', '+5511988881002', true],
    ['barber-lucas', 'Lucas Ferreira', '+5511988881003', true],
    ['barber-bruno', 'Bruno Costa', '+5511988881004', false],
  ] as const;

  const barbers: Barber[] = barberNames.map(([id, name, phone, isActive]) => ({
    id,
    tenantId,
    name,
    phone,
    isActive,
    workSchedule: defaultWorkSchedule(),
    createdAt,
    updatedAt,
  }));

  const teamMembers: TeamMember[] = [
    {
      id: 'user-mock-admin',
      name: 'Rafael Mendes',
      phone: '+5511999990001',
      role: 'ADMIN',
      isActive: true,
      createdAt,
    },
    {
      id: 'user-mock-reception-1',
      name: 'Mariana Oliveira',
      phone: '+5511999990002',
      role: 'RECEPTIONIST',
      isActive: true,
      createdAt,
    },
    {
      id: 'user-mock-reception-2',
      name: 'Pedro Santos',
      phone: '+5511999990003',
      role: 'RECEPTIONIST',
      isActive: false,
      createdAt,
    },
  ];

  const profile: AdminProfile = {
    id: 'user-mock-admin',
    name: 'Rafael Mendes',
    role: 'ADMIN',
    phone: '+5511999990001',
    email: 'admin@barbeariadoamigo.com.br',
  };

  const tiers: SubscriptionTier[] = [
    {
      id: 'tier-prata',
      name: 'Plano Prata',
      services: [
        { serviceId: 'service-corte-classico', quantity: 2 },
        { serviceId: 'service-barba', quantity: 1 },
      ],
      discountPercentage: 10,
      isActive: true,
      updatedAt,
    },
    {
      id: 'tier-ouro',
      name: 'Plano Ouro',
      services: [
        { serviceId: 'service-corte-classico', quantity: 4 },
        { serviceId: 'service-barba', quantity: 2 },
        { serviceId: 'service-pezinho', quantity: 2 },
      ],
      discountPercentage: 20,
      isActive: true,
      updatedAt,
    },
    {
      id: 'tier-bronze',
      name: 'Plano Bronze',
      services: [{ serviceId: 'service-pezinho', quantity: 1 }],
      discountPercentage: 5,
      isActive: false,
      updatedAt,
    },
  ];

  const clients: MockClient[] = [
    { customerId: 'client-1', name: 'Ana Paula Ribeiro', phone: '+5511987654321' },
    { customerId: 'client-2', name: 'Bruno Henrique Martins', phone: '+5511976543210' },
    { customerId: 'client-3', name: 'Caio Alexandre Nunes', phone: '+5511965432109' },
    { customerId: 'client-4', name: 'Diego Ramos Pereira', phone: '+5511954321098' },
    { customerId: 'client-5', name: 'Eduardo Tavares Lima', phone: '+5511943210987' },
    { customerId: 'client-6', name: 'Felipe Andrade Rocha', phone: '+5511932109876' },
    { customerId: 'client-7', name: 'Gabriel Moreira Dias', phone: '+5511921098765' },
    { customerId: 'client-8', name: 'Henrique Barbosa Alves', phone: '+5511910987654' },
    { customerId: 'client-9', name: 'Igor Cardoso Mendes', phone: '+5511909876543' },
    { customerId: 'client-10', name: 'Juliana Castro Freitas', phone: '+5511898765432' },
    { customerId: 'client-11', name: 'Fernando Lima', phone: '+5511887654321' },
    { customerId: 'client-12', name: 'Ricardo Alves', phone: '+5511876543210' },
  ];

  const activeBarbers = barbers.filter((b) => b.isActive);
  const activeServices = services.filter((s) => s.isActive);
  const times = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  const appointments: MockAppointment[] = [];
  let seq = 0;

  for (let offset = -39; offset <= 2; offset += 1) {
    const date = dateWithOffset(today, offset);
    const weekday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset).getDay();
    if (weekday === 0) continue;

    const count = offset === 0 ? 6 : weekday === 6 ? 3 : 4 + (Math.abs(offset) % 3);
    for (let i = 0; i < count; i += 1) {
      const service = activeServices[(Math.abs(offset) * 3 + i) % activeServices.length];
      const barber = activeBarbers[(Math.abs(offset) + i) % activeBarbers.length];
      const poolSize = offset < -29 ? 5 : 9;
      const client = clients[(Math.abs(offset) + i * 2) % poolSize];
      const startTime = times[(i + Math.abs(offset)) % times.length];
      const endTime = addMinutes(startTime, service.durationMinutes);

      let status: AppointmentStatus;
      if (offset < 0) {
        if (i === count - 1 && Math.abs(offset) % 5 === 0) status = 'CANCELLED';
        else if (i === count - 1 && Math.abs(offset) % 7 === 0) status = 'CONFIRMED';
        else status = 'COMPLETED';
      } else if (offset === 0) {
        status = (['COMPLETED', 'CONFIRMED', 'PENDING', 'CONFIRMED', 'CANCELLED', 'PENDING'] as const)[
          i % 6
        ];
      } else {
        status = i % 2 === 0 ? 'CONFIRMED' : 'PENDING';
      }

      seq += 1;
      appointments.push({
        id: `appointment-${seq}`,
        tenantId,
        barberId: barber.id,
        serviceId: service.id,
        customerId: client.customerId,
        clientName: client.name,
        clientPhone: client.phone,
        date,
        startTime,
        endTime,
        durationMinutes: service.durationMinutes,
        status,
        notes: null,
        createdAt: `${date}T08:00:00.000Z`,
        updatedAt: `${date}T08:00:00.000Z`,
      });
    }
  }

  // Dois clientes antigos para alimentar o relatório de inativos (30/60/90 dias).
  const historical: Array<[number, string, string, string]> = [
    [-75, 'client-11', 'barber-joao', 'service-corte-classico'],
    [-95, 'client-12', 'barber-carlos', 'service-corte-barba'],
  ];
  for (const [offset, clientId, barberId, serviceId] of historical) {
    const client = clients.find((c) => c.customerId === clientId)!;
    const service = services.find((s) => s.id === serviceId)!;
    const date = dateWithOffset(today, offset);
    seq += 1;
    appointments.push({
      id: `appointment-${seq}`,
      tenantId,
      barberId,
      serviceId,
      customerId: clientId,
      clientName: client.name,
      clientPhone: client.phone,
      date,
      startTime: '10:00',
      endTime: addMinutes('10:00', service.durationMinutes),
      durationMinutes: service.durationMinutes,
      status: 'COMPLETED',
      notes: 'Cliente histórico',
      createdAt: `${date}T08:00:00.000Z`,
      updatedAt: `${date}T08:00:00.000Z`,
    });
  }

  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const createdSession = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
  const oldCreated = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const oldExpires = new Date(now.getTime() + 27 * 24 * 60 * 60 * 1000).toISOString();

  const sessions: Session[] = [
    { id: 'session-current', createdAt: createdSession, expiresAt, isCurrent: true },
    { id: 'session-other-1', createdAt: oldCreated, expiresAt: oldExpires, isCurrent: false },
  ];

  return {
    tenant: {
      id: tenantId,
      name: 'Barbearia do Amigo',
      slug: 'barbearia-do-amigo',
      phone: '+551133334444',
      address: 'Rua das Tesouras, 123 — São Paulo/SP',
      timezone: 'America/Sao_Paulo',
      logoUrl: null,
      businessHours: businessHours(),
    },
    profile,
    barbers,
    services,
    appointments,
    teamMembers,
    tiers,
    sessions,
    clients,
  };
}

let memoryDb: MockDb | null = null;

export function getDb(): MockDb {
  if (memoryDb) return memoryDb;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        memoryDb = JSON.parse(raw) as MockDb;
        return memoryDb;
      }
    }
  } catch {
    // localStorage inválido/corrompido — recria a base.
  }
  memoryDb = seedDb();
  saveDb(memoryDb);
  return memoryDb;
}

export function saveDb(db: MockDb): void {
  memoryDb = db;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    }
  } catch {
    // localStorage indisponível — mantém apenas em memória.
  }
}

export function updateDb(mutator: (db: MockDb) => void): MockDb {
  const db = getDb();
  mutator(db);
  saveDb(db);
  return db;
}

export function nowIso(): string {
  return new Date().toISOString();
}
