# Config-Driven App Generator

Config-driven mini app platform that reads a JSON config and generates:
- dynamic UI (forms, tables, dashboard widgets)
- dynamic backend CRUD APIs
- persistent data storage in PostgreSQL
- authentication and user-scoped records

## Tech Stack
- Frontend: Next.js (React, TypeScript) with professional UI components
- Backend: Node.js + Express (TypeScript)
- Database: PostgreSQL (JSONB records model)
- Auth: Email/password + OTP login (dev OTP flow)
- Shared core: config parser + normalization/validation

## ✨ Professional UI Features
- **Header**: Logo, navigation, user menu with logout, language switcher
- **Footer**: Links, copyright info, badges
- **Layout**: Consistent header/footer on every page
- **Responsive**: Mobile-first design, works on all devices
- **Styling**: Professional color scheme, smooth transitions, accessible
- **Components**: Loading spinners, alert messages, form validation

## Monorepo Structure
- `apps/web` - Next.js runtime UI with professional layout
- `apps/api` - Express runtime API
- `packages/shared` - config parser and shared types
- `configs/config.example.json` - sample app config

## Implemented Features
### Core Runtime
- Config parser with safe defaults + warnings/errors
- Dynamic route and component rendering from config
- Dynamic API generation from config actions (`list/get/create/update/delete`)
- Safe error handling and edge case management

### Frontend
- Runtime page rendering from config
- Components: `StatCard`, `DataTable`, `Form`
- Unknown component fallback
- Loading + error states
- Professional header with user dropdown
- Professional footer with responsive layout
- Mobile-friendly responsive design

### Backend
- Config-driven API execution
- Validation and error handling for runtime operations
- CSV import endpoint with row-level report
- CORS enabled for frontend

### Database
- PostgreSQL integration
- `records` table with JSONB payloads
- Data persistence across restarts
- User-scoped data isolation

### Authentication
- Email/password register/login
- OTP login flow (`request-otp` + `verify-otp`)
- JWT-protected endpoints
- User-scoped data isolation
- Session management with localStorage

### Mandatory Feature Coverage
✅ **Multiple login methods**: password + OTP  
✅ **CSV import system**: upload/paste CSV → validate → store → render  
✅ **Multi-language UI**: config-driven locale messages with runtime switch (EN/HI)

## Local Setup
### 1) Install dependencies
```bash
npm install
```

### 2) Configure environment
Create `.env` in project root (or `apps/api/.env`):
```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DB?sslmode=verify-full
JWT_SECRET=change_me
JWT_EXPIRES_IN=7d
PORT=4000
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### 3) Run backend
```bash
npm run dev:api
```
Health check: `http://localhost:4000/health`

### 4) Run frontend
```bash
npm run dev:web
```
Open: `http://localhost:3000`

## Testing Checklist
- [ ] Home page loads with professional design
- [ ] Register + login works
- [ ] OTP login works (check console/network for dev OTP)
- [ ] Header shows user dropdown menu
- [ ] Can switch language EN/HI from header
- [ ] CSV import works with row-level validation
- [ ] Footer visible on all pages
- [ ] Responsive on mobile (test in DevTools)
- [ ] Can create/view data
- [ ] Can logout from header menu

## Production Build
```bash
npm run build
```

## Key API Endpoints
### Auth
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/request-otp`
- `POST /auth/verify-otp`

### Runtime
- `GET /runtime/config`
- Config-driven CRUD endpoints (from config, e.g `/contacts`)

### CSV Import
- `POST /import/:model`

## Deployment
See `DEPLOYMENT_CHECKLIST.md` and `IMPLEMENTATION_GUIDE.md` for production deployment steps.

## Documentation
- `QUICK_REFERENCE.md` - File structure and quick start
- `UI_IMPROVEMENTS_SUMMARY.md` - Design system details
- `IMPLEMENTATION_GUIDE.md` - Detailed implementation guide
- `DEPLOYMENT_CHECKLIST.md` - Deployment steps
- Multiple login methods: password + OTP
- CSV import: upload/paste CSV -> validate -> store -> render
- Multi-language UI: config-driven locale messages with runtime switch

## Local Setup
### 1) Install dependencies
```bash
npm install
```

### 2) Configure environment
Create `.env` in project root (or `apps/api/.env`):
```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DB?sslmode=verify-full
JWT_SECRET=change_me
JWT_EXPIRES_IN=7d
PORT=4000
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### 3) Run backend
```bash
npm run dev:api
```
Health check: `http://localhost:4000/health`

### 4) Run frontend
```bash
npm run dev:web
```
Open: `http://localhost:3000`

## Production Build
```bash
npm run build
```

## Key API Endpoints
### Auth
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/request-otp`
- `POST /auth/verify-otp`

### Runtime
- `GET /runtime/config`
- Config-driven CRUD endpoints (from config, e.g. `/contacts`)

### CSV Import
- `POST /import/:model`

## CSV Import Format
Must include header + at least one row.

Example:
```csv
name,email,status
Amit,amit@example.com,lead
Riya,riya@example.com,active
```

## Config Notes
- Source: `configs/config.example.json`
- Override path with env: `CONFIG_PATH=path/to/your-config.json`
- Incomplete/invalid parts are normalized with warnings where possible

## Deployment
Use the deployment checklist:
- [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)

## Tradeoffs
- OTP flow is currently dev/mock style (OTP returned in response for testability)
- Record storage uses JSONB for flexibility over strict per-model migrations
- Dynamic renderer currently ships a focused component set; registry is extensible

## Demo Flow (for Loom)
1. Show config file
2. Show runtime UI generated from config
3. Register/login and user-scoped data
4. CSV import success + validation behavior
5. Locale switch (EN/HI)
6. Brief architecture and tradeoff summary
