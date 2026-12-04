# Enterprise Digital Agent — Predict, Simulate & Prevent Failures

Wells Fargo Code'IT'On Hackathon 2026 (UC06) — Interactive Enterprise Digital Twin frontend built with React, TypeScript, Vite, Tailwind CSS, React Flow, Recharts, and Framer Motion.

## Key Capabilities

- **100% Local & Offline-Ready**: Loads all 20 synthetic scenarios (`CASE-001`–`CASE-020`), system models (`components.json`, `dependencies.json`, `service_health.json`), 12 historical incidents, and 6 simulation rules directly from `public/data/`.
- **Human-in-the-Loop Decision Support**: Simulates failure propagation locally and never executes real infrastructure remediation. Operators can `ACCEPT`, `OVERRIDE`, or mark `NEEDS_FURTHER_REVIEW`.
- **14-Step Simulation Walkthrough**: Guided workflow with confirmation dialog, animated BFS failure propagation playback, Before/After topology toggle, blast-radius analytics, SPOF detection, ranked recovery plan, explainable rule-based recommendations, and historical precedent comparison.
- **What-If Comparison & Audit Trail**: Compare recovery strategies side-by-side and inspect persistent local simulation audit logs.

## Setup & Commands

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```
