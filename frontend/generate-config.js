/**
 * generate-config.js
 *
 * Imported by server.js on startup to inject runtime environment variables into
 * dist/config.js so the SPA can read them without a rebuild.
 *
 * Usage: runs automatically via `node server.js` (can also be run on its own).
 *
 * Supported env vars:
 *   VITE_API_URL  — full backend API base, e.g. https://backend-xxx.up.railway.app/api/v1
 */
import { writeFileSync } from 'fs';

const config = {};

if (process.env.VITE_API_URL) {
  config.API_URL = process.env.VITE_API_URL;
}

const js = `window.APP_CONFIG = ${JSON.stringify(config)};\n`;

writeFileSync('dist/config.js', js, 'utf-8');
console.log('[generate-config] wrote dist/config.js →', js.trim());
