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

---

## 2. Camada de mocks (MSW)

O `apps/web` é uma SPA Vite, então a camada de mocks usa **MSW no browser** (`msw/browser` + service worker público em `apps/web/public/mockServiceWorker.js`). Não há SSR, portanto não é necessário o setup Node do MSW no app.

- Entrada: `src/main.tsx` inicia o worker antes de renderizar quando `USE_MOCKS` é verdadeiro.
- Handlers: `src/mocks/handlers/*.ts`, registrados em `src/mocks/handlers/index.ts`.
- Config/flag: `src/mocks/config.ts`.
- Latência artificial: `mockLatency()` em `src/mocks/http.ts` adiciona 100–300 ms em toda requisição mockada.
- Persistência de dados: `src/mocks/db.ts` mantém a base em `localStorage` na chave `baber-mock-db-v1` (com cache em memória). Mutações (criar/editar/desativar, confirmar/cancelar/concluir, atualizar perfil/configurações, convidar membro) alteram a base e refletem imediatamente nas queries e após reload.
- As respostas preservam os contratos de `src/lib/types.ts` e o comportamento de status do `apps/api` (201 em creates quando aplicável, 204 em deletes/deactivates, 400/401/404 em erros).
- Relatórios são calculados a partir dos próprios dados mockados (agendamentos/serviços/barbeiros), incluindo ocupação, ranking, faturamento, novos vs. recorrentes e inativos.

### Como ativar / desativar

Defina `VITE_USE_MOCKS` no `.env` / `.env.local` de `apps/web` (exemplos em `apps/web/.env.example` e `apps/web/.env.local.example`):

```env
# true  -> usa MSW, sem chamar apps/api nem Firebase
# false -> chama o backend real
VITE_USE_MOCKS=true
```

Regras de default (`src/mocks/config.ts`):

- `VITE_USE_MOCKS=true` → mocks ativos.
- `VITE_USE_MOCKS=false` → backend real.
- Sem a variável: mocks ativos em dev (`import.meta.env.DEV`) e desativados em produção e em testes (`MODE=test`).

Reinicie o servidor de dev após alterar a variável:

```bash
pnpm --filter web dev
```

Para voltar ao backend real: `VITE_USE_MOCKS=false` e reinicie.

### Credenciais mock

Com `VITE_USE_MOCKS=true`, o login não depende do Firebase nem do `apps/api`:

- **E-mail/senha:** qualquer combinação de e-mail e senha não vazios é aceita.
- **Google:** o botão “Continuar com Google” autentica imediatamente sem popup.
- **Telefone:** qualquer telefone gera um “SMS” mock; qualquer código confirma.
- **Sessão mock:** usuário `user-mock-admin`, tenant `tenant-barbearia-do-amigo`, role `ADMIN`, barbearia “Barbearia do Amigo”.
- **Tenant slug:** usa `VITE_TENANT_SLUG` se definido; fallback `barbearia-do-amigo`.
- **Persistência:** `localStorage['baber-mock-session']` guarda sessão/tokens/usuário mock; `localStorage['baber-auth']` continua sendo o store Zustand do app. O guard `ProtectedRoute` chama `POST /auth/refresh`, que valida a sessão mock. Logout limpa `baber-mock-session` e o store, e o guard redireciona para `/login`.
- Para zerar dados e sessão: limpar as chaves `baber-mock-db-v1` e `baber-mock-session` do `localStorage` (ou usar o DevTools → Application → Local Storage).

### Rotas mockadas

Base: `VITE_API_URL` (default `http://localhost:3000/api/v1`).

| Método | Rota | Descrição / status |
| --- | --- | --- |
| POST | `/auth/admin/exchange` | Cria sessão mock e retorna `{ accessToken, expiresIn, user }` (200). |
| POST | `/auth/refresh` | Renova token se a sessão mock existir; 401 se ausente/expirada. |
| POST | `/auth/logout` | Remove sessão mock (204). |
| GET | `/auth/sessions` | Lista sessões mock, marcando a atual (200). |
| DELETE | `/auth/sessions/:id` | Encerra sessão individual (204). |
| DELETE | `/auth/sessions` | Encerra todas as outras sessões (204). |
| GET | `/tenants/:slug` | Resolve tenant mock (`barbearia-do-amigo`); 404 para outro slug. |
| GET | `/tenants/me` | Configurações da barbearia (200). |
| PATCH | `/tenants/me` | Atualiza nome/telefone/endereço/logo/horários (200). |
| GET | `/me` | Perfil do admin mock (200). |
| PATCH | `/me` | Atualiza nome/telefone do perfil (200). |
| GET | `/barbers/admin?includeInactive=` | Lista barbeiros, filtrando inativos quando `false` (200). |
| POST | `/barbers` | Cria barbeiro (201). |
| PUT | `/barbers/:id` | Atualiza nome/telefone (200). |
| PATCH | `/barbers/:id/deactivate` | Desativa barbeiro (204). |
| GET | `/services/admin?includeInactive=` | Lista serviços, filtrando inativos quando `false`/ausente (200). |
| POST | `/services` | Cria serviço (201). |
| PUT | `/services/:id` | Atualiza serviço (200). |
| PATCH | `/services/:id/deactivate` | Desativa serviço (204). |
| GET | `/appointments` | Lista agendamentos com filtros `date`, `barberId`, `status` (200). |
| PATCH | `/appointments/:id/confirm` | PENDING → CONFIRMED (204). |
| PATCH | `/appointments/:id/cancel` | Cancela agendamento não concluído (204). |
| PATCH | `/appointments/:id/complete` | CONFIRMED → COMPLETED (204). |
| GET | `/loyalty/club-subscription/tiers` | Lista planos do clube (200). |
| POST | `/loyalty/club-subscription/tiers` | Cria plano (201). |
| PUT | `/loyalty/club-subscription/tiers/:id` | Atualiza plano (200). |
| PATCH | `/loyalty/club-subscription/tiers/:id/deactivate` | Desativa plano (204). |
| GET | `/team-members` | Lista membros da equipe (200). |
| POST | `/team-members/invite` | Convida membro (201). |
| PATCH | `/team-members/:id/deactivate` | Desativa membro (204). |
| GET | `/reports/revenue?from=&to=` | Faturamento por dia/serviço/barbeiro (200; 400 para range inválido). |
| GET | `/reports/occupancy?from=&to=` | Ocupação, heatmap e cancelamentos (200). |
| GET | `/reports/barbers/ranking?from=&to=` | Ranking de barbeiros (200). |
| GET | `/reports/clients/new-returning?from=&to=` | Novos vs. recorrentes (200). |
| GET | `/reports/clients/inactive?days=30\|60\|90` | Clientes inativos (200; 400 para dias inválidos). |

### Decisões conservadoras

- `POST /auth/admin/exchange` aceita qualquer payload (`idToken`/`tenantId`) e gera sessão de admin; não há validação de credenciais no modo mock.
- `POST /auth/refresh` retorna 401 quando não há `baber-mock-session` (espelhando o backend sem cookie), mas o client `refreshToken()` evita a chamada quando não há sessão mock para não gerar ruído no console ao redirecionar rota protegida.
- Transições de agendamento são validadas de forma conservadora (só confirma PENDING, só conclui CONFIRMED, não cancela COMPLETED/CANCELLED). O backend pode ter regras adicionais de negócio não replicadas.
- As sessões mock vêm semeadas com uma sessão atual e uma sessão antiga; logins adicionais acrescentam sessões na lista.
- `TenantSettings.logoUrl` e campos opcionais usam `string | null` conforme `src/lib/types.ts`.
- Relatórios usam apenas agendamentos `COMPLETED` para faturamento/novos-recorrentes e ignoram `CANCELLED` em minutos agendados/heatmap, seguindo o repositório de reporting do backend.

### Como adicionar novos handlers

1. Crie (ou edite) um módulo em `src/mocks/handlers/`, por exemplo `src/mocks/handlers/notifications.ts`.
2. Importe `http` de `msw` e os helpers de `../http`:
   ```ts
   import { http } from 'msw';
   import { apiUrl, jsonResponse, mockLatency, errorResponse } from '../http';

   export const notificationHandlers = [
     http.get(apiUrl('/notifications'), async () => {
       await mockLatency();
       return jsonResponse([]);
     }),
   ];
   ```
3. Use os tipos de `@/lib/types` (ou crie o tipo no handler se a rota ainda não tiver tipo no web, documentando aqui).
4. Para ler dados persistidos use `getDb()`/`updateDb((db) => { ... })` de `../db`; para respostas sem corpo use `noContent()`; para erros use `errorResponse(status, 'mensagem')`.
5. Registre o array em `src/mocks/handlers/index.ts` (espalhe `...notificationHandlers`).
6. Se precisar de dados iniciais novos, adicione ao `seedDb()` em `src/mocks/db.ts` e incremente a versão da chave `DB_KEY` se quiser invalidar bases antigas no `localStorage`.
7. Rode `pnpm --filter web typecheck`, `pnpm --filter web lint`, `pnpm --filter web test` e `pnpm --filter web build`.

---

## 3. App mobile em `/mobile` (deploy único na Vercel)

O botão **"Abrir app mobile"** da landing aponta para `/mobile/` em produção (em dev usa `http://localhost:8081`, ou `VITE_MOBILE_URL` se definido). Os arquivos ficam em `apps/web/public/mobile/`, copiados do build Flutter Web do `baber-mobile` e publicados no mesmo domínio da Vercel.

Para regenerar após mudanças no app mobile (no repo `baber-mobile`):

```bash
flutter build web --release --no-wasm-dry-run --base-href /mobile/
```

Depois copie para `baber-plataform/apps/web/public/mobile/` apenas os arquivos usados pelo renderer CanvasKit (o build completo tem ~40 MB por causa de `skwasm`/`wimp` e `.symbols`, que não são usados com `--no-wasm-dry-run`):

- `index.html`, `flutter_bootstrap.js`, `main.dart.js`, `manifest.json`, `version.json`, `favicon.png`
- `assets/` e `icons/`
- `canvaskit/canvaskit.js` e `canvaskit/canvaskit.wasm`

O `vercel.json` tem a rewrite `/mobile` → `/mobile/index.html` antes do fallback da SPA, e arquivos estáticos existentes têm prioridade sobre rewrites.

