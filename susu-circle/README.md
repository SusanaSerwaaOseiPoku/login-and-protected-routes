# Susu Circle React App

React frontend for the Susu Circle savings tracker, connected to the Express
`susu-circle-api` with JWT authentication over Axios.

## Features

- Dedicated **Login / Register** page (`POST /auth/login` and `POST /auth/register`).
- Automatic JWT `Authorization: Bearer <token>` attachment on outgoing Axios
  requests via an Axios request interceptor (`src/api.js`).
- **Public browsing** of circles (`GET /groups`, `GET /members`, `GET /contributions`)
  even when signed out.
- **Protected actions** when logged in: create groups, edit or delete groups you
  own (`PATCH /groups/:id`, `DELETE /groups/:id`), manage members, and record
  contributions.
- **Log out** button in the header that clears the token and returns to the
  login page.

## Run locally

Start the API first from `../susu-circle-api` (or via `npm run server`), then
run the Vite dev server:

```sh
npm install
npm run dev
```

Set `VITE_API_BASE_URL` if the API runs on another origin (defaults to
`http://localhost:3001`).

### Demo accounts

Both demo accounts use password `password123` (stored only as bcrypt hashes on
the API):

- `ama@susu.test` — owns **Market Women Circle**
- `kojo@susu.test` — owns **School Friends**

You can also register a brand-new account directly from the Login page.

## Test and build

```sh
npm test
npm run build
```
