/* ============================================================
   ClearPath AI — js/map.js
   Leaflet.js + CartoDB Dark Matter / Positron + OSRM Routing
   Real Bhubaneswar streets, live ambulance GPS tracking, custom neon markers
   SIH 2026 | Team Omnitrix | Govt. of Odisha
   ============================================================ */

/* ─── Default Bhubaneswar coordinates ──────────────────────── */
const GEO = {
  AIIMS:  { lat: 20.2480, lng: 85.8100, name: 'AIIMS Bhubaneswar' },
  CENTER: { lat: 20.2850, lng: 85.8295, name: 'Bhubaneswar Urban Core' },

  A101: {
    name:    'Unit A101 (Rasulgarh Cor.)',
    start:   { lat: 20.2996, lng: 85.8486, name: 'Rasulgarh Sq., Bhubaneswar' },
    end:     { lat: 20.2480, lng: 85.8100, name: 'AIIMS Bhubaneswar' },
    signals: [
      { lat: 20.2895, lng: 85.8389, name: 'Rasulgarh Sq. Traffic Signal' },
      { lat: 20.2745, lng: 85.8285, name: 'Acharya Vihar Junction' },
      { lat: 20.2615, lng: 85.8195, name: 'Vani Vihar Overbridge' },
    ],
    hazards: [
      { lat: 20.2840, lng: 85.8345, name: 'High Traffic Congestion' },
      { lat: 20.2680, lng: 85.8240, name: 'Pothole Hazard' },
    ],
    waypoints: [
      { lat: 20.2996, lng: 85.8486 },
      { lat: 20.2940, lng: 85.8460 },
      { lat: 20.2895, lng: 85.8389 },
      { lat: 20.2845, lng: 85.8350 },
      { lat: 20.2800, lng: 85.8318 },
      { lat: 20.2745, lng: 85.8285 },
      { lat: 20.2700, lng: 85.8250 },
      { lat: 20.2650, lng: 85.8220 },
      { lat: 20.2615, lng: 85.8195 },
      { lat: 20.2570, lng: 85.8160 },
      { lat: 20.2530, lng: 85.8130 },
      { lat: 20.2480, lng: 85.8100 }
    ]
  },

  A102: {
    name:    'Unit A102 (Cuttack Rd Cor.)',
    start:   { lat: 20.3320, lng: 85.8330, name: 'Cuttack Road, Bhubaneswar' },
    end:     { lat: 20.2480, lng: 85.8100, name: 'AIIMS Bhubaneswar' },
    signals: [
      { lat: 20.3150, lng: 85.8310, name: 'Cuttack Rd. Junction' },
      { lat: 20.2940, lng: 85.8230, name: 'Bypass Expressway Jn.' },
      { lat: 20.2720, lng: 85.8155, name: 'Master Canteen Circle' },
    ],
    hazards: [
      { lat: 20.3050, lng: 85.8270, name: 'Construction Work' },
      { lat: 20.2830, lng: 85.8185, name: 'Pedestrian Crossing Congestion' },
    ],
    waypoints: [
      { lat: 20.3320, lng: 85.8330 },
      { lat: 20.3250, lng: 85.8318 },
      { lat: 20.3150, lng: 85.8310 },
      { lat: 20.3050, lng: 85.8280 },
      { lat: 20.2940, lng: 85.8230 },
      { lat: 20.2860, lng: 85.8200 },
      { lat: 20.2780, lng: 85.8175 },
      { lat: 20.2720, lng: 85.8155 },
      { lat: 20.2640, lng: 85.8130 },
      { lat: 20.2560, lng: 85.8112 },
      { lat: 20.2480, lng: 85.8100 }
    ]
  },
};

/* Curated Bhubaneswar Landmarks for Instant Geocoding */
const BBSR_LANDMARKS = [
  { name: 'Rasulgarh Square', address: 'NH16, Rasulgarh, Bhubaneswar', lat: 20.2996, lng: 85.8486 },
  { name: 'AIIMS Bhubaneswar', address: 'Sijua, Patrapada, Bhubaneswar', lat: 20.2480, lng: 85.8100 },
  { name: 'Cuttack Road', address: 'Old Station Bazar, Bhubaneswar', lat: 20.3320, lng: 85.8330 },
  { name: 'Acharya Vihar', address: 'Near Science Park, Bhubaneswar', lat: 20.2745, lng: 85.8285 },
  { name: 'Vani Vihar', address: 'Utkal University, Bhubaneswar', lat: 20.2615, lng: 85.8195 },
  { name: 'Master Canteen', address: 'Bhubaneswar Railway Station Sq.', lat: 20.2720, lng: 85.8155 },
  { name: 'Jaydev Vihar', address: 'Near Mayfair Lagoon, Bhubaneswar', lat: 20.3012, lng: 85.8210 },
  { name: 'Patia / KIIT Square', address: 'Infocity Road, Patia, Bhubaneswar', lat: 20.3540, lng: 85.8180 },
  { name: 'Capital Hospital', address: 'Unit 6, Ganga Nagar, Bhubaneswar', lat: 20.2645, lng: 85.8280 },
  { name: 'Khandagiri Square', address: 'NH16, Khandagiri, Bhubaneswar', lat: 20.2590, lng: 85.7820 },
  { name: 'SUM Ultimate Medicare', address: 'Kalinga Nagar, Ghatikia, Bhubaneswar', lat: 20.2650, lng: 85.7650 },
  { name: 'KIMS Hospital', address: 'KIIT Campus 5, Patia, Bhubaneswar', lat: 20.3520, lng: 85.8160 },
  { name: 'Saheed Nagar', address: 'Janpath, Bhubaneswar', lat: 20.2880, lng: 85.8420 },
];

/* ─── Shared state exposed to simulation.js ─────────────────── */
window.ROUTES = GEO;
window.getRoutePos = function (geo, progress) {
  if (!geo || !geo.start) return { lat: 20.2850, lng: 85.8295 };
  const s = geo.start, e = geo.end;
  const p = Math.max(0, Math.min(1, progress || 0));
  return {
    lat: s.lat + (e.lat - s.lat) * p,
    lng: s.lng + (e.lng - s.lng) * p,
  };
};

/* ════════════════════════════════════════════════════════════
   MapRenderer — Leaflet-based with Dark/Night & Light Modes
════════════════════════════════════════════════════════════ */
class MapRenderer {
  constructor() {
    this.map             = null;
    this.darkTileLayer   = null;
    this.lightTileLayer  = null;
    this.osmTileLayer    = null;
    this.routeLayers     = [];
    this.ambulanceMarker = null;
    this.userGpsMarker   = null;
    this.userGpsCircle   = null;
    this.signalMarkers   = [];
    this.hazardMarkers   = [];
    this.destMarker      = null;
    this.critMarker      = null;
    this.overrideMarker  = null;
    this.routePoints     = [];
    this.currentRouteKey = 'A101';
    this.currentTheme    = 'dark';

    /* Custom start/end set by route planner UI */
    this.customStart     = null; // { lat, lng, name }
    this.customEnd       = null; // { lat, lng, name }

    this.lastPosition    = null;
    this.currentHeading  = 0;

    this._init();
  }

  /* ─── Init Leaflet ──────────────────────────────────────── */
  _init() {
    const mapContainer = document.getElementById('leaflet-map');
    if (!mapContainer) {
      console.error('Leaflet map container #leaflet-map not found!');
      return;
    }

    /* Initialize map with dark background */
    this.map = L.map('leaflet-map', {
      center:             [GEO.CENTER.lat, GEO.CENTER.lng],
      zoom:               13,
      zoomControl:        false,
      attributionControl: true,
      fadeAnimation:      true,
    });

    /* Zoom control positioned at top right */
    L.control.zoom({ position: 'topright' }).addTo(this.map);

    /* CartoDB Dark Matter tile layer (Sleek Dark / Night mode) */
    this.darkTileLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains:  'abcd',
        maxZoom:     20,
        minZoom:     3,
        className:   'dark-tiles',
      }
    );

    /* CartoDB Voyager / Positron tile layer (Day / Light mode) */
    this.lightTileLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains:  'abcd',
        maxZoom:     20,
        minZoom:     3,
        className:   'light-tiles',
      }
    );

    /* OpenStreetMap Fallback */
    this.osmTileLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom:     19,
        minZoom:     3,
      }
    );

    /* Error handling for tiles to fallback seamlessly */
    this.darkTileLayer.on('tileerror', () => {
      if (this.currentTheme === 'dark' && !this.map.hasLayer(this.osmTileLayer)) {
        console.warn('Dark tile error, adding OSM fallback layer');
      }
    });

    /* Read initial theme from document */
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    this.currentTheme = isLight ? 'light' : 'dark';

    if (this.currentTheme === 'light') {
      this.lightTileLayer.addTo(this.map);
    } else {
      this.darkTileLayer.addTo(this.map);
    }

    /* Add default AIIMS destination marker */
    this._addDestMarker('STDBY');

    /* Add Standby Ambulance on map immediately so it is never blank */
    this._addAmbulanceMarker(GEO.A101.start.lat, GEO.A101.start.lng, 'A101', 'STANDBY');

    /* Force leaflet layout recalculation */
    setTimeout(() => {
      if (this.map) this.map.invalidateSize();
    }, 100);
    setTimeout(() => {
      if (this.map) this.map.invalidateSize();
    }, 500);

    /* Handle window resizing */
    window.addEventListener('resize', () => {
      if (this.map) this.map.invalidateSize();
    });
  }

  /* ─── Switch Dark / Light Theme ──────────────────────────── */
  setTheme(theme) {
    this.currentTheme = theme;
    if (theme === 'light') {
      if (this.map.hasLayer(this.darkTileLayer)) this.map.removeLayer(this.darkTileLayer);
      if (!this.map.hasLayer(this.lightTileLayer)) this.lightTileLayer.addTo(this.map);
    } else {
      if (this.map.hasLayer(this.lightTileLayer)) this.map.removeLayer(this.lightTileLayer);
      if (!this.map.hasLayer(this.darkTileLayer)) this.darkTileLayer.addTo(this.map);
    }
  }

  /* ─── Fetch route from OSRM with High-Precision Fallback ─── */
  async fetchAndDrawRoute(routeKey) {
    const geo   = GEO[routeKey] || GEO.A101;
    const start = this.customStart || geo.start;
    const end   = this.customEnd   || geo.end;

    const loadEl = document.getElementById('map-loading');
    if (loadEl) loadEl.classList.remove('hidden');

    try {
      /* Try OSRM driving route */
      const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!resp.ok) throw new Error(`OSRM HTTP ${resp.status}`);
      const data = await resp.json();

      if (data.routes && data.routes[0] && data.routes[0].geometry) {
        const coords = data.routes[0].geometry.coordinates;
        this.routePoints = coords.map(c => ({ lat: c[1], lng: c[0] }));
      } else {
        throw new Error('No route geometry returned');
      }
    } catch (err) {
      console.warn('OSRM routing fallback to high-precision waypoints:', err.message);
      this.routePoints = this._generateRoutePoints(start, end, geo.waypoints);
    } finally {
      this.currentRouteKey = routeKey;
      this._drawRoute();
      this._fitMapToRoute(start, end);
      if (loadEl) loadEl.classList.add('hidden');
    }
  }

  /* Smooth interpolation between waypoints */
  _generateRoutePoints(start, end, customWaypoints) {
    const wps = customWaypoints && customWaypoints.length > 2
      ? customWaypoints
      : [start, { lat: (start.lat + end.lat)/2 + 0.005, lng: (start.lng + end.lng)/2 + 0.005 }, end];

    const result = [];
    const stepsPerSegment = 20;

    for (let i = 0; i < wps.length - 1; i++) {
      const p1 = wps[i];
      const p2 = wps[i + 1];
      for (let j = 0; j < stepsPerSegment; j++) {
        const t = j / stepsPerSegment;
        result.push({
          lat: p1.lat + (p2.lat - p1.lat) * t,
          lng: p1.lng + (p2.lng - p1.lng) * t,
        });
      }
    }
    result.push(wps[wps.length - 1]);
    return result;
  }

  /* ─── Draw Glowing Neon Corridor Polyline ────────────────── */
  _drawRoute() {
    this._clearRouteLayers();
    if (!this.routePoints || this.routePoints.length < 2) return;

    const latlngs = this.routePoints.map(p => [p.lat, p.lng]);

    /* Layer 1: Outer Neon Green Glow */
    const outerGlow = L.polyline(latlngs, {
      color:       '#00ff88',
      weight:      16,
      opacity:     0.18,
      lineCap:     'round',
      lineJoin:    'round',
      interactive: false,
    }).addTo(this.map);
    this.routeLayers.push(outerGlow);

    /* Layer 2: Mid Cyan/Green Glow */
    const midGlow = L.polyline(latlngs, {
      color:       '#00e479',
      weight:      8,
      opacity:     0.45,
      lineCap:     'round',
      lineJoin:    'round',
      interactive: false,
    }).addTo(this.map);
    this.routeLayers.push(midGlow);

    /* Layer 3: Sharp Center Core Line */
    const coreLine = L.polyline(latlngs, {
      color:       '#00ffaa',
      weight:      4,
      opacity:     0.95,
      lineCap:     'round',
      lineJoin:    'round',
      interactive: false,
    }).addTo(this.map);
    this.routeLayers.push(coreLine);
  }

  _clearRouteLayers() {
    this.routeLayers.forEach(l => {
      if (this.map.hasLayer(l)) this.map.removeLayer(l);
    });
    this.routeLayers = [];
  }

  _fitMapToRoute(start, end) {
    const bounds = L.latLngBounds([
      [start.lat, start.lng],
      [end.lat,   end.lng],
    ]);
    this.map.fitBounds(bounds, { padding: [60, 60], animate: true, duration: 1 });
  }

  /* ─── Move Ambulance Along Route with Bearing Rotation ────── */
  moveAmb(routeKey, progress) {
    if (!this.ambulanceMarker) {
      const geo = GEO[routeKey] || GEO.A101;
      this._addAmbulanceMarker(geo.start.lat, geo.start.lng, routeKey, 'LIVE');
    }
    if (!this.routePoints || !this.routePoints.length) return;

    const clamped = Math.max(0, Math.min(1, progress));
    const idx = clamped * (this.routePoints.length - 1);
    const lo  = Math.floor(idx);
    const hi  = Math.min(lo + 1, this.routePoints.length - 1);
    const t   = idx - lo;

    const pLo = this.routePoints[lo];
    const pHi = this.routePoints[hi];

    const lat = pLo.lat + (pHi.lat - pLo.lat) * t;
    const lng = pLo.lng + (pHi.lng - pLo.lng) * t;

    /* Calculate bearing heading angle */
    if (lo !== hi) {
      const dLng = (pHi.lng - pLo.lng) * Math.PI / 180;
      const lat1 = pLo.lat * Math.PI / 180;
      const lat2 = pHi.lat * Math.PI / 180;
      const y = Math.sin(dLng) * Math.cos(lat2);
      const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
      this.currentHeading = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    }

    this.ambulanceMarker.setLatLng([lat, lng]);

    /* Update live coordinate HUD */
    this._updateCoordHUD(lat, lng, this.currentHeading);
  }

  _updateCoordHUD(lat, lng, heading) {
    const coordEl = document.getElementById('live-coord-text');
    if (coordEl) {
      coordEl.textContent = `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E · ${Math.round(heading)}°`;
    }
  }

  /* ─── Full state render ──────────────────────────────────── */
  render(state) {
    if (!state) return;
    this._clearMarkers();

    const mapCfg  = state.map;
    const unitKey = (state.unit && state.unit.id && GEO[state.unit.id]) ? state.unit.id : (mapCfg.routeKey || 'A101');
    const geo     = GEO[unitKey] || GEO.A101;

    /* Destination AIIMS marker */
    this._addDestMarker(mapCfg.destStatus, this.customEnd || geo.end);

    /* Render Signal markers */
    if (mapCfg.signals && mapCfg.signals.length) {
      (geo.signals || []).forEach((coord, i) => {
        const sig = mapCfg.signals[i];
        if (sig) this._addSignalMarker(coord.lat, coord.lng, sig.status, sig.label, coord.name);
      });
    }

    /* Hazards */
    if (mapCfg.showHazards) {
      (geo.hazards || []).forEach(h => this._addHazardMarker(h.lat, h.lng, h.name));
    }

    /* Critical Failure Marker + Override */
    const failCoord = geo.signals ? geo.signals[1] : null;
    if (mapCfg.criticalJunction && failCoord) this._addCriticalMarker(failCoord.lat, failCoord.lng);
    if (mapCfg.overrideTag && failCoord)      this._addOverrideMarker(failCoord.lat, failCoord.lng);

    /* Always ensure Ambulance is visible! */
    const startCoord = this.customStart || geo.start;
    const isStandby  = state.id === 'STANDBY' || mapCfg.ambProgress === null;
    const statusText = isStandby ? 'STANDBY' : 'LIVE';

    this._addAmbulanceMarker(startCoord.lat, startCoord.lng, state.unit?.id || unitKey, statusText);

    if (!mapCfg.showRoute) {
      this.map.flyTo([startCoord.lat, startCoord.lng], 13, { duration: 0.8 });
    }
  }

  /* ─── Clear all overlay markers ──────────────────────────── */
  _clearMarkers() {
    [this.ambulanceMarker, this.destMarker, this.critMarker, this.overrideMarker].forEach(m => {
      if (m && this.map.hasLayer(m)) this.map.removeLayer(m);
    });
    this.ambulanceMarker = this.destMarker = this.critMarker = this.overrideMarker = null;

    [...this.signalMarkers, ...this.hazardMarkers].forEach(m => {
      if (m && this.map.hasLayer(m)) this.map.removeLayer(m);
    });
    this.signalMarkers = [];
    this.hazardMarkers = [];
  }

  clearRoute() {
    this._clearRouteLayers();
    this.routePoints     = [];
    this.currentRouteKey = null;
  }

  /* ─── Marker Factories ───────────────────────────────────── */
  _addAmbulanceMarker(lat, lng, unitId, status = 'LIVE') {
    if (this.ambulanceMarker && this.map.hasLayer(this.ambulanceMarker)) {
      this.map.removeLayer(this.ambulanceMarker);
    }

    const isStandby = status === 'STANDBY';
    const icon = L.divIcon({
      className: '',
      html: `
        <div class="lf-amb ${isStandby ? 'stdby' : ''}">
          <div class="lf-amb-ping"></div>
          <div class="lf-amb-box">
            <span class="material-symbols-outlined" style="font-size:20px;font-variation-settings:'FILL' 1">emergency</span>
          </div>
          <div class="lf-amb-label">
            <span class="lf-amb-dot"></span>
            ${unitId || 'UNIT'} · ${status}
          </div>
        </div>`,
      iconSize:   [80, 80],
      iconAnchor: [40, 40],
    });

    this.ambulanceMarker = L.marker([lat, lng], {
      icon,
      zIndexOffset: 1000,
    }).addTo(this.map);

    this._updateCoordHUD(lat, lng, this.currentHeading);
  }

  _addSignalMarker(lat, lng, status, label, name) {
    const cls = this._sigClass(status);
    const icon = L.divIcon({
      className: '',
      html: `
        <div class="lf-signal lf-sig-${cls}" title="${name || ''}">
          <div class="lf-sig-dot"></div>
          <span>${label || status.toUpperCase()}</span>
        </div>`,
      iconSize:   [110, 26],
      iconAnchor: [55, 13],
    });
    const m = L.marker([lat, lng], { icon, zIndexOffset: 500 }).addTo(this.map);
    this.signalMarkers.push(m);
  }

  _addHazardMarker(lat, lng, name) {
    const icon = L.divIcon({
      className: '',
      html: `
        <div class="lf-hazard" title="${name || 'Hazard Alert'}">
          <div class="lf-haz-diamond"></div>
          <div class="lf-haz-label">⚠ ALERT</div>
        </div>`,
      iconSize:   [60, 48],
      iconAnchor: [30, 14],
    });
    const m = L.marker([lat, lng], { icon, zIndexOffset: 600 }).addTo(this.map);
    this.hazardMarkers.push(m);
  }

  _addDestMarker(status, coord) {
    const pt  = coord || GEO.AIIMS;
    const isS = status === 'STDBY';

    if (this.destMarker && this.map.hasLayer(this.destMarker)) {
      this.map.removeLayer(this.destMarker);
    }

    const icon = L.divIcon({
      className: '',
      html: `
        <div class="lf-dest">
          <div class="lf-dest-icon ${isS ? 'stdby' : ''}">
            <span class="material-symbols-outlined" style="font-size:18px;font-variation-settings:'FILL' 1">local_hospital</span>
          </div>
          <div class="lf-dest-lbl ${isS ? 'stdby' : ''}">
            <span class="lf-dest-name">${pt.name || 'AIIMS Bhubaneswar'}</span>
            <span class="lf-dest-status">${status}</span>
          </div>
        </div>`,
      iconSize:   [150, 60],
      iconAnchor: [75, 60],
    });
    this.destMarker = L.marker([pt.lat, pt.lng], { icon, zIndexOffset: 900 }).addTo(this.map);
  }

  _addCriticalMarker(lat, lng) {
    const icon = L.divIcon({
      className: '',
      html: `
        <div class="lf-critical">
          <div class="lf-crit-ping"></div>
          <div class="lf-crit-badge">
            <span class="material-symbols-outlined" style="font-size:14px;font-variation-settings:'FILL' 1">warning</span>
            CRITICAL FAILURE
          </div>
        </div>`,
      iconSize:   [160, 50],
      iconAnchor: [80, 25],
    });
    this.critMarker = L.marker([lat, lng], { icon, zIndexOffset: 800 }).addTo(this.map);
  }

  _addOverrideMarker(lat, lng) {
    const icon = L.divIcon({
      className: '',
      html: `
        <div class="lf-override">
          <span class="material-symbols-outlined" style="font-size:13px;font-variation-settings:'FILL' 1">check_circle</span>
          SIGNAL OVERRIDDEN
        </div>`,
      iconSize:   [160, 32],
      iconAnchor: [80, 50],
    });
    this.overrideMarker = L.marker([lat, lng], { icon, zIndexOffset: 750 }).addTo(this.map);
  }

  /* ─── User Device Live GPS Tracking ──────────────────────── */
  trackUserDevice(callback) {
    if (!navigator.geolocation) {
      if (callback) callback(false, 'Geolocation not supported by browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude, accuracy } = pos.coords;
        this._showUserGps(latitude, longitude, accuracy);
        this.map.flyTo([latitude, longitude], 15, { duration: 1.2 });
        if (callback) callback(true, { lat: latitude, lng: longitude, accuracy });
      },
      err => {
        console.warn('GPS location error:', err.message);
        /* Fallback to Bhubaneswar center */
        this._showUserGps(GEO.CENTER.lat, GEO.CENTER.lng, 150);
        if (callback) callback(false, err.message);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  _showUserGps(lat, lng, accuracy) {
    if (this.userGpsMarker && this.map.hasLayer(this.userGpsMarker)) {
      this.map.removeLayer(this.userGpsMarker);
    }
    if (this.userGpsCircle && this.map.hasLayer(this.userGpsCircle)) {
      this.map.removeLayer(this.userGpsCircle);
    }

    const icon = L.divIcon({
      className: '',
      html: `
        <div class="lf-user-gps">
          <div class="lf-user-ping"></div>
          <div class="lf-user-dot"></div>
          <div class="lf-user-label">📍 YOUR LOCATION</div>
        </div>`,
      iconSize:   [120, 50],
      iconAnchor: [60, 25],
    });

    this.userGpsMarker = L.marker([lat, lng], { icon, zIndexOffset: 1200 }).addTo(this.map);
    this.userGpsCircle = L.circle([lat, lng], {
      radius:      accuracy || 100,
      color:       '#00c3ff',
      weight:      1.5,
      fillColor:   '#00c3ff',
      fillOpacity: 0.08,
    }).addTo(this.map);
  }

  _sigClass(status) {
    const m = {
      'green':       'green',
      'live-green':  'green',
      'live_green':  'green',
      'preparing':   'preparing',
      'waiting':     'waiting',
      'failure':     'failure',
      'overridden':  'overridden',
    };
    return m[(status || '').toLowerCase()] || 'waiting';
  }

  /* ─── Geocoding: Curated Landmarks + Photon Search ───────── */
  static async searchPlaces(query) {
    if (!query || query.trim().length < 2) return [];
    const qLower = query.toLowerCase().trim();

    /* Check local curated landmarks first for instant result */
    const matches = BBSR_LANDMARKS.filter(lm =>
      lm.name.toLowerCase().includes(qLower) || lm.address.toLowerCase().includes(qLower)
    );

    if (matches.length >= 3) return matches;

    /* Query Photon Geocoder API */
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query + ' Bhubaneswar')}&lat=20.2850&lon=85.8295&limit=5`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`Photon HTTP ${r.status}`);
      const d = await r.json();

      const photonResults = (d.features || []).map(f => {
        const p = f.properties;
        const name = p.name || p.street || 'Location';
        const parts = [p.street, p.district, p.city || 'Bhubaneswar', p.state].filter(Boolean);
        return {
          name:    name,
          address: parts.join(', ') || 'Bhubaneswar, Odisha',
          lat:     f.geometry.coordinates[1],
          lng:     f.geometry.coordinates[0],
        };
      });

      /* Combine matches */
      const combined = [...matches];
      photonResults.forEach(pr => {
        if (!combined.some(c => Math.abs(c.lat - pr.lat) < 0.001 && Math.abs(c.lng - pr.lng) < 0.001)) {
          combined.push(pr);
        }
      });
      return combined.slice(0, 6);
    } catch (e) {
      console.warn('Online geocoding fallback to local landmarks:', e.message);
      return matches;
    }
  }
}

window.MapRenderer = MapRenderer;
