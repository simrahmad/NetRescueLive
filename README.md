"# NetRescue

**Performance-aware adaptive routing under dynamic network conditions**

NetRescue is an interactive web presentation of a computer networks project from NUST SEECS. It explores how software-defined routing can react to link failures, latency, packet loss, and congestion using live network measurements.

**Live presentation:** https://simrahmad.github.io/NetRescueLive/

## Highlights

- 16 full-screen, 16:9 presentation slides
- Interactive 11-switch Abilene-style network topology
- Live Dijkstra routing demonstration
- Link-failure and route-recovery controls
- Hop-count and adaptive-routing modes
- Experimental results for latency, packet loss, recovery time, throughput, and fairness
- Keyboard and navigation controls
- Responsive layout and reduced-motion support

## Interactive Demo

Slide 13 includes a routing simulation on the 11-switch backbone:

- Select **Hop count** or **Adaptive**
- Cut link `s4-s5`
- Observe route behavior and lost pings
- Restore the link to reset the demo

## Project Context

The presentation covers the complete NetRescue study:

- Static routing and software-defined networking
- A closed control loop using Mininet, Open vSwitch, Ryu, and Flask
- Per-link latency, loss, and utilization measurements
- Additive link costs for Dijkstra shortest-path routing
- Hysteresis to prevent route flapping
- Incremental flow-rule updates
- Verification against NetworkX
- Controlled experiments across four router implementations

## Results in Brief

| Metric | Result |
| --- | --- |
| Pings lost on failure | 589 with hop-count routing, 11 with adaptive routing |
| Ping recovery | About 60 seconds with hop-count routing, 1 second with adaptive routing |
| Mean congestion latency | 336 ms static routing, 248 ms adaptive routing |
| Jain fairness index | 0.48 static routing, 0.91 adaptive routing |
| Dijkstra verification | 0 mismatches across 106,214 source/target pairs |

## Run Locally

The repository contains a prebuilt, browser-ready presentation. No package installation or build step is required.

From the repository directory, start a local HTTP server:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Controls

- **Arrow keys, Page Up/Page Down, or Space:** Move between slides
- **Home/End:** Go to the first/last slide
- **Slide navigation buttons:** Move forward or backward
- **Bottom navigation:** Jump directly to a slide

## Repository Structure

| File | Purpose |
| --- | --- |
| `index.html` | Prebuilt presentation entry point |
| `App.jsx` | React presentation deck and interactive routing demo |
| `styles.css` | Slide layout and visual styling |
| `images.js` | Bundled image assets |

## Authors

- Simrah Ahmad
- Zainab Fatima
- Bilquees
- Zainab Saghir
- Aima Naqvi

## Course

Computer Networks, NUST SEECS"
