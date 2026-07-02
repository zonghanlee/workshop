#!/usr/bin/env node
'use strict';

const { execSync } = require('child_process');

const BASE_URL = (process.env.SNIP_API || 'http://localhost:3000').replace(/\/$/, '');
const [, , cmd, ...rest] = process.argv;

async function main() {
  switch (cmd) {

    // ── snip add <url> ─────────────────────────────────────────────────────
    case 'add': {
      const url = rest[0];
      if (!url) {
        process.stderr.write('Usage: snip add <url>\n');
        process.exit(1);
      }

      let res;
      try {
        res = await fetch(`${BASE_URL}/api/links`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url })
        });
      } catch (e) {
        process.stderr.write(`Network error: ${e.message}\n`);
        process.exit(1);
      }

      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try { const j = await res.json(); msg = j.error || msg; } catch { /* ignore */ }
        process.stderr.write(`Error: ${msg}\n`);
        process.exit(1);
      }

      const data = await res.json();
      process.stdout.write(`${data.shortUrl}\n`);
      break;
    }

    // ── snip ls ────────────────────────────────────────────────────────────
    case 'ls': {
      let res;
      try {
        res = await fetch(`${BASE_URL}/api/links`);
      } catch (e) {
        process.stderr.write(`Network error: ${e.message}\n`);
        process.exit(1);
      }

      if (!res.ok) {
        process.stderr.write(`HTTP ${res.status}\n`);
        process.exit(1);
      }

      const links = await res.json();
      if (links.length === 0) {
        console.log('No links yet.');
        break;
      }

      const codeW = Math.max(4, ...links.map(l => l.code.length));
      const hitsW = Math.max(4, ...links.map(l => String(l.hits).length));
      const sep   = `${'-'.repeat(codeW)}  ${'-'.repeat(hitsW)}  ${'-'.repeat(48)}`;

      console.log(`${'CODE'.padEnd(codeW)}  ${'HITS'.padEnd(hitsW)}  URL`);
      console.log(sep);
      for (const l of links) {
        console.log(`${l.code.padEnd(codeW)}  ${String(l.hits).padEnd(hitsW)}  ${l.url}`);
      }
      break;
    }

    // ── snip open <code> ───────────────────────────────────────────────────
    case 'open': {
      const code = rest[0];
      if (!code) {
        process.stderr.write('Usage: snip open <code>\n');
        process.exit(1);
      }

      let res;
      try {
        res = await fetch(`${BASE_URL}/${code}`, { redirect: 'manual' });
      } catch (e) {
        process.stderr.write(`Network error: ${e.message}\n`);
        process.exit(1);
      }

      if (res.status < 300 || res.status >= 400) {
        process.stderr.write(`Unknown code: ${code}\n`);
        process.exit(1);
      }

      const location = res.headers.get('location');
      if (!location) {
        process.stderr.write('No Location header in redirect response.\n');
        process.exit(1);
      }

      const platform = process.platform;
      try {
        if (platform === 'win32') {
          // start is a shell built-in; use the empty-title form to handle URLs
          execSync(`start "" "${location.replace(/"/g, '%22')}"`, { shell: true, stdio: 'ignore' });
        } else if (platform === 'darwin') {
          execSync(`open ${JSON.stringify(location)}`, { stdio: 'ignore' });
        } else {
          execSync(`xdg-open ${JSON.stringify(location)}`, { stdio: 'ignore' });
        }
      } catch (e) {
        process.stderr.write(`Failed to open browser: ${e.message}\n`);
        process.exit(1);
      }
      break;
    }

    // ── snip help / no args ────────────────────────────────────────────────
    case undefined:
    case 'help': {
      console.log(
        'Usage:\n' +
        '  snip add <url>    Shorten a URL; prints the short link\n' +
        '  snip ls           List all shortened links\n' +
        '  snip open <code>  Open a short link in the OS browser\n' +
        '\n' +
        'Environment:\n' +
        '  SNIP_API          Base URL of the backend (default: http://localhost:3000)'
      );
      break;
    }

    default: {
      process.stderr.write(`Unknown command: ${cmd}\nRun "snip help" for usage.\n`);
      process.exit(1);
    }
  }
}

main().catch(e => {
  process.stderr.write(`${e.message}\n`);
  process.exit(1);
});
