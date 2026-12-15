# Backend mock layer (`apps/web`)

Este documento mapeia todos os pontos de acesso ao backend em `apps/web` e descreve a camada de mocks MSW usada para rodar o frontend sem `apps/api`.

## 1. Mapeamento de acessos ao backend

### Client HTTP central

| Arquivo:linha | Descrição |
| --- | --- |
| `src/lib/api.ts:4` | Define `API_URL` a partir de `VITE_API_URL` (default `http://localhost:3000/api/v1`). |
| `src/lib/api.ts:8` | `POST ${API_URL}/auth/refresh` — renova o access token usando o refresh cookie httpOnly. |
| `src/lib/api.ts:43` | `fetch(`${API_URL}${path}`)` — todas as chamadas autenticadas passam por `apiFetch`. |
| `src/lib/tenant.ts:13` | `GET /tenants/${slug}` — resolve o `tenantId` a partir de `VITE_TENANT_SLUG` no login. |
| `src/lib/firebase.ts:10-11` | Inicializa o Firebase Auth (provedor externo) usado no login e troca de senha. |

### Autenticação e sessão

| Arquivo:linha | Descrição |
| --- | --- |
| `src/pages/login.tsx:47` | `POST /auth/admin/exchange` — troca o ID token do Firebase por sessão da API. |
| `src/pages/login.tsx:118` | `signInWithEmailAndPassword` (Firebase) no login por e-mail. |
| `src/pages/login.tsx:133` | `signInWithPopup` + `GoogleAuthProvider` (Firebase) no login Google. |
| `src/pages/login.tsx:151,155` | `RecaptchaVerifier` + `signInWithPhoneNumber` (Firebase) no login por telefone. |
| `src/pages/login.tsx:178` | `confirmation.confirm(code)` (Firebase) confirma o código SMS. |
| `src/components/layout/protected-route.tsx:15` | Chama `refreshToken()` (`POST /auth/refresh`) ao carregar rota protegida sem token em memória. |
| `src/pages/profile.tsx:30` | `GET /auth/sessions` — lista sessões ativas. |
| `src/pages/profile.tsx:34` | `DELETE /auth/sessions/${id}` — encerra uma sessão. |
| `src/pages/profile.tsx:43` | `DELETE /auth/sessions` — encerra todas as outras sessões. |
| `src/pages/profile.tsx:130` | `onAuthStateChanged` (Firebase) observa usuário para o card de troca de senha. |
| `src/pages/profile.tsx:149-151` | `reauthenticateWithCredential` + `updatePassword` (Firebase) trocam a senha. |
| `src/pages/profile.tsx:165` | `DELETE /auth/sessions` após troca de senha. |

### Dashboard e perfil

| Arquivo:linha | Descrição |
| --- | --- |
| `src/components/layout/app-shell.tsx:124` | `GET /me` — perfil do usuário logado no menu da conta. |
| `src/pages/profile.tsx:230` | `GET /me` — dados do perfil. |
| `src/pages/profile.tsx:247` | `PATCH /me` — atualiza nome/telefone do perfil. |
| `src/pages/dashboard.tsx:34` | `GET /appointments?date=${today}` — agendamentos do dia. |
| `src/hooks/use-tenant-timezone.ts:11` | `GET /tenants/me` — timezone da barbearia (TanStack Query). |

### Agendamentos

| Arquivo:linha | Descrição |
| --- | --- |
| `src/pages/appointments.tsx:31` | `GET /appointments` com filtros `date`, `barberId`, `status`. |
| `src/pages/appointments.tsx:36` | `GET /barbers/admin?includeInactive=false` — filtro de barbeiros. |
| `src/pages/appointments.tsx:41` | `PATCH /appointments/${id}/confirm`. |
| `src/pages/appointments.tsx:51` | `PATCH /appointments/${id}/cancel`. |
| `src/pages/appointments.tsx:61` | `PATCH /appointments/${id}/complete`. |

### Barbeiros

| Arquivo:linha | Descrição |
| --- | --- |
| `src/pages/barbers.tsx:88` | `GET /barbers/admin?includeInactive=true`. |
| `src/pages/barbers.tsx:96` | `POST /barbers`. |
| `src/pages/barbers.tsx:110` | `PUT /barbers/${id}`. |
| `src/pages/barbers.tsx:124` | `PATCH /barbers/${id}/deactivate`. |

### Serviços

| Arquivo:linha | Descrição |
| --- | --- |
| `src/pages/services.tsx:138` | `GET /services/admin?includeInactive=true`. |
| `src/pages/services.tsx:146` | `POST /services`. |
| `src/pages/services.tsx:160` | `PUT /services/${id}`. |
| `src/pages/services.tsx:174` | `PATCH /services/${id}/deactivate`. |

### Planos do clube

| Arquivo:linha | Descrição |
| --- | --- |
| `src/pages/plans.tsx:175` | `GET /loyalty/club-subscription/tiers`. |
| `src/pages/plans.tsx:180` | `GET /services/admin` — serviços disponíveis para o plano. |
| `src/pages/plans.tsx:188` | `POST /loyalty/club-subscription/tiers`. |
| `src/pages/plans.tsx:202` | `PUT /loyalty/club-subscription/tiers/${id}`. |
| `src/pages/plans.tsx:216` | `PATCH /loyalty/club-subscription/tiers/${id}/deactivate`. |

### Relatórios e clientes

| Arquivo:linha | Descrição |
| --- | --- |
| `src/components/reports/revenue-tab.tsx:49` | `GET /reports/revenue?from=&to=`. |
| `src/components/reports/occupancy-tab.tsx:14` | `GET /reports/occupancy?from=&to=`. |
| `src/components/reports/ranking-tab.tsx:25` | `GET /reports/barbers/ranking?from=&to=`. |
| `src/components/clients/new-returning-section.tsx:35` | `GET /reports/clients/new-returning?from=&to=`. |
| `src/components/clients/inactive-clients-section.tsx:17` | `GET /reports/clients/inactive?days=`. |

### Equipe

| Arquivo:linha | Descrição |
| --- | --- |
| `src/pages/team.tsx:101` | `GET /team-members`. |
| `src/pages/team.tsx:110` | `POST /team-members/invite`. |
| `src/pages/team.tsx:124` | `PATCH /team-members/${id}/deactivate`. |

### Configurações da barbearia

| Arquivo:linha | Descrição |
| --- | --- |
| `src/pages/settings.tsx:16` | `GET /tenants/me`. |
| `src/pages/settings.tsx:48` | `PATCH /tenants/me`. |

### Ausências verificadas

- Não há `axios`, `ky`, `tRPC`, GraphQL, WebSocket nem SSE em `apps/web`.
- Todo IO HTTP passa por `fetch` direto/`apiFetch`; o estado de servidor usa TanStack Query.
- Webhooks/pagamentos/notificações do backend não são consumidos pelo admin web.
