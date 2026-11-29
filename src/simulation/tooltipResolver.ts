import { StructureType } from '../types';
import { STRUCTURE_CATALOG } from './structures';
import {
  isStructureUnlocked,
  isHullUnlocked,
  calculateResearchTokens,
  ResearchTokens,
} from './researchManager';
import {
  RESEARCH_CATALOG,
  TechNodeDefinition,
  HULL_UNLOCK_REQUIREMENTS,
  isNodeDisabledForFaction,
  isNodeBaselineForFaction,
  resolveEffectivePrereqs,
  getNode,
} from './researchCatalog';
import {
  SHIP_CONFIGS as CANONICAL_SHIP_CONFIGS,
  getEffectiveShipCost,
  checkFactionHullRestriction,
} from './shipyardController';
import { getFactionDoctrine } from './factions/factionRegistry';

export interface TooltipDiagnostic {
  status: 'READY' | 'UNBUILDABLE';
  color: string;
  reason: string;
}

export interface DiagnosticReport {
  isAvailable: boolean;
  statusTag: string;
  statusColor: string;
  failureReason: string | null;
  unlockRequirement: string | null;
  costM: number;
  costO: number;
  costNeridium?: number;
  buildTime?: number;
  deficitM: number;
  deficitO: number;
  deficitNeridium?: number;
  isProxyOrder?: boolean;
  proxyRoyaltyM?: number;
  proxyRoyaltyO?: number;
  specs?: {
    hull: number;
    shield: number;
    tubes: number;
    missilesMax?: number;
    pdBeams: number;
    speed: number;
    range: number;
  };
  gateType?: 'RESEARCH' | 'SLIPWAY' | 'MOORING' | 'RESOURCE' | 'READY';
  status: 'READY' | 'UNBUILDABLE';
  color: string;
  reason: string;
}

export interface ActionCatalogItem {
  id?: string;
  type?: string;
  role?: string;
  code?: string;
  name?: string;
  costM?: number;
  costO?: number;
  metallic?: number;
  organic?: number;
  techPrereqId?: string;
  techPrereqName?: string;
  requiredSlipwayTier?: number | string;
  requiredSlipwayTierName?: string;
  mooringType?: string;
  isMooredValid?: boolean;
  [key: string]: any;
}

export interface GameEntity {
  id?: string;
  name?: string;
  role?: string;
  structureType?: string;
  shipyardTier?: number | string;
  shipyardName?: string;
  supportedHulls?: string[];
  pos?: { x: number; y: number };
  gravityWellBody?: string | null;
  [key: string]: any;
}

export interface StructureEntity {
  id?: string;
  name?: string;
  role?: string;
  structureType?: string;
  supportedHulls?: string[];
  shipyardTier?: number | string;
  shipyardName?: string;
  factionId?: string;
  allowProxyBuild?: boolean;
  [key: string]: any;
}

export interface GameState {
  unlockedTechs?: Set<string>;
  playerFaction?: string;
  resources?: { metallic: number; organic: number; neridium?: number };
  getHQResources?: () => { metallic: number; organic: number; neridium?: number };
  getResearchState?: () => { completedNodes: Set<string> };
  isStructureUnlocked?: (type: StructureType) => boolean;
  isHullUnlocked?: (hullCodeOrRole: string) => boolean;
  [key: string]: any;
}

export interface ShipSpecConfig {
  role: string;
  code: string;
  name: string;
  classification: string;
  costM: number;
  costO: number;
  neridiumCost?: number;
  buildTicks: number;
  techPrereqId: string;
  techPrereqName: string;
  requiredShipyardTier: string;
  specs?: {
    hull: number;
    shield: number;
    tubes: number;
    missilesMax?: number;
    pdBeams: number;
    speed: number;
    range: number;
  };
}

function mapCanonicalToTooltipSpec(key: string): ShipSpecConfig {
  const c = CANONICAL_SHIP_CONFIGS[key] || CANONICAL_SHIP_CONFIGS.FRIGATE;
  const tierLabel =
    c.minShipyardTier === 'SY_HEAVY'
      ? 'Heavy'
      : c.minShipyardTier === 'SY_MEDIUM'
      ? 'Medium or Heavy'
      : c.minShipyardTier === 'SY_LIGHT'
      ? 'Light'
      : 'HQ Integrated or Light';
  const techNode = c.techPrereqId ? RESEARCH_CATALOG[c.techPrereqId] : undefined;
  return {
    role: c.role,
    code: c.code,
    name: c.name,
    classification: c.classification,
    costM: c.costM,
    costO: c.costO,
    neridiumCost: c.neridiumCost,
    buildTicks: c.buildTicks,
    techPrereqId: c.techPrereqId || '',
    techPrereqName: techNode?.name || (c.techPrereqId ? c.techPrereqId : 'Baseline Escort Clearance'),
    requiredShipyardTier: tierLabel,
    specs: { ...c.specs },
  };
}

/**
 * Master Ship Specifications lookup keyed by both full naval role and shorthand tactical code,
 * derived directly from canonical SHIP_CONFIGS so UI and simulation never drift.
 */
export const SHIP_CONFIGS: Record<string, ShipSpecConfig> = Object.keys(CANONICAL_SHIP_CONFIGS).reduce(
  (acc, key) => {
    acc[key] = mapCanonicalToTooltipSpec(key);
    return acc;
  },
  {} as Record<string, ShipSpecConfig>
);

function formatNeridiumVal(n: number): string {
  return n % 1 !== 0 ? n.toFixed(1) : Math.round(n).toLocaleString();
}

/**
 * Resolves current HQ stockpile quantities directly from primary simulation state.
 */
export function getHQStockpiles(state: GameState): { metallic: number; organic: number; neridium?: number; ore?: number } {
  if (!state) return { metallic: 0, organic: 0, neridium: 0, ore: 0 };
  if (typeof state.getHQResources === 'function') {
    return state.getHQResources();
  }
  if (state.resources) {
    return state.resources;
  }
  if ((state as any).hqStockpiles) {
    return (state as any).hqStockpiles;
  }
  return { metallic: 0, organic: 0, neridium: 0, ore: 0 };
}

/**
 * Returns supported hulls list for an active shipyard or command structure.
 */
export function getSupportedHullsForStructure(structure?: StructureEntity | null): string[] {
  if (!structure) {
    return ['FG', 'FRIGATE', 'DD', 'DESTROYER', 'L-WS', 'LIAAL_LIGHT', 'MINER', 'MN'];
  }
  if (Array.isArray(structure.supportedHulls) && structure.supportedHulls.length > 0) {
    return structure.supportedHulls;
  }

  const role = (structure.role || structure.structureType || '').toUpperCase();
  if (role === 'HQ' || role === 'STATION' || role === 'HEADQUARTERS') {
    if (structure.factionId === 'YESTIRI') {
      return ['DD', 'DESTROYER', 'MINER', 'MN'];
    }
    if (structure.factionId === 'LIAAL') {
      return ['L-WS', 'LIAAL_LIGHT', 'MINER', 'MN'];
    }
    return ['FG', 'FRIGATE', 'DD', 'DESTROYER', 'L-WS', 'LIAAL_LIGHT', 'MINER', 'MN'];
  }
  if (role === 'SY_LIGHT') {
    return [
      'FG', 'FRIGATE', 'DD', 'DESTROYER', 'CL', 'LIGHT_CRUISER',
      'CR', 'CRUISER', 'GARN_CRUISER', 'L-WS', 'LIAAL_LIGHT', 'MINER', 'MN',
    ];
  }
  if (role === 'SY_MEDIUM') {
    return [
      'FG', 'FRIGATE', 'DD', 'DESTROYER', 'CL', 'LIGHT_CRUISER',
      'CR', 'CRUISER', 'GARN_CRUISER', 'L-WS', 'LIAAL_LIGHT', 'MINER', 'MN',
      'CH', 'HEAVY_CRUISER', 'M-WS', 'LIAAL_MEDIUM', 'BC', 'BATTLECRUISER', 'CVE', 'ESCORT_CARRIER',
      'COL', 'COLLIER', 'TNK', 'TANKER', 'REP', 'REPAIR', 'REP_SHIP', 'SCP', 'SCRAP', 'SALVAGER',
    ];
  }
  if (role === 'SY_HEAVY') {
    return [
      'FG', 'FRIGATE', 'DD', 'DESTROYER', 'CL', 'LIGHT_CRUISER',
      'CR', 'CRUISER', 'GARN_CRUISER', 'L-WS', 'LIAAL_LIGHT', 'MINER', 'MN',
      'CH', 'HEAVY_CRUISER', 'M-WS', 'LIAAL_MEDIUM', 'BC', 'BATTLECRUISER', 'CVE', 'ESCORT_CARRIER',
      'COL', 'COLLIER', 'TNK', 'TANKER', 'REP', 'REPAIR', 'REP_SHIP', 'SCP', 'SCRAP', 'SALVAGER',
      'BB', 'BATTLESHIP', 'DN', 'DREADNOUGHT', 'H-WS', 'LIAAL_HEAVY',
      'CV', 'CARRIER', 'CVF', 'SUPER_CARRIER', 'CS', 'CITY_SHIP',
    ];
  }
  return ['FG', 'FRIGATE', 'DD', 'DESTROYER', 'L-WS', 'LIAAL_LIGHT', 'MINER', 'MN'];
}

/**
 * Retrieves tech prerequisite metadata for a warship hull
 */
export function getTechPrereqForHull(hullRoleOrCode: string, factionId?: string): {
  techId: string;
  name: string;
  branch: string;
  tier: number;
} | null {
  const norm = String(hullRoleOrCode || '').toUpperCase().replace(/\s+/g, '_');
  if (factionId === 'YESTIRI' && (norm === 'DESTROYER' || norm === 'DD')) {
    return null;
  }
  if (factionId === 'LIAAL' && (norm === 'LIAAL_LIGHT' || norm === 'L-WS' || norm === 'L_WS')) {
    return null;
  }
  const techId = HULL_UNLOCK_REQUIREMENTS[norm] || SHIP_CONFIGS[norm]?.techPrereqId;
  if (!techId) return null;
  const tech = RESEARCH_CATALOG[techId];
  if (tech) {
    return {
      techId,
      name: tech.name,
      branch: tech.branch,
      tier: tech.tier,
    };
  }
  const spec = SHIP_CONFIGS[norm];
  return {
    techId,
    name: spec?.techPrereqName ?? techId,
    branch: 'MILITARY',
    tier: 1,
  };
}

/**
 * Retrieves tech prerequisite metadata for a structure blueprint
 */
export function getTechPrereqForStructure(structType: StructureType): {
  techId: string;
  name: string;
  branch: string;
  tier: number;
} | null {
  if (structType === 'SY_MEDIUM') {
    const tech = RESEARCH_CATALOG['civ-t3'] || RESEARCH_CATALOG['mil-t4'];
    return {
      techId: 'civ-t3',
      name: tech?.name ?? 'Fleet Logistics Industrialization (Civic Tier 3 / Military Tier 4)',
      branch: 'CIVILIAN',
      tier: 3,
    };
  }
  if (structType === 'SY_HEAVY') {
    const tech = RESEARCH_CATALOG['mil-t7'];
    return {
      techId: 'mil-t7',
      name: tech?.name ?? 'Fleet Carrier Aerospace Gantry',
      branch: 'MILITARY',
      tier: 7,
    };
  }
  if (structType === 'ORBITAL_REFINERY') {
    const tech = RESEARCH_CATALOG['civ-t2'];
    return {
      techId: 'civ-t2',
      name: tech?.name ?? 'Automated Ore Refining & Hydrocarbon Cracking',
      branch: 'CIVILIAN',
      tier: 2,
    };
  }
  if (
    structType === 'MISSILE_BATTERY' ||
    structType === 'PD_PLATFORM' ||
    structType === 'GARN_MISSILE_POD'
  ) {
    const tech = RESEARCH_CATALOG['mil-t1-defgrid'];
    return {
      techId: 'mil-t1-defgrid',
      name: tech?.name ?? 'Defensive Station Grid',
      branch: 'MILITARY',
      tier: 1,
    };
  }
  if (structType === 'BASTION') {
    const tech = RESEARCH_CATALOG['exp-t6'];
    return {
      techId: 'exp-t6',
      name: tech?.name ?? 'Bastion Deep Fortress',
      branch: 'EXPANSION',
      tier: 6,
    };
  }
  return null;
}

/**
 * Prioritized Hierarchical Action Unlock Evaluation Pipeline
 * 1. Technology Prerequisite Gate (Highest Priority)
 * 2. Slipway / Facility Tonnage Incompatibility
 * 3. Gravity Well Mooring & Placement Constraints
 * 4. Material Resource Shortfall
 * 5. Operational Ready State
 */
export function resolveActionDiagnostics(
  item: ActionCatalogItem,
  activeEntity: GameEntity | null | undefined,
  state: GameState
): DiagnosticReport {
  const hqStock = getHQStockpiles(state);
  const costM = item.costM ?? item.metallic ?? 0;
  const costO = item.costO ?? item.organic ?? 0;
  const deficitM = Math.max(0, costM - hqStock.metallic);
  const deficitO = Math.max(0, costO - hqStock.organic);

  const unlockedSet: Set<string> =
    state?.unlockedTechs instanceof Set
      ? state.unlockedTechs
      : (state as any)?.getResearchState?.()?.completedNodes instanceof Set
      ? (state as any).getResearchState().completedNodes
      : new Set(Array.isArray(state?.unlockedTechs) ? state.unlockedTechs : []);

  // 1. Technology Prerequisite Gate
  const techId =
    item.techPrereqId ||
    (item.role ? HULL_UNLOCK_REQUIREMENTS[item.role.toUpperCase()] : undefined);

  if (techId && !unlockedSet.has(techId)) {
    const tech = RESEARCH_CATALOG[techId];
    const techName = tech?.name ?? item.techPrereqName ?? techId;
    const branchRaw = tech?.branch ?? 'MILITARY';
    const branch =
      branchRaw === 'CIVILIAN' ? 'Civic' : branchRaw === 'EXPANSION' ? 'Expansion' : 'Military';
    const tier = tech?.tier ?? 1;

    return {
      isAvailable: false,
      statusTag: '[RESEARCH LOCKED]',
      statusColor: '#ff3344',
      failureReason: `BLUEPRINT LOCKED: Requires technology ${techName}`,
      unlockRequirement: `Construct ${tier} ${branch} Research Labs and research ${techName} in Archives [R]`,
      costM,
      costO,
      deficitM,
      deficitO,
      gateType: 'RESEARCH',
      status: 'UNBUILDABLE',
      color: '#ff3344',
      reason: `BLUEPRINT LOCKED: Requires technology ${techName}`,
    };
  }

  // 2. Slipway / Facility Tonnage Incompatibility
  if (item.requiredSlipwayTier !== undefined && activeEntity) {
    const activeTier =
      typeof activeEntity.shipyardTier === 'number'
        ? activeEntity.shipyardTier
        : activeEntity.role === 'SY_HEAVY' || (activeEntity as any).structureType === 'SY_HEAVY'
        ? 3
        : activeEntity.role === 'SY_MEDIUM' || (activeEntity as any).structureType === 'SY_MEDIUM'
        ? 2
        : activeEntity.role === 'SY_LIGHT' || (activeEntity as any).structureType === 'SY_LIGHT'
        ? 1
        : 0;

    const reqTierNum =
      typeof item.requiredSlipwayTier === 'number'
        ? item.requiredSlipwayTier
        : item.requiredSlipwayTier === 'HEAVY'
        ? 3
        : item.requiredSlipwayTier === 'MEDIUM'
        ? 2
        : 1;

    if (activeTier < reqTierNum) {
      const tierName =
        item.requiredSlipwayTierName ||
        (reqTierNum === 3 ? 'Heavy' : reqTierNum === 2 ? 'Medium' : 'Light');
      const hullName = item.name || item.role || 'Hull Class';

      return {
        isAvailable: false,
        statusTag: '[INCOMPATIBLE SLIPWAY]',
        statusColor: '#ffaa00',
        failureReason: `SLIPWAY DEFICIT: ${hullName} requires a ${tierName} Shipyard`,
        unlockRequirement: `Deploy a ${tierName} Shipyard scaffold using the Builder or HQ Domestic Structures menu`,
        costM,
        costO,
        deficitM,
        deficitO,
        gateType: 'SLIPWAY',
        status: 'UNBUILDABLE',
        color: '#ffaa00',
        reason: `SLIPWAY DEFICIT: ${hullName} requires a ${tierName} Shipyard`,
      };
    }
  }

  // 3. Gravity Well Mooring & Placement Constraints
  if (item.isMooredValid === false) {
    return {
      isAvailable: false,
      statusTag: '[INVALID MOORING SITE]',
      statusColor: '#ffaa00',
      failureReason: 'INVALID GRAVITY MOORING: Scaffold is outside the celestial capture zone',
      unlockRequirement:
        'Reposition scaffold within the dashed circular gravity well boundary around a planet or asteroid node',
      costM,
      costO,
      deficitM,
      deficitO,
      gateType: 'MOORING',
      status: 'UNBUILDABLE',
      color: '#ffaa00',
      reason: 'INVALID GRAVITY MOORING: Scaffold is outside the celestial capture zone',
    };
  }

  // 4. Material Resource Shortfall
  if (deficitM > 0 || deficitO > 0) {
    return {
      isAvailable: false,
      statusTag: '[INSUFFICIENT RESERVES]',
      statusColor: '#ff6644',
      failureReason: 'STOCKPILE DEFICIT: Insufficient materials in HQ storage',
      unlockRequirement:
        'Mine raw ore with Autonomous Miners or expand HQ Refinery conversion tracks',
      costM,
      costO,
      deficitM,
      deficitO,
      gateType: 'RESOURCE',
      status: 'UNBUILDABLE',
      color: '#ff6644',
      reason: 'STOCKPILE DEFICIT: Insufficient materials in HQ storage',
    };
  }

  // 5. Operational Ready State
  return {
    isAvailable: true,
    statusTag: '[READY TO CONSTRUCT]',
    statusColor: '#00ff88',
    failureReason: null,
    unlockRequirement: null,
    costM,
    costO,
    deficitM: 0,
    deficitO: 0,
    gateType: 'READY',
    status: 'READY',
    color: '#00ff88',
    reason: `CLICK TO COMMIT: -${costM.toLocaleString()} Metallic / -${costO.toLocaleString()} Organic`,
  };
}

/**
 * Primary diagnostic resolver for shipyard production orders.
 * Computes exact faction-scaled costs, build times, magazine capacities, and Liaal 4-Rule Proxy royalties.
 */
export function resolveShipyardDiagnostics(
  shipClass: string,
  activeStructure: StructureEntity | null | undefined,
  state: GameState
): DiagnosticReport {
  const normKey = String(shipClass || '').toUpperCase().replace(/\s+/g, '_');
  const playerFaction = state?.playerFaction || (state as any)?.globalState?.playerFaction || 'NOVAN';
  const stationFaction = activeStructure?.factionId || playerFaction;
  const isProxyOrder = Boolean(playerFaction === 'LIAAL' && stationFaction && stationFaction !== 'LIAAL');
  const hullFaction = isProxyOrder ? stationFaction : playerFaction;

  const canonicalSpec =
    (hullFaction === 'GARN' && (normKey === 'CRUISER' || normKey === 'CR' || normKey === 'GARN_CRUISER'))
      ? CANONICAL_SHIP_CONFIGS.GARN_CRUISER
      : (CANONICAL_SHIP_CONFIGS[normKey] || CANONICAL_SHIP_CONFIGS[shipClass] || CANONICAL_SHIP_CONFIGS.FRIGATE);
  const spec = SHIP_CONFIGS[normKey] || SHIP_CONFIGS[shipClass] || mapCanonicalToTooltipSpec('FRIGATE');

  const unlockedSet: Set<string> =
    state?.unlockedTechs instanceof Set
      ? state.unlockedTechs
      : (state as any)?.getResearchState?.()?.completedNodes instanceof Set
      ? (state as any).getResearchState().completedNodes
      : new Set(Array.isArray(state?.unlockedTechs) ? state.unlockedTechs : []);

  const effCost = getEffectiveShipCost(canonicalSpec, hullFaction, unlockedSet);
  const proxyRoyaltyM = isProxyOrder ? Math.ceil(effCost.costM * 0.10) : 0;
  const proxyRoyaltyO = isProxyOrder ? Math.ceil(effCost.costO * 0.10) : 0;
  const costM = effCost.costM + proxyRoyaltyM;
  const costO = effCost.costO + proxyRoyaltyO;
  const costNer = effCost.neridiumCost;
  const buildTime = effCost.buildTicks;

  // Compute faction-modified preview specs so hover tooltip reflects actual spawned combat hull
  const fMods = getFactionDoctrine(hullFaction).modifiers;
  const isCivilian =
    canonicalSpec.code === 'MN' ||
    canonicalSpec.code === 'COL' ||
    canonicalSpec.code === 'TNK' ||
    canonicalSpec.code === 'REP' ||
    canonicalSpec.code === 'SCP';
  const isYestiriApex =
    hullFaction === 'YESTIRI' &&
    (canonicalSpec.code === 'BB' || canonicalSpec.code === 'DN' || canonicalSpec.code === 'CS');
  const apexMult = isYestiriApex ? 1.25 : 1.0;
  const speedMult = isCivilian ? (fMods.civilianSpeedMult ?? fMods.speedMult) : fMods.speedMult;

  const resolvedSpecs = {
    hull: Math.round(canonicalSpec.specs.hull * fMods.hullHpMult * apexMult),
    shield: Math.round(canonicalSpec.specs.shield * fMods.shieldCapMult * apexMult),
    tubes: canonicalSpec.specs.tubes,
    missilesMax: canonicalSpec.specs.missilesMax,
    pdBeams: canonicalSpec.specs.pdBeams,
    speed: Math.round(canonicalSpec.specs.speed * speedMult),
    range: canonicalSpec.specs.range,
  };

  const hqStock = getHQStockpiles(state);
  const curNer = hqStock.neridium ?? (state.resources as any)?.neridium ?? 0;
  const deficitM = Math.max(0, costM - hqStock.metallic);
  const deficitO = Math.max(0, costO - hqStock.organic);
  const deficitNer = Math.max(0, Math.round((costNer - curNer) * 10) / 10);

  // Rule 1 for Liaal Proxy Build: Allied Shipyard must have allowProxyBuild !== false
  if (isProxyOrder && activeStructure?.allowProxyBuild === false) {
    return {
      isAvailable: false,
      statusTag: '[ALLY PROXY DENIED]',
      statusColor: '#ff3344',
      failureReason: `PROXY COMMISSION BLOCKED: ${activeStructure.name || stationFaction} has disabled allied slipway leasing`,
      unlockRequirement: `Select an allied shipyard with [PROXY: ALLOW] enabled`,
      costM,
      costO,
      costNeridium: costNer,
      buildTime,
      deficitM,
      deficitO,
      deficitNeridium: deficitNer,
      isProxyOrder,
      proxyRoyaltyM,
      proxyRoyaltyO,
      specs: resolvedSpecs,
      gateType: 'SLIPWAY',
      status: 'UNBUILDABLE',
      color: '#ff3344',
      reason: `PROXY COMMISSION BLOCKED: Allied shipyard has disabled proxy construction`,
    };
  }

  // Faction hull restriction check
  const restrictionErr = checkFactionHullRestriction(canonicalSpec, hullFaction, isProxyOrder);
  if (restrictionErr) {
    return {
      isAvailable: false,
      statusTag: '[DOCTRINE RESTRICTED]',
      statusColor: '#ff3344',
      failureReason: restrictionErr,
      unlockRequirement:
        playerFaction === 'LIAAL'
          ? 'Select an Allied Shipyard on the tactical map to Proxy-Commission non-Liaal frontline hulls'
          : 'This hull class is exclusive to another sovereign naval doctrine',
      costM,
      costO,
      costNeridium: costNer,
      buildTime,
      deficitM,
      deficitO,
      deficitNeridium: deficitNer,
      isProxyOrder,
      proxyRoyaltyM,
      proxyRoyaltyO,
      specs: resolvedSpecs,
      gateType: 'RESEARCH',
      status: 'UNBUILDABLE',
      color: '#ff3344',
      reason: restrictionErr,
    };
  }

  // Determine required shipyard tier name
  const reqTierName =
    canonicalSpec.minShipyardTier === 'SY_HEAVY'
      ? 'Heavy'
      : canonicalSpec.minShipyardTier === 'SY_MEDIUM'
      ? 'Medium'
      : canonicalSpec.minShipyardTier === 'SY_LIGHT'
      ? 'Light'
      : 'HQ Integrated';

  const supported =
    activeStructure?.supportedHulls ?? getSupportedHullsForStructure(activeStructure);
  const isSupported =
    supported.includes(shipClass) ||
    supported.includes(canonicalSpec.code) ||
    supported.includes(canonicalSpec.role) ||
    supported.includes(normKey);

  const isDedicatedYard =
    activeStructure &&
    (activeStructure.role === 'SY_LIGHT' ||
      activeStructure.role === 'SY_MEDIUM' ||
      activeStructure.role === 'SY_HEAVY' ||
      (activeStructure as any).structureType === 'SY_LIGHT' ||
      (activeStructure as any).structureType === 'SY_MEDIUM' ||
      (activeStructure as any).structureType === 'SY_HEAVY');

  if (isDedicatedYard && !isSupported) {
    return {
      isAvailable: false,
      statusTag: '[INCOMPATIBLE SLIPWAY]',
      statusColor: '#ffaa00',
      failureReason: `SLIPWAY DEFICIT: ${canonicalSpec.name} requires a ${reqTierName} Shipyard`,
      unlockRequirement: `Deploy a ${reqTierName} Shipyard scaffold using the Builder or HQ Domestic Structures menu`,
      costM,
      costO,
      costNeridium: costNer,
      buildTime,
      deficitM,
      deficitO,
      deficitNeridium: deficitNer,
      isProxyOrder,
      proxyRoyaltyM,
      proxyRoyaltyO,
      specs: resolvedSpecs,
      gateType: 'SLIPWAY',
      status: 'UNBUILDABLE',
      color: '#ffaa00',
      reason: `SLIPWAY DEFICIT: ${canonicalSpec.name} requires a ${reqTierName} Shipyard`,
    };
  }

  // 1. Technology Prerequisite Gate
  const alliedFactions =
    typeof (state as any)?.getDiplomaticAllies === 'function'
      ? (state as any).getDiplomaticAllies()
      : undefined;
  const hullUnlocked = isProxyOrder
    ? isHullUnlocked(canonicalSpec.code, unlockedSet, hullFaction) ||
      canonicalSpec.code === 'FG' ||
      canonicalSpec.code === 'DD' ||
      canonicalSpec.code === 'CL' ||
      canonicalSpec.code === 'CR'
    : isHullUnlocked(canonicalSpec.code, unlockedSet, hullFaction, alliedFactions);

  const techMeta = getTechPrereqForHull(canonicalSpec.role || normKey, hullFaction);
  const techId = techMeta?.techId || canonicalSpec.techPrereqId;

  if (!hullUnlocked && techId && !unlockedSet.has(techId)) {
    const tech = RESEARCH_CATALOG[techId];
    const techName = tech?.name || techMeta?.name || spec.techPrereqName || techId;
    const branchRaw = tech?.branch || techMeta?.branch || 'MILITARY';
    const branch =
      branchRaw === 'CIVILIAN' ? 'Civic' : branchRaw === 'EXPANSION' ? 'Expansion' : 'Military';
    const tier = tech?.tier || techMeta?.tier || 1;

    return {
      isAvailable: false,
      statusTag: '[RESEARCH LOCKED]',
      statusColor: '#ff3344',
      failureReason: `BLUEPRINT LOCKED: Requires technology ${techName}`,
      unlockRequirement: `Construct ${tier} ${branch} Research Labs and research ${techName} in Archives [R]`,
      costM,
      costO,
      costNeridium: costNer,
      buildTime,
      deficitM,
      deficitO,
      deficitNeridium: deficitNer,
      isProxyOrder,
      proxyRoyaltyM,
      proxyRoyaltyO,
      specs: resolvedSpecs,
      gateType: 'RESEARCH',
      status: 'UNBUILDABLE',
      color: '#ff3344',
      reason: `BLUEPRINT LOCKED: Requires technology ${techName}`,
    };
  }

  // 2. Slipway / Facility Tonnage Incompatibility (general context)
  if (!isSupported) {
    return {
      isAvailable: false,
      statusTag: '[INCOMPATIBLE SLIPWAY]',
      statusColor: '#ffaa00',
      failureReason: `SLIPWAY DEFICIT: ${canonicalSpec.name} requires a ${reqTierName} Shipyard`,
      unlockRequirement: `Deploy a ${reqTierName} Shipyard scaffold using the Builder or HQ Domestic Structures menu`,
      costM,
      costO,
      costNeridium: costNer,
      buildTime,
      deficitM,
      deficitO,
      deficitNeridium: deficitNer,
      isProxyOrder,
      proxyRoyaltyM,
      proxyRoyaltyO,
      specs: resolvedSpecs,
      gateType: 'SLIPWAY',
      status: 'UNBUILDABLE',
      color: '#ffaa00',
      reason: `SLIPWAY DEFICIT: ${canonicalSpec.name} requires a ${reqTierName} Shipyard`,
    };
  }

  // 3. Material Resource Shortfall
  if (deficitM > 0 || deficitO > 0) {
    return {
      isAvailable: false,
      statusTag: '[INSUFFICIENT RESERVES]',
      statusColor: '#ff6644',
      failureReason: 'STOCKPILE DEFICIT: Insufficient materials in HQ storage',
      unlockRequirement:
        'Mine raw ore with Autonomous Miners or expand HQ Refinery conversion tracks',
      costM,
      costO,
      costNeridium: costNer,
      buildTime,
      deficitM,
      deficitO,
      deficitNeridium: deficitNer,
      isProxyOrder,
      proxyRoyaltyM,
      proxyRoyaltyO,
      specs: resolvedSpecs,
      gateType: 'RESOURCE',
      status: 'UNBUILDABLE',
      color: '#ff6644',
      reason: 'STOCKPILE DEFICIT: Insufficient materials in HQ storage',
    };
  }

  if (deficitNer > 0) {
    return {
      isAvailable: false,
      statusTag: '[INSUFFICIENT NERIDIUM]',
      statusColor: '#c084fc',
      failureReason: `NERIDIUM DEFICIT: Requires ${formatNeridiumVal(costNer)} Neridium (${formatNeridiumVal(curNer)} available)`,
      unlockRequirement:
        'Refine raw ore at HQ Refinery tracks to yield rare Neridium byproducts (1 per 5,000 ore)',
      costM,
      costO,
      costNeridium: costNer,
      buildTime,
      deficitM: 0,
      deficitO: 0,
      deficitNeridium: deficitNer,
      isProxyOrder,
      proxyRoyaltyM,
      proxyRoyaltyO,
      specs: resolvedSpecs,
      gateType: 'RESOURCE',
      status: 'UNBUILDABLE',
      color: '#c084fc',
      reason: `NERIDIUM DEFICIT: Requires ${formatNeridiumVal(costNer)} Neridium (${formatNeridiumVal(curNer)} available)`,
    };
  }

  // 4. Operational Ready State
  const royaltyNote = isProxyOrder
    ? ` (includes +10% Ally Royalty: +${proxyRoyaltyM}M/+${proxyRoyaltyO}O)`
    : '';
  return {
    isAvailable: true,
    statusTag: isProxyOrder ? '[READY — PROXY LEASE]' : '[READY TO CONSTRUCT]',
    statusColor: '#00ff88',
    failureReason: null,
    unlockRequirement: null,
    costM,
    costO,
    costNeridium: costNer,
    buildTime,
    deficitM: 0,
    deficitO: 0,
    deficitNeridium: 0,
    isProxyOrder,
    proxyRoyaltyM,
    proxyRoyaltyO,
    specs: resolvedSpecs,
    gateType: 'READY',
    status: 'READY',
    color: '#00ff88',
    reason: `CLICK TO COMMIT: -${costM.toLocaleString()} Metallic / -${costO.toLocaleString()} Organic${costNer > 0 ? ` / -${formatNeridiumVal(costNer)} Neridium` : ''}${royaltyNote}`,
  };
}

/**
 * Diagnostic structure blueprint descriptor extending DiagnosticReport
 */
export interface StructureTooltipDiagnostic extends DiagnosticReport {
  missingM: number;
  missingO: number;
  mooring: string;
  trait: string;
  name: string;
  code: string;
  isUnlocked: boolean;
  lockReason?: string;
}

/**
 * Maps shorthand codes to catalog types
 */
export const CODE_TO_STRUCTURE_TYPE: Record<string, StructureType> = {
  'SY-L': 'SY_LIGHT',
  'SY_LIGHT': 'SY_LIGHT',
  'SY-M': 'SY_MEDIUM',
  'SY_MEDIUM': 'SY_MEDIUM',
  'SY-H': 'SY_HEAVY',
  'SY_HEAVY': 'SY_HEAVY',
  'REF': 'ORBITAL_REFINERY',
  'ORBITAL_REFINERY': 'ORBITAL_REFINERY',
  'MRS': 'MILITARY_RESEARCH',
  'MILITARY_RESEARCH': 'MILITARY_RESEARCH',
  'CRO': 'CIVIC_RESEARCH',
  'CIVIC_RESEARCH': 'CIVIC_RESEARCH',
  'EXC': 'EXPANSION_CITADEL',
  'EXPANSION_CITADEL': 'EXPANSION_CITADEL',
  'POST-S': 'POST_SENSOR_SM',
  'POST_SENSOR_SM': 'POST_SENSOR_SM',
  'POST-M': 'POST_SENSOR_MD',
  'POST_SENSOR_MD': 'POST_SENSOR_MD',
  'POST-L': 'POST_SENSOR_LG',
  'POST_SENSOR_LG': 'POST_SENSOR_LG',
  'MSB': 'MISSILE_BATTERY',
  'MSL_BAT': 'MISSILE_BATTERY',
  'MISSILE_BATTERY': 'MISSILE_BATTERY',
  'PDP': 'PD_PLATFORM',
  'PD_PLAT': 'PD_PLATFORM',
  'PD_PLATFORM': 'PD_PLATFORM',
  'SDMP': 'GARN_MISSILE_POD',
  'GARN_MISSILE_POD': 'GARN_MISSILE_POD',
  'RPB': 'REPAIR_BAY',
  'REP_BAY': 'REPAIR_BAY',
  'REPAIR_BAY': 'REPAIR_BAY',
  'BAS': 'BASTION',
  'BASTION': 'BASTION',
};

/**
 * Resolves structure blueprint diagnostics directly from live game state and HQ stockpiles.
 * Evaluates:
 * 1. Technology Prerequisite Gate
 * 2. Gravity Well Mooring & Placement Constraints
 * 3. Material Resource Shortfall
 * 4. Operational Ready State
 */
export function resolveStructureDiagnostics(
  structureTypeOrCode: string,
  state: GameState,
  mooringContext?: { isMooredValid?: boolean; isOutsideCaptureZone?: boolean }
): StructureTooltipDiagnostic {
  const norm = structureTypeOrCode?.toUpperCase?.() || '';
  const structType: StructureType = CODE_TO_STRUCTURE_TYPE[norm] || (norm as StructureType);
  const def = STRUCTURE_CATALOG[structType] || STRUCTURE_CATALOG.SY_LIGHT;
  const hqStock = getHQStockpiles(state);

  const costM = def.costMetallic;
  const costO = def.costOrganic;
  const deficitM = Math.max(0, costM - hqStock.metallic);
  const deficitO = Math.max(0, costO - hqStock.organic);

  const unlockedSet: Set<string> =
    state?.unlockedTechs instanceof Set
      ? state.unlockedTechs
      : (state as any)?.getResearchState?.()?.completedNodes instanceof Set
      ? (state as any).getResearchState().completedNodes
      : new Set(Array.isArray(state?.unlockedTechs) ? state.unlockedTechs : []);

  let isUnlocked = true;
  if (typeof state?.isStructureUnlocked === 'function') {
    isUnlocked = state.isStructureUnlocked(structType);
  } else {
    isUnlocked = isStructureUnlocked(structType, unlockedSet);
  }

  const techMeta = getTechPrereqForStructure(structType);

  const mooring =
    def.mooring ||
    (norm === 'REF' || structType === 'ORBITAL_REFINERY'
      ? 'Requires placement inside an active planetary or asteroid gravity well.'
      : norm === 'MRS' || structType === 'MILITARY_RESEARCH'
      ? 'Requires placement inside an active planetary, lunar, or tight asteroid cluster gravity well.'
      : norm === 'POST-S' ||
        structType === 'POST_SENSOR_SM' ||
        structType === 'POST_SENSOR_MD' ||
        structType === 'POST_SENSOR_LG'
      ? 'Requires placement inside an active planetary, lunar, or asteroid gravity well.'
      : 'Requires placement inside an active gravity well.');

  // 1. Technology Prerequisite Gate (Highest Priority)
  if (!isUnlocked) {
    const techName = techMeta?.name ?? 'Advanced Facility Schematics';
    const branchRaw = techMeta?.branch ?? 'RESEARCH';
    const branch =
      branchRaw === 'CIVILIAN' ? 'Civic' : branchRaw === 'EXPANSION' ? 'Expansion' : 'Military';
    const tier = techMeta?.tier ?? 1;
    const failureReason = `BLUEPRINT LOCKED: Requires technology ${techName}`;
    const unlockRequirement = `Construct ${tier} ${branch} Research Labs and research ${techName} in Archives [R]`;

    return {
      isAvailable: false,
      statusTag: '[RESEARCH LOCKED]',
      statusColor: '#ff3344',
      failureReason,
      unlockRequirement,
      costM,
      costO,
      missingM: deficitM,
      missingO: deficitO,
      deficitM,
      deficitO,
      gateType: 'RESEARCH',
      status: 'UNBUILDABLE',
      color: '#ff3344',
      reason: failureReason,
      mooring,
      trait: def.trait,
      name: def.name,
      code: def.code,
      isUnlocked: false,
      lockReason: failureReason,
    };
  }

  // 2. Gravity Well Mooring & Placement Constraints
  if (mooringContext?.isMooredValid === false || mooringContext?.isOutsideCaptureZone === true) {
    const failureReason = 'INVALID GRAVITY MOORING: Scaffold is outside the celestial capture zone';
    const unlockRequirement =
      'Reposition scaffold within the dashed circular gravity well boundary around a planet or asteroid node';

    return {
      isAvailable: false,
      statusTag: '[INVALID MOORING SITE]',
      statusColor: '#ffaa00',
      failureReason,
      unlockRequirement,
      costM,
      costO,
      missingM: deficitM,
      missingO: deficitO,
      deficitM,
      deficitO,
      gateType: 'MOORING',
      status: 'UNBUILDABLE',
      color: '#ffaa00',
      reason: failureReason,
      mooring,
      trait: def.trait,
      name: def.name,
      code: def.code,
      isUnlocked: true,
    };
  }

  // 3. Material Resource Shortfall
  if (deficitM > 0 || deficitO > 0) {
    const failureReason = 'STOCKPILE DEFICIT: Insufficient materials in HQ storage';
    const unlockRequirement =
      'Mine raw ore with Autonomous Miners or expand HQ Refinery conversion tracks';

    return {
      isAvailable: false,
      statusTag: '[INSUFFICIENT RESERVES]',
      statusColor: '#ff6644',
      failureReason,
      unlockRequirement,
      costM,
      costO,
      missingM: deficitM,
      missingO: deficitO,
      deficitM,
      deficitO,
      gateType: 'RESOURCE',
      status: 'UNBUILDABLE',
      color: '#ff6644',
      reason: failureReason,
      mooring,
      trait: def.trait,
      name: def.name,
      code: def.code,
      isUnlocked: true,
    };
  }

  // 4. Operational Ready State
  return {
    isAvailable: true,
    statusTag: '[READY TO CONSTRUCT]',
    statusColor: '#00ff88',
    failureReason: null,
    unlockRequirement: null,
    costM,
    costO,
    missingM: 0,
    missingO: 0,
    deficitM: 0,
    deficitO: 0,
    gateType: 'READY',
    status: 'READY',
    color: '#00ff88',
    reason: `CLICK TO COMMIT: -${costM.toLocaleString()} Metallic / -${costO.toLocaleString()} Organic`,
    mooring,
    trait: def.trait,
    name: def.name,
    code: def.code,
    isUnlocked: true,
  };
}

export interface ResearchNodeDiagnosticReport extends DiagnosticReport {
  node: TechNodeDefinition;
  tokens: ResearchTokens;
  currentCapacity: number;
  requiredCapacity: number;
  isCompleted: boolean;
  isResearching: boolean;
  isPaused: boolean;
}

/**
 * Resolves comprehensive diagnostics for research nodes.
 * Enforces dual-token emission model:
 * - Specialized branches require branch tokens (tokens[branch] >= Tier N)
 * - HQ branch requires HQ tokens (tokens.headquarters >= Tier N * 3)
 * - Deficit reporting never suggests building 1 of each lab type.
 */
export function resolveResearchNodeDiagnostics(
  node: TechNodeDefinition,
  state: GameState | any
): ResearchNodeDiagnosticReport {
  const tokens: ResearchTokens = calculateResearchTokens(state);
  const hqStock = getHQStockpiles(state);
  const costM = node.costMetallic ?? node.costM ?? 0;
  const costO = node.costOrganic ?? node.costO ?? 0;
  const deficitM = Math.max(0, costM - (hqStock.metallic ?? 0));
  const deficitO = Math.max(0, costO - (hqStock.organic ?? 0));

  const branch = node.branch || 'MILITARY';
  const isHQ = branch === 'HEADQUARTERS';
  const tier = node.tier ?? 1;
  const requiredCapacity = isHQ ? tier * 3 : tier;

  let currentCapacity = 0;
  let branchStationName = '';
  if (branch === 'MILITARY') {
    currentCapacity = tokens.military;
    branchStationName = 'Military Research Station [MRS]';
  } else if (branch === 'CIVILIAN') {
    currentCapacity = tokens.civilian;
    branchStationName = 'Civic Research Outpost [CRO]';
  } else if (branch === 'EXPANSION') {
    currentCapacity = tokens.expansion;
    branchStationName = 'Expansion Citadel [EXC]';
  } else {
    currentCapacity = tokens.headquarters;
    branchStationName = 'HQ Research Tokens';
  }

  const playerFaction: string =
    state?.playerFaction ||
    state?.factionId ||
    state?.researchManager?.playerFaction ||
    'NOVAN';

  const completedNodes: Set<string> =
    state?.unlockedTechs instanceof Set
      ? state.unlockedTechs
      : state?.researchManager?.completedNodes instanceof Set
      ? state.researchManager.completedNodes
      : new Set(Array.isArray(state?.unlockedTechs) ? state.unlockedTechs : []);

  const isDisabledForFaction =
    Boolean(node.isDisabledForFaction) || isNodeDisabledForFaction(node.id, playerFaction);
  const isBaseline =
    Boolean(node.isBaselineForFaction) || isNodeBaselineForFaction(node.id, playerFaction);
  const isCompleted = completedNodes.has(node.id) || isBaseline;

  // 0. Disabled / Bypassed for Faction
  if (isDisabledForFaction) {
    const reasonText =
      node.disabledReason ||
      'DOCTRINE BYPASS: This hull class is not used by your faction; downstream research automatically bypasses this node.';
    return {
      node,
      tokens,
      currentCapacity,
      requiredCapacity,
      isCompleted: false,
      isResearching: false,
      isPaused: false,
      isAvailable: false,
      statusTag: '[DOCTRINE BYPASS]',
      statusColor: '#64748b',
      failureReason: reasonText,
      unlockRequirement: 'Downstream technologies automatically link past this bypassed node.',
      costM: 0,
      costO: 0,
      deficitM: 0,
      deficitO: 0,
      gateType: 'RESEARCH',
      status: 'UNBUILDABLE',
      color: '#64748b',
      reason: reasonText,
    };
  }

  // Check active research
  let isResearching = false;
  let isPaused = false;
  const rm = state?.researchManager;
  if (rm?.branches?.[branch]?.activeProject?.nodeId === node.id) {
    const p = rm.branches[branch].activeProject;
    isResearching = p.status === 'RESEARCHING';
    isPaused = p.status === 'PAUSED_LACKING_CAPACITY';
  }

  // 1. Completed (or Baseline Unlocked)
  if (isCompleted) {
    return {
      node,
      tokens,
      currentCapacity,
      requiredCapacity,
      isCompleted: true,
      isResearching: false,
      isPaused: false,
      isAvailable: false,
      statusTag: isBaseline ? '[BASELINE DOCTRINE]' : '[SYNTHESIS COMPLETE]',
      statusColor: '#00ff88',
      failureReason: null,
      unlockRequirement: null,
      costM,
      costO,
      deficitM: 0,
      deficitO: 0,
      gateType: 'READY',
      status: 'READY',
      color: '#00ff88',
      reason: isBaseline ? 'COMPLETED: BASELINE FACTION PROTOCOL' : 'COMPLETED: ACTIVE PROTOCOL',
    };
  }

  // 2. Active Researching / Paused
  if (isResearching || isPaused) {
    const statusText = isPaused
      ? isHQ
        ? `PAUSED: HQ Research Tokens dropped below required ${requiredCapacity} tokens`
        : `PAUSED: Station capacity dropped below Tier ${tier}`
      : 'RESEARCHING: SYNTHESIS PROTOCOL IN PROGRESS';

    return {
      node,
      tokens,
      currentCapacity,
      requiredCapacity,
      isCompleted: false,
      isResearching,
      isPaused,
      isAvailable: false,
      statusTag: isPaused ? '[PAUSED - DEFICIT]' : '[IN PROGRESS]',
      statusColor: isPaused ? '#ffaa00' : '#00f0ff',
      failureReason: isPaused ? statusText : null,
      unlockRequirement: isPaused
        ? isHQ
          ? `Construct ${requiredCapacity - currentCapacity} additional research lab(s) of ANY type to resume synthesis`
          : `Construct ${requiredCapacity - currentCapacity} additional ${branchStationName} to resume synthesis`
        : null,
      costM,
      costO,
      deficitM: 0,
      deficitO: 0,
      gateType: 'RESEARCH',
      status: isPaused ? 'UNBUILDABLE' : 'READY',
      color: isPaused ? '#ffaa00' : '#00f0ff',
      reason: statusText,
    };
  }

  // 3. Node Prerequisites Gate (faction-aware effective prereqs)
  const effectivePrereqs =
    node.isDisabledForFaction !== undefined && Array.isArray(node.prereqs)
      ? node.prereqs
      : resolveEffectivePrereqs(node.id, playerFaction).prereqs;

  if (effectivePrereqs && effectivePrereqs.length > 0) {
    for (const prereqId of effectivePrereqs) {
      const prereqDone =
        completedNodes.has(prereqId) || isNodeBaselineForFaction(prereqId, playerFaction);
      if (!prereqDone) {
        const prereqNode = getNode(prereqId, playerFaction) || RESEARCH_CATALOG[prereqId];
        const prereqName = prereqNode?.name || prereqId;
        const failureReason = `PREREQUISITE LOCKED: Requires prior technology ${prereqName}`;
        const unlockRequirement = `Synthesize ${prereqName} in the Technological Codex before unlocking this protocol`;

        return {
          node,
          tokens,
          currentCapacity,
          requiredCapacity,
          isCompleted: false,
          isResearching: false,
          isPaused: false,
          isAvailable: false,
          statusTag: '[PREREQUISITE LOCKED]',
          statusColor: '#ff3344',
          failureReason,
          unlockRequirement,
          costM,
          costO,
          deficitM,
          deficitO,
          gateType: 'RESEARCH',
          status: 'UNBUILDABLE',
          color: '#ff3344',
          reason: failureReason,
        };
      }
    }
  }

  // 4. Token & Station Capacity Gate
  if (currentCapacity < requiredCapacity) {
    const deficit = requiredCapacity - currentCapacity;
    const failureReason = isHQ
      ? `HQ TOKEN DEFICIT: Requires ${requiredCapacity} HQ Research Tokens (Current: ${currentCapacity})`
      : `FACILITY DEFICIT: Requires Tier ${tier} ${branchStationName} (Current: ${currentCapacity}/${tier})`;

    const unlockRequirement = isHQ
      ? `Construct ${deficit} additional research lab(s) of ANY type (MRS, CRO, or EXC) to reach ${requiredCapacity} HQ tokens`
      : `Construct ${deficit} additional ${branchStationName} via Builder or HQ Domestic menu`;

    return {
      node,
      tokens,
      currentCapacity,
      requiredCapacity,
      isCompleted: false,
      isResearching: false,
      isPaused: false,
      isAvailable: false,
      statusTag: isHQ ? '[HQ TOKEN DEFICIT]' : '[STATION DEFICIT]',
      statusColor: '#ff3344',
      failureReason,
      unlockRequirement,
      costM,
      costO,
      deficitM,
      deficitO,
      gateType: 'RESEARCH',
      status: 'UNBUILDABLE',
      color: '#ff3344',
      reason: failureReason,
    };
  }

  // 5. Stockpile Solvency Gate
  if (deficitM > 0 || deficitO > 0) {
    const failureReason = 'STOCKPILE DEFICIT: Insufficient materials in HQ storage';
    const unlockRequirement =
      'Mine raw ore with Autonomous Miners or expand HQ Refinery conversion tracks';

    return {
      node,
      tokens,
      currentCapacity,
      requiredCapacity,
      isCompleted: false,
      isResearching: false,
      isPaused: false,
      isAvailable: false,
      statusTag: '[INSUFFICIENT RESERVES]',
      statusColor: '#ff6644',
      failureReason,
      unlockRequirement,
      costM,
      costO,
      deficitM,
      deficitO,
      gateType: 'RESOURCE',
      status: 'UNBUILDABLE',
      color: '#ff6644',
      reason: failureReason,
    };
  }

  // 6. Ready to Initiate
  return {
    node,
    tokens,
    currentCapacity,
    requiredCapacity,
    isCompleted: false,
    isResearching: false,
    isPaused: false,
    isAvailable: true,
    statusTag: '[READY TO SYNTHESIZE]',
    statusColor: '#00ff88',
    failureReason: null,
    unlockRequirement: null,
    costM,
    costO,
    deficitM: 0,
    deficitO: 0,
    gateType: 'READY',
    status: 'READY',
    color: '#00ff88',
    reason: `CLICK TO COMMIT: -${costM.toLocaleString()} Metallic / -${costO.toLocaleString()} Organic`,
  };
}
