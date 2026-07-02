# Snip — URL Shortener (Aggregator)

Snip is a minimal URL-shortener built to demonstrate the **one-backend, two-clients** pattern:
one server exposes a JSON REST API; two completely independent clients — an Angular SPA and a
Node.js CLI — consume it without knowing anything about each other.

```
┌──────────────┐        POST /api/links        ┌─────────────────────┐
│  Angular SPA │ ──────────────────────────────▶│                     │
│  (frontend)  │ ◀──────────────────────────────│  Bun HTTP server    │
└──────────────┘        JSON response           │  (backend)          │
                                                │                     │
┌──────────────┐        POST /api/links         │  in-memory store    │
│  Node CLI    │ ──────────────────────────────▶│                     │
│  (cli)       │ ◀──────────────────────────────│                     │
└──────────────┘        JSON response           └─────────────────────┘
```

---

## API Contract

| Method | Path | Body / Params | Success | Description |
|--------|------|---------------|---------|-------------|
| `POST` | `/api/links` | `{ "url": "https://…" }` | `201` + link object | Create a short link |
| `GET` | `/api/links` | — | `200` + array of link objects | List all links |
| `GET` | `/:code` | — | `302 → original URL` | Redirect using short code |

**Link object shape**

```json
{
  "code": "aB3xYz",
  "url": "https://example.com",
  "shortUrl": "http://localhost:3000/aB3xYz",
  "hits": 0,
  "createdAt": "2025-01-01T00:00:00.000Z"
}
```

---

## Repository Layout — Branch-per-Layer + Submodules

Each layer lives on its own branch in the same GitHub repository.  
The `main` branch (this one) is an **aggregator**: it holds no application code, only
`.gitmodules` and this README. Each subdirectory is a Git submodule pinned to a specific
commit on its branch.

```
snip-demo/          ← superproject (main branch)
├── backend/        ← submodule → branch: backend   (Bun server)
├── frontend/       ← submodule → branch: frontend  (Angular 19)
├── cli/            ← submodule → branch: cli        (Node CLI)
├── .gitmodules
└── README.md
```

`.gitmodules` registers the tracking branch for each submodule:

```ini
[submodule "backend"]
    path = backend
    url = https://github.com/zonghanlee/workshop.git
    branch = backend
[submodule "frontend"]
    path = frontend
    url = https://github.com/zonghanlee/workshop.git
    branch = frontend
[submodule "cli"]
    path = cli
    url = https://github.com/zonghanlee/workshop.git
    branch = cli
```

> **Why submodules?**  Each layer can be versioned, reviewed, and deployed independently.
> The superproject records an exact commit SHA per submodule so builds are reproducible.

---

## Cloning

### First-time clone

A plain `git clone` leaves every submodule directory empty.  
**Always use `--recurse-submodules`:**

```bash
git clone --recurse-submodules https://github.com/zonghanlee/workshop.git snip-demo
cd snip-demo
```

### Already cloned without the flag?

```bash
git submodule update --init --recursive
```

---

## Running All Three Pieces

### 1 — Backend (Bun)

```bash
cd backend
bun run server.js          # or: npm start
# Listening on http://localhost:3000
```

Environment variables (all optional):

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3000` | HTTP port |
| `BASE_URL` | `http://localhost:PORT` | Prefix used in generated short URLs |
| `PUBLIC_DIR` | *(none)* | Serve static files from this directory |

### 2 — Frontend (Angular 19)

```bash
cd frontend
npm install
npm start                  # ng serve → http://localhost:4200
```

The Angular app reads `SNIP_API_URL` (or defaults to `http://localhost:3000`) for the
backend base URL. Make sure the backend is running first.

### 3 — CLI (Node ≥ 18, zero dependencies)

```bash
cd cli
node cli.js add https://example.com   # shorten a URL
node cli.js ls                         # list all links
node cli.js open <code>                # open in default browser
```

Or install globally:

```bash
npm install -g .
snip add https://example.com
```

The CLI reads `SNIP_API` (default: `http://localhost:3000`) for the backend URL.

---

## Update Workflow

### Making changes inside a submodule

```bash
# 1. Work inside the submodule directory
cd backend
# ... edit files ...
git add .
git commit -m "fix: my change"
git push origin backend        # push to the submodule's own branch
cd ..

# 2. Back in the superproject — bump the pointer
git submodule update --remote backend   # fast-forward to latest commit on branch
git add backend
git commit -m "chore: bump backend submodule pointer"
git push origin main
```

> `git submodule update --remote <path>` fetches the latest commit from the tracked
> branch and updates the pointer recorded in the superproject.  
> Without this step, collaborators will still check out the old commit.

### Pulling upstream changes (team member pushed to a submodule branch)

```bash
git pull origin main                     # get pointer updates from teammates
git submodule update --init --recursive  # check out the newly-pointed commits
```

---

## Quick Reference

```bash
# Clone with submodules
git clone --recurse-submodules https://github.com/zonghanlee/workshop.git

# Update all submodule pointers to latest on their branches
git submodule update --remote

# See submodule status
git submodule status
```
