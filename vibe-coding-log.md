# Vibe Coding Log — Susu Circle MongoDB Migration

This log records AI-assisted work migrating the Susu Circle Week 14 API and React app from in-memory storage to MongoDB with Mongoose. Review every item, add your own Atlas setup notes, and complete the self-check items before submitting.

## What AI helped create or change

- Installed `mongoose` in `susu-circle-api/` and added `MONGO_URI` to `.env.example` and `.env` (kept excluded via `.gitignore`).
- Added `config/db.js` exporting `connectDB()` and updated `server.js` so `connectDB()` completes before `app.listen()` starts the server.
- Created four Mongoose models in `susu-circle-api/models/`:
  - `User` (`name`, unique lowercase `email`, `passwordHash` hidden in `toJSON`, timestamps)
  - `Group` (`name`, positive `contributionAmount`, `frequency` default `"weekly"`, `startDate` default today, `currentRound` default `1`, required `ownerId` ref `User`, timestamps)
  - `Member` (`groupId` ref `Group`, `name`, `paid` default `false`, timestamps)
  - `Contribution` (`groupId` ref `Group`, `memberId` ref `Member`, `memberName`, positive `amount`, `date` default today, `round` default `1`, timestamps)
- Added `middleware/asyncHandler.js` and updated `middleware/errors.js` to handle Mongoose `CastError` (`400`), `ValidationError` (`400`), and duplicate-key `11000` (`409`).
- Rewrote `middleware/findGroup.js` to validate ObjectIds (`400` on bad ID) and query `Group.findById` (`404` when not found), and rewrote `middleware/validateContribution.js` for `Member.findById`.
- Rewrote all four controllers (`authController.js`, `groupsController.js`, `membersController.js`, `contributionsController.js`) with `async/await`, Mongoose models, and `asyncHandler`, keeping the exact Week 14 routes and status codes.
- Removed the old in-memory `data/store.js`.
- Updated the React app (`susu-circle/`) so `GroupsContext`, `groupOperations`, `App`, `GroupList`, and `GroupDetails` work seamlessly with MongoDB `_id` identifiers without sending client-generated UUIDs.
- Updated `susu-circle-api/README.md`, `susu-circle/README.md`, and root `README.md` with MongoDB Atlas setup steps and model documentation.

## What was checked during development

- `susu-circle-api`: `npm test` — verified `connectDB` missing-URI check, Mongoose schema defaults/validation for all 4 models, `POST /auth/register` (hash + `409`), `POST /auth/login` (JWT + `401`), `GET /auth/me`, public `GET /groups`, `400` on invalid ObjectId and `404` on unknown ObjectId in `findGroup`, `401` on all unauthenticated `POST`/`PATCH`/`DELETE` routes, `403` on non-owner `PATCH`/`DELETE` of groups, and full `_id` CRUD across groups, members, and contributions.
- `susu-circle`: `npm test` (including new MongoDB `_id` unit test) and `npm run build` (Vite production build).
- Verified with `git check-ignore` and `git ls-files` that `.env` is ignored and never committed.

## What I still need to check myself

- Create my free MongoDB Atlas cluster, database user, and network access rule, then paste the real `MONGO_URI` into `susu-circle-api/.env` (never commit `.env`).
- Run `npm run dev` in `susu-circle-api/` and `susu-circle/`, register an account, create a group, add members, record a contribution, **restart the API server**, and confirm all data is still there after refresh.
- Capture a screenshot of my MongoDB Atlas collections (`users`, `groups`, `members`, `contributions`) for submission.
- Read through `models/User.js`, `models/Group.js`, `models/Member.js`, and `models/Contribution.js` so I can explain every field, type, ref, and default in class.

---

## Week 16 — Linking Groups, Members, and Contributions (`ref`, `populate`, Search & Pagination)

### What AI helped create or change

- Updated Mongoose schemas to model explicit relationships:
  - `Group`: `owner` (`ObjectId` ref `User`) plus virtual `memberCount` (`ref: "Member"`, `localField: "_id"`, `foreignField: "group"`, `count: true`).
  - `Member`: `group` (`ObjectId` ref `Group`) and `user` (`ObjectId` ref `User`).
  - `Contribution`: `group` (`ObjectId` ref `Group`) and `member` (`ObjectId` ref `Member`).
- Replaced `requireGroupOwner.js` with `middleware/checkOwner.js` so only the group's owner may `PATCH` or `DELETE` it (`403` for any other user).
- Updated `GET /groups` to populate `owner` (`"email"` only — never `passwordHash`) and `memberCount`, and added `?search=` (name regex), `?sort=` (`newest`, `oldest`, `name`, `-name`, `amount`, `-amount`), and `?page=&limit=` pagination returning `{ groups, pagination }`.
- Added protected `GET /groups/mine` mounted **above** `GET /groups/:id` returning only the logged-in user's groups.
- Added `GET /groups/:id/contributions` populating each contribution's `member` (`"name paid"`) and computing `totalSaved` on the server from contribution amounts, plus `GET /groups/:id/members`.
- Updated the React app with a dedicated **My Groups** page (`MyGroupsPage.jsx`), search/sort/page buttons in `GroupList.jsx`, and a dedicated **Group page** (`GroupDetails.jsx`) showing linked members, populated contribution payer names, and the server-calculated total saved.
- Added a Mermaid ER diagram of the collections and a table explaining every `.populate()` call in `susu-circle-api/README.md` and `README.md`.

### What was checked during development

- `susu-circle-api`: `npm test` — verified model refs and `memberCount` virtual, `GET /groups` owner email + memberCount + zero secrets + search + sort + pagination, `GET /groups/mine` above `/:id` (401 unauthenticated, filtered to logged-in user), `checkOwner` 403 enforcement, and `GET /groups/:id/contributions` populated member names + server `totalSaved`.
- `susu-circle`: `npm test` and `npm run build` (Vite production build).

### What I still need to check myself

- Test search, sort, page buttons, My Groups, and the Group page live against my MongoDB Atlas cluster.
- Review every `.populate()` call in `controllers/groupsController.js`, `middleware/findGroup.js`, `controllers/membersController.js`, and `controllers/contributionsController.js` so I can explain each one in class.
- Verify no response includes `passwordHash` or secrets using the browser Network tab.
