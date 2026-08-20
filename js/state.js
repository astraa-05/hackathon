/* ============================================================
   ClearPath AI — js/state.js
   All application state definitions
   ============================================================ */

/* Ambulance route waypoints [left%, top%] mapped to progress 0→1 */
window.ROUTES = {
  A101: [
    [20, 75], [26, 68], [32, 62], [38, 56],
    [44, 51], [50, 47], [57, 43], [63, 38],
    [69, 33], [74, 27], [79, 21]
  ],
  A102: [
    [12, 80], [18, 73], [24, 66], [30, 59],
    [37, 53], [44, 48], [52, 43], [60, 38],
    [67, 31], [74, 25], [79, 21]
  ],
};

/* Interpolate position along a waypoint array */
window.getRoutePos = function(waypoints, progress) {
  const clamped = Math.max(0, Math.min(1, progress));
  const segments = waypoints.length - 1;
  const idx = clamped * segments;
  const lo  = Math.floor(idx);
  const hi  = Math.min(lo + 1, segments);
  const t   = idx - lo;
  return {
    left: waypoints[lo][0] + (waypoints[hi][0] - waypoints[lo][0]) * t,
    top:  waypoints[lo][1] + (waypoints[hi][1] - waypoints[lo][1]) * t,
  };
};

/* ─────────────────────────────────────────────────────────────
   STATE DEFINITIONS
   Each state drives the entire UI via applyState()
   ──────────────────────────────────────────────────────────── */
window.STATES = {

  /* ── 0. STANDBY ──────────────────────────────────────────── */
  STANDBY: {
    id: 'STANDBY',
    headerStatus: { label: 'SYSTEM STANDBY', type: 'idle' },
    unit: {
      id: 'STDBY', badge: 'IDLE', badgeType: 'idle',
      etaDisplay: '--:--', etaType: 'idle',
      distance: '0.0', speed: '0',
      route: 'Awaiting Emergency Signal',
      corridorText: 'IDLE', corridorType: 'idle',
      corridorIcon: 'horizontal_rule',
    },
    map: {
      showRoute: false, routeKey: 'A101',
      ambProgress: null,
      signals: [],
      showHazards: false, showTraffic: false,
      criticalJunction: null, overrideTag: null,
      destStatus: 'STDBY', destType: 'stdby',
    },
    alerts: [],
    alertCount: 0,
    metrics: {
      gl:   { val: '0%',     type: 'idle' },
      acc:  { val: '--',     type: 'idle' },
      ts:   { val: '0m 0s',  type: 'idle' },
      eff:  { val: '--',     type: 'idle' },
    },
    footer: { text: 'System Ready | Standby Mode', dotType: 'idle' },
    controls: { start:true, pause:false, reset:false, roadblock:true, override:false },
    autoAdvanceTo: null, autoAdvanceDelay: null,
    etaCountdown: null,
  },

  /* ── 1. A101 — GREEN CORRIDOR ACTIVE ─────────────────────── */
  A101_ACTIVE: {
    id: 'A101_ACTIVE',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A101', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: '09:15', etaType: 'error', etaSeconds: 555,
      distance: '4.3', speed: '63',
      route: 'Rasulgarh → AIIMS (via New Capital Rd.)',
      corridorText: 'GREEN ACTIVE', corridorType: 'green',
      corridorIcon: 'sensors',
    },
    map: {
      showRoute: true, routeKey: 'A101',
      ambProgress: 0,
      signals: [
        { pos:{ left:'35%', top:'46%' }, status:'green',     label:'LIVE GREEN', name:'Rasulgarh Sq.' },
        { pos:{ left:'57%', top:'43%' }, status:'preparing', label:'PREPARING',  name:'Acharya Vihar' },
        { pos:{ left:'70%', top:'34%' }, status:'waiting',   label:'WAITING',    name:'Vani Vihar' },
      ],
      showHazards: true, showTraffic: true,
      criticalJunction: null, overrideTag: null,
      destStatus: 'READY', destType: 'active',
    },
    alerts: [
      { type:'blue',    icon:'sync_alt',      title:'🔄 REROUTE OPTIMIZED',     body:'Bypassing Vani Vihar gridlock. Path recalculated for max clearance.',         badge:'AUTO-PILOT SYNCED',  badgeClass:'',     time:'Active' },
      { type:'warning', icon:'warning',        title:'PROXIMITY WARNING',         body:'Vehicle OD-02-X-9821 — Move Left. Ambulance 120m behind.',                   badge:'ACTION REQUIRED',    badgeClass:'red',  time:'ETA 28s' },
      { type:'green',   icon:'traffic',        title:'SIGNAL PREEMPTION',         body:'Acharya Vihar Junction — Pre-set GREEN CORRIDOR. All clear.',               badge:'SYNCED',             badgeClass:'',     time:'Active' },
      { type:'blue',    icon:'local_hospital', title:'HOSPITAL NOTIFIED',         body:'AIIMS Bhubaneswar — Staff alerted. Trauma Bay 2 prepped.',                   badge:null,                 badgeClass:'',     time:'ETA: 11:45' },
      { type:'warning', icon:'traffic',        title:'CONGESTION DELAY',          body:'Vani Vihar Overpass — Heavy tailbacks. Recalculating path.',                  badge:'SYSTEM ALERT',       badgeClass:'orange', time:'ETA +2m' },
      { type:'warning', icon:'warning',        title:'UNYIELDING VEHICLE',        body:'White SUV OD-02-B-5521 — Slow response to siren. Dispatcher notified.',       badge:'ACTION REQUIRED',    badgeClass:'red',  time:'Unit A101' },
    ],
    alertCount: 5,
    metrics: {
      gl:   { val: '100%',    type: 'green' },
      acc:  { val: '94.2%',   type: 'blue' },
      ts:   { val: '5m 12s',  type: 'orange' },
      eff:  { val: '42%',     type: 'green' },
    },
    footer: { text: 'Ambulance A101 — Green Corridor Active — 4.3 km remaining', dotType: 'green' },
    controls: { start:false, pause:true, reset:true, roadblock:true, override:false },
    autoAdvanceTo: 'A101_SIGNAL_FAILURE', autoAdvanceDelay: 20000,
    etaCountdown: 555,
  },

  /* ── 2. A101 — SIGNAL FAILURE ────────────────────────────── */
  A101_SIGNAL_FAILURE: {
    id: 'A101_SIGNAL_FAILURE',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A101', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: '10:45', etaType: 'error', etaSeconds: 645,
      distance: '2.9', speed: '38',
      route: 'Rasulgarh → AIIMS (via New Capital Rd.)',
      corridorText: 'WARNING — SIGNAL LOSS', corridorType: 'error',
      corridorIcon: 'signal_disconnected',
    },
    map: {
      showRoute: true, routeKey: 'A101',
      ambProgress: 0.42,
      signals: [
        { pos:{ left:'35%', top:'46%' }, status:'green',   label:'LIVE GREEN',       name:'Rasulgarh Sq.' },
        { pos:{ left:'57%', top:'43%' }, status:'failure', label:'CRITICAL FAILURE', name:'Acharya Vihar' },
        { pos:{ left:'70%', top:'34%' }, status:'waiting', label:'WAITING',          name:'Vani Vihar' },
      ],
      showHazards: true, showTraffic: true,
      criticalJunction: { left:'57%', top:'43%' },
      overrideTag: null,
      destStatus: 'READY', destType: 'active',
    },
    alerts: [
      { type:'error',   icon:'report',       title:'⚠️ SIGNAL FAILURE DETECTED',     body:'Acharya Vihar Junction — Signal sync lost. Manual Override required immediately.', badge:'ACTION REQUIRED',  badgeClass:'',     time:'Immediate' },
      { type:'blue',    icon:'sync_alt',     title:'🔄 REROUTE OPTIMIZED',            body:'Bypassing Vani Vihar gridlock. Path recalculated.',                               badge:'AUTO-PILOT SYNCED', badgeClass:'',   time:'Active' },
      { type:'warning', icon:'warning',      title:'PROXIMITY WARNING',               body:'Vehicle OD-02-X-9821 — Move Left. Ambulance 120m behind.',                        badge:'ACTION REQUIRED', badgeClass:'red',  time:'ETA 28s' },
      { type:'green',   icon:'traffic',      title:'SIGNAL PREEMPTION',               body:'Acharya Vihar Junction — Pre-set GREEN CORRIDOR.',                                badge:'SYNCED',           badgeClass:'',     time:'Active' },
      { type:'blue',    icon:'local_hospital',title:'HOSPITAL NOTIFIED',              body:'AIIMS Bhubaneswar — Staff alerted. Trauma Bay 2 prepped.',                        badge:null,               badgeClass:'',     time:'ETA: 11:45' },
      { type:'warning', icon:'traffic',      title:'CONGESTION DELAY',                body:'Vani Vihar Overpass — Heavy tailbacks. Recalculating path.',                       badge:'SYSTEM ALERT',    badgeClass:'orange', time:'ETA +2m' },
    ],
    alertCount: 6,
    metrics: {
      gl:   { val: '100%',    type: 'green' },
      acc:  { val: '94.2%',   type: 'blue' },
      ts:   { val: '5m 12s',  type: 'orange' },
      eff:  { val: '42%',     type: 'green' },
    },
    footer: { text: 'Signal Sync Failure — Manual Override Needed — 2.9 km remaining', dotType: 'error' },
    controls: { start:false, pause:true, reset:true, roadblock:false, override:true },
    autoAdvanceTo: 'A101_OVERRIDE_SUCCESS', autoAdvanceDelay: 12000,
    etaCountdown: 645,
  },

  /* ── 3. A101 — OVERRIDE SUCCESS ──────────────────────────── */
  A101_OVERRIDE_SUCCESS: {
    id: 'A101_OVERRIDE_SUCCESS',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A101', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: '08:55', etaType: 'green', etaSeconds: 535,
      distance: '2.4', speed: '63',
      route: 'Rasulgarh → AIIMS (via New Capital Rd.)',
      corridorText: 'CORRIDOR ACTIVE — SIGNAL OVERRIDE', corridorType: 'green',
      corridorIcon: 'check_circle',
    },
    map: {
      showRoute: true, routeKey: 'A101',
      ambProgress: 0.46,
      signals: [
        { pos:{ left:'35%', top:'46%' }, status:'green',      label:'LIVE GREEN',                     name:'Rasulgarh Sq.' },
        { pos:{ left:'57%', top:'43%' }, status:'overridden', label:'SIGNAL OVERRIDDEN — SYNC RESTORED', name:'Acharya Vihar' },
        { pos:{ left:'70%', top:'34%' }, status:'preparing',  label:'PREPARING',                      name:'Vani Vihar' },
      ],
      showHazards: true, showTraffic: true,
      criticalJunction: { left:'57%', top:'43%' },
      overrideTag: { left:'57%', top:'43%' },
      destStatus: 'READY', destType: 'active',
    },
    alerts: [
      { type:'green',   icon:'check_circle',  title:'✅ MANUAL OVERRIDE SUCCESSFUL',  body:'Acharya Vihar junction synced to Green Corridor. Corridor fully restored.',      badge:null,              badgeClass:'', time:null },
      { type:'error',   icon:'report',        title:'⚠️ SIGNAL FAILURE DETECTED',     body:'Acharya Vihar Junction — Signal sync lost. Override applied.',                   badge:'RESOLVED',        badgeClass:'', time:'Resolved' },
      { type:'blue',    icon:'sync_alt',      title:'🔄 REROUTE OPTIMIZED',           body:'Bypassing Vani Vihar gridlock. Path recalculated.',                               badge:'AUTO-PILOT SYNCED', badgeClass:'', time:'Active' },
      { type:'warning', icon:'warning',       title:'PROXIMITY WARNING',              body:'Vehicle OD-02-X-9821 — Move Left.',                                               badge:'ACTION REQUIRED', badgeClass:'red', time:'ETA 28s' },
      { type:'green',   icon:'traffic',       title:'SIGNAL PREEMPTION',             body:'Acharya Vihar Junction — GREEN CORRIDOR established.',                             badge:'SYNCED',          badgeClass:'', time:'Active' },
      { type:'blue',    icon:'local_hospital',title:'HOSPITAL NOTIFIED',             body:'AIIMS Bhubaneswar — Staff alerted. Trauma Bay 2 prepped.',                         badge:null,              badgeClass:'', time:'ETA: 08:55' },
    ],
    alertCount: 5,
    metrics: {
      gl:   { val: '100%',    type: 'green' },
      acc:  { val: '94.2%',   type: 'blue' },
      ts:   { val: '5m 12s',  type: 'orange' },
      eff:  { val: '42%',     type: 'green' },
    },
    footer: { text: 'Override Active — Corridor Restored — 2.4 km remaining', dotType: 'green' },
    controls: { start:false, pause:true, reset:true, roadblock:false, override:false },
    autoAdvanceTo: 'A101_ARRIVED', autoAdvanceDelay: 12000,
    etaCountdown: 535,
  },

  /* ── 4. A101 — ARRIVED ───────────────────────────────────── */
  A101_ARRIVED: {
    id: 'A101_ARRIVED',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A101', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: 'ARRIVED', etaType: 'green', etaSeconds: 0,
      distance: '0.0', speed: '0',
      route: 'Rasulgarh → AIIMS (via New Capital Rd.)',
      corridorText: 'HOSPITAL SYNC ACTIVE', corridorType: 'green',
      corridorIcon: 'check_circle',
    },
    map: {
      showRoute: true, routeKey: 'A101',
      ambProgress: 1.0,
      signals: [
        { pos:{ left:'35%', top:'46%' }, status:'green', label:'LIVE GREEN', name:'Rasulgarh Sq.' },
        { pos:{ left:'57%', top:'43%' }, status:'green', label:'LIVE GREEN', name:'Acharya Vihar' },
        { pos:{ left:'70%', top:'34%' }, status:'green', label:'LIVE GREEN', name:'Vani Vihar' },
      ],
      showHazards: true, showTraffic: false,
      criticalJunction: null, overrideTag: null,
      destStatus: 'ACTIVE', destType: 'active',
    },
    alerts: [
      { type:'green', icon:'check_circle',   title:'✅ UNIT ARRIVED — AIIMS BHUBANESWAR', body:'Mission successful. Patient transfer initiated.',             badge:null, badgeClass:'', time:null },
      { type:'green', icon:'medical_services',title:'TRAUMA BAY 2 — PREPPED & READY',    body:'Medical team standing by. Immediate intake protocol active.', badge:null, badgeClass:'', time:null },
      { type:'green', icon:'door_open',       title:'EMERGENCY GATE 4 — OPEN',            body:'Direct access corridor secured and operational.',             badge:'COMPLETED', badgeClass:'', time:null },
      { type:'blue',  icon:'local_hospital',  title:'HOSPITAL NOTIFIED',                  body:'AIIMS Bhubaneswar — All systems operational.',               badge:'COMPLETED', badgeClass:'', time:'09:15' },
      { type:'green', icon:'check_circle',    title:'MANUAL OVERRIDE SUCCESSFUL',         body:'Acharya Vihar junction synced. Override resolved.',           badge:'COMPLETED', badgeClass:'', time:'Archived' },
    ],
    alertCount: 3,
    metrics: {
      gl:   { val: '100%',    type: 'green' },
      acc:  { val: '94.2%',   type: 'blue' },
      ts:   { val: '5m 12s',  type: 'orange' },
      eff:  { val: '42%',     type: 'green' },
    },
    footer: { text: 'Unit A101 — Arrived at AIIMS Bhubaneswar | Mission Successful', dotType: 'green' },
    controls: { start:false, pause:false, reset:true, roadblock:false, override:false },
    autoAdvanceTo: null, autoAdvanceDelay: null,
    etaCountdown: 0,
  },

  /* ── 5. A102 — ACTIVE RESPONSE ───────────────────────────── */
  A102_ACTIVE: {
    id: 'A102_ACTIVE',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A102', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: '11:30', etaType: 'error', etaSeconds: 690,
      distance: '5.1', speed: '58',
      route: 'Cuttack Rd. → AIIMS (via Vani Vihar)',
      corridorText: 'GREEN ACTIVE', corridorType: 'green',
      corridorIcon: 'sensors',
    },
    map: {
      showRoute: true, routeKey: 'A102',
      ambProgress: 0,
      signals: [
        { pos:{ left:'25%', top:'60%' }, status:'green',     label:'LIVE GREEN', name:'Cuttack Rd. Jn.' },
        { pos:{ left:'45%', top:'48%' }, status:'preparing', label:'PREPARING',  name:'Vani Vihar' },
        { pos:{ left:'62%', top:'38%' }, status:'waiting',   label:'WAITING',    name:'Master Canteen' },
      ],
      showHazards: true, showTraffic: true,
      criticalJunction: null, overrideTag: null,
      destStatus: 'READY', destType: 'active',
    },
    alerts: [
      { type:'blue',    icon:'local_hospital', title:'UNIT A102 DISPATCHED',     body:'Emergency vehicle A102 en route. Corridor synchronisation active.', badge:'DEPLOYED',      badgeClass:'', time:'Active' },
      { type:'green',   icon:'traffic',        title:'SIGNAL PREEMPTION',        body:'Cuttack Rd. Junction — Pre-set GREEN CORRIDOR.',                   badge:'SYNCED',        badgeClass:'', time:'Active' },
      { type:'blue',    icon:'sync_alt',       title:'CORRIDOR SYNC',            body:'Vani Vihar junction — Signal handshake in progress.',              badge:'PREPARING',     badgeClass:'', time:'ETA 40s' },
      { type:'warning', icon:'warning',        title:'PEAK HOUR ALERT',          body:'Heavy traffic volume detected on Cuttack Road corridor.',           badge:'MONITORING',    badgeClass:'orange', time:'Active' },
    ],
    alertCount: 3,
    metrics: {
      gl:   { val: '83%',     type: 'green' },
      acc:  { val: '91.0%',   type: 'blue' },
      ts:   { val: '3m 40s',  type: 'orange' },
      eff:  { val: '35%',     type: 'green' },
    },
    footer: { text: 'Ambulance A102 — Deploying — 5.1 km remaining', dotType: 'green' },
    controls: { start:false, pause:true, reset:true, roadblock:true, override:false },
    autoAdvanceTo: 'A102_PEAK_HOUR', autoAdvanceDelay: 18000,
    etaCountdown: 690,
  },

  /* ── 6. A102 — PEAK HOUR CONGESTION ─────────────────────── */
  A102_PEAK_HOUR: {
    id: 'A102_PEAK_HOUR',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A102', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: '14:00', etaType: 'error', etaSeconds: 840,
      distance: '4.2', speed: '32',
      route: 'Cuttack Rd. → AIIMS (via Vani Vihar)',
      corridorText: 'CONGESTION DELAY — RECALCULATING', corridorType: 'error',
      corridorIcon: 'traffic',
    },
    map: {
      showRoute: true, routeKey: 'A102',
      ambProgress: 0.28,
      signals: [
        { pos:{ left:'25%', top:'60%' }, status:'green',     label:'LIVE GREEN', name:'Cuttack Rd. Jn.' },
        { pos:{ left:'45%', top:'48%' }, status:'preparing', label:'PREPARING',  name:'Vani Vihar' },
        { pos:{ left:'62%', top:'38%' }, status:'waiting',   label:'WAITING',    name:'Master Canteen' },
      ],
      showHazards: true, showTraffic: true,
      criticalJunction: null, overrideTag: null,
      destStatus: 'READY', destType: 'active',
    },
    alerts: [
      { type:'error',   icon:'traffic',        title:'🚧 PEAK HOUR CONGESTION',   body:'Vani Vihar Overpass — Severe gridlock. Speed dropped to 32 km/h. Rerouting initiated.', badge:'CRITICAL DELAY',  badgeClass:'', time:'Active' },
      { type:'warning', icon:'route',          title:'ALTERNATE ROUTE ANALYSIS', body:'AI evaluating Vani Vihar Bypass. ETA recalculation in progress.',                       badge:'PROCESSING',      badgeClass:'orange', time:'ETA -30s' },
      { type:'blue',    icon:'local_hospital', title:'UNIT A102 DISPATCHED',     body:'Emergency vehicle A102 en route.',                                                       badge:'DEPLOYED',        badgeClass:'', time:'Active' },
      { type:'green',   icon:'traffic',        title:'SIGNAL PREEMPTION',        body:'Cuttack Rd. Junction — GREEN CORRIDOR maintained.',                                      badge:'SYNCED',          badgeClass:'', time:'Active' },
    ],
    alertCount: 4,
    metrics: {
      gl:   { val: '67%',     type: 'orange' },
      acc:  { val: '89.1%',   type: 'blue' },
      ts:   { val: '1m 20s',  type: 'orange' },
      eff:  { val: '21%',     type: 'orange' },
    },
    footer: { text: 'A102 — Peak Hour Congestion — Rerouting in progress', dotType: 'error' },
    controls: { start:false, pause:true, reset:true, roadblock:false, override:false },
    autoAdvanceTo: 'A102_REROUTE', autoAdvanceDelay: 10000,
    etaCountdown: 840,
  },

  /* ── 7. A102 — REROUTE OPTIMIZED ────────────────────────── */
  A102_REROUTE: {
    id: 'A102_REROUTE',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A102', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: '09:50', etaType: 'green', etaSeconds: 590,
      distance: '3.8', speed: '55',
      route: 'Cuttack Rd. → AIIMS (via Bypass – Rerouted)',
      corridorText: 'REROUTE ACTIVE — BYPASS CLEAR', corridorType: 'green',
      corridorIcon: 'route',
    },
    map: {
      showRoute: true, routeKey: 'A102',
      ambProgress: 0.34,
      signals: [
        { pos:{ left:'25%', top:'60%' }, status:'green',     label:'LIVE GREEN', name:'Cuttack Rd. Jn.' },
        { pos:{ left:'42%', top:'44%' }, status:'green',     label:'LIVE GREEN', name:'Bypass Jn.' },
        { pos:{ left:'62%', top:'38%' }, status:'preparing', label:'PREPARING',  name:'Master Canteen' },
      ],
      showHazards: true, showTraffic: true,
      criticalJunction: null, overrideTag: null,
      destStatus: 'READY', destType: 'active',
    },
    alerts: [
      { type:'green',   icon:'route',          title:'🔄 REROUTE COMPLETE — BYPASS ACTIVE', body:'AI identified clear Vani Vihar Bypass. ETA improved by 4m 10s.',            badge:'OPTIMAL PATH',    badgeClass:'', time:'Active' },
      { type:'error',   icon:'traffic',        title:'🚧 PEAK HOUR CONGESTION',             body:'Vani Vihar Overpass — Original route congested. Bypassed.',                 badge:'BYPASSED',        badgeClass:'', time:'Resolved' },
      { type:'green',   icon:'traffic',        title:'SIGNAL PREEMPTION',                   body:'Bypass Junction — GREEN CORRIDOR established.',                             badge:'SYNCED',          badgeClass:'', time:'Active' },
      { type:'blue',    icon:'local_hospital', title:'HOSPITAL NOTIFIED',                   body:'AIIMS Bhubaneswar — Updated ETA: 09:50. Trauma Bay 2 ready.',               badge:null,              badgeClass:'', time:'ETA: 09:50' },
      { type:'warning', icon:'warning',        title:'PROXIMITY WARNING',                   body:'Auto-rickshaw OD-09-Y-1234 — Move Left. Ambulance approaching.',            badge:'ACTION REQUIRED', badgeClass:'red', time:'ETA 45s' },
    ],
    alertCount: 4,
    metrics: {
      gl:   { val: '100%',    type: 'green' },
      acc:  { val: '92.5%',   type: 'blue' },
      ts:   { val: '4m 10s',  type: 'orange' },
      eff:  { val: '38%',     type: 'green' },
    },
    footer: { text: 'A102 — Reroute Active — Bypass Clear — 3.8 km remaining', dotType: 'green' },
    controls: { start:false, pause:true, reset:true, roadblock:true, override:false },
    autoAdvanceTo: 'A102_ARRIVED', autoAdvanceDelay: 15000,
    etaCountdown: 590,
  },

  /* ── 8. A102 — ARRIVED ───────────────────────────────────── */
  A102_ARRIVED: {
    id: 'A102_ARRIVED',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A102', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: 'ARRIVED', etaType: 'green', etaSeconds: 0,
      distance: '0.0', speed: '0',
      route: 'Cuttack Rd. → AIIMS (via Bypass – Rerouted)',
      corridorText: 'HOSPITAL SYNC ACTIVE', corridorType: 'green',
      corridorIcon: 'check_circle',
    },
    map: {
      showRoute: true, routeKey: 'A102',
      ambProgress: 1.0,
      signals: [
        { pos:{ left:'25%', top:'60%' }, status:'green', label:'LIVE GREEN', name:'Cuttack Rd. Jn.' },
        { pos:{ left:'42%', top:'44%' }, status:'green', label:'LIVE GREEN', name:'Bypass Jn.' },
        { pos:{ left:'62%', top:'38%' }, status:'green', label:'LIVE GREEN', name:'Master Canteen' },
      ],
      showHazards: false, showTraffic: false,
      criticalJunction: null, overrideTag: null,
      destStatus: 'ACTIVE', destType: 'active',
    },
    alerts: [
      { type:'green', icon:'check_circle',    title:'✅ UNIT A102 ARRIVED — AIIMS',     body:'Mission successful via bypass route.',                    badge:null, badgeClass:'', time:null },
      { type:'green', icon:'medical_services',title:'TRAUMA BAY 2 — PREPPED & READY',  body:'Medical team on standby. Patient transfer underway.',     badge:null, badgeClass:'', time:null },
      { type:'green', icon:'door_open',       title:'EMERGENCY GATE 4 — OPEN',          body:'Direct access corridor secured.',                         badge:'COMPLETED', badgeClass:'', time:null },
      { type:'green', icon:'route',           title:'REROUTE COMPLETE',                 body:'Bypass route used. Total time saved: 4m 10s.',            badge:'COMPLETED', badgeClass:'', time:'Archived' },
    ],
    alertCount: 3,
    metrics: {
      gl:   { val: '100%',    type: 'green' },
      acc:  { val: '92.5%',   type: 'blue' },
      ts:   { val: '4m 10s',  type: 'orange' },
      eff:  { val: '38%',     type: 'green' },
    },
    footer: { text: 'Unit A102 — Arrived at AIIMS Bhubaneswar | Mission Successful', dotType: 'green' },
    controls: { start:false, pause:false, reset:true, roadblock:false, override:false },
    autoAdvanceTo: null, autoAdvanceDelay: null,
    etaCountdown: 0,
  },

  /* ── A102 — SIGNAL FAILURE (from roadblock) ──────────────── */
  A102_SIGNAL_FAILURE: {
    id: 'A102_SIGNAL_FAILURE',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A102', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: '12:30', etaType: 'error', etaSeconds: 750,
      distance: '3.5', speed: '30',
      route: 'Cuttack Rd. → AIIMS (via Bypass – Rerouted)',
      corridorText: 'WARNING — SIGNAL LOSS', corridorType: 'error',
      corridorIcon: 'signal_disconnected',
    },
    map: {
      showRoute: true, routeKey: 'A102',
      ambProgress: 0.40,
      signals: [
        { pos:{ left:'25%', top:'60%' }, status:'green',   label:'LIVE GREEN',       name:'Cuttack Rd. Jn.' },
        { pos:{ left:'42%', top:'44%' }, status:'failure', label:'CRITICAL FAILURE', name:'Bypass Jn.' },
        { pos:{ left:'62%', top:'38%' }, status:'waiting', label:'WAITING',          name:'Master Canteen' },
      ],
      showHazards: true, showTraffic: true,
      criticalJunction: { left:'42%', top:'44%' },
      overrideTag: null,
      destStatus: 'READY', destType: 'active',
    },
    alerts: [
      { type:'error',   icon:'report',       title:'⚠️ SIGNAL FAILURE DETECTED',     body:'Bypass Junction — Signal sync lost. Manual Override required immediately.',  badge:'ACTION REQUIRED',   badgeClass:'', time:'Immediate' },
      { type:'green',   icon:'route',        title:'REROUTE COMPLETE — BYPASS ACTIVE',body:'Vani Vihar Bypass selected. ETA improved by 4m 10s.',                        badge:'OPTIMAL PATH',      badgeClass:'', time:'Active' },
      { type:'warning', icon:'warning',      title:'PROXIMITY WARNING',               body:'Auto-rickshaw OD-09-Y-1234 — Move Left.',                                    badge:'ACTION REQUIRED',   badgeClass:'red', time:'ETA 45s' },
      { type:'blue',    icon:'local_hospital',title:'HOSPITAL NOTIFIED',              body:'AIIMS Bhubaneswar — Staff alerted. Trauma Bay 2 ready.',                      badge:null,                badgeClass:'', time:'ETA: 12:30' },
    ],
    alertCount: 4,
    metrics: {
      gl:   { val: '100%',    type: 'green' },
      acc:  { val: '92.5%',   type: 'blue' },
      ts:   { val: '3m 40s',  type: 'orange' },
      eff:  { val: '35%',     type: 'green' },
    },
    footer: { text: 'Signal Sync Failure — Manual Override Needed — 3.5 km remaining', dotType: 'error' },
    controls: { start:false, pause:true, reset:true, roadblock:false, override:true },
    autoAdvanceTo: 'A102_OVERRIDE_SUCCESS', autoAdvanceDelay: 12000,
    etaCountdown: 750,
  },

  /* ── A102 — OVERRIDE SUCCESS ─────────────────────────────── */
  A102_OVERRIDE_SUCCESS: {
    id: 'A102_OVERRIDE_SUCCESS',
    headerStatus: { label: 'SYSTEM ACTIVE', type: 'active' },
    unit: {
      id: 'A102', badge: 'CRITICAL', badgeType: 'critical',
      etaDisplay: '09:10', etaType: 'green', etaSeconds: 550,
      distance: '3.0', speed: '56',
      route: 'Cuttack Rd. → AIIMS (via Bypass – Rerouted)',
      corridorText: 'CORRIDOR ACTIVE — SIGNAL OVERRIDE', corridorType: 'green',
      corridorIcon: 'check_circle',
    },
    map: {
      showRoute: true, routeKey: 'A102',
      ambProgress: 0.45,
      signals: [
        { pos:{ left:'25%', top:'60%' }, status:'green',      label:'LIVE GREEN',                      name:'Cuttack Rd. Jn.' },
        { pos:{ left:'42%', top:'44%' }, status:'overridden', label:'SIGNAL OVERRIDDEN — SYNC RESTORED', name:'Bypass Jn.' },
        { pos:{ left:'62%', top:'38%' }, status:'preparing',  label:'PREPARING',                       name:'Master Canteen' },
      ],
      showHazards: true, showTraffic: true,
      criticalJunction: { left:'42%', top:'44%' },
      overrideTag: { left:'42%', top:'44%' },
      destStatus: 'READY', destType: 'active',
    },
    alerts: [
      { type:'green', icon:'check_circle',  title:'✅ MANUAL OVERRIDE SUCCESSFUL', body:'Bypass Junction synced to Green Corridor. Override applied.', badge:null, badgeClass:'', time:null },
      { type:'error', icon:'report',        title:'SIGNAL FAILURE',                body:'Bypass Junction — Signal sync lost. Override resolved.',       badge:'RESOLVED', badgeClass:'', time:'Resolved' },
      { type:'green', icon:'route',         title:'REROUTE COMPLETE',              body:'Vani Vihar Bypass active. Continuing to AIIMS.',               badge:'OPTIMAL PATH', badgeClass:'', time:'Active' },
      { type:'blue',  icon:'local_hospital',title:'HOSPITAL NOTIFIED',             body:'AIIMS Bhubaneswar — Updated ETA: 09:10.',                      badge:null, badgeClass:'', time:'ETA: 09:10' },
    ],
    alertCount: 3,
    metrics: {
      gl:   { val: '100%',    type: 'green' },
      acc:  { val: '92.5%',   type: 'blue' },
      ts:   { val: '4m 10s',  type: 'orange' },
      eff:  { val: '38%',     type: 'green' },
    },
    footer: { text: 'Override Active — A102 Corridor Restored — 3.0 km remaining', dotType: 'green' },
    controls: { start:false, pause:true, reset:true, roadblock:false, override:false },
    autoAdvanceTo: 'A102_ARRIVED', autoAdvanceDelay: 12000,
    etaCountdown: 550,
  },
};
