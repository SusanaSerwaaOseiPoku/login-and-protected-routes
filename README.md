# Susu Circle — Auth, MongoDB Persistence & Linked Collections

Full-stack Susu Circle application with JWT authentication, `checkOwner`
authorization, MongoDB Atlas + Mongoose persistence, `ref`/`populate`
relationships, server-calculated totals, and searchable/paginated lists.

## Collections Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ GROUP : "owns (owner)"
  USER ||--o{ MEMBER : "linked (user)"
  GROUP ||--o{ MEMBER : "contains (group)"
  GROUP ||--o{ CONTRIBUTION : "records (group)"
  MEMBER ||--o{ CONTRIBUTION : "pays (member)"
```

## Structure

- **`susu-circle-api/`** — Express + Mongoose API with `User`, `Group`
  (`owner` + virtual `memberCount`), `Member` (`group` + `user`), and
  `Contribution` (`group` + `member`) models, `GET /groups/mine` (above `/:id`),
  `checkOwner`, `GET /groups/:id/contributions` with server `totalSaved`, and
  search/sort/pagination (`page` & `limit`).
  See [`susu-circle-api/README.md`](./susu-circle-api/README.md).
- **`susu-circle/`** — React + Vite app with **My Groups** page, **All Circles**
  search/sort/page buttons, dedicated **Group page** showing members and
  populated contributions, and Login/Logout over Axios.
  See [`susu-circle/README.md`](./susu-circle/README.md).
- **`vibe-coding-log.md`** — Development log covering Week 15 (MongoDB) and
  Week 16 (Linked collections, populate, and pagination).

## Quick start

```sh
# 1. Start the API
cd susu-circle-api
cp .env.example .env
# Add your MongoDB Atlas MONGO_URI and JWT_SECRET to .env
npm install
npm run dev

# 2. Start the React app
cd ../susu-circle
npm install
npm run dev
```
