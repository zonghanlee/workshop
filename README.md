# snip CLI

Zero-dependency Node.js CLI for the [Snip](http://localhost:3000) URL shortener.  
Requires Node.js ≥ 18 (uses global `fetch`).

## Installation

```sh
# From this directory – makes `snip` available on your PATH
npm link

# Or run directly
node cli.js <command>
```

## Commands

| Command | Description |
|---|---|
| `snip add <url>` | Shorten a URL; prints the short link |
| `snip ls` | List all links with code, hit count, and original URL |
| `snip open <code>` | Open a short link in the OS browser |
| `snip help` | Show usage |

## Configuration

| Variable | Default | Description |
|---|---|---|
| `SNIP_API` | `http://localhost:3000` | Base URL of the backend |

```sh
SNIP_API=https://snip.example.com snip ls
```

## Wrappers

| File | Platform |
|---|---|
| `snip` | POSIX shell (Linux / macOS) |
| `snip.cmd` | Windows Command Prompt |
| `snip.ps1` | PowerShell (any platform) |

Make `snip` executable on Unix: `chmod +x snip`

## Examples

```sh
$ snip add https://angular.dev
http://localhost:3000/xK3p2

$ snip ls
CODE   HITS  URL
-----  ----  ------------------------------------------------
xK3p2  0     https://angular.dev

$ snip open xK3p2
# opens https://angular.dev in the default browser
```
