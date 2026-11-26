# Susu Circle React App

React + Vite frontend for the Susu Circle savings tracker, connected to the
MongoDB-backed `susu-circle-api` over Axios with JWT authentication and
MongoDB `_id` support.

## Features

- Dedicated **Login / Register** page (`POST /auth/login` and `POST /auth/register`).
- Automatic JWT `Authorization: Bearer <token>` attachment on outgoing Axios
  requests via an Axios request interceptor (`src/api.js`).
- Native MongoDB **`_id`** support across groups, members, contributions, and
  group ownership checks (`ownerId`).
- **Public browsing** of circles (`GET /groups`, `GET /members`, `GET /contributions`)
  even when signed out.
- **Protected actions** when logged in: create groups, edit or delete groups you
  own (`PATCH /groups/:id`, `DELETE /groups/:id`), manage members, and record
  contributions — all persisted in MongoDB across server restarts.
- **Log out** button in the header that clears the token and returns to the
  login page.

## Run locally

1. Configure `MONGO_URI` and `JWT_SECRET` in `../susu-circle-api/.env` and start
   the API (`npm run dev` inside `../susu-circle-api`, or `npm run server` here).
2. Install dependencies and start the Vite dev server:

```sh
npm install
npm run dev
```

Set `VITE_API_BASE_URL` if the API runs on another origin (defaults to
`http://localhost:3001`).

First time using a fresh MongoDB Atlas database? Click **Register** on the
Login page to create your account, then create circles and add members. Restart
the API server and refresh the page to verify everything persists.

## Test and build

```sh
npm test
npm run build
```
