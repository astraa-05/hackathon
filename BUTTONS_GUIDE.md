# 📘 ClearPath AI — Mission Control Buttons & Controls Manual
**SIH 2026 | Team Omnitrix | Govt. of Odisha**

---

## 📑 Table of Contents
1. [Emergency Simulation Controls (Demo Buttons)](#1-emergency-simulation-controls-demo-buttons)
2. [Unit Deployment & Track Selector](#2-unit-deployment--track-selector)
3. [Route Planner Controls](#3-route-planner-controls)
4. [Map Panel Controls & Overlays](#4-map-panel-controls--overlays)
5. [Top Header Buttons](#5-top-header-buttons)
6. [Complete Step-by-Step Operator Guide](#6-complete-step-by-step-operator-guide)

---

## 1. Emergency Simulation Controls (Demo Buttons)
*Located in the Left Panel under "Demo Controls".*

| Button | Icon / Label | Status in Standby | Exact Function & What Happens When Clicked |
|---|---|---|---|
| **Start Emergency** | `▶ Start Emergency` | **Enabled** (Green) | • Launches the active green corridor on the map.<br>• Turns traffic signals ahead to **Live Green** (`#00ff88`).<br>• Starts live ambulance animation along real street routes.<br>• Begins the real-time ETA countdown timer.<br>• Registers the session with the backend GPS stream. |
| **Pause / Resume** | `⏸ Pause` / `▶ Resume` | **Disabled** (Enabled when active) | • Temporarily freezes the mission timer, animation, and GPS stream.<br>• Clicking again resumes the emergency from the exact same point. |
| **Reset** | `🔄 Reset` | **Disabled** (Enabled when active) | • Cancels any running mission immediately.<br>• Returns system status to `SYSTEM STANDBY`.<br>• Clears route lines and returns the ambulance to its home station. |
| **Simulate Road Block** | `🛑 Simulate Road Block` | **Enabled** (Orange outline) | • Injects an unexpected traffic/signal failure at a major junction (e.g. *Acharya Vihar*).<br>• Turns the signal dot **RED** with a flashing `CRITICAL FAILURE` beacon.<br>• Decreases ambulance speed (e.g. to 38 km/h) and adds warning alerts.<br>• Unlocks the flashing **Manual Override** button. |
| **Manual Override** | `⚙️ Manual Override` | **Hidden** (Visible only on failure) | • Simulates traffic police / operator taking manual AI command.<br>• Clears the signal lock and forces the junction green.<br>• Recalculates route and restores full speed (63 km/h). |

---

## 2. Unit Deployment & Track Selector
*Located at the top of the Left Panel under "Deploy Unit".*

| Button | Route & Station | What Happens When Selected |
|---|---|---|
| **🚑 Unit A101** | **Rasulgarh Sq. → AIIMS** | • Focuses on Unit A101 at Rasulgarh Square.<br>• Distance: 4.3 km via New Capital Road / NH16.<br>• Controlled Signals: *Rasulgarh Sq., Acharya Vihar, Vani Vihar*. |
| **🚑 Unit A102** | **Cuttack Road → AIIMS** | • Focuses on Unit A102 at Cuttack Road.<br>• Distance: 5.1 km via Cuttack Road & Bypass.<br>• Controlled Signals: *Cuttack Rd. Jn., Bypass Jn., Master Canteen*. |

---

## 3. Route Planner Controls
*Located in the Left Panel under "Route Planner".*

| Button / Input | Description | How It Works |
|---|---|---|
| **From (Origin) Input** | Start point input | Type any location in Bhubaneswar to search (e.g., *Saheed Nagar, Patia, Master Canteen*). Autocomplete will appear. |
| **To (Destination) Input** | End point input | Type target hospital (e.g., *AIIMS Bhubaneswar, Capital Hospital, KIMS*). |
| **Quick-Fill: `Rasulgarh`** | 1-Click Origin | Instantly sets origin coordinates to Rasulgarh Square (`20.2996°N, 85.8486°E`). |
| **Quick-Fill: `Cuttack Rd`** | 1-Click Origin | Instantly sets origin coordinates to Cuttack Road (`20.3320°N, 85.8330°E`). |
| **Quick-Fill: `AIIMS Bbsr`** | 1-Click Destination | Instantly sets destination to AIIMS Bhubaneswar (`20.2480°N, 85.8100°E`). |
| **Plan Route Button** | `🛣️ Plan Route` | Calculates driving route using OSRM, draws the glowing green corridor, and positions the ambulance at start. |
| **Clear Button** | `✕ Clear` | Clears custom route and resets back to standard city corridor defaults. |

---

## 4. Map Panel Controls & Overlays
*Located on top of the Leaflet Map.*

| Control | Placement | Function |
|---|---|---|
| **Live Telemetry HUD** | **Top-Left Corner** | Shows real-time live GPS coordinates (`20.2996°N, 85.8486°E`) and vehicle heading bearing (`0° - 360°`). |
| **`🛰️ Locate Me` Button** | **Top-Right Corner** | Queries your device's physical GPS and places a pulsing cyan **"📍 YOUR LOCATION"** marker with an accuracy radius. |
| **`🧠 AI Signal Sync`** | **Top-Right Corner** | Live pulsing status indicator showing active traffic light mesh synchronization. |
| **`+` Zoom In** | **Top-Right (Below HUD)** | Zooms in to inspect specific intersections, road bottlenecks, and turns. |
| **`-` Zoom Out** | **Top-Right (Below HUD)** | Zooms out to view the full city-wide corridor from origin to hospital. |
| **Backend Status Badge** | **Bottom-Left** | Green dot = `Backend Online` (port 3001). Red dot = `Standalone Engine`. |
| **Map Legend** | **Bottom-Right** | Quick color key for corridor path, signal failures, hazards, and ambulance. |

---

## 5. Top Header Buttons
*Located in the navigation bar at the top of the screen.*

| Button | Icon | Function |
|---|---|---|
| **Theme Toggle** | `☀️ / 🌙` | Switches between **Night Mode** (CartoDB Dark Matter tiles, glowing neon green roads) and **Day Mode** (CartoDB Positron tiles). |
| **Report Hazard** | `⚠️ Report Hazard` | Simulates an operator reporting a road blockage or pothole. Injects an instant warning into the Live Alerts feed. |

---

## 6. Complete Step-by-Step Operator Guide

### Scenario A: Normal Emergency Run
1. Select unit: Click **`🚑 Unit A101`**.
2. Click **`▶ Start Emergency`**.
3. Watch the green corridor illuminate on the map as the ambulance travels smoothly toward AIIMS.
4. When the ambulance reaches AIIMS, the **`✅ Mission Successful`** banner appears.

### Scenario B: Road Block & Signal Failure Simulation
1. Click **`▶ Start Emergency`**.
2. Mid-way through the route, click **`🛑 Simulate Road Block`**.
3. Acharya Vihar turns **RED** (`CRITICAL FAILURE`), and an alert is issued.
4. Click the flashing red **`⚙️ Manual Override`** button.
5. The signal turns green, route sync is restored, and the ambulance speeds ahead.

### Scenario C: Custom Route Planning
1. Click **`Rasulgarh`** under *From*, then click **`AIIMS Bbsr`** under *To*.
2. Click **`🛣️ Plan Route`**.
3. Click **`▶ Start Emergency`** to run the custom corridor.
