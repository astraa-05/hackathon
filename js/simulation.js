/* ============================================================
   ClearPath AI — js/simulation.js
   State machine + GPS polling + Leaflet route & live ambulance sync
   SIH 2026 | Team Omnitrix | Govt. of Odisha
   ============================================================ */

(function () {
  'use strict';

  /* ─── State ──────────────────────────────────────────────── */
  let currentStateId = 'STANDBY';
  let isPaused       = false;
  let etaTimer       = null;
  let autoAdvTimer   = null;
  let ambAnimFrame   = null;
  let gpsTimer       = null;
  let etaRemaining   = 0;
  let ambProgress    = 0;
  let ambTargetProg  = 0;
  let mapRenderer    = null;
  window._activeTrack = 'A101';
  let sessionId      = null;
  let activeTrack    = 'A101';

  /* Backend base URL — auto-detect (local server or direct file) */
  const BACKEND = (() => {
    if (typeof window === 'undefined' || !window.location) return null;
    const { protocol, host } = window.location;
    if (!protocol || protocol === 'file:') return null;
    return `${protocol}//${host}`;
  })();

  const AMB_SPEED = 0.00018; // progress/ms for smooth rAF animation

  /* ─── DOM shortcuts ──────────────────────────────────────── */
  const $ = id => document.getElementById(id);
  let dom  = {};

  /* ─── Init ────────────────────────────────────────────────── */
  function init() {
    dom = {
      statusDot:     $('status-dot'),
      statusLabel:   $('status-label'),
      themeBtn:      $('theme-toggle-btn'),
      themeIcon:     $('theme-icon'),
      hazardBtn:     $('hazard-report-btn'),
      locateBtn:     $('btn-locate-me'),

      unitId:        $('unit-id'),
      unitBadge:     $('unit-badge'),
      etaValue:      $('eta-value'),
      etaUnit:       $('eta-unit'),
      distValue:     $('dist-value'),
      speedValue:    $('speed-value'),
      routeValue:    $('route-value'),
      corridorIcon:  $('corridor-icon'),
      corridorText:  $('corridor-text'),

      btnStart:      $('btn-start'),
      btnPause:      $('btn-pause'),
      btnReset:      $('btn-reset'),
      btnRoadblock:  $('btn-roadblock'),
      btnOverride:   $('btn-override'),

      alertFeed:     $('alert-feed'),
      alertCount:    $('alert-count'),

      metricGL:      $('metric-gl'),
      metricAcc:     $('metric-acc'),
      metricTS:      $('metric-ts'),
      metricEff:     $('metric-eff'),

      footerDot:     $('footer-dot'),
      footerText:    $('footer-text'),
      footerClock:   $('footer-clock'),

      backendDot:    $('backend-dot'),
      backendStatus: $('backend-status'),

      arrivedBanner: $('arrived-banner'),
    };

    /* Initialize MapRenderer */
    mapRenderer = new window.MapRenderer();
    window._mapRendererInstance = mapRenderer;

    /* Bind controls */
    dom.btnStart.addEventListener('click',     startEmergency);
    dom.btnPause.addEventListener('click',     togglePause);
    dom.btnReset.addEventListener('click',     resetToStandby);
    dom.btnRoadblock.addEventListener('click', simulateRoadBlock);
    dom.btnOverride.addEventListener('click',  doManualOverride);
    dom.themeBtn.addEventListener('click',     toggleTheme);
    dom.hazardBtn.addEventListener('click',    reportHazard);

    if (dom.locateBtn) {
      dom.locateBtn.addEventListener('click',  locateUserDevice);
    }

    /* Track selector */
    document.querySelectorAll('.track-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!['STANDBY'].includes(currentStateId)) return;
        document.querySelectorAll('.track-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        activeTrack = btn.dataset.track;
        window._activeTrack = activeTrack;

        /* Immediately update ambulance location on map */
        const geo = window.ROUTES[activeTrack] || window.ROUTES.A101;
        if (mapRenderer) {
          mapRenderer._clearMarkers();
          mapRenderer._addDestMarker('STDBY');
          mapRenderer._addAmbulanceMarker(geo.start.lat, geo.start.lng, activeTrack, 'STANDBY');
          mapRenderer.map.flyTo([geo.start.lat, geo.start.lng], 13, { duration: 0.8 });
        }

        /* Update Left Panel Card */
        dom.unitId.textContent = activeTrack;
        dom.routeValue.textContent = activeTrack === 'A102'
          ? 'Cuttack Road → AIIMS (Standby)'
          : 'Rasulgarh → AIIMS (Standby)';
      });
    });

    /* Live clock */
    updateClock();
    setInterval(updateClock, 1000);

    /* Backend health check */
    checkBackend();
    setInterval(checkBackend, 25000);

    /* Apply initial state */
    applyState('STANDBY');
  }

  /* ─── Backend health ─────────────────────────────────────── */
  async function checkBackend() {
    if (!BACKEND) {
      setBackendStatus(false, 'Local Standalone Mode');
      return;
    }
    try {
      const r = await fetch(`${BACKEND}/api/health`, { signal: AbortSignal.timeout(3000) });
      const d = await r.json();
      setBackendStatus(true, `Backend Online · ${d.activeSessions || 0} active`);
    } catch {
      setBackendStatus(false, 'Backend Offline · Standalone Engine');
    }
  }

  function setBackendStatus(ok, text) {
    if (!dom.backendDot || !dom.backendStatus) return;
    dom.backendDot.style.background = ok ? 'var(--primary-cont)' : '#ef4444';
    dom.backendDot.style.animation  = ok ? 'pulse-green 2s infinite' : 'none';
    dom.backendStatus.textContent   = text;
  }

  /* ─── Theme toggle (Day / Night mode) ────────────────────── */
  function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    dom.themeIcon.textContent = next === 'dark' ? '☀️' : '🌙';

    /* Sync Map tile style */
    if (mapRenderer) mapRenderer.setTheme(next);
  }

  /* ─── Device GPS Location ────────────────────────────────── */
  function locateUserDevice() {
    if (!mapRenderer) return;
    if (dom.locateBtn) {
      dom.locateBtn.classList.add('pulse-green-dot');
    }

    mapRenderer.trackUserDevice((success, res) => {
      if (dom.locateBtn) {
        dom.locateBtn.classList.remove('pulse-green-dot');
      }

      const card = document.createElement('div');
      card.className = `alert-card ${success ? 'alert-blue' : 'alert-warning'} slide-in`;
      card.innerHTML = `
        <span class="alert-card-title">
          <span class="material-symbols-outlined icon-sm icon-filled" style="color:${success ? 'var(--secondary)' : 'var(--warning)'}">my_location</span>
          ${success ? 'GPS LOCATION LOCKED' : 'GPS POSITION APPROXIMATED'}
        </span>
        <p class="alert-card-body">${success ? `Acquired coordinates: ${res.lat.toFixed(4)}°N, ${res.lng.toFixed(4)}°E (±${Math.round(res.accuracy)}m)` : 'Using Bhubaneswar command center center point.'}</p>
        <div class="alert-card-footer">
          <span class="alert-badge" style="color:var(--secondary)">DEVICE TELEMETRY</span>
          <span class="alert-time">Now</span>
        </div>
      `;
      dom.alertFeed.prepend(card);
      const cur = parseInt(dom.alertCount.textContent) || 0;
      dom.alertCount.textContent = cur + 1;
      dom.alertCount.className   = 'alert-count-badge';
    });
  }

  /* ─── Clock ──────────────────────────────────────────────── */
  function updateClock() {
    const n  = new Date();
    const hh = String(n.getHours()).padStart(2, '0');
    const mm = String(n.getMinutes()).padStart(2, '0');
    const ss = String(n.getSeconds()).padStart(2, '0');
    dom.footerClock.textContent = `${hh}:${mm}:${ss}`;
  }

  /* ─── Apply state ────────────────────────────────────────── */
  function applyState(stateId) {
    clearTimers();
    currentStateId = stateId;
    const s = window.STATES[stateId];
    if (!s) return;

    /* Header */
    dom.statusDot.className     = `status-dot ${s.headerStatus.type}`;
    dom.statusLabel.textContent = s.headerStatus.label;
    dom.statusLabel.className   = `status-label ${s.headerStatus.type}`;

    /* Unit card */
    dom.unitId.textContent       = s.unit.id;
    dom.unitBadge.textContent    = s.unit.badge;
    dom.unitBadge.className      = `badge badge-${s.unit.badgeType}`;
    dom.etaValue.textContent     = s.unit.etaDisplay;
    dom.etaValue.className       = `eta-value eta-${s.unit.etaType}`;
    dom.etaUnit.textContent      = s.unit.etaSeconds > 0 ? 'ETA' : '';
    dom.distValue.textContent    = s.unit.distance + ' km';
    dom.speedValue.textContent   = s.unit.speed + ' km/h';
    dom.routeValue.textContent   = s.unit.route;
    dom.corridorIcon.textContent = s.unit.corridorIcon;
    dom.corridorText.textContent = s.unit.corridorText;
    dom.corridorText.className   = `corridor-text corridor-${s.unit.corridorType}`;
    dom.corridorIcon.className   = `material-symbols-outlined icon-sm icon-filled corridor-${s.unit.corridorType}`;

    /* Controls */
    applyControls(s.controls);

    /* Alerts + metrics */
    renderAlerts(s.alerts, s.alertCount);
    renderMetrics(s.metrics);

    /* Footer */
    dom.footerDot.className   = `footer-dot ${s.footer.dotType}`;
    dom.footerText.textContent = s.footer.text;

    /* Arrived banner */
    const isArrived = stateId.includes('ARRIVED');
    dom.arrivedBanner.classList.toggle('visible', isArrived);

    /* Map — render markers */
    mapRenderer.render(s);

    /* ETA countdown */
    if (s.etaCountdown && s.etaCountdown > 0 && !isPaused) {
      etaRemaining = s.etaCountdown;
      startEtaTimer();
    }

    /* Ambulance movement along route */
    if (s.map.showRoute && s.map.ambProgress !== null) {
      const rk = s.map.routeKey || activeTrack;

      if (isArrived) {
        _fetchRouteAndSnapAmb(rk, 1.0);
      } else if (stateId.endsWith('_ACTIVE') && s.map.ambProgress === 0) {
        ambProgress   = 0;
        ambTargetProg = 0.40;
        _fetchRouteAndStartAnim(rk);
      } else {
        ambProgress   = s.map.ambProgress;
        ambTargetProg = s.map.ambProgress;
        _fetchRouteAndSnapAmb(rk, s.map.ambProgress);
      }
    }

    /* Auto-advance */
    if (s.autoAdvanceTo && !isPaused) {
      autoAdvTimer = setTimeout(() => {
        if (!isPaused && currentStateId === stateId) applyState(s.autoAdvanceTo);
      }, s.autoAdvanceDelay);
    }
  }

  /* ─── Route fetch helpers ────────────────────────────────── */
  async function _fetchRouteAndStartAnim(routeKey) {
    await mapRenderer.fetchAndDrawRoute(routeKey);
    if (currentStateId.endsWith('_ACTIVE')) {
      ambProgress   = 0;
      ambTargetProg = 0.40;
      _startAmbAnim(routeKey);
    }
  }

  async function _fetchRouteAndSnapAmb(routeKey, progress) {
    await mapRenderer.fetchAndDrawRoute(routeKey);
    ambProgress   = progress;
    ambTargetProg = progress;
    mapRenderer.moveAmb(routeKey, progress);
  }

  /* ─── Ambulance animation (rAF) ──────────────────────────── */
  function _startAmbAnim(routeKey) {
    if (ambAnimFrame) cancelAnimationFrame(ambAnimFrame);
    let last = null;

    function step(ts) {
      if (!last) last = ts;
      const dt = ts - last;
      last = ts;

      if (!isPaused && ambProgress < ambTargetProg) {
        ambProgress = Math.min(ambTargetProg, ambProgress + AMB_SPEED * dt);
        mapRenderer.moveAmb(routeKey, ambProgress);
      }

      if (ambProgress < ambTargetProg) {
        ambAnimFrame = requestAnimationFrame(step);
      }
    }
    ambAnimFrame = requestAnimationFrame(step);
  }

  /* ─── ETA countdown ──────────────────────────────────────── */
  function startEtaTimer() {
    clearInterval(etaTimer);
    etaTimer = setInterval(() => {
      if (isPaused) return;
      if (etaRemaining <= 0) { clearInterval(etaTimer); return; }
      etaRemaining--;
      const m = Math.floor(etaRemaining / 60);
      const s = etaRemaining % 60;
      const id = currentStateId;
      if (!id.includes('ARRIVED') && dom.etaValue) {
        dom.etaValue.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      }
    }, 1000);
  }

  /* ─── Backend GPS polling ────────────────────────────────── */
  async function startGpsPolling(sId) {
    if (!BACKEND) return;
    clearInterval(gpsTimer);
    gpsTimer = setInterval(async () => {
      if (isPaused) return;
      try {
        const r = await fetch(`${BACKEND}/api/session/${sId}/gps`);
        const d = await r.json();
        if (d.progress !== undefined) {
          const state = window.STATES[currentStateId];
          if (state && state.map.showRoute && currentStateId.endsWith('_ACTIVE')) {
            ambProgress   = d.progress;
            ambTargetProg = d.progress;
            mapRenderer.moveAmb(activeTrack, d.progress);
          }
        }
      } catch { /* ignore offline fallback */ }
    }, 1500);
  }

  /* ─── Controls ───────────────────────────────────────────── */
  function applyControls(ctrl) {
    setBtn(dom.btnStart,      ctrl.start);
    dom.btnPause.disabled     = !ctrl.pause;
    dom.btnReset.disabled     = !ctrl.reset;
    dom.btnRoadblock.disabled = !ctrl.roadblock;
    dom.btnOverride.classList.toggle('hidden', !ctrl.override);
  }

  function setBtn(el, enabled) {
    el.disabled = !enabled;
  }

  /* ─── Button actions ─────────────────────────────────────── */
  async function startEmergency() {
    isPaused = false;
    dom.btnPause.textContent = '⏸ Pause';

    const sel = document.querySelector('.track-btn.selected');
    activeTrack = sel ? sel.dataset.track : 'A101';
    window._activeTrack = activeTrack;

    /* Register session with backend if present */
    if (BACKEND) {
      try {
        const r = await fetch(`${BACKEND}/api/session/start`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ unitId: activeTrack, track: activeTrack }),
        });
        const d = await r.json();
        sessionId = d.sessionId;
        startGpsPolling(sessionId);
      } catch (e) {
        console.warn('Backend session start failed, falling back to client engine:', e.message);
      }
    }

    applyState(activeTrack + '_ACTIVE');
  }

  function togglePause() {
    isPaused = !isPaused;
    dom.btnPause.textContent = isPaused ? '▶ Resume' : '⏸ Pause';

    if (BACKEND && sessionId) {
      fetch(`${BACKEND}/api/session/${sessionId}/state`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ paused: isPaused }),
      }).catch(() => {});
    }

    if (!isPaused) {
      const s = window.STATES[currentStateId];
      if (etaRemaining > 0) startEtaTimer();
      if (s?.autoAdvanceTo) {
        autoAdvTimer = setTimeout(() => {
          if (!isPaused) applyState(s.autoAdvanceTo);
        }, s.autoAdvanceDelay);
      }
    }
  }

  function resetToStandby() {
    isPaused = false;
    sessionId = null;
    dom.btnPause.textContent = '⏸ Pause';
    clearInterval(gpsTimer);

    if (mapRenderer) {
      mapRenderer.clearRoute();
      const geo = window.ROUTES[activeTrack] || window.ROUTES.A101;
      mapRenderer._clearMarkers();
      mapRenderer._addDestMarker('STDBY');
      mapRenderer._addAmbulanceMarker(geo.start.lat, geo.start.lng, activeTrack, 'STANDBY');
      mapRenderer.map.flyTo([geo.start.lat, geo.start.lng], 13, { duration: 0.8 });
    }

    applyState('STANDBY');
  }

  async function simulateRoadBlock() {
    isPaused = false;
    dom.btnPause.textContent = '⏸ Pause';

    const sel = document.querySelector('.track-btn.selected');
    activeTrack = (sel ? sel.dataset.track : null) || (currentStateId.startsWith('A102') ? 'A102' : 'A101');
    window._activeTrack = activeTrack;

    const state = activeTrack + '_SIGNAL_FAILURE';

    /* If route is not drawn yet, fetch & draw route first */
    if (!mapRenderer.routePoints || !mapRenderer.routePoints.length) {
      await mapRenderer.fetchAndDrawRoute(activeTrack);
    }

    if (window.STATES[state]) {
      applyState(state);
    }
  }

  async function doManualOverride() {
    const sel = document.querySelector('.track-btn.selected');
    activeTrack = (sel ? sel.dataset.track : null) || (currentStateId.startsWith('A102') ? 'A102' : 'A101');
    window._activeTrack = activeTrack;

    const state = activeTrack === 'A102' ? 'A102_REROUTE' : 'A101_OVERRIDE_SUCCESS';
    if (window.STATES[state]) {
      applyState(state);
    }
  }

  function reportHazard() {
    const card = document.createElement('div');
    card.className = 'alert-card alert-warning slide-in';
    card.innerHTML = `
      <span class="alert-card-title">
        <span class="material-symbols-outlined icon-sm icon-filled" style="color:var(--warning)">warning</span>
        MANUAL HAZARD REPORTED
      </span>
      <p class="alert-card-body">Hazard flagged by mission controller. Signal priority routing adapted for live units.</p>
      <div class="alert-card-footer">
        <span class="alert-badge" style="color:var(--warning)">OPERATOR REPORT</span>
        <span class="alert-time">Now</span>
      </div>
    `;
    dom.alertFeed.prepend(card);
    const cur = parseInt(dom.alertCount.textContent) || 0;
    dom.alertCount.textContent = cur + 1;
    dom.alertCount.className   = 'alert-count-badge';
  }

  /* ─── Alert feed ─────────────────────────────────────────── */
  function renderAlerts(alerts, count) {
    dom.alertFeed.innerHTML = '';
    if (!alerts || !alerts.length) {
      dom.alertFeed.innerHTML = `
        <div class="alert-empty">
          <span>Waiting for emergency signal...<br>
          <span style="color:var(--outline-var)">No active alerts</span></span>
        </div>`;
      dom.alertCount.textContent = '0';
      dom.alertCount.className   = 'alert-count-badge zero';
      return;
    }

    alerts.forEach((a, i) => {
      const card = document.createElement('div');
      card.className = `alert-card alert-${a.type}`;
      card.style.animationDelay = (i * 60) + 'ms';

      const iconHtml = a.icon
        ? `<span class="material-symbols-outlined icon-sm icon-filled" style="margin-right:4px">${a.icon}</span>`
        : '';
      const badgeHtml = a.badge
        ? `<span class="alert-badge ${a.badgeClass || ''}">${a.badge}</span>`
        : '<span></span>';
      const timeHtml = a.time
        ? `<span class="alert-time">${a.time}</span>`
        : '<span></span>';

      card.innerHTML = `
        <span class="alert-card-title">${iconHtml}${a.title}</span>
        <p class="alert-card-body">${a.body}</p>
        ${(a.badge || a.time) ? `<div class="alert-card-footer">${badgeHtml}${timeHtml}</div>` : ''}
      `;
      dom.alertFeed.appendChild(card);
    });

    dom.alertCount.textContent = count;
    dom.alertCount.className   = count > 0 ? 'alert-count-badge' : 'alert-count-badge zero';
  }

  /* ─── Metrics ────────────────────────────────────────────── */
  function renderMetrics(m) {
    setMetric(dom.metricGL,  m.gl.val,  m.gl.type);
    setMetric(dom.metricAcc, m.acc.val, m.acc.type);
    setMetric(dom.metricTS,  m.ts.val,  m.ts.type);
    setMetric(dom.metricEff, m.eff.val, m.eff.type);
  }

  function setMetric(el, val, type) {
    if (!el) return;
    el.textContent = val;
    el.className   = `metric-val metric-${type}`;
    void el.offsetWidth;
    el.classList.add('metric-tick');
  }

  /* ─── Clear all timers ───────────────────────────────────── */
  function clearTimers() {
    clearInterval(etaTimer);
    clearTimeout(autoAdvTimer);
    if (ambAnimFrame) cancelAnimationFrame(ambAnimFrame);
    etaTimer     = null;
    autoAdvTimer = null;
    ambAnimFrame = null;
  }

  /* ─── Programmatic Controller Export ─────────────────────── */
  window.SimulationController = {
    applyState,
    startEmergency,
    togglePause,
    resetToStandby,
    simulateRoadBlock,
    doManualOverride,
    toggleTheme,
    reportHazard,
    locateUserDevice,
    selectTrack: (trackId) => {
      const btn = document.querySelector(`.track-btn[data-track="${trackId}"]`);
      if (btn) btn.click();
    },
    getCurrentState: () => currentStateId,
    getStateData: (id) => window.STATES[id || currentStateId],
    getDom: () => dom,
    getMapRenderer: () => mapRenderer,
    clearTimers,
  };

  /* ─── Boot ───────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', init);
})();
