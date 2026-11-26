# Susu Circle — Auth, Protected Routes & MongoDB Persistence

Full-stack Susu Circle application with JWT authentication, protected routes,
group ownership authorization, and **MongoDB Atlas + Mongoose** persistence:

- **`susu-circle-api/`** — Express + Mongoose API with `connectDB()` before
  startup, `User`, `Group`, `Member`, and `Contribution` models, `asyncHandler`
  controllers, `Group.findById` (`400` bad ID / `404` missing), bcrypt password
  hashing, JWT auth, and owner-only group edits/deletes.
  See [`susu-circle-api/README.md`](./susu-circle-api/README.md).
- **`susu-circle/`** — React + Vite frontend with Login/Register, Header logout,
  Axios JWT Bearer token interceptor, and full MongoDB `_id` support.
  See [`susu-circle/README.md`](./susu-circle/README.md).
- **`vibe-coding-log.md`** — Log of AI-assisted work, verification checks, and
  student follow-up items (Atlas cluster setup & screenshot).

## Quick start

1. **API** (`susu-circle-api/`):
   ```sh
   cd susu-circle-api
   cp .env.example .env
   # Add your MongoDB Atlas MONGO_URI and JWT_SECRET to .env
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
