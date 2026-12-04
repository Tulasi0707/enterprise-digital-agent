# Problem Statement: Enterprise Digital Agent - Predict, Simulate and Prevent Failures

## 1. Background

Large enterprises run interconnected applications, APIs, databases, cloud resources, infrastructure components, vendor services, and business functions. Existing dependency maps show static connections but usually fail to answer operational questions during outages:

- How will this failure propagate?
- Which business functions and customer channels will be impacted?
- Which recovery actions should happen first?

Teams need an AI-assisted digital twin that can simulate failures, explain blast radius, and recommend recovery priorities before incidents escalate.

## 2. What You Are Building

Build a web application with an AI-powered enterprise resilience agent.

The platform must:

1. Load synthetic enterprise topology and dependency data.
2. Let users choose a failure scenario (application outage, database issue, cloud disruption, vendor outage, deployment failure).
3. Simulate dependency propagation across systems and business functions.
4. Produce an explainable impact assessment and recovery sequence.
5. Keep a traceable audit record of assumptions and graph traversal steps.

## 3. The Enterprise Resilience Agent

For each simulation request, your agent must:

1. Read scenario metadata from `02_current_scenarios/`.
2. Read the system model from `03_system_model/<scenario_id>/`.
3. Apply relevant logic from `05_simulation_rules/`.
4. Traverse dependency paths and calculate direct and indirect impact.
5. Classify impact severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`) for impacted components and business functions.
6. Detect single points of failure and bottlenecks.
7. Recommend an ordered recovery plan with rationale.
8. Compare with related entries in `04_historical_incidents/` and state whether each precedent supports or contrasts with the current simulation.
9. Return an explainable response with blast radius, impact summary, recovery plan, and confidence.

The AI agent provides recommendations. Human operators make final operational decisions.

## 4. Required UI Experience

### Page 1: Scenario Dashboard

Show all scenarios from `02_current_scenarios/`.

Required columns:

- Scenario ID
- Scenario Type
- Triggered Component
- Business Domain
- Simulation Priority
- Status (`NOT_STARTED`, `IN_PROGRESS`, `SIMULATED`, `REVIEW_PENDING`)
- AI Impact Level
- Human Decision

Required actions:

- Simulate button per row.
- Open row to view simulation details.

### Page 2: Simulation Walkthrough

For one scenario, show:

- Scenario metadata and assumptions
- Triggered component and initial failure condition
- Topology path view (failure propagation path)
- Blast radius (components, teams, business functions)
- AI impact assessment summary
- Recovery priority plan with reasoning
- Historical incident context comparison
- Resilience gaps and single points of failure
- Human review controls (`ACCEPT`, `OVERRIDE`, `NEEDS_FURTHER_REVIEW`)

## 5. Inputs

| Input | Location | Description |
|---|---|---|
| Current scenarios | `02_current_scenarios/` | 20 simulation requests |
| System model | `03_system_model/CASE-xxx/` | Components, dependencies, service health, criticality |
| Historical incidents | `04_historical_incidents/` | 12 synthetic historical incidents for pattern comparison |
| Simulation rules | `05_simulation_rules/` | Failure propagation and recovery heuristics |

## 6. Deliverables

1. Source code of your AI agent and web app.
2. Running demo with scenario simulation and recovery recommendations.
3. Short architecture write-up (max 2 pages).
4. Test evidence for multiple scenario types.

## 7. Constraints

- Synthetic data only.
- No production customer data, credentials, or confidential rules.
- Explainable recommendations are mandatory.
- Keep the solution reproducible from this package.
