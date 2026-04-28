# Deployment Checklist

## 1) Pre-Deploy Validation (Local)
- [ ] `npm install`
- [ ] `npm run build`
- [ ] API starts locally (`npm run dev:api`)
- [ ] Web starts locally (`npm run dev:web`)
- [ ] Home page loads with professional design ✨
- [ ] Register + login works
- [ ] OTP login works
- [ ] CSV import works
- [ ] Locale switch (EN/HI) works from header
- [ ] Header with logo, nav, user menu visible
- [ ] Footer with links visible on all pages
- [ ] Responsive design (test mobile view)
- [ ] Can create data via form
- [ ] Can view data in table
- [ ] Can logout from header dropdown menu

## 2) PostgreSQL
- [ ] Create production DB (Neon/Supabase)
- [ ] Copy `DATABASE_URL`
- [ ] Ensure SSL mode in URL (`sslmode=verify-full` preferred)

## 3) Deploy API (Render/Railway)
- [ ] Create account on Render.com
- [ ] Connect GitHub repo
- [ ] Working directory: (root, it's a monorepo)
- [ ] Build command: `npm install && npm run build -w @app/shared && npm run build -w @app/api`
- [ ] Start command: `npm run start -w @app/api`
- [ ] Env vars set:
  - [ ] `DATABASE_URL`
  - [ ] `JWT_SECRET` (generate with `openssl rand -hex 32`)
  - [ ] `JWT_EXPIRES_IN=7d`
  - [ ] `PORT=4000`
- [ ] Verify `GET /health` returns status
- [ ] Verify `GET /runtime/config` returns config

## 4) Deploy Web (Vercel)
- [ ] Create account on Vercel.com
- [ ] Connect same GitHub repo
- [ ] Working directory: `apps/web`
- [ ] Build command: `npm run build -w @app/web`
- [ ] Output: default Next.js
- [ ] Env vars set:
  - [ ] `NEXT_PUBLIC_API_URL=https://<your-api-domain>`
- [ ] Verify home page loads with professional design
- [ ] Verify header/footer visible

## 5) Production Smoke Test
- [ ] Register new user
- [ ] Login with password
- [ ] Login with OTP
- [ ] Create contact from form
- [ ] Import contacts via CSV
- [ ] DataTable + StatCard update correctly
- [ ] Open second user account and verify data isolation
- [ ] Switch locale EN/HI from header
- [ ] Logout from header user menu
- [ ] Footer links present

## 6) Submission Pack
- [ ] Live web URL (Vercel)
- [ ] GitHub repo URL
- [ ] Loom video (5-10 min)

## 7) Loom Video Structure (Suggested)
1. Intro + architecture (1.5 mins)
2. Auth system demo (1 min)
3. Dynamic UI from config (1 min)
4. CSV import + validation (1 min)
5. Professional UI features (1 min)
6. Edge cases + tradeoffs (1 min)
7. Deployment setup (0.5 min)

## 8) Known Caveats to Mention
- OTP is dev-mode mock (returned in response for demo)
- JSONB model favors flexibility over strict relational schema
- Component library is extensible - easy to add new components
- User data is scoped by user ID (see postgres schema)
- CSV validation happens row-by-row with detailed error reporting

