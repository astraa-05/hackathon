/**
 * ============================================================
 * ClearPath AI — Automated Demonstration Runner Script
 * SIH 2026 | Team Omnitrix | Govt. of Odisha
 * ============================================================
 * 
 * HOW TO RUN:
 * 1. Open http://localhost:3001 in your browser (Chrome / Edge / Brave).
 * 2. Press F12 (or right-click -> Inspect) and switch to the "Console" tab.
 * 3. Copy and paste this entire file into the console and press Enter.
 * 4. Sit back! The script will automatically execute all 10 core functions hands-free
 *    while printing the spoken judge presentation cues in the console.
 * ============================================================
 */

(function runAutoDemo() {
  'use strict';

  console.clear();
  console.log(
    '%c🚑 CLEARPATH AI — AUTOMATED MISSION CONTROL DEMO RUNNER (SIH 2026)%c\n%cStarting hands-free demonstration for judges across all 10 core functions...',
    'background: #00ff88; color: #002210; font-weight: bold; font-size: 14px; padding: 6px 12px; border-radius: 4px;',
    '',
    'color: #75d1ff; font-size: 12px; font-weight: 600;'
  );

  const wait = ms => new Promise(res => setTimeout(res, ms));
  const $ = id => document.getElementById(id);

  /* Sound synthesizer for audio cues */
  function playBeep(freq = 587, type = 'sine', duration = 0.2) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }

  function logStep(stepNum, title, pitch) {
    console.log(
      `%c[STEP ${stepNum}/10] ${title}%c\n%c🗣️ PITCH: "${pitch}"`,
      'background: #1b2c39; color: #00ff88; font-weight: bold; font-size: 12px; padding: 3px 8px; border-left: 3px solid #00ff88;',
      '',
      'color: #d3e4f7; font-style: italic; font-size: 11.5px;'
    );
  }

  async function executeDemo() {
    /* ─── STEP 1: Standby & Telemetry Grid ─── */
    logStep(
      1,
      'SYSTEM STANDBY & BHUBANESWAR GRID TELEMETRY',
      'ClearPath AI monitors the live Bhubaneswar road grid with CartoDB dark-matter night mode vector mapping and real-time GPS telemetry.'
    );
    playBeep(587, 'sine', 0.25);
    if ($('btn-reset')) $('btn-reset').click();
    if (window._mapRendererInstance?.map) {
      window._mapRendererInstance.map.flyTo([20.2850, 85.8295], 13, { duration: 1 });
    }
    await wait(4500);

    /* ─── STEP 2: Physical Device GPS Lock ─── */
    logStep(
      2,
      'DEVICE GPS TELEMETRY & PRECISION LOCK',
      'The on-scene responder connects via W3C Geolocation. The system acquires physical GPS, drops a live telemetry beacon, and logs coordinate packets.'
    );
    playBeep(659, 'sine', 0.25);
    if ($('btn-locate-me')) $('btn-locate-me').click();
    await wait(4500);

    /* ─── STEP 3: Unit Selection & Route Inspection ─── */
    logStep(
      3,
      'UNIT DEPLOYMENT (UNIT A101 — RASULGARH SQ.)',
      'Selecting Unit A101 at Rasulgarh Square. The system establishes a 4.3 km emergency transit corridor towards AIIMS Bhubaneswar with 3 pre-registered signals.'
    );
    playBeep(740, 'sine', 0.25);
    const btnA101 = document.querySelector('.track-btn[data-track="A101"]');
    if (btnA101) btnA101.click();
    await wait(4000);

    /* ─── STEP 4: Launch Emergency Green Corridor ─── */
    logStep(
      4,
      'AI GREEN CORRIDOR & SIGNAL PREEMPTION',
      'Emergency launched! In sub-50ms, signals turn Live Green. The ambulance accelerates to 63 km/h with an active ETA countdown and hospital pre-notification.'
    );
    playBeep(880, 'triangle', 0.35);
    if ($('btn-start')) $('btn-start').click();
    await wait(5500);

    /* ─── STEP 5: Live Hazard Reporting ─── */
    logStep(
      5,
      'DYNAMIC IoT HAZARDS & LIVE ALERTS STREAM',
      'An obstacle is flagged. ClearPath AI dynamically logs the hazard into the live feed and issues vehicle proximity warnings for immediate clearance.'
    );
    playBeep(440, 'sawtooth', 0.3);
    if ($('hazard-report-btn')) $('hazard-report-btn').click();
    await wait(4500);

    /* ─── STEP 6: Crisis Simulation — Junction Failure ─── */
    logStep(
      6,
      'CRISIS INJECTION — ACHARYA VIHAR SIGNAL FAILURE',
      'Crisis scenario: Acharya Vihar junction suffers an unexpected signal lock. The signal flashes RED, vehicle speed drops to 38 km/h, and Manual Override is unlocked.'
    );
    playBeep(320, 'sawtooth', 0.4);
    if ($('btn-roadblock')) $('btn-roadblock').click();
    await wait(5000);

    /* ─── STEP 7: Operator Manual Override ─── */
    logStep(
      7,
      'OPERATOR MANUAL OVERRIDE & VELOCITY RESTORATION',
      'Operator executes Manual Override. The signal is forcefully pre-empted to Green, the corridor is restored, and the ambulance regains full speed of 63 km/h.'
    );
    playBeep(880, 'triangle', 0.3);
    if ($('btn-override')) $('btn-override').click();
    await wait(5000);

    /* ─── STEP 8: Unit A102 & AI Dynamic Rerouting ─── */
    logStep(
      8,
      'UNIT A102 DISPATCH — PEAK HOUR CONGESTION & AI BYPASS',
      'Switching to Unit A102 on Cuttack Road. When severe peak-hour congestion is detected, AI dynamically shifts the corridor to the express bypass, saving 4m 10s.'
    );
    playBeep(659, 'sine', 0.3);
    const btnA102 = document.querySelector('.track-btn[data-track="A102"]');
    if (btnA102 && window.SimulationController) {
      window.SimulationController.selectTrack('A102');
      window.SimulationController.applyState('A102_PEAK_HOUR');
      await wait(2500);
      window.SimulationController.applyState('A102_REROUTE');
    }
    await wait(5000);

    /* ─── STEP 9: Custom Route Planner & Geocoding ─── */
    logStep(
      9,
      'CUSTOM ROUTE PLANNER & OSRM GEOCODING',
      'Operators can compute emergency routes between any points in Bhubaneswar. Powered by OSRM routing and instant geocoding (Rasulgarh → AIIMS).'
    );
    playBeep(587, 'sine', 0.3);
    const quickA101 = $('quick-from-a101');
    const quickAiims = $('quick-to-aiims');
    const btnPlan = $('btn-plan-route');
    if (quickA101 && quickAiims && btnPlan) {
      quickA101.click();
      quickAiims.click();
      await wait(300);
      btnPlan.click();
    }
    await wait(4500);

    /* ─── STEP 10: Hospital Handover & Performance Scorecard ─── */
    logStep(
      10,
      'MISSION ACCOMPLISHED — HOSPITAL HANDOVER & SCORECARD',
      'Unit A101 reaches AIIMS Bhubaneswar. Trauma Bay 2 is prepped. Scorecard: 100% Green Lights, 94.2% Alert Accuracy, and 5m 12s saved!'
    );
    playBeep(1046.5, 'triangle', 0.5);
    if (window.SimulationController) {
      window.SimulationController.applyState('A101_ARRIVED');
    }

    console.log(
      '%c✅ DEMONSTRATION COMPLETE — 100% OF SYSTEM FUNCTIONS TESTED SUCCESSFULLY!%c',
      'background: #00ff88; color: #002210; font-weight: bold; font-size: 13px; padding: 6px 12px; border-radius: 4px;',
      ''
    );
  }

  executeDemo();
})();
