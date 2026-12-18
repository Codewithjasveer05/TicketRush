import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { simulate } from './simulate.js';

const app = express();
app.use(express.json());

// keep numbers inside a sensible range so nobody can break the server
function num(value, min, max, fallback) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/simulate', (req, res) => {
  const b = req.body || {};
  const input = {
    tickets: num(b.tickets, 1, 100000, 200),
    crowd: num(b.crowd, 1, 100000, 5000),
    capacity: num(b.capacity, 1, 10000, 100),
    admitPerSec: num(b.admitPerSec, 1, 5000, 20),
  };
  res.json(simulate(input));
});

// in production the same server also serves the built website
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '../../frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = process.env.PORT || 4000;
app.listen(port, () => console.log('TicketRush Lab running on port ' + port));