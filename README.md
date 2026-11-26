# Susu Circle — Login and Protected Routes

Full-stack authentication and authorization for the Susu Circle app, containing
both the Express API and the React frontend:

- **`susu-circle-api/`** — Express API (Week 13 folder layout) with `bcryptjs`
  password hashing, JWT auth (`POST /auth/register`, `POST /auth/login`,
  `GET /auth/me`), `requireAuth` protecting every `POST`, `PATCH`, and `DELETE`,
  public `GET /groups`, and group `ownerId` enforcement (`403` for non-owners).
  See [`susu-circle-api/README.md`](./susu-circle-api/README.md) for the full
  endpoint table and public/protected access list.
- **`susu-circle/`** — React + Vite frontend with a Login/Register page,
  Header logout button, Axios JWT Bearer token interceptor, public circle
  browsing, and owner group editing/deletion.
  See [`susu-circle/README.md`](./susu-circle/README.md).

## Quick start

1. **API** (`susu-circle-api/`):
   ```sh
   cd susu-circle-api
   cp .env.example .env
   npm install
   npm run dev
   ```
2. **React app** (`susu-circle/`):
   ```sh
   cd susu-circle
   npm install
   npm run dev
   ```

## Tests

```sh
# API tests
cd susu-circle-api && npm test

# React tests & build
cd susu-circle && npm test && npm run build
```
