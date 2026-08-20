/* ============================================================
   ClearPath AI — server.js
   Express backend: static file serving + GPS simulation feed
   SIH 2026 | Team Omnitrix
   ============================================================ */

const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

/* ─── Route waypoints (Bhubaneswar, Odisha) ────────────────── */
const ROUTE_WAYPOINTS = {
  A101: [
    { lat: 20.2996, lng: 85.8486 }, // Rasulgarh start
    { lat: 20.2940, lng: 85.8460 },
    { lat: 20.2895, lng: 85.8389 }, // Signal 1 — Rasulgarh Sq.
    { lat: 20.2845, lng: 85.8350 },
    { lat: 20.2800, lng: 85.8318 },
    { lat: 20.2745, lng: 85.8285 }, // Signal 2 — Acharya Vihar
    { lat: 20.2700, lng: 85.8250 },
    { lat: 20.2650, lng: 85.8220 },
    { lat: 20.2615, lng: 85.8195 }, // Signal 3 — Vani Vihar
    { lat: 20.2570, lng: 85.8160 },
    { lat: 20.2530, lng: 85.8130 },
    { lat: 20.2480, lng: 85.8100 }, // AIIMS end
  ],
  A102: [
    { lat: 20.3320, lng: 85.8330 }, // Cuttack Road start
    { lat: 20.3250, lng: 85.8318 },
    { lat: 20.3150, lng: 85.8310 }, // Signal 1 — Cuttack Rd Jn.
    { lat: 20.3050, lng: 85.8280 },
    { lat: 20.2940, lng: 85.8230 }, // Signal 2 — Bypass Jn.
    { lat: 20.2860, lng: 85.8200 },
    { lat: 20.2780, lng: 85.8175 },
    { lat: 20.2720, lng: 85.8155 }, // Signal 3 — Master Canteen
    { lat: 20.2640, lng: 85.8130 },
    { lat: 20.2560, lng: 85.8112 },
    { lat: 20.2480, lng: 85.8100 }, // AIIMS end
  ],
};

/* ─── In-memory session store ───────────────────────────────── */
const sessions = {};

/* ─── API: Health check ─────────────────────────────────────── */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'ClearPath AI Mission Control',
    time: new Date().toISOString(),
    activeSessions: Object.keys(sessions).length,
  });
});

/* ─── API: Start emergency session ─────────────────────────── */
app.post('/api/session/start', (req, res) => {
  const { unitId = 'A101', track = 'A101' } = req.body || {};
  const sessionId = `sess_${Date.now()}`;
  sessions[sessionId] = {
    sessionId,
    unitId,
    track,
    startTime: Date.now(),
    state: 'ACTIVE',
    paused: false,
    pausedAt: null,
    totalPausedMs: 0,
  };
  console.log(`[${new Date().toLocaleTimeString()}] Session started: ${sessionId} — Unit ${unitId}`);
  res.json({ sessionId, status: 'started', track });
});

/* ─── API: Update session state ─────────────────────────────── */
app.post('/api/session/:id/state', (req, res) => {
  const s = sessions[req.params.id];
  if (!s) return res.status(404).json({ error: 'Session not found' });

  const { state, paused } = req.body;
  if (state) s.state = state;

  if (paused === true && !s.paused) {
    s.paused   = true;
    s.pausedAt = Date.now();
  } else if (paused === false && s.paused) {
    s.totalPausedMs += (Date.now() - s.pausedAt);
    s.paused   = false;
    s.pausedAt = null;
  }

  res.json({ ok: true, state: s.state, paused: s.paused });
});

/* ─── API: GPS feed — returns current ambulance position ────── */
app.get('/api/session/:id/gps', (req, res) => {
  const s = sessions[req.params.id];
  if (!s) return res.status(404).json({ error: 'Session not found' });

  const waypoints = ROUTE_WAYPOINTS[s.track] || ROUTE_WAYPOINTS.A101;
  const durationMs = s.track === 'A101' ? 540000 : 660000; // 9min or 11min

  let effectiveElapsed = Date.now() - s.startTime - s.totalPausedMs;
  if (s.paused && s.pausedAt) effectiveElapsed -= (Date.now() - s.pausedAt);

  const progress = Math.min(1, Math.max(0, effectiveElapsed / durationMs));

  // Interpolate position along waypoints
  const idx  = progress * (waypoints.length - 1);
  const lo   = Math.floor(idx);
  const hi   = Math.min(lo + 1, waypoints.length - 1);
  const t    = idx - lo;
  const lat  = waypoints[lo].lat + (waypoints[hi].lat - waypoints[lo].lat) * t;
  const lng  = waypoints[lo].lng + (waypoints[hi].lng - waypoints[lo].lng) * t;

  const etaSeconds = Math.max(0, Math.round((durationMs - effectiveElapsed) / 1000));

  res.json({
    sessionId: s.sessionId,
    unitId: s.unitId,
    track: s.track,
    state: s.state,
    progress: Math.round(progress * 1000) / 1000,
    position: { lat, lng },
    etaSeconds,
    paused: s.paused,
    timestamp: Date.now(),
  });
});

/* ─── API: End session ──────────────────────────────────────── */
app.delete('/api/session/:id', (req, res) => {
  delete sessions[req.params.id];
  res.json({ ok: true });
});

/* ─── API: Waypoints for a track ────────────────────────────── */
app.get('/api/waypoints/:track', (req, res) => {
  const wps = ROUTE_WAYPOINTS[req.params.track.toUpperCase()];
  if (!wps) return res.status(404).json({ error: 'Track not found' });
  res.json({ track: req.params.track, waypoints: wps });
});

/* ─── Catch-all → serve frontend ───────────────────────────── */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

/* ─── Start ─────────────────────────────────────────────────── */
const HOST = '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║   ClearPath AI — Mission Control Backend      ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log(`║  Dashboard  →  http://${HOST}:${PORT}          ║`);
  console.log(`║  Health     →  http://${HOST}:${PORT}/api/health║`);
  console.log('║  SIH 2026  |  Team Omnitrix  |  Odisha        ║');
  console.log('╚══════════════════════════════════════════════╝\n');
});
