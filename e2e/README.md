# Tests end-to-end (Playwright)

Corren contra el stack real: el Postgres del `docker-compose` del backend, el backend con una
base propia y Vite apuntando a ese backend.

## Requisitos

- Postgres levantado: `docker compose up -d` desde `backend/`.
- El entorno de Python del backend con sus dependencias instaladas (`backend/.venv`). Si usás
  otro intérprete, indicalo con `E2E_PYTHON=/ruta/a/python`.
- El navegador de Playwright, una sola vez: `pnpm exec playwright install chromium`.

## Correr

```bash
pnpm test:e2e                              # escritorio y celular
pnpm test:e2e --project=escritorio         # solo escritorio
pnpm exec playwright show-report           # reporte de la última corrida
```

Playwright levanta todo solo (ver `playwright.config.ts`):

1. `backend/scripts/e2e_preparar_base.py` borra y recrea la base `vacca_e2e` y le aplica las
   migraciones. Por seguridad, solo acepta bases cuyo nombre termine en `_e2e`: nunca toca la
   base de desarrollo.
2. El backend en el puerto `8010`, en modo e2e (`MODO_E2E=true`), y Vite en el `5180`. El CORS se
   configura por variable de entorno, sin depender del `.env` local.

En modo e2e el backend suma dos rutas, que solo existen con `DEBUG=True` y una base `*_e2e`:

- `POST /api/e2e/escenarios/{nombre}`: crea un productor con su rodeo y su historia simulada (ver
  `backend/app/e2e/escenarios.py`).
- `PUT /api/e2e/reloj`: corre el "hoy" del backend.

Los fixtures de `fixtures.ts` las usan: `escenario("chico", { hoy: "2027-03-10" })` carga datos
realistas y pone el reloj del backend y del navegador en ese día. `productor` es una cuenta nueva
sin datos. Las caravanas usan un CUIG al azar.

Qué flujo cubre cada test y cómo sumar uno nuevo: [`docs/PRUEBAS.md`](../docs/PRUEBAS.md).
