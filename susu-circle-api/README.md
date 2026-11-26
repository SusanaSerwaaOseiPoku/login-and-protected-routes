

An Express API for the Susu Circle React app with JWT authentication,
bcrypt-hashed passwords, protected write routes, and group-owner authorization.
Data is kept in memory for local development and resets when the server
restarts.

## Run locally

Requirements: Node.js 20 or newer and npm.

1. Copy `.env.example` to `.env` and set a strong `JWT_SECRET`:

```sh
cp .env.example .env
```

2. Install dependencies and start the server:

```sh
npm install
npm run dev
```

The API listens at `http://localhost:3001` (or `PORT` from `.env`).

> `.env` is listed in `.gitignore` so secrets are never committed to GitHub.

## Folder tree (Week 13 layout)

```text
.
├── controllers/
│   ├── authController.js
│   ├── contributionsController.js
│   ├── groupsController.js
│   └── membersController.js
├── data/
│   └── store.js
├── middleware/
│   ├── errors.js
│   ├── findGroup.js
│   ├── logger.js
│   ├── requireAuth.js
│   ├── requireGroupOwner.js
│   ├── validateAuth.js
│   ├── validateContribution.js
│   ├── validateGroup.js
│   └── validateMember.js
├── routes/
│   ├── auth.js
│   ├── contributions.js
│   ├── groups.js
│   └── members.js
├── test/
│   └── api.test.js
├── .env.example
└── server.js
```

## Endpoints

Protected routes expect an `Authorization: Bearer <token>` header returned by
`POST /auth/login` or `POST /auth/register`.

| Method | Path | Access | Success | Errors |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/register` | **Public** | `201` `{ token, user }` (password stored only as bcrypt hash) | `400` invalid email or password < 6 chars; `409` email already exists |
| `POST` | `/auth/login` | **Public** | `200` `{ token, user }` | `401` wrong email or password |
| `GET` | `/auth/me` | **Protected** (`requireAuth`) | `200` `{ user }` | `401` missing or invalid token |
| `GET` | `/groups` | **Public** | `200` group array (each includes `ownerId`) | - |
| `GET` | `/groups/:id` | **Public** | `200` group object | `404` unknown group |
| `POST` | `/groups` | **Protected** (`requireAuth`) | `201` created group with `ownerId` set to logged-in user | `400` invalid name or amount; `401` unauthenticated |
| `PATCH` | `/groups/:id` | **Protected** (`requireAuth` + group owner) | `200` updated group | `400` invalid update; `401` unauthenticated; `403` not the group owner; `404` unknown group |
| `DELETE` | `/groups/:id` | **Protected** (`requireAuth` + group owner) | `204` deletes group, members, and contributions | `401` unauthenticated; `403` not the group owner; `404` unknown group |
| `GET` | `/members` | **Public** | `200` member array; optional `?groupId=...` filter | `404` unknown group filter |
| `POST` | `/members` | **Protected** (`requireAuth`) | `201` created member | `400` missing name; `401` unauthenticated; `404` unknown group |
| `PATCH` | `/members/:id` | **Protected** (`requireAuth`) | `200` updated member (`paid` or `status`) | `400` invalid status; `401` unauthenticated; `404` unknown member |
| `DELETE` | `/members/:id` | **Protected** (`requireAuth`) | `204` removes member; retains contribution history | `401` unauthenticated; `404` unknown member |
| `GET` | `/contributions` | **Public** | `200` contribution array; optional `?groupId=...` filter | `404` unknown group filter |
| `POST` | `/contributions` | **Protected** (`requireAuth`) | `201` created contribution; marks member paid | `400` invalid amount; `401` unauthenticated; `404` unknown group or member |

## Security & status codes

- **Password hashing:** Passwords are hashed with `bcryptjs` (10 salt rounds) and
  never stored or returned in plaintext.
- **Secrets management:** `JWT_SECRET` is loaded from `.env` via `dotenv` and
  excluded from Git via `.gitignore`.
- **`401 Unauthorized`:** Missing, malformed, invalid, or expired JWT token, or
  wrong login credentials.
- **`403 Forbidden`:** Authenticated user attempted to `PATCH` or `DELETE` a
  group whose `ownerId` belongs to another user.
- **`409 Conflict`:** Attempted to register an email that already exists.

### Demo accounts (seeded with bcrypt hashes)

Both demo accounts use password `password123`:

- `ama@susu.test` — owns `market-circle` (*Market Women Circle*)
- `kojo@susu.test` — owns `school-circle` (*School Friends*)

## Test

```sh
npm test
```
