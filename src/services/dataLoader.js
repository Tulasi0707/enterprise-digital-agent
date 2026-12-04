// Loads all synthetic enterprise scenarios, system models, historical incidents, and rules
// directly from public/data/ with no external APIs or backend required.

const SCENARIO_IDS = Array.from({ length: 20 }, (_, i) => {
  const num = String(i + 1).padStart(3, '0');
  return `CASE-${num}`;
});

const HISTORICAL_IDS = Array.from({ length: 12 }, (_, i) => {
  const num = String(i + 1).padStart(3, '0');
  return `HIST-${num}`;
});

const RULE_FILES = [
  'SIM-APP-001.json',
  'SIM-CR-001.json',
  'SIM-DB-001.json',
  'SIM-DEP-001.json',
  'SIM-GLOBAL-001.json',
  'SIM-VEN-001.json',
];

let cachedScenarios = null;
let cachedIncidents = null;
let cachedRules = null;
const cachedCaseBundles = new Map();

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  return JSON.parse(text.replace(/^\uFEFF/, ''));
}

export function getAllScenarioIds() {
  return [...SCENARIO_IDS];
}

export async function loadAllScenarios() {
  if (cachedScenarios) return cachedScenarios;
  const results = await Promise.all(
    SCENARIO_IDS.map((id) => fetchJson(`/data/02_current_scenarios/${id}.json`)),
  );
  cachedScenarios = results;
  return results;
}

export async function loadAllHistoricalIncidents() {
  if (cachedIncidents) return cachedIncidents;
  const results = await Promise.all(
    HISTORICAL_IDS.map((id) => fetchJson(`/data/04_historical_incidents/${id}.json`)),
  );
  cachedIncidents = results;
  return results;
}

export async function loadAllSimulationRules() {
  if (cachedRules) return cachedRules;
  const results = await Promise.all(
    RULE_FILES.map((file) => fetchJson(`/data/05_simulation_rules/${file}`)),
  );
  cachedRules = results;
  return results;
}

/**
 * Joins component metadata with baseline service health and calculates in/out edge counts.
 */
export function enrichComponents(components, dependencies, serviceHealth) {
  const healthMap = new Map(serviceHealth.map((h) => [h.component_id, h]));
  const inCount = new Map();
  const outCount = new Map();

  for (const dep of dependencies) {
    outCount.set(dep.from_component_id, (outCount.get(dep.from_component_id) ?? 0) + 1);
    inCount.set(dep.to_component_id, (inCount.get(dep.to_component_id) ?? 0) + 1);
  }

  return components.map((comp) => ({
    ...comp,
    health: healthMap.get(comp.component_id) ?? {
      component_id: comp.component_id,
      baseline_status: 'healthy',
      error_rate_pct: 0,
      p95_latency_ms: 0,
      last_incident_days_ago: 0,
    },
    inDegree: inCount.get(comp.component_id) ?? 0,
    outDegree: outCount.get(comp.component_id) ?? 0,
  }));
}

/**
 * Loads a single scenario (e.g. CASE-005) along with its own system model, matching rules,
 * and historical incident precedents.
 */
export async function loadCaseBundle(scenarioId) {
  if (cachedCaseBundles.has(scenarioId)) {
    return cachedCaseBundles.get(scenarioId);
  }

  const [scenarios, rules, incidents, rawComponents, dependencies, serviceHealth] =
    await Promise.all([
      loadAllScenarios(),
      loadAllSimulationRules(),
      loadAllHistoricalIncidents(),
      fetchJson(`/data/03_system_model/${scenarioId}/components.json`),
      fetchJson(`/data/03_system_model/${scenarioId}/dependencies.json`),
      fetchJson(`/data/03_system_model/${scenarioId}/service_health.json`),
    ]);

  const scenario = scenarios.find((s) => s.scenario_id === scenarioId);
  if (!scenario) {
    throw new Error(`Scenario ${scenarioId} not found in 02_current_scenarios.`);
  }

  const components = enrichComponents(rawComponents, dependencies, serviceHealth);
  const matchedRule = rules.find((r) => r.scenario_type === scenario.scenario_type) ?? null;
  const globalRule = rules.find((r) => r.scenario_type === 'global') ?? null;
  const relatedIncidents = incidents.filter((inc) => inc.scenario_type === scenario.scenario_type);

  const bundle = {
    scenario,
    components,
    dependencies,
    serviceHealth,
    matchedRule,
    globalRule,
    relatedIncidents,
  };

  cachedCaseBundles.set(scenarioId, bundle);
  return bundle;
}

export async function loadAllCaseBundles() {
  const scenarios = await loadAllScenarios();
  return Promise.all(scenarios.map((s) => loadCaseBundle(s.scenario_id)));
}

export function getRuleForScenarioType(rules, scenarioType) {
  return rules.find((r) => r.scenario_type === scenarioType) ?? null;
}
