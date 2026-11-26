# Susu Circle API (MongoDB + Mongoose)

An Express and Mongoose API for the Susu Circle React app. Users, groups,
members, and contributions are persisted in **MongoDB Atlas** so data survives
server restarts, while keeping the exact Week 14 endpoints, JWT authentication,
protected write routes, and group-owner rules.

## Setup with MongoDB Atlas

Requirements: Node.js 20 or newer, npm, and a free MongoDB Atlas cluster.

1. In [MongoDB Atlas](https://www.mongodb.com/atlas), create a free M0 cluster,
   add a database user, allow network access (your IP or `0.0.0.0/0` for dev),
   and copy your driver connection string.
2. Copy `.env.example` to `.env` and fill in `JWT_SECRET` and `MONGO_URI`:

```sh
cp .env.example .env
```

Example `.env` (never committed — `.env` is in `.gitignore`):

```env
PORT=3001
JWT_SECRET=your-long-random-secret
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/susu-circle?retryWrites=true&w=majority
```

3. Install dependencies and start the server (`connectDB()` runs before
   `app.listen()`):

```sh
npm install
npm run dev
```

The API connects to MongoDB first, then listens at `http://localhost:3001`
(or `PORT` from `.env`).

## Folder tree

```text
.
├── config/
│   └── db.js
├── controllers/
│   ├── authController.js
│   ├── contributionsController.js
│   ├── groupsController.js
│   └── membersController.js
├── middleware/
│   ├── asyncHandler.js
│   ├── errors.js
│   ├── findGroup.js
│   ├── logger.js
│   ├── requireAuth.js
│   ├── requireGroupOwner.js
│   ├── validateAuth.js
│   ├── validateContribution.js
│   ├── validateGroup.js
│   └── validateMember.js
├── models/
│   ├── Contribution.js
│   ├── Group.js
│   ├── Member.js
│   └── User.js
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

## Mongoose Models

- **`User`** (`models/User.js`): `name` (required, trimmed), `email` (required,
  unique, lowercase, trimmed), `passwordHash` (required; stripped in `toJSON`),
  plus `timestamps`.
- **`Group`** (`models/Group.js`): `name` (required, trimmed),
  `contributionAmount` (required, `min: 0.01`), `frequency` (`"weekly"` or
  `"monthly"`, default `"weekly"`), `startDate` (default today `YYYY-MM-DD`),
  `currentRound` (default `1`, `min: 1`), `ownerId` (`ObjectId` ref `User`,
  required), plus `timestamps`.
- **`Member`** (`models/Member.js`): `groupId` (`ObjectId` ref `Group`,
  required), `name` (required, trimmed), `paid` (`Boolean`, default `false`),
  plus `timestamps`.
- **`Contribution`** (`models/Contribution.js`): `groupId` (`ObjectId` ref
  `Group`, required), `memberId` (`ObjectId` ref `Member`, required),
  `memberName` (required, trimmed), `amount` (required, `min: 0.01`), `date`
  (default today `YYYY-MM-DD`), `round` (default `1`, `min: 1`), plus
  `timestamps`.

## Endpoints

Protected routes expect an `Authorization: Bearer <token>` header returned by
`POST /auth/login` or `POST /auth/register`. All MongoDB documents use `_id`;
invalid ObjectIds return `400`, and valid ObjectIds that do not exist return
`404`.

| Method | Path | Access | Success | Errors |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/register` | **Public** | `201` `{ token, user }` (password stored only as bcrypt hash) | `400` invalid email or password < 6 chars; `409` email already exists |
| `POST` | `/auth/login` | **Public** | `200` `{ token, user }` | `401` wrong email or password |
| `GET` | `/auth/me` | **Protected** (`requireAuth`) | `200` `{ user }` | `401` missing or invalid token |
| `GET` | `/groups` | **Public** | `200` group array (each includes `_id` and `ownerId`) | - |
| `GET` | `/groups/:id` | **Public** | `200` group object | `400` bad ID; `404` unknown group |
| `POST` | `/groups` | **Protected** (`requireAuth`) | `201` created group with `ownerId` set to logged-in user | `400` invalid name or amount; `401` unauthenticated |
| `PATCH` | `/groups/:id` | **Protected** (`requireAuth` + group owner) | `200` updated group | `400` bad ID or invalid update; `401` unauthenticated; `403` not owner; `404` unknown group |
| `DELETE` | `/groups/:id` | **Protected** (`requireAuth` + group owner) | `204` deletes group, members, and contributions | `400` bad ID; `401` unauthenticated; `403` not owner; `404` unknown group |
| `GET` | `/members` | **Public** | `200` member array; optional `?groupId=...` filter | `400` bad groupId; `404` unknown group filter |
| `POST` | `/members` | **Protected** (`requireAuth`) | `201` created member | `400` missing name or bad groupId; `401` unauthenticated; `404` unknown group |
| `PATCH` | `/members/:id` | **Protected** (`requireAuth`) | `200` updated member (`paid` or `status`) | `400` bad ID or invalid status; `401` unauthenticated; `404` unknown member |
| `DELETE` | `/members/:id` | **Protected** (`requireAuth`) | `204` removes member; retains contribution history | `400` bad ID; `401` unauthenticated; `404` unknown member |
| `GET` | `/contributions` | **Public** | `200` contribution array; optional `?groupId=...` filter | `400` bad groupId; `404` unknown group filter |
| `POST` | `/contributions` | **Protected** (`requireAuth`) | `201` created contribution; marks member paid | `400` invalid amount or bad ID; `401` unauthenticated; `404` unknown group or member |

## Test

```sh
npm test
```
