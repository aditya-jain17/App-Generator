# Config-Driven App Generator

## Current status
- Shared config parser wired
- Dynamic API runtime wired from JSON config
- Next.js frontend renders pages/components from runtime config
- In-memory store for CRUD is running

## Install
1. `npm install`

## Run API
1. `npm run build -w @app/shared`
2. `npm run dev:api`
3. API health: `http://localhost:4000/health`
4. Runtime config: `http://localhost:4000/runtime/config`

## Run Web
1. Keep API running on port `4000`
2. `npm run dev:web`
3. Open `http://localhost:3000`

## Build all
- `npm run build`

## Config source
- `configs/config.example.json`
- override with env: `CONFIG_PATH=path/to/config.json`

## Implemented dynamic UI components
- `StatCard`
- `DataTable`
- `Form`
- unknown component fallback renderer
