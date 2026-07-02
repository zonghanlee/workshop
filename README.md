# Snip — URL Shortener Backend

A minimal URL shortener API built with [Bun](https://bun.sh), zero dependencies.

## Quick start

```bash
bun run server.js
# or
bun start
```

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `BASE_URL` | `http://localhost:<PORT>` | Origin used in `shortUrl` values. Falls back to `https://$RAILWAY_PUBLIC_DOMAIN` when that variable is set. |
| `PUBLIC_DIR` | _(unset)_ | Optional path to a folder of static files. When set, `GET /` serves `index.html` and any existing file takes precedence over a matching short code. |

## API

### `POST /api/links`

Create a short link.

**Request body**
```json
{ "url": "https://example.com" }
```

**Responses**
- `201` — link created
  ```json
  {
    "code": "aB3xYz",
    "url": "https://example.com",
    "shortUrl": "http://localhost:3000/aB3xYz",
    "hits": 0,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
  ```
- `400` — invalid or missing URL, or malformed JSON

### `GET /api/links`

Returns an array of all links (same shape as above).

### `GET /:code`

Redirects (`302`) to the original URL and increments the hit counter.  
Returns `404` if the code is unknown.

## CORS

All responses include open CORS headers (`Access-Control-Allow-Origin: *`).  
`OPTIONS` preflight requests are handled automatically.
