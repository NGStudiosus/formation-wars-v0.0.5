import { NavalUnitRole, ProductionQueueItem, ShipEntity } from '../types';
import { SHIPYARD_CAPABILITIES } from './structureTypes';
import { isHullUnlocked, getHQStockpiles } from './researchManager';
import { GameState, StructureEntity } from '../state/gameState';
import { getFactionDoctrine } from './factions/factionRegistry';

export interface ShipyardBuildSpec {
  role: NavalUnitRole;
  code: string;
  name: string;
  classification: string;
  costM: number;
  costO: number;
  buildTicks: number; // Duration in seconds
  requiresShipyard: boolean;
  minShipyardTier: 'HQ_INTEGRATED' | 'SY_LIGHT' | 'SY_MEDIUM' | 'SY_HEAVY';
  techPrereqId?: string;
  neridiumCost: number;
  specs: {
    hull: number;
    shield: number;
    tubes: number;
    missilesMax?: number;
    pdBeams: number;
    speed: number;
    range: number;
  };
  description: string;
}

export const SHIP_CONFIGS: Record<string, ShipyardBuildSpec> = {
  FRIGATE: {
    role: 'FRIGATE',
    code: 'FG',
    name: 'Frigate',
    classification: 'Light Escort Screen',
    costM: 200,
    costO: 45,
    neridiumCost: 1,
    buildTicks: 10,
    requiresShipyard: false,
    minShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    specs: { hull: 1000, shield: 600, tubes: 4, missilesMax: 80, pdBeams: 1, speed: 1800, range: 1050 },
    description: 'High-speed screening escort with 4 light missile tubes (80-round magazine) and point-defense laser.',
  },
  DESTROYER: {
    role: 'DESTROYER',
    code: 'DD',
    name: 'Destroyer',
    classification: 'Guided Missile Destroyer',
    costM: 800,
    costO: 230,
    neridiumCost: 3,
    buildTicks: 18,
    requiresShipyard: false,
    minShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: 'mil-t1',
    specs: { hull: 1800, shield: 1000, tubes: 8, missilesMax: 160, pdBeams: 2, speed: 1500, range: 1050 },
    description: 'Workhorse fleet combatant with 8 light missile tubes (160-round magazine), twin PDPLA, and fast sublight drive.',
  },
  LIGHT_CRUISER: {
    role: 'LIGHT_CRUISER',
    code: 'CL',
    name: 'Light Cruiser',
    classification: 'Combat Cruiser Screen',
    costM: 2500,
    costO: 650,
    neridiumCost: 8,
    buildTicks: 25,
    requiresShipyard: true,
    minShipyardTier: 'SY_LIGHT',
    techPrereqId: 'mil-t2',
    specs: { hull: 3200, shield: 1800, tubes: 12, missilesMax: 240, pdBeams: 3, speed: 1200, range: 1150 },
    description: 'Frontline cruiser featuring 12-tube medium missile volleys (240-round magazine) and 3 PDPLA arrays.',
  },
  GARN_CRUISER: {
    role: 'CRUISER',
    code: 'CR',
    name: 'Garn Line Cruiser',
    classification: 'Unified Fortress Line Cruiser',
    costM: 4200,
    costO: 1100,
    neridiumCost: 8,
    buildTicks: 32,
    requiresShipyard: true,
    minShipyardTier: 'SY_LIGHT',
    techPrereqId: 'mil-t2',
    specs: { hull: 4600, shield: 2500, tubes: 20, missilesMax: 400, pdBeams: 5, speed: 1080, range: 1150 },
    description: 'Garn unified line cruiser replacing Light & Heavy Cruisers with heavy fortress plating, 5 PD arrays, and 20-tube salvos.',
  },
  HEAVY_CRUISER: {
    role: 'HEAVY_CRUISER',
    code: 'CH',
    name: 'Heavy Cruiser',
    classification: 'Vanguard Strike Cruiser',
    costM: 5000,
    costO: 1200,
    neridiumCost: 16,
    buildTicks: 35,
    requiresShipyard: true,
    minShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t4',
    specs: { hull: 5200, shield: 2900, tubes: 18, missilesMax: 360, pdBeams: 4, speed: 950, range: 1200 },
    description: 'Reinforced line combatant packing 18 medium tubes (360-round magazine), 8 lasers, and 4 grasers.',
  },
  ESCORT_CARRIER: {
    role: 'CARRIER',
    code: 'CVE',
    name: 'Escort Carrier',
    classification: 'Auxiliary Flight Deck',
    costM: 6000,
    costO: 1500,
    neridiumCost: 16,
    buildTicks: 40,
    requiresShipyard: true,
    minShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t8',
    specs: { hull: 6000, shield: 4000, tubes: 24, missilesMax: 432, pdBeams: 5, speed: 750, range: 1500 },
    description: 'Novan escort carrier hull projecting long-range heavy standoff salvos.',
  },
  BATTLECRUISER: {
    role: 'BATTLECRUISER',
    code: 'BC',
    name: 'Battlecruiser',
    classification: 'Capital Raider',
    costM: 8500,
    costO: 1800,
    neridiumCost: 24,
    buildTicks: 45,
    requiresShipyard: true,
    minShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t6',
    specs: { hull: 7800, shield: 4200, tubes: 28, missilesMax: 504, pdBeams: 5, speed: 800, range: 1250 },
    description: 'Heavy capital ship packing a 28-tube heavy salvo (504-round magazine), 12 lasers, and 6 grasers.',
  },
  BATTLESHIP: {
    role: 'BATTLESHIP',
    code: 'BB',
    name: 'Battleship',
    classification: 'Dreadnought Line Battleship',
    costM: 14000,
    costO: 3000,
    neridiumCost: 34,
    buildTicks: 60,
    requiresShipyard: true,
    minShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    specs: { hull: 12000, shield: 6500, tubes: 40, missilesMax: 720, pdBeams: 6, speed: 650, range: 1400 },
    description: 'Super-heavy naval citadel unleashing 40-tube heavy salvos (720-round magazine) with 16 lasers and 8 grasers.',
  },
  DREADNOUGHT: {
    role: 'DREADNOUGHT',
    code: 'DN',
    name: 'Dreadnought',
    classification: 'Supreme Flagship Citadel',
    costM: 25000,
    costO: 5000,
    neridiumCost: 45,
    buildTicks: 90,
    requiresShipyard: true,
    minShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    specs: { hull: 18000, shield: 9500, tubes: 60, missilesMax: 960, pdBeams: 8, speed: 500, range: 1500 },
    description: 'Apex fleet command vessel with 60-tube heavy salvos (960-round magazine), 8 PDPLA beams, 24 lasers, and 12 grasers.',
  },
  MINER: {
    role: 'MINER',
    code: 'MN',
    name: 'Prospector Miner',
    classification: 'Autonomous Resource Harvester',
    costM: 1500,
    costO: 400,
    neridiumCost: 0,
    buildTicks: 25,
    requiresShipyard: false,
    minShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    specs: { hull: 650, shield: 300, tubes: 0, missilesMax: 0, pdBeams: 1, speed: 900, range: 0 },
    description: 'Autonomous ore extraction vessel with 1,000-unit cargo hold, laser drill, and tractor clamp.',
  },
  COLLIER: {
    role: 'COLLIER',
    code: 'COL',
    name: 'Fleet Collier',
    classification: 'Underway Replenishment Vessel',
    costM: 3500,
    costO: 900,
    neridiumCost: 0,
    buildTicks: 28,
    requiresShipyard: true,
    minShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    specs: { hull: 1800, shield: 1100, tubes: 0, missilesMax: 2000, pdBeams: 2, speed: 750, range: 0 },
    description: 'Fleet replenishment collier carrying 2,000 missiles for underway magazine restocking.',
  },
  TANKER: {
    role: 'TANKER',
    code: 'TNK',
    name: 'Fuel Tanker',
    classification: 'Hydrogen Fuel Logistics',
    costM: 3200,
    costO: 1100,
    neridiumCost: 0,
    buildTicks: 28,
    requiresShipyard: true,
    minShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    specs: { hull: 1700, shield: 1000, tubes: 0, missilesMax: 0, pdBeams: 2, speed: 700, range: 0 },
    description: 'Mobile fuel tanker transferring liquid hydrogen propellant to fleet warships.',
  },
  REPAIR: {
    role: 'REP_SHIP',
    code: 'REP',
    name: 'Fleet Repair Ship',
    classification: 'Mobile Maintenance Tender',
    costM: 4200,
    costO: 1400,
    neridiumCost: 0,
    buildTicks: 32,
    requiresShipyard: true,
    minShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    specs: { hull: 2200, shield: 1400, tubes: 0, missilesMax: 0, pdBeams: 2, speed: 750, range: 0 },
    description: 'Dedicated fleet maintenance tender providing field hull repairs and shield calibration.',
  },
  SCRAP: {
    role: 'SALVAGER',
    code: 'SCP',
    name: 'Salvager',
    classification: 'Combat Salvage Tender',
    costM: 3000,
    costO: 800,
    neridiumCost: 0,
    buildTicks: 24,
    requiresShipyard: true,
    minShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    specs: { hull: 1600, shield: 900, tubes: 0, missilesMax: 0, pdBeams: 1, speed: 700, range: 0 },
    description: 'Autonomous battlefield recovery vessel harvesting scrap and alloy from destroyed hulls.',
  },
  CARRIER: {
    role: 'CARRIER',
    code: 'CV',
    name: 'Fleet Carrier',
    classification: 'Super-Capital Fleet Carrier',
    costM: 28000,
    costO: 6500,
    neridiumCost: 34,
    buildTicks: 80,
    requiresShipyard: true,
    minShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    specs: { hull: 9500, shield: 6500, tubes: 36, missilesMax: 648, pdBeams: 7, speed: 680, range: 1650 },
    description: 'Novan exclusive standoff carrier projecting 36-missile heavy salvos out to 1,650km (648-round magazine).',
  },
  SUPER_CARRIER: {
    role: 'SUPER_CARRIER',
    code: 'CVF',
    name: 'Super-Carrier',
    classification: 'Apex Fleet Super-Carrier',
    costM: 38000,
    costO: 9000,
    neridiumCost: 50,
    buildTicks: 110,
    requiresShipyard: true,
    minShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    specs: { hull: 15000, shield: 10000, tubes: 52, missilesMax: 936, pdBeams: 8, speed: 520, range: 1850 },
    description: 'Novan apex super-carrier projecting 52-missile heavy salvos out to 1,850km (936-round magazine).',
  },
  CITY_SHIP: {
    role: 'CITY_SHIP',
    code: 'CS',
    name: 'City Ship',
    classification: 'Super-Capital Mobile Habitat Fortress',
    costM: 52000,
    costO: 16000,
    neridiumCost: 100,
    buildTicks: 140,
    requiresShipyard: true,
    minShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    specs: { hull: 24000, shield: 16000, tubes: 48, missilesMax: 960, pdBeams: 8, speed: 420, range: 1500 },
    description: 'Yestiri Tier 10 FTL-capable mobile civilization fortress and apex capital combatant requiring 100 Neridium.',
  },
  LIAAL_LIGHT: {
    role: 'LIAAL_LIGHT',
    code: 'L-WS',
    name: 'Liaal Light Warship',
    classification: 'Converted Missile Freighter Skiff',
    costM: 1800,
    costO: 500,
    neridiumCost: 3,
    buildTicks: 18,
    requiresShipyard: false,
    minShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    specs: { hull: 750, shield: 350, tubes: 28, missilesMax: 84, pdBeams: 1, speed: 1600, range: 1200 },
    description: 'Converted Liaal freighter dumping 28 medium missiles per volley (3-volley 84-round magazine; fragile hull & weak PD).',
  },
  LIAAL_MEDIUM: {
    role: 'LIAAL_MEDIUM',
    code: 'M-WS',
    name: 'Liaal Medium Warship',
    classification: 'Bulk Saturation Freighter Cruiser',
    costM: 4800,
    costO: 1200,
    neridiumCost: 8,
    buildTicks: 32,
    requiresShipyard: true,
    minShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t4',
    specs: { hull: 1800, shield: 850, tubes: 56, missilesMax: 168, pdBeams: 2, speed: 1250, range: 1250 },
    description: 'Liaal bulk missile freighter dumping 56 medium missiles per volley (3-volley 168-round magazine; requires Collier re-arm).',
  },
  LIAAL_HEAVY: {
    role: 'LIAAL_HEAVY',
    code: 'H-WS',
    name: 'Liaal Heavy Warship',
    classification: 'Cataclysm Arsenal Super-Freighter',
    costM: 15000,
    costO: 3800,
    neridiumCost: 24,
    buildTicks: 65,
    requiresShipyard: true,
    minShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    specs: { hull: 4200, shield: 1900, tubes: 110, missilesMax: 330, pdBeams: 3, speed: 750, range: 1350 },
    description: 'Colossal Liaal arsenal freighter firing 110 heavy missiles per volley (3-volley 330-round magazine; glass-cannon framing).',
  },
};

// Aliases for short codes (FG, DD, CL, CR, etc.)
SHIP_CONFIGS['FG'] = SHIP_CONFIGS['FRIGATE'];
SHIP_CONFIGS['DD'] = SHIP_CONFIGS['DESTROYER'];
SHIP_CONFIGS['CL'] = SHIP_CONFIGS['LIGHT_CRUISER'];
SHIP_CONFIGS['CR'] = SHIP_CONFIGS['GARN_CRUISER'];
SHIP_CONFIGS['CRUISER'] = SHIP_CONFIGS['GARN_CRUISER'];
SHIP_CONFIGS['CH'] = SHIP_CONFIGS['HEAVY_CRUISER'];
SHIP_CONFIGS['CVE'] = SHIP_CONFIGS['ESCORT_CARRIER'];
SHIP_CONFIGS['BC'] = SHIP_CONFIGS['BATTLECRUISER'];
SHIP_CONFIGS['BB'] = SHIP_CONFIGS['BATTLESHIP'];
SHIP_CONFIGS['DN'] = SHIP_CONFIGS['DREADNOUGHT'];
SHIP_CONFIGS['MN'] = SHIP_CONFIGS['MINER'];
SHIP_CONFIGS['COL'] = SHIP_CONFIGS['COLLIER'];
SHIP_CONFIGS['TNK'] = SHIP_CONFIGS['TANKER'];
SHIP_CONFIGS['REP'] = SHIP_CONFIGS['REPAIR'];
SHIP_CONFIGS['REP_SHIP'] = SHIP_CONFIGS['REPAIR'];
SHIP_CONFIGS['SALVAGER'] = SHIP_CONFIGS['SCRAP'];
SHIP_CONFIGS['SCP'] = SHIP_CONFIGS['SCRAP'];
SHIP_CONFIGS['CV'] = SHIP_CONFIGS['CARRIER'];
SHIP_CONFIGS['CVF'] = SHIP_CONFIGS['SUPER_CARRIER'];
SHIP_CONFIGS['CS'] = SHIP_CONFIGS['CITY_SHIP'];
SHIP_CONFIGS['L-WS'] = SHIP_CONFIGS['LIAAL_LIGHT'];
SHIP_CONFIGS['L_WS'] = SHIP_CONFIGS['LIAAL_LIGHT'];
SHIP_CONFIGS['M-WS'] = SHIP_CONFIGS['LIAAL_MEDIUM'];
SHIP_CONFIGS['M_WS'] = SHIP_CONFIGS['LIAAL_MEDIUM'];
SHIP_CONFIGS['H-WS'] = SHIP_CONFIGS['LIAAL_HEAVY'];
SHIP_CONFIGS['H_WS'] = SHIP_CONFIGS['LIAAL_HEAVY'];

export interface ResearchState {
  unlockedHulls: Set<string>;
  completedNodes?: Set<string>;
}

export const defaultResearchState: ResearchState = {
  unlockedHulls: new Set([
    'FRIGATE', 'FG',
    'MINER', 'MN',
  ]),
};

function hasTechNode(nodes: Set<string> | string[] | null | undefined, id: string): boolean {
  if (!nodes) return false;
  if (nodes instanceof Set) return nodes.has(id);
  if (Array.isArray(nodes)) return nodes.includes(id);
  return false;
}

/**
 * Resolves Aldonah Civic Foundry hull build-time multiplier (1.05x -> 0.90x -> 0.78x -> 0.65x).
 */
export function getAldonahBuildTimeMultiplier(completedNodes?: Set<string> | string[] | null): number {
  if (hasTechNode(completedNodes, 'civ-t10')) return 0.65;
  if (hasTechNode(completedNodes, 'civ-t8')) return 0.78;
  if (hasTechNode(completedNodes, 'civ-t6')) return 0.90;
  return 1.05;
}

/**
 * Resolves parallel ship construction slots for a station/shipyard.
 * - Kovak HQ & Light Shipyards: 2 parallel slots at baseline.
 * - Aldonah Medium & Heavy Shipyards: 2 parallel slots once Civic Tier 8 (civ-t8) is researched.
 */
export function getShipyardParallelSlots(
  station: ShipEntity | StructureEntity | null | undefined,
  completedNodes?: Set<string> | string[] | null
): number {
  if (!station) return 1;
  const facId = (station as any).factionId;
  const roleOrType = ((station as any).structureType || (station as any).subType || (station as any).role || '') as string;

  if (facId === 'KOVAK' && (roleOrType === 'HQ' || roleOrType === 'SY_LIGHT')) {
    return 2;
  }
  if (facId === 'ALDONAH' && (roleOrType === 'SY_MEDIUM' || roleOrType === 'SY_HEAVY') && hasTechNode(completedNodes, 'civ-t8')) {
    return 2;
  }
  return (station as any).parallelBuildSlots ?? 1;
}

/**
 * Resolves effective ship resource, strategic Neridium, and build-time costs accounting for faction doctrines & research.
 */
export function getEffectiveShipCost(
  spec: ShipyardBuildSpec,
  factionId?: string,
  completedNodes?: Set<string> | string[] | null
): { costM: number; costO: number; neridiumCost: number; buildTicks: number } {
  const fMods = getFactionDoctrine(factionId).modifiers;
  const postScarcityMult = hasTechNode(completedNodes, 'civ-t10-stockpile') ? 0.75 : 1.0;

  const costM = Math.max(1, Math.round(spec.costM * fMods.shipMetallicCostMult * postScarcityMult));
  const costO = Math.max(1, Math.round(spec.costO * fMods.shipOrganicCostMult * postScarcityMult));

  let neridiumCost = 0;
  if (spec.neridiumCost > 0) {
    if (factionId === 'KOVAK') {
      // Exact 0.50x strategic cost (supports 0.5 fractional Neridium on Frigates)
      neridiumCost = Math.round(spec.neridiumCost * fMods.shipStrategicCostMult * 10) / 10;
    } else {
      neridiumCost = Math.max(1, Math.round(spec.neridiumCost * fMods.shipStrategicCostMult));
    }
  }

  const code = (spec.code || '').toUpperCase();
  const role = (spec.role || '').toUpperCase();
  const isLightEscort = code === 'FG' || role === 'FRIGATE' || code === 'DD' || role === 'DESTROYER';
  const isCruiserOrCapital =
    code === 'CL' || code === 'CR' || code === 'CH' || code === 'BC' || code === 'BB' || code === 'DN' ||
    code === 'CVE' || code === 'CV' || code === 'CVF' || code === 'CS' ||
    role === 'LIGHT_CRUISER' || role === 'CRUISER' || role === 'HEAVY_CRUISER' ||
    role === 'BATTLECRUISER' || role === 'BATTLESHIP' || role === 'DREADNOUGHT' ||
    role === 'CARRIER' || role === 'SUPER_CARRIER' || role === 'CITY_SHIP';

  let buildTimeMult = fMods.shipBuildTimeMult;
  if (factionId === 'KOVAK') {
    if (isLightEscort) {
      buildTimeMult = fMods.lightShipBuildTimeMult; // 0.85x fast early rush
    } else if (isCruiserOrCapital) {
      buildTimeMult = fMods.heavyShipBuildTimeMult; // 1.35x slower cruiser/capital build time
    } else {
      buildTimeMult = 1.0;
    }
  } else if (factionId === 'ALDONAH') {
    buildTimeMult = getAldonahBuildTimeMultiplier(completedNodes);
  }

  return {
    costM,
    costO,
    neridiumCost,
    buildTicks: Math.max(1, Math.round(spec.buildTicks * buildTimeMult)),
  };
}

export interface RejectionDiagnosticItem {
  code: string;
  label: string;
  detail: string;
}

export interface BuildValidationResult {
  valid: boolean;
  spec?: ShipyardBuildSpec;
  effectiveCost?: { costM: number; costO: number; neridiumCost: number; buildTicks: number };
  rejectionCode?:
    | 'FACILITY_OFFLINE'
    | 'FACILITY_UNDER_CONSTRUCTION'
    | 'FACILITY_INCAPABLE'
    | 'INSUFFICIENT_METALLIC'
    | 'INSUFFICIENT_ORGANIC'
    | 'INSUFFICIENT_NERIDIUM'
    | 'INSUFFICIENT_RESOURCES'
    | 'TECH_LOCKED';
  rejectionReason?: string;
  rejectionItems: RejectionDiagnosticItem[];
  metallicDeficit: number;
  organicDeficit: number;
  neridiumDeficit: number;
  canAfford: boolean;
  tierCapable: boolean;
  isUnlocked: boolean;
}

/**
 * Validates faction-exclusive hull restrictions. Returns an error message if restricted, or null if allowed.
 */
export function checkFactionHullRestriction(
  spec: ShipyardBuildSpec,
  hullFaction: string,
  isProxyOrder: boolean = false
): string | null {
  const code = (spec.code || '').toUpperCase();
  const role = (spec.role || '').toUpperCase();
  const fac = (hullFaction || 'NOVAN').toUpperCase();

  // Yestiri has no Frigates; City-Ship is exclusive to Yestiri
  if (fac === 'YESTIRI' && (code === 'FG' || role === 'FRIGATE')) {
    return 'Yestiri Sodality does not field Frigate-class hulls (Destroyers unlocked at baseline).';
  }
  if ((code === 'CS' || role === 'CITY_SHIP') && fac !== 'YESTIRI') {
    return 'City-Ship hulls are exclusive to the Yestiri Sodality.';
  }

  // Carriers are exclusive to Novan Republic
  if ((code === 'CV' || code === 'CVE' || code === 'CVF' || role === 'CARRIER' || role === 'SUPER_CARRIER') && fac !== 'NOVAN') {
    return 'Fleet Carriers and Super-Carriers are exclusive to the Novan Republic.';
  }

  // Garn uses unified Garn Line Cruiser (CR) instead of Light/Heavy Cruisers
  if ((code === 'CR' || role === 'CRUISER') && fac !== 'GARN') {
    return 'Garn Line Cruiser [CR] is exclusive to the Garn Hegemony.';
  }
  if (fac === 'GARN' && (code === 'CL' || code === 'CH' || role === 'LIGHT_CRUISER' || role === 'HEAVY_CRUISER')) {
    return 'Garn Hegemony replaces Light & Heavy Cruisers with the unified Garn Line Cruiser [CR].';
  }

  // Liaal native warships (L-WS, M-WS, H-WS) are exclusive to Liaal; standard warships require Allied Proxy Shipyard
  const isLiaalFreighterWarship =
    code === 'L-WS' || code === 'M-WS' || code === 'H-WS' ||
    role === 'LIAAL_LIGHT' || role === 'LIAAL_MEDIUM' || role === 'LIAAL_HEAVY';
  if (isLiaalFreighterWarship && fac !== 'LIAAL') {
    return 'Converted Missile Freighter Warships (L-WS/M-WS/H-WS) are exclusive to the Liaal Consortium.';
  }
  const isCivilian =
    code === 'MN' || role === 'MINER' || code === 'COL' || role === 'COLLIER' ||
    code === 'TNK' || role === 'TANKER' || code === 'REP' || role === 'REP_SHIP' ||
    code === 'SCP' || role === 'SALVAGER';
  if (fac === 'LIAAL' && !isLiaalFreighterWarship && !isCivilian && !isProxyOrder) {
    return 'Liaal native shipyards only fabricate L-WS, M-WS, H-WS, and Logistics craft. Select an Allied Shipyard to Proxy-Commission standard warships.';
  }

  return null;
}

/**
 * Validates whether a station or shipyard can build a specific ship class.
 * Returns detailed diagnostic errors for tactical tooltip rendering.
 */
export function validateShipBuild(
  station: ShipEntity | null | undefined,
  shipClass: string,
  hqStock: { metallic: number; organic: number; neridium?: number } | null | undefined,
  researchState: ResearchState = defaultResearchState,
  factionId?: string
): BuildValidationResult {
  const normKey = String(shipClass || '').toUpperCase().replace(/\s+/g, '_');
  const spec =
    (factionId === 'GARN' && (normKey === 'CRUISER' || normKey === 'CR' || normKey === 'GARN_CRUISER'))
      ? SHIP_CONFIGS.GARN_CRUISER
      : (SHIP_CONFIGS[normKey] || (shipClass ? SHIP_CONFIGS[shipClass] : undefined));

  const items: RejectionDiagnosticItem[] = [];

  if (!spec) {
    return {
      valid: false,
      rejectionCode: 'TECH_LOCKED',
      rejectionReason: `Unknown hull specification: ${shipClass}`,
      rejectionItems: [{ code: 'ERR_UNKNOWN_HULL', label: 'INVALID SPEC', detail: `Hull class ${shipClass} is not recognized by naval architecture.` }],
      metallicDeficit: 0,
      organicDeficit: 0,
      neridiumDeficit: 0,
      canAfford: false,
      tierCapable: false,
      isUnlocked: false,
    };
  }

  const resolvedFaction = factionId || (station as any)?.factionId || 'NOVAN';
  const completedNodes = researchState.completedNodes || researchState.unlockedHulls;
  const effectiveCost = getEffectiveShipCost(spec, resolvedFaction, completedNodes);

  // 0. Faction hull restriction validation
  const factionRestrictionErr = checkFactionHullRestriction(spec, resolvedFaction, false);
  if (factionRestrictionErr) {
    items.push({
      code: 'ERR_TECH_LOCKED',
      label: 'DOCTRINE RESTRICTED',
      detail: factionRestrictionErr,
    });
  }

  // 1. Tech Unlock validation
  const isUnlocked =
    !factionRestrictionErr &&
    (isHullUnlocked(normKey, completedNodes, resolvedFaction) ||
      isHullUnlocked(spec.code, completedNodes, resolvedFaction) ||
      (resolvedFaction !== 'YESTIRI' && resolvedFaction !== 'LIAAL' && researchState.unlockedHulls.has(spec.role)) ||
      (resolvedFaction !== 'YESTIRI' && resolvedFaction !== 'LIAAL' && researchState.unlockedHulls.has(spec.code)) ||
      (spec.techPrereqId ? researchState.unlockedHulls.has(spec.techPrereqId) : false));

  if (!isUnlocked && !factionRestrictionErr) {
    const techName =
      spec.code === 'DD'
        ? 'Tier 1 Military Research: [Destroyer Hull Authorization]'
        : spec.code === 'CL' || spec.code === 'CR'
        ? 'Tier 2 Military Research: [Cruiser Frame Certification]'
        : spec.code === 'CH' || spec.code === 'M-WS'
        ? 'Tier 4 Military Research: [Heavy Cruiser / Medium Warship Validation]'
        : spec.code === 'BC'
        ? 'Tier 6 Military Research: [Battlecruiser Line Clearance]'
        : spec.code === 'BB' || spec.code === 'CV' || spec.code === 'H-WS'
        ? 'Tier 8 Military Research: [Battleship / Heavy Capital Blueprint]'
        : spec.code === 'DN' || spec.code === 'CVF' || spec.code === 'CS'
        ? 'Tier 10 Military Research: [Apex Dreadnought / Super-Capital Protocol]'
        : 'Military Research lab authorization';

    items.push({
      code: 'ERR_TECH_LOCKED',
      label: 'BLUEPRINT CLASSIFIED',
      detail: `${spec.name} [${spec.code}] requires ${techName}.`,
    });
  }

  // 2. Station presence & operational state
  if (!station) {
    items.push({
      code: 'ERR_NO_FACILITY',
      label: 'NO FACILITY SELECTED',
      detail: 'Select an operational HQ or orbital shipyard gantry to initiate fabrication.',
    });
  } else {
    if (station.isUnderConstruction) {
      items.push({
        code: 'ERR_FACILITY_UNDER_CONSTRUCTION',
        label: 'GANTRY UNDER CONSTRUCTION',
        detail: `${station.name} framework is undergoing nanite scaffold assembly. Cannot fabricate.`,
      });
    }
    if (station.hullState === 'DESTROYED') {
      items.push({
        code: 'ERR_FACILITY_DESTROYED',
        label: 'FACILITY DESTROYED',
        detail: `${station.name} has suffered critical structural catastrophic failure.`,
      });
    }

    // 3. Shipyard Tier Capability validation
    const sRole = station.role;
    const sType = (station as any).structureType;
    const isHQ = sRole === 'HQ' || (station as any).type === 'HQ_INTEGRATED';

    const isLightYard = sRole === 'SY_LIGHT' || sType === 'SY_LIGHT';
    const isMediumYard = sRole === 'SY_MEDIUM' || sType === 'SY_MEDIUM';

    const mediumHulls = ['CH', 'BC', 'CVE', 'REP_SHIP', 'REPAIR', 'REP', 'COLLIER', 'COL', 'TANKER', 'TNK', 'SALVAGER', 'SCRAP', 'SCP', 'HEAVY_CRUISER', 'BATTLECRUISER', 'ESCORT_CARRIER', 'M-WS', 'M_WS', 'LIAAL_MEDIUM'];
    const heavyHulls = ['BB', 'DN', 'CV', 'CVF', 'CS', 'CITY_SHIP', 'BATTLESHIP', 'DREADNOUGHT', 'CARRIER', 'SUPER_CARRIER', 'H-WS', 'H_WS', 'LIAAL_HEAVY'];

    const targetCode = (spec.code || '').toUpperCase();
    const targetRole = (spec.role || '').toUpperCase();

    const isTargetMedium = mediumHulls.includes(targetCode) || mediumHulls.includes(targetRole);
    const isTargetHeavy = heavyHulls.includes(targetCode) || heavyHulls.includes(targetRole);

    if (isHQ) {
      const hqAllowed = ['FG', 'DD', 'MINER', 'MN', 'FRIGATE', 'DESTROYER', 'L-WS', 'L_WS', 'LIAAL_LIGHT'];
      if (!hqAllowed.includes(targetCode) && !hqAllowed.includes(targetRole)) {
        items.push({
          code: 'ERR_FACILITY_INCAPABLE',
          label: 'GANTRY SCALE RESTRICTION',
          detail: `HQ Integrated Forge is limited to Escorts (FG, DD, L-WS) and Autonomous Miners (MN). Cruisers and Capitals require a Dedicated Orbital Shipyard gantry.`,
        });
      }
    } else if (isLightYard) {
      if (isTargetMedium) {
        items.push({
          code: 'ERR_LIGHT_YARD_CAPACITY',
          label: 'INCAPABLE SLIPWAY',
          detail: 'UNBUILDABLE: REQUIRES MEDIUM OR HEAVY SHIPYARD SLIPWAY',
        });
      } else if (isTargetHeavy) {
        items.push({
          code: 'ERR_LIGHT_YARD_CAPACITY',
          label: 'INCAPABLE SLIPWAY',
          detail: 'UNBUILDABLE: REQUIRES HEAVY SHIPYARD SLIPWAY',
        });
      }
    } else if (isMediumYard) {
      if (isTargetHeavy) {
        items.push({
          code: 'ERR_MEDIUM_YARD_CAPACITY',
          label: 'INCAPABLE SLIPWAY',
          detail: 'UNBUILDABLE: REQUIRES HEAVY SHIPYARD SLIPWAY',
        });
      }
    }
  }

  // 4. Resource validation
  const curMet = hqStock?.metallic ?? 0;
  const curOrg = hqStock?.organic ?? 0;
  const curNer = hqStock?.neridium ?? 0;
  const metDeficit = Math.max(0, effectiveCost.costM - curMet);
  const orgDeficit = Math.max(0, effectiveCost.costO - curOrg);
  const nerDeficit = Math.max(0, Math.round((effectiveCost.neridiumCost - curNer) * 10) / 10);

  if (metDeficit > 0) {
    items.push({
      code: 'ERR_METALLIC_SHORTFALL',
      label: 'INSUFFICIENT METALLIC',
      detail: `Deficit: -${Math.round(metDeficit).toLocaleString()} Refined Metallic (Required: ${effectiveCost.costM.toLocaleString()}, Silo: ${Math.round(curMet).toLocaleString()})`,
    });
  }

  if (orgDeficit > 0) {
    items.push({
      code: 'ERR_ORGANIC_SHORTFALL',
      label: 'INSUFFICIENT ORGANIC',
      detail: `Deficit: -${Math.round(orgDeficit).toLocaleString()} Organic Polymers (Required: ${effectiveCost.costO.toLocaleString()}, Silo: ${Math.round(curOrg).toLocaleString()})`,
    });
  }

  if (nerDeficit > 0) {
    items.push({
      code: 'ERR_NERIDIUM_SHORTFALL',
      label: 'INSUFFICIENT NERIDIUM',
      detail: `Deficit: -${nerDeficit} Neridium (Required: ${effectiveCost.neridiumCost}, Available: ${Math.round(curNer * 10) / 10})`,
    });
  }

  const valid = items.length === 0;
  const canAfford = metDeficit === 0 && orgDeficit === 0 && nerDeficit === 0;
  const tierCapable = !items.some((i) => i.code.includes('FACILITY') || i.code.includes('GANTRY') || i.code.includes('YARD'));

  let rejectionCode: BuildValidationResult['rejectionCode'] = undefined;
  if (!valid) {
    if (items.some((i) => i.code === 'ERR_TECH_LOCKED')) rejectionCode = 'TECH_LOCKED';
    else if (items.some((i) => i.code === 'ERR_FACILITY_DESTROYED')) rejectionCode = 'FACILITY_OFFLINE';
    else if (items.some((i) => i.code === 'ERR_FACILITY_UNDER_CONSTRUCTION')) rejectionCode = 'FACILITY_UNDER_CONSTRUCTION';
    else if (!tierCapable) rejectionCode = 'FACILITY_INCAPABLE';
    else if (nerDeficit > 0) rejectionCode = 'INSUFFICIENT_NERIDIUM';
    else if (metDeficit > 0 && orgDeficit > 0) rejectionCode = 'INSUFFICIENT_RESOURCES';
    else if (metDeficit > 0) rejectionCode = 'INSUFFICIENT_METALLIC';
    else if (orgDeficit > 0) rejectionCode = 'INSUFFICIENT_ORGANIC';
  }

  const tierErrorItem = items.find((i) => i.code.includes('YARD') || i.code.includes('GANTRY') || i.code.includes('FACILITY_INCAPABLE'));

  return {
    valid,
    spec,
    effectiveCost,
    rejectionCode,
    rejectionReason: tierErrorItem ? tierErrorItem.detail : (items.length > 0 ? items[0].detail : undefined),
    rejectionItems: items,
    metallicDeficit: metDeficit,
    organicDeficit: orgDeficit,
    neridiumDeficit: nerDeficit,
    canAfford,
    tierCapable,
    isUnlocked,
  };
}

/**
 * Validates whether a shipyard structure can queue a ship hull under the state.
 * Enforces all 4 Liaal Allied Proxy-Build rules when commissioning at an allied shipyard.
 */
export function canQueueShip(
  shipClass: string,
  shipyard: StructureEntity | ShipEntity,
  state: GameState | any,
  commissionerFaction?: string,
  proxyFaction?: string
): { success: boolean; code?: string; reason?: string } {
  const normKey = String(shipClass || '').toUpperCase().replace(/\s+/g, '_');
  const yardOwnerFaction = ((shipyard as any)?.factionId || proxyFaction || (state as any)?.playerFaction || 'NOVAN') as string;
  const spec =
    (yardOwnerFaction === 'GARN' && (normKey === 'CRUISER' || normKey === 'CR' || normKey === 'GARN_CRUISER'))
      ? SHIP_CONFIGS.GARN_CRUISER
      : (SHIP_CONFIGS[normKey] || (shipClass ? SHIP_CONFIGS[shipClass] : undefined));

  if (!spec) return { success: false, code: 'UNKNOWN_HULL', reason: `Unknown hull specification: ${shipClass}` };

  const activeCommissioner = (commissionerFaction || (state as any)?.playerFaction || (state as any)?.factionId || yardOwnerFaction) as string;
  const isProxyOrder = Boolean(proxyFaction || (activeCommissioner && yardOwnerFaction && activeCommissioner !== yardOwnerFaction));

  // Proxy Rule 1: Allied shipyard allowProxyBuild (proxyBuildEnabled) toggle check
  if (isProxyOrder) {
    if (activeCommissioner !== 'LIAAL') {
      return {
        success: false,
        code: 'PROXY_FACTION_RESTRICTED',
        reason: 'Only the Liaal Consortium possesses Allied Proxy-Build procurement charters.',
      };
    }
    if ((shipyard as any).allowProxyBuild === false) {
      return {
        success: false,
        code: 'PROXY_BUILD_DISABLED',
        reason: `Proxy construction is toggled OFF at ${shipyard.name || 'this allied shipyard'} by sovereign command.`,
      };
    }
    // Verify diplomatic alliance if diplomacy matrix is active
    const diplomacyList = (state as any)?.diplomacyPlayers as Array<{ factionId: string; relationship: string }> | undefined;
    if (Array.isArray(diplomacyList) && diplomacyList.length > 0) {
      const allyEntry = diplomacyList.find((p) => p.factionId === yardOwnerFaction && !((p as any).isHuman));
      if (allyEntry && allyEntry.relationship !== 'ALLIED') {
        return {
          success: false,
          code: 'NOT_ALLIED',
          reason: `Cannot proxy-commission at ${yardOwnerFaction} shipyard without an active ALLIED treaty.`,
        };
      }
    }
  }

  // Proxy Rule 2: Inherit building ally's unlocked hulls & faction hull permissions when proxy-commissioning
  const hullArchitectureFaction = isProxyOrder ? (proxyFaction || yardOwnerFaction) : activeCommissioner;
  const restrictionErr = checkFactionHullRestriction(spec, hullArchitectureFaction, isProxyOrder);
  if (restrictionErr) {
    return { success: false, code: 'FACTION_RESTRICTED', reason: restrictionErr };
  }

  const unlockedTechs = isProxyOrder
    ? ((state as any)?.factionTechs?.[hullArchitectureFaction] || state.unlockedTechs || state.researchManager?.completedNodes)
    : (state.unlockedTechs || state.researchManager?.completedNodes);

  const isUnlocked =
    isHullUnlocked(normKey, unlockedTechs, hullArchitectureFaction) ||
    isHullUnlocked(spec.code, unlockedTechs, hullArchitectureFaction) ||
    (!spec.techPrereqId && hullArchitectureFaction !== 'YESTIRI') ||
    (unlockedTechs instanceof Set
      ? unlockedTechs.has(spec.techPrereqId || '')
      : Array.isArray(unlockedTechs)
      ? unlockedTechs.includes(spec.techPrereqId || '')
      : false);

  if (!isUnlocked) {
    return { success: false, code: 'TECH_LOCKED', reason: `Tech prerequisite locked for ${spec.name}` };
  }

  // 2. Slipway Hull Support Check
  const yardType = ((shipyard as any).subType || (shipyard as any).structureType || (shipyard as any).role || (shipyard as any).type || '') as string;
  const allowedHulls: readonly string[] =
    (SHIPYARD_CAPABILITIES as Record<string, readonly string[]>)[yardType] ||
    (yardType === 'HQ' ? ['FG', 'FRIGATE', 'DD', 'DESTROYER', 'MINER', 'MN', 'LIAAL_LIGHT', 'L_WS', 'L-WS'] : []);
  if (
    !allowedHulls ||
    (!allowedHulls.includes(normKey) &&
      !allowedHulls.includes(shipClass) &&
      !allowedHulls.includes(spec.code) &&
      !allowedHulls.includes(spec.role))
  ) {
    return { success: false, code: 'INCOMPATIBLE_SLIPWAY', reason: `Shipyard slipway ${yardType} cannot fabricate ${shipClass}` };
  }

  const effectiveCost = getEffectiveShipCost(spec, hullArchitectureFaction, unlockedTechs);

  // 3. Resource Check (deducted from commissioner's HQ stockpile)
  const stockpiles = state.hqStockpiles || getHQStockpiles(state);
  if (!stockpiles || stockpiles.metallic < effectiveCost.costM || stockpiles.organic < effectiveCost.costO) {
    return { success: false, code: 'INSUFFICIENT_MATERIALS', reason: 'Insufficient materials in HQ stockpile' };
  }

  if (effectiveCost.neridiumCost > 0) {
    const curNer = (stockpiles as any).neridium ?? state.resources?.neridium ?? 0;
    if (curNer + 1e-6 < effectiveCost.neridiumCost) {
      return { success: false, code: 'INSUFFICIENT_NERIDIUM', reason: `Insufficient Neridium (${curNer}/${effectiveCost.neridiumCost})` };
    }
  }

  return { success: true };
}

/**
 * Queues ship production at the shipyard with atomic resource deduction and Liaal 10% allied proxy fee transfer.
 */
export function queueProduction(
  shipClass: string,
  shipyard: StructureEntity | ShipEntity,
  state: GameState | any,
  commissionerFaction?: string,
  proxyFaction?: string
): { success: boolean; error?: string } {
  const validation = canQueueShip(shipClass, shipyard, state, commissionerFaction, proxyFaction);
  if (!validation.success) {
    return { success: false, error: validation.reason || validation.code };
  }

  const normKey = String(shipClass || '').toUpperCase().replace(/\s+/g, '_');
  const yardOwnerFaction = ((shipyard as any)?.factionId || proxyFaction || (state as any)?.playerFaction || 'NOVAN') as string;
  const activeCommissioner = (commissionerFaction || (state as any)?.playerFaction || (state as any)?.factionId || yardOwnerFaction) as string;
  const isProxyOrder = Boolean(proxyFaction || (activeCommissioner && yardOwnerFaction && activeCommissioner !== yardOwnerFaction));
  const hullArchitectureFaction = isProxyOrder ? (proxyFaction || yardOwnerFaction) : activeCommissioner;

  const spec =
    (hullArchitectureFaction === 'GARN' && (normKey === 'CRUISER' || normKey === 'CR' || normKey === 'GARN_CRUISER'))
      ? SHIP_CONFIGS.GARN_CRUISER
      : (SHIP_CONFIGS[normKey] || (shipClass ? SHIP_CONFIGS[shipClass]! : undefined))!;

  const completedNodes = state.unlockedTechs || state.researchManager?.completedNodes;
  const effectiveCost = getEffectiveShipCost(spec, hullArchitectureFaction, completedNodes);

  const stockpiles = state.hqStockpiles || getHQStockpiles(state);
  if (stockpiles) {
    stockpiles.metallic = Math.max(0, stockpiles.metallic - effectiveCost.costM);
    stockpiles.organic = Math.max(0, stockpiles.organic - effectiveCost.costO);
    if (effectiveCost.neridiumCost > 0) {
      if ((stockpiles as any).neridium !== undefined) {
        (stockpiles as any).neridium = Math.max(0, Math.round(((stockpiles as any).neridium - effectiveCost.neridiumCost) * 10) / 10);
      }
      if (state.resources?.neridium !== undefined) {
        state.resources.neridium = Math.max(0, Math.round((state.resources.neridium - effectiveCost.neridiumCost) * 10) / 10);
      }
    }
  }

  // Proxy Rule 3: Transfer 10% of ship Metallic & Organic cost into the building ally's HQ coffers
  let allyFeeM = 0;
  let allyFeeO = 0;
  if (isProxyOrder) {
    allyFeeM = Math.round(effectiveCost.costM * 0.10);
    allyFeeO = Math.round(effectiveCost.costO * 0.10);
    const shipsList: ShipEntity[] = Array.isArray(state.ships) ? state.ships : [];
    const allyHq = shipsList.find(
      (s) => s.role === 'HQ' && s.hullState !== 'DESTROYED' && s.factionId === hullArchitectureFaction && s.id !== (state.getHQ?.()?.id)
    );
    if (allyHq && allyHq.resources) {
      allyHq.resources.metallic = Math.min(allyHq.resources.maxMetallic || 100000, allyHq.resources.metallic + allyFeeM);
      allyHq.resources.organic = Math.min(allyHq.resources.maxOrganic || 100000, allyHq.resources.organic + allyFeeO);
    }
  }

  if (!shipyard.productionQueue) {
    shipyard.productionQueue = [];
  }

  const queueItem: ProductionQueueItem & { remainingTicks?: number; totalTicks?: number; shipClass?: string } = {
    id: `queue-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    unitRole: spec.role,
    name: spec.name,
    code: spec.code,
    shipClass: spec.code,
    commissionerFaction: (isProxyOrder ? activeCommissioner : commissionerFaction) as any,
    proxyFaction: (isProxyOrder ? hullArchitectureFaction : proxyFaction) as any,
    buildTimeTotal: effectiveCost.buildTicks,
    buildTimeRemaining: effectiveCost.buildTicks,
    costMetallic: effectiveCost.costM,
    costOrganic: effectiveCost.costO,
    costNeridium: effectiveCost.neridiumCost,
    remainingTicks: effectiveCost.buildTicks,
    totalTicks: effectiveCost.buildTicks,
  };

  shipyard.productionQueue.push(queueItem);

  if (typeof state.addLog === 'function') {
    const proxySuffix = isProxyOrder
      ? ` (Allied Proxy Contract via ${hullArchitectureFaction}; +${allyFeeM.toLocaleString()} M / +${allyFeeO.toLocaleString()} O 10% royalty transferred to ally HQ)`
      : '';
    state.addLog(
      'LOGISTICS',
      `🔨 [${spec.name}] queued at ${shipyard.name || 'Shipyard'}${proxySuffix}. Deducted ${effectiveCost.costM.toLocaleString()} M, ${effectiveCost.costO.toLocaleString()} O${effectiveCost.neridiumCost > 0 ? `, ${effectiveCost.neridiumCost} Neridium` : ''}.`,
      'info'
    );
  }

  return { success: true };
}

/**
 * Executes a verified build order at the specified station/shipyard.
 * Uses validation.effectiveCost so faction cost & build-time modifiers are strictly honored!
 */
export function handleBuildShip(
  station: ShipEntity,
  shipClass: string,
  getHQStockpilesFn: () => { metallic: number; organic: number; neridium?: number } | null,
  deductHQResources: (m: number, o: number, n?: number) => void,
  addLog?: (category: 'LOGISTICS' | 'TACTICAL' | 'RESOURCE', message: string, level?: 'info' | 'warn' | 'crit' | 'success') => void,
  researchState: ResearchState = defaultResearchState,
  factionId?: string
): { success: boolean; error?: string } {
  const hqStock = getHQStockpilesFn();
  if (!hqStock) {
    addLog?.('LOGISTICS', 'Build order rejected: HQ Resource storage offline.', 'warn');
    return { success: false, error: 'HQ Resource storage offline' };
  }

  const resolvedFaction = factionId || station.factionId || 'NOVAN';
  const validation = validateShipBuild(station, shipClass, hqStock, researchState, resolvedFaction);

  if (!validation.valid || !validation.spec || !validation.effectiveCost) {
    const primaryError = validation.rejectionReason || 'Build order rejected by shipyard flight control.';
    addLog?.('LOGISTICS', `[DISPATCH REJECTED] ${primaryError}`, 'warn');
    return { success: false, error: primaryError };
  }

  const spec = validation.spec;
  const eff = validation.effectiveCost;

  // 4. Deduct effective faction-adjusted cost and enqueue with faction-adjusted build time
  deductHQResources(eff.costM, eff.costO, eff.neridiumCost);

  if (!station.productionQueue) {
    station.productionQueue = [];
  }

  const queueItem: ProductionQueueItem & { remainingTicks?: number; totalTicks?: number; shipClass?: string } = {
    id: `queue-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    unitRole: spec.role,
    name: spec.name,
    code: spec.code,
    buildTimeTotal: eff.buildTicks,
    buildTimeRemaining: eff.buildTicks,
    costMetallic: eff.costM,
    costOrganic: eff.costO,
    costNeridium: eff.neridiumCost,
    remainingTicks: eff.buildTicks,
    totalTicks: eff.buildTicks,
    shipClass: spec.code,
  };

  station.productionQueue.push(queueItem);

  addLog?.(
    'LOGISTICS',
    `🔨 [${spec.name}] queued at ${station.name}. Deducted ${eff.costM.toLocaleString()} Metallic, ${eff.costO.toLocaleString()} Organic${eff.neridiumCost > 0 ? `, ${eff.neridiumCost} Neridium` : ''} (${eff.buildTicks}s).`,
    'info'
  );

  return { success: true };
}
