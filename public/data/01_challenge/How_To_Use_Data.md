# How To Use the Data

Part A explains the simulation workflow. Part B defines every field used in UC06 input files.

## Part A: Workflow

### A1. One simulation, end to end

1. Open `02_current_scenarios/CASE-xxx.json`.
2. Read `03_system_model/CASE-xxx/components.json` for component attributes and business criticality.
3. Read `03_system_model/CASE-xxx/dependencies.json` to build graph edges.
4. Read `03_system_model/CASE-xxx/service_health.json` for baseline state.
5. Read matching rule files in `05_simulation_rules/` based on `scenario_type` and `trigger_failure_mode`.
6. Traverse outward from the triggered component to compute direct and transitive impact.
7. Use historical incidents with matching `scenario_type` and related failure mode from `04_historical_incidents/` for context.
8. Generate blast radius, severity, resilience gaps, and ordered recovery actions.

### A2. Data model notes

- Each `CASE-xxx` folder is self-contained and intentionally synthetic.
- Dependencies are directional (`from_component_id -> to_component_id`).
- `dependency_type` can be `runtime_call`, `data_flow`, `infrastructure`, or `vendor_dependency`.
- Service health values represent pre-simulation baseline status.

## Part B: Field dictionary

### B1. Scenario file: `02_current_scenarios/CASE-xxx.json`

| Field | Meaning | How to use |
|---|---|---|
| `scenario_id` | Unique scenario ID. | Join key for all related files. |
| `scenario_type` | Failure class (`application_outage`, `database_failure`, `cloud_region_disruption`, `vendor_outage`, `deployment_failure`). | Select simulation rule family. |
| `business_domain` | Business area affected first. | Reporting and prioritization context. |
| `trigger_component_id` | Component where failure starts. | Graph traversal root node. |
| `trigger_failure_mode` | Starting condition (`down`, `degraded`, `latency_spike`, `timeout`, `data_stale`). | Rule matching input. |
| `simulation_priority` | Requested urgency (`P1`, `P2`, `P3`). | Dashboard sorting and SLA logic. |
| `initial_assumption` | Assumption provided by operator. | Include in audit trail. |
| `customer_impact_hint` | Initial expectation of impact. | Compare with simulated impact. |
| `target_recovery_sla_minutes` | Desired maximum recovery time. | Recovery plan validation. |

### B2. Components: `03_system_model/CASE-xxx/components.json`

| Field | Meaning |
|---|---|
| `component_id` | Stable component identifier. |
| `component_name` | Display name. |
| `component_type` | One of `application`, `api`, `database`, `cloud_resource`, `infrastructure`, `vendor_service`, `business_function`. |
| `owner_team` | Owning team. |
| `tier` | Technical tier (`edge`, `service`, `data`, `platform`). |
| `business_criticality` | `critical`, `high`, `medium`, `low`. |
| `rto_minutes` | Recovery time objective for that component. |
| `redundancy` | `none`, `active_passive`, `active_active`. |

### B3. Dependencies: `03_system_model/CASE-xxx/dependencies.json`

| Field | Meaning |
|---|---|
| `from_component_id` | Source component. |
| `to_component_id` | Downstream dependency. |
| `dependency_type` | Relationship type. |
| `strength` | `hard` or `soft`; hard failures usually propagate immediately. |
| `slo_sensitivity` | `high`, `medium`, `low` sensitivity to upstream issues. |

### B4. Service health: `03_system_model/CASE-xxx/service_health.json`

| Field | Meaning |
|---|---|
| `component_id` | Component status subject. |
| `baseline_status` | `healthy`, `degraded`, `down`. |
| `error_rate_pct` | Baseline error percentage. |
| `p95_latency_ms` | Baseline p95 latency. |
| `last_incident_days_ago` | Days since last synthetic incident. |

### B5. Historical incident: `04_historical_incidents/HIST-xxx.json`

| Field | Meaning |
|---|---|
| `historical_incident_id` | Historical record ID. |
| `scenario_type` | Incident type. |
| `trigger_pattern` | Trigger pattern observed. |
| `impacted_business_functions` | Functions affected in the incident. |
| `key_dependency_path` | Path that drove major impact. |
| `historical_impact_level` | Overall historical severity. |
| `recovery_outcome` | Recovery effectiveness summary. |
| `relevant_pattern` | Why this precedent may apply. |

### B6. Simulation rule: `05_simulation_rules/*.json`

| Field | Meaning |
|---|---|
| `rule_id` | Rule identifier. |
| `scenario_type` | Scenario category the rule applies to. |
| `propagation_logic` | Heuristic description of spread behavior. |
| `impact_modifiers` | Factors that amplify or reduce impact. |
| `recovery_heuristics` | Ordered guidance for recovery planning. |
| `known_limitations` | Situations where model confidence should drop. |
