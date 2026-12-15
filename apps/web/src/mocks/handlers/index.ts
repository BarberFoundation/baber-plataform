import { authHandlers } from './auth';
import { barberHandlers } from './barbers';
import { serviceHandlers } from './services';
import { appointmentHandlers } from './appointments';
import { tierHandlers } from './tiers';
import { teamHandlers } from './team';
import { accountHandlers } from './account';
import { reportHandlers } from './reports';

export const handlers = [
  ...authHandlers,
  ...barberHandlers,
  ...serviceHandlers,
  ...appointmentHandlers,
  ...tierHandlers,
  ...teamHandlers,
  ...accountHandlers,
  ...reportHandlers,
];
