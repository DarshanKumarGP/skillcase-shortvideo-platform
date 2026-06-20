# Loopline — Short-Video Learning Platform

A full-stack vertical short-video feed (Instagram Reels / YouTube Shorts style)
built for the Skillcase intern assessment. Node.js + Express + PostgreSQL on
the backend, React + Vite + Redux Toolkit on the frontend.

---

## 1. Project Structure

```
skillcase/
├── backend/
│   ├── src/
│   │   ├── routes/          # Express routers (auth, videos, engagement)
│   │   ├── controllers/     # Thin HTTP layer — no business logic
│   │   ├── services/        # All business logic + DB queries live here
│   │   ├── middlewares/     # authMiddleware, errorHandler, validate
│   │   ├── config/          # DB pool, migration runner
│   │   ├── utils/           # AppError, asyncHandler, jwt, withTransaction
│   │   └── models/
│   │       └── schema.sql   # Full SQL schema (tables, indexes, FKs)
│   ├── scripts/
│   │   └── downloadVideos.js  # Pulls the 3 assignment videos from Drive
│   ├── uploads/              # Video files live here (gitignored)
│   └── package.json
└── frontend/
    ├── src/
    │   ├── pages/            # LoginPage, RegisterPage, FeedPage
    │   ├── components/       # VideoCard, EngagementOverlay, CommentSheet
    │   ├── redux/            # store + slices (auth, videos)
    │   ├── api/              # centralized Axios client + per-resource calls
    │   └── hooks/            # useAuth, useVideoEngagement, useActiveIndexObserver
    └── package.json
```

---

## 2. Prerequisites

- Node.js 18+ (the video-download script uses the built-in `fetch`/`https`)
- PostgreSQL installed and running locally
- npm

---

## 3. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set your local Postgres credentials:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/shortcase
JWT_SECRET=replace_this_with_a_long_random_string
```

Create the database (one-time):

```bash
createdb shortcase
# or, from psql:
psql -U postgres -c "CREATE DATABASE shortcase;"
```

Run the migration to create all tables, indexes, and constraints:

```bash
npm run migrate
```

This executes `src/models/schema.sql` against your database. You should see:

```
✅ Migration complete. All tables and indexes are ready.
```

Start the backend:

```bash
npm run dev
```

Server runs at `http://localhost:5000`. Confirm it's alive:

```bash
curl http://localhost:5000/health
```

### Downloading and registering the 3 provided videos

1. Open the Google Drive link from the assignment.
2. For each of the 3 videos: right-click → **Get link** → make sure it's set
   to "Anyone with the link" → copy the share URL
   (`https://drive.google.com/file/d/FILE_ID/view`).
3. Open `backend/scripts/downloadVideos.js` and paste each `FILE_ID` into the
   `VIDEOS` array near the top of the file.
4. With the backend already running (`npm run dev` in one terminal), run in
   another terminal:

```bash
npm run download-videos
```

This downloads each file into `backend/uploads/`, then automatically
registers each one in the database via `POST /videos`, so they appear in the
feed immediately — no manual `curl`/Postman step needed.

> If Drive's confirmation-page format ever breaks the auto-extraction, the
> script tells you so. Fallback: download the file manually in your browser,
> place it in `backend/uploads/` under the same filename listed in the
> script, then re-run `npm run download-videos` — it skips re-downloading
> existing files and still registers them.

---

## 4. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

`.env` should point at your running backend (default is already correct for
local dev):

```
VITE_API_BASE_URL=http://localhost:5000
```

Start the dev server:

```bash
npm run dev
```

Open `http://localhost:5173`. Register a new account, log in, and the feed
will load automatically.

---

## 5. Architecture Explanation

### Backend

**Layered structure (routes → controllers → services):**
Routes only declare HTTP method + path + which middleware/validators run.
Controllers are a thin translation layer between HTTP and the service layer —
they extract `req.body`/`req.params`, call a service function, and shape the
JSON response. All actual business logic (password hashing, duplicate-like
prevention, atomic counters, transactions) lives in `services/`. This keeps
routes free of business logic, as required by the spec, and makes the logic
independently testable.

**Authentication:**
Passwords are hashed with bcrypt (10 salt rounds) before storage — plaintext
passwords are never persisted. On login, a JWT is signed with the user's id
as the payload (`{ sub: userId }`) and a configurable expiry. `authMiddleware`
verifies the token on protected routes and attaches the authenticated user to
`req.user`. A second `optionalAuthMiddleware` is used on `GET /videos/:id` so
that endpoint stays public but still personalizes the response
(`liked_by_me`, `bookmarked_by_me`) when a valid token is present.

**Database design:**
- `likes` and `bookmarks` use **composite primary keys** `(user_id, video_id)`.
  This means the database itself rejects a duplicate like/bookmark at the
  schema level — the app code doesn't have to "check then insert" and hope
  no race condition slips through; a duplicate INSERT raises Postgres error
  `23505` (unique_violation), which the centralized error handler translates
  into a clean `409 Conflict`.
- `like_count` on `videos` is updated with `UPDATE videos SET like_count =
  like_count + 1` — an atomic, single-statement increment done in the
  database, not a "read the count, add one, write it back" round-trip in
  JavaScript that could race under concurrent likes.
- Liking a video is wrapped in a **transaction** (`withTransaction` helper):
  the like-row insert and the count increment either both commit or both
  roll back together, so the count can never drift out of sync with the
  actual number of like rows.
- An index on `videos.category` satisfies the spec's indexing requirement
  and speeds up category-filtered feed queries. A second index on
  `created_at DESC` speeds up the default feed ordering.

**Error handling:**
A single centralized error middleware (`middlewares/errorHandler.js`) is
mounted last in `app.js`. Services/controllers throw a custom `AppError`
with an explicit status code for expected failures (e.g. "video not found"
→ 404, "already liked" → 409). Anything unexpected is logged server-side in
full but the client only ever sees a generic 500 — no internals leak.
`asyncHandler` wraps every controller so thrown errors (including rejected
promises) are automatically forwarded to that middleware, instead of needing
a `try/catch` in every single controller function.

**Static video serving:**
`express.static` serves everything in `backend/uploads/` at `/uploads/...`,
exactly as the spec requires. Video files are gitignored; only a `.gitkeep`
placeholder is committed so the folder itself exists after a fresh clone.

### Frontend

**State management:**
Redux Toolkit holds two slices: `auth` (current user, token, persisted to
`localStorage` so refreshing the page doesn't log you out) and `videos` (the
feed array plus loading/error status). Async work (login, register, fetch
feed, like/unlike, bookmark) is modeled as `createAsyncThunk`s, which gives
consistent `pending/fulfilled/rejected` states for free.

**Optimistic like updates:**
`useVideoEngagement` (in `hooks/`) flips the like state and count in the
Redux store *immediately* on tap, before the network request resolves — this
is what makes the button feel instant rather than waiting on a round trip.
The thunk then fires the real request in the background. If it fails, the
hook dispatches a rollback action that flips the state back and surfaces an
error toast. The server's authoritative `like_count` (returned by the
`/like` endpoint) overwrites the optimistic guess once the response arrives,
so the UI is never more than one tap ahead of the true server state.

**Autoplay-on-scroll feed:**
`useActiveIndexObserver` attaches a single `IntersectionObserver` to the
scroll container. As the user scrolls, whichever `VideoCard` crosses a 60%
visibility threshold is marked "active." Each `VideoCard` watches its own
`isActive` prop and calls `.play()`/`.pause()` on its `<video>` element
accordingly — so exactly one video plays at a time, matching the Reels/Shorts
UX, and the browser isn't asked to buffer every video in the feed
simultaneously.

**Comment bottom sheet:**
`CommentSheet` is a Framer-Motion-animated panel that slides up from the
bottom and overlays the active video, matching the spec's "slide-up bottom
sheet" requirement. It fetches comments only when opened (not eagerly for
every video in the feed) and guards against stale-state updates if the sheet
is closed before the fetch resolves.

**Centralized API layer:**
`api/axiosClient.js` is the single Axios instance used everywhere. A request
interceptor attaches the JWT from `localStorage` to every outgoing call
automatically, so individual API functions (`api/videoApi.js`,
`api/authApi.js`) never have to think about auth headers. A response
interceptor normalizes error shapes so every caller can just read
`err.message`.

---

## 6. API Reference

| Method | Endpoint                  | Auth      | Description                          |
|--------|---------------------------|-----------|---------------------------------------|
| POST   | `/auth/register`          | —         | Create an account, returns JWT       |
| POST   | `/auth/login`              | —         | Log in, returns JWT                  |
| GET    | `/auth/me`                 | Required  | Current user's profile               |
| POST   | `/videos`                  | Required  | Register a video (after download)    |
| GET    | `/videos`                  | —         | List all videos, newest first        |
| GET    | `/videos/:id`               | Optional  | Single video + my like/bookmark state|
| POST   | `/videos/:id/like`          | Required  | Like a video (atomic, no duplicates) |
| DELETE | `/videos/:id/like`          | Required  | Unlike a video                       |
| POST   | `/videos/:id/comment`       | Required  | Add a comment                        |
| GET    | `/videos/:id/comments`      | —         | List comments, newest first          |
| POST   | `/videos/:id/bookmark`      | Required  | Bookmark a video (no duplicates)     |

---

## 7. Notes / Known Trade-offs

- There is no `DELETE /videos/:id/bookmark` endpoint, matching the original
  spec exactly. The frontend's bookmark button therefore only fires the
  request the first time and becomes a visual "Saved" indicator afterward.
- The video-download script registers videos under a single seed "uploader"
  account created automatically on first run — this keeps the assignment's
  manual setup to "paste 3 file IDs and run one command."
- No network access was available in the environment used to author this
  project, so the SQL schema, services, and routes were verified through
  static review (require-path resolution, export/import name matching, and
  manual line-by-line logic review) rather than a live end-to-end run.
  Recommend running `npm run migrate` and a quick manual smoke test
  (register → login → see feed → like → comment → bookmark) right after
  setup to confirm everything behaves as expected in your environment.
