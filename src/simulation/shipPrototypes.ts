import { ShipRole, ShipEntity, JumpState, JumpTransitData } from '../types';
import { BASE_TACTICAL_RANGES } from './sensorController';

export {
  type JumpState,
  type JumpTransitData,
};

export {
  type TacticalRanges,
  BASE_TACTICAL_RANGES,
} from './sensorController';

/**
 * Tactical Visual Scaling & Hull Proportions
 * Reference Capital Dimension:
 *   R_HQ = 90.0px (Normalized to 20% of host planet's visual radius)
 *   L_DN = 0.90 * R_HQ = 81px
 *   L_FG = 0.15 * L_DN = 12px
 */

/**
 * HQ & Orbital Refinery Ore Transfer Boundaries
 * R_transfer: 250 km (approx 120px from HQ docking collar/perimeter)
 */
export const HQ_ORE_TRANSFER_RANGE_KM = 250.0;
export const R_TRANSFER = 250.0;
export const HQ_ORE_TRANSFER_APPROACH_RANGE_KM = 375.0; // 1.5 * R_transfer

export interface ShipHullSpec {
  role: ShipRole;
  navalAbbr: string;
  className: string;
  relativeLengthPct: number; // Relative to DN (100%)
  renderedLengthPx: number;  // Explicit rendered length in pixels at zoom = 1.0
  selectionRadiusPx: number; // Hitbox radius in pixels for click raycasting and marquee
  baseRadius: number;        // Canonical base radius for vector mesh calculations
}

export const SHIP_HULL_SPECS: Record<string, ShipHullSpec> = {
  FRIGATE: {
    role: 'FRIGATE',
    navalAbbr: 'FG',
    className: 'Frigate',
    relativeLengthPct: 0.15,
    renderedLengthPx: 12,
    selectionRadiusPx: 8,
    baseRadius: 4,
  },
  DESTROYER: {
    role: 'DESTROYER',
    navalAbbr: 'DD',
    className: 'Destroyer',
    relativeLengthPct: 0.235,
    renderedLengthPx: 19,
    selectionRadiusPx: 10,
    baseRadius: 6.33,
  },
  LIGHT_CRUISER: {
    role: 'LIGHT_CRUISER',
    navalAbbr: 'CL',
    className: 'Light Cruiser',
    relativeLengthPct: 0.35,
    renderedLengthPx: 28,
    selectionRadiusPx: 14,
    baseRadius: 9.33,
  },
  CRUISER: {
    role: 'CRUISER',
    navalAbbr: 'CR',
    className: 'Cruiser',
    relativeLengthPct: 0.44,
    renderedLengthPx: 36,
    selectionRadiusPx: 17,
    baseRadius: 12,
  },
  GARN_CRUISER: {
    role: 'CRUISER',
    navalAbbr: 'CR',
    className: 'Garn Line Cruiser',
    relativeLengthPct: 0.44,
    renderedLengthPx: 36,
    selectionRadiusPx: 17,
    baseRadius: 12,
  },
  HEAVY_CRUISER: {
    role: 'HEAVY_CRUISER',
    navalAbbr: 'CH',
    className: 'Heavy Cruiser',
    relativeLengthPct: 0.48,
    renderedLengthPx: 39,
    selectionRadiusPx: 18,
    baseRadius: 13,
  },
  BATTLECRUISER: {
    role: 'BATTLECRUISER',
    navalAbbr: 'BC',
    className: 'Battlecruiser',
    relativeLengthPct: 0.62,
    renderedLengthPx: 50,
    selectionRadiusPx: 23,
    baseRadius: 16.67,
  },
  BATTLESHIP: {
    role: 'BATTLESHIP',
    navalAbbr: 'BB',
    className: 'Battleship',
    relativeLengthPct: 0.78,
    renderedLengthPx: 63,
    selectionRadiusPx: 28,
    baseRadius: 21,
  },
  DREADNOUGHT: {
    role: 'DREADNOUGHT',
    navalAbbr: 'DN',
    className: 'Dreadnought',
    relativeLengthPct: 1.0,
    renderedLengthPx: 81,
    selectionRadiusPx: 36,
    baseRadius: 27,
  },
  CARRIER: {
    role: 'CARRIER',
    navalAbbr: 'CV',
    className: 'Fleet Carrier',
    relativeLengthPct: 0.95,
    renderedLengthPx: 77,
    selectionRadiusPx: 34,
    baseRadius: 25,
  },
  SUPER_CARRIER: {
    role: 'SUPER_CARRIER',
    navalAbbr: 'CVF',
    className: 'Super-Carrier',
    relativeLengthPct: 1.15,
    renderedLengthPx: 93,
    selectionRadiusPx: 42,
    baseRadius: 30,
  },
  LIAAL_LIGHT: {
    role: 'LIAAL_LIGHT',
    navalAbbr: 'L-WS',
    className: 'Liaal Light Warship',
    relativeLengthPct: 0.32,
    renderedLengthPx: 26,
    selectionRadiusPx: 14,
    baseRadius: 9,
  },
  LIAAL_MEDIUM: {
    role: 'LIAAL_MEDIUM',
    navalAbbr: 'M-WS',
    className: 'Liaal Medium Warship',
    relativeLengthPct: 0.58,
    renderedLengthPx: 46,
    selectionRadiusPx: 22,
    baseRadius: 15,
  },
  LIAAL_HEAVY: {
    role: 'LIAAL_HEAVY',
    navalAbbr: 'H-WS',
    className: 'Liaal Heavy Warship',
    relativeLengthPct: 1.02,
    renderedLengthPx: 82,
    selectionRadiusPx: 38,
    baseRadius: 28,
  },
  MINER: {
    role: 'MINER',
    navalAbbr: 'MINER',
    className: 'Autonomous Miner',
    relativeLengthPct: 0.2,
    renderedLengthPx: 16,
    selectionRadiusPx: 8,
    baseRadius: 5.33,
  },
  // Logistics & Auxiliary Support Vessels
  BUILDER: {
    role: 'BUILDER',
    navalAbbr: 'BLD',
    className: 'Forge Builder',
    relativeLengthPct: 0.25,
    renderedLengthPx: 20,
    selectionRadiusPx: 10,
    baseRadius: 6.67,
  },
  COLLIER: {
    role: 'COLLIER',
    navalAbbr: 'COL',
    className: 'Collier Unrep',
    relativeLengthPct: 0.38,
    renderedLengthPx: 31,
    selectionRadiusPx: 15,
    baseRadius: 10.33,
  },
  TANKER: {
    role: 'TANKER',
    navalAbbr: 'TNK',
    className: 'Fleet Tanker',
    relativeLengthPct: 0.36,
    renderedLengthPx: 30,
    selectionRadiusPx: 15,
    baseRadius: 10,
  },
  REPAIR: {
    role: 'REPAIR',
    navalAbbr: 'REP',
    className: 'Fleet Repair Tender',
    relativeLengthPct: 0.32,
    renderedLengthPx: 26,
    selectionRadiusPx: 13,
    baseRadius: 8.67,
  },
  SCRAP: {
    role: 'SCRAP',
    navalAbbr: 'SCP',
    className: 'Scrap Recovery Barge',
    relativeLengthPct: 0.32,
    renderedLengthPx: 26,
    selectionRadiusPx: 13,
    baseRadius: 8.67,
  },
  // Orbital Facilities & Starbases
  HQ: {
    role: 'HQ',
    navalAbbr: 'HQ',
    className: 'Headquarters Citadel',
    relativeLengthPct: 1.11,
    renderedLengthPx: 90,
    selectionRadiusPx: 90,
    baseRadius: 90,
  },
  BASTION: {
    role: 'BASTION',
    navalAbbr: 'BST',
    className: 'Pirate Bastion Stronghold',
    relativeLengthPct: 0.8,
    renderedLengthPx: 64,
    selectionRadiusPx: 45,
    baseRadius: 45,
  },
  SY_LIGHT: {
    role: 'SY_LIGHT',
    navalAbbr: 'SY-L',
    className: 'Light Orbital Shipyard',
    relativeLengthPct: 0.48,
    renderedLengthPx: 39,
    selectionRadiusPx: 18,
    baseRadius: 13,
  },
  SY_MEDIUM: {
    role: 'SY_MEDIUM',
    navalAbbr: 'SY-M',
    className: 'Medium Orbital Shipyard',
    relativeLengthPct: 0.78,
    renderedLengthPx: 63,
    selectionRadiusPx: 28,
    baseRadius: 21,
  },
  SY_HEAVY: {
    role: 'SY_HEAVY',
    navalAbbr: 'SY-H',
    className: 'Heavy Orbital Shipyard',
    relativeLengthPct: 1.14,
    renderedLengthPx: 92.4,
    selectionRadiusPx: 41,
    baseRadius: 30,
  },
  MISSILE_BATTERY: {
    role: 'MISSILE_BATTERY',
    navalAbbr: 'BAT',
    className: 'Missile Defense Battery',
    relativeLengthPct: 0.45,
    renderedLengthPx: 36,
    selectionRadiusPx: 20,
    baseRadius: 13,
  },
  PD_PLATFORM: {
    role: 'PD_PLATFORM',
    navalAbbr: 'PDP',
    className: 'Point Defense Platform',
    relativeLengthPct: 0.4,
    renderedLengthPx: 32,
    selectionRadiusPx: 18,
    baseRadius: 13,
  },
  REPAIR_BAY: {
    role: 'REPAIR_BAY',
    navalAbbr: 'R-BAY',
    className: 'Orbital Repair Bay',
    relativeLengthPct: 0.6,
    renderedLengthPx: 48,
    selectionRadiusPx: 26,
    baseRadius: 21,
  },
  ORBITAL_REFINERY: {
    role: 'ORBITAL_REFINERY',
    navalAbbr: 'REF',
    className: 'Orbital Refinery',
    relativeLengthPct: 1.0,
    renderedLengthPx: 81,
    selectionRadiusPx: 36,
    baseRadius: 27,
  },
  MILITARY_RESEARCH: {
    role: 'MILITARY_RESEARCH',
    navalAbbr: 'MRS',
    className: 'Military Research Station',
    relativeLengthPct: 0.62,
    renderedLengthPx: 50,
    selectionRadiusPx: 23,
    baseRadius: 16.67,
  },
  CIVIC_RESEARCH: {
    role: 'CIVIC_RESEARCH',
    navalAbbr: 'CRO',
    className: 'Civic Research Outpost',
    relativeLengthPct: 0.62,
    renderedLengthPx: 50,
    selectionRadiusPx: 23,
    baseRadius: 16.67,
  },
  EXPANSION_CITADEL: {
    role: 'EXPANSION_CITADEL',
    navalAbbr: 'EXC',
    className: 'Expansion Citadel',
    relativeLengthPct: 0.78,
    renderedLengthPx: 63,
    selectionRadiusPx: 28,
    baseRadius: 21,
  },
  POST_SENSOR_SM: {
    role: 'POST_SENSOR_SM',
    navalAbbr: 'POST-S',
    className: 'Small Sensor Post',
    relativeLengthPct: 0.35,
    renderedLengthPx: 28,
    selectionRadiusPx: 16,
    baseRadius: 16,
  },
  POST_SENSOR_MD: {
    role: 'POST_SENSOR_MD',
    navalAbbr: 'POST-M',
    className: 'Medium Sensor Post',
    relativeLengthPct: 0.45,
    renderedLengthPx: 36,
    selectionRadiusPx: 20,
    baseRadius: 20,
  },
  POST_SENSOR_LG: {
    role: 'POST_SENSOR_LG',
    navalAbbr: 'POST-L',
    className: 'Large Sensor Post',
    relativeLengthPct: 0.55,
    renderedLengthPx: 44,
    selectionRadiusPx: 26,
    baseRadius: 26,
  },
};

/**
 * Resolves standard visual scaling and selection specs for any entity.
 */
export interface ShipArmamentSpec {
  bowMissileTubes: number;
  broadsideMissileTubesPort: number;
  broadsideMissileTubesStbd: number;
  totalMissileSalvo: number;
  offensiveLasers: number;
  offensiveGrasers: number;
  counterMissileCells: number;
  pointDefenseLasers: number;
}

export const SHIP_ARMAMENTS: Record<string, ShipArmamentSpec> = {
  FG: {
    bowMissileTubes: 0,
    broadsideMissileTubesPort: 2,
    broadsideMissileTubesStbd: 2,
    totalMissileSalvo: 4,
    offensiveLasers: 2,
    offensiveGrasers: 0,
    counterMissileCells: 8,
    pointDefenseLasers: 3, // 1 PD beam
  },
  DD: {
    bowMissileTubes: 2,
    broadsideMissileTubesPort: 3,
    broadsideMissileTubesStbd: 3,
    totalMissileSalvo: 8,
    offensiveLasers: 4,
    offensiveGrasers: 1,
    counterMissileCells: 15,
    pointDefenseLasers: 6, // 2 PD beams
  },
  CL: {
    bowMissileTubes: 0,
    broadsideMissileTubesPort: 6,
    broadsideMissileTubesStbd: 6,
    totalMissileSalvo: 12,
    offensiveLasers: 6,
    offensiveGrasers: 2,
    counterMissileCells: 20,
    pointDefenseLasers: 9, // 3 PD beams
  },
  CR: {
    bowMissileTubes: 4,
    broadsideMissileTubesPort: 8,
    broadsideMissileTubesStbd: 8,
    totalMissileSalvo: 20,
    offensiveLasers: 8,
    offensiveGrasers: 4,
    counterMissileCells: 24,
    pointDefenseLasers: 15, // 5 PD beams
  },
  CH: {
    bowMissileTubes: 2,
    broadsideMissileTubesPort: 8,
    broadsideMissileTubesStbd: 8,
    totalMissileSalvo: 18,
    offensiveLasers: 8,
    offensiveGrasers: 4,
    counterMissileCells: 20,
    pointDefenseLasers: 12, // 4 PD beams
  },
  BC: {
    bowMissileTubes: 6,
    broadsideMissileTubesPort: 11,
    broadsideMissileTubesStbd: 11,
    totalMissileSalvo: 28,
    offensiveLasers: 12,
    offensiveGrasers: 6,
    counterMissileCells: 28,
    pointDefenseLasers: 15, // 5 PD beams
  },
  BB: {
    bowMissileTubes: 8,
    broadsideMissileTubesPort: 16,
    broadsideMissileTubesStbd: 16,
    totalMissileSalvo: 40,
    offensiveLasers: 16,
    offensiveGrasers: 8,
    counterMissileCells: 36,
    pointDefenseLasers: 18, // 6 PD beams
  },
  CV: {
    bowMissileTubes: 8,
    broadsideMissileTubesPort: 14,
    broadsideMissileTubesStbd: 14,
    totalMissileSalvo: 36,
    offensiveLasers: 10,
    offensiveGrasers: 2,
    counterMissileCells: 36,
    pointDefenseLasers: 21, // 7 PD beams
  },
  DN: {
    bowMissileTubes: 12,
    broadsideMissileTubesPort: 24,
    broadsideMissileTubesStbd: 24,
    totalMissileSalvo: 60,
    offensiveLasers: 24,
    offensiveGrasers: 12,
    counterMissileCells: 48,
    pointDefenseLasers: 24, // 8 PD beams
  },
  CVF: {
    bowMissileTubes: 12,
    broadsideMissileTubesPort: 20,
    broadsideMissileTubesStbd: 20,
    totalMissileSalvo: 52,
    offensiveLasers: 14,
    offensiveGrasers: 4,
    counterMissileCells: 48,
    pointDefenseLasers: 24, // 8 PD beams
  },
  MINER: {
    bowMissileTubes: 0,
    broadsideMissileTubesPort: 0,
    broadsideMissileTubesStbd: 0,
    totalMissileSalvo: 0,
    offensiveLasers: 0,
    offensiveGrasers: 0,
    counterMissileCells: 0,
    pointDefenseLasers: 3,
  },
  BUILDER: {
    bowMissileTubes: 0,
    broadsideMissileTubesPort: 0,
    broadsideMissileTubesStbd: 0,
    totalMissileSalvo: 0,
    offensiveLasers: 0,
    offensiveGrasers: 0,
    counterMissileCells: 0,
    pointDefenseLasers: 0,
  },
  HQ: {
    bowMissileTubes: 4,
    broadsideMissileTubesPort: 8,
    broadsideMissileTubesStbd: 8,
    totalMissileSalvo: 20,
    offensiveLasers: 8,
    offensiveGrasers: 4,
    counterMissileCells: 40,
    pointDefenseLasers: 18,
  },
};

// Map full role names directly into SHIP_ARMAMENTS dictionary
SHIP_ARMAMENTS.FRIGATE = SHIP_ARMAMENTS.FG;
SHIP_ARMAMENTS.DESTROYER = SHIP_ARMAMENTS.DD;
SHIP_ARMAMENTS.LIGHT_CRUISER = SHIP_ARMAMENTS.CL;
SHIP_ARMAMENTS.CRUISER = SHIP_ARMAMENTS.CR;
SHIP_ARMAMENTS.GARN_CRUISER = SHIP_ARMAMENTS.CR;
SHIP_ARMAMENTS.HEAVY_CRUISER = SHIP_ARMAMENTS.CH;
SHIP_ARMAMENTS.BATTLECRUISER = SHIP_ARMAMENTS.BC;
SHIP_ARMAMENTS.BATTLESHIP = SHIP_ARMAMENTS.BB;
SHIP_ARMAMENTS.CARRIER = SHIP_ARMAMENTS.CV;
SHIP_ARMAMENTS.CVE = SHIP_ARMAMENTS.CV;
SHIP_ARMAMENTS.ESCORT_CARRIER = SHIP_ARMAMENTS.CV;
SHIP_ARMAMENTS.DREADNOUGHT = SHIP_ARMAMENTS.DN;
SHIP_ARMAMENTS.SUPER_CARRIER = SHIP_ARMAMENTS.CVF;
SHIP_ARMAMENTS.CS = {
  bowMissileTubes: 12,
  broadsideMissileTubesPort: 18,
  broadsideMissileTubesStbd: 18,
  totalMissileSalvo: 48,
  offensiveLasers: 20,
  offensiveGrasers: 10,
  counterMissileCells: 48,
  pointDefenseLasers: 24,
};
SHIP_ARMAMENTS.CITY_SHIP = SHIP_ARMAMENTS.CS;

// Liaal Specialized Missile Freighters: Extreme Salvo Density (28, 56, 110 missiles; 3-volley magazines)
SHIP_ARMAMENTS.LIAAL_LIGHT = {
  bowMissileTubes: 8,
  broadsideMissileTubesPort: 10,
  broadsideMissileTubesStbd: 10,
  totalMissileSalvo: 28,
  offensiveLasers: 1,
  offensiveGrasers: 0,
  counterMissileCells: 4,
  pointDefenseLasers: 3, // 1 PD beam
};
SHIP_ARMAMENTS['L-WS'] = SHIP_ARMAMENTS.LIAAL_LIGHT;

SHIP_ARMAMENTS.LIAAL_MEDIUM = {
  bowMissileTubes: 16,
  broadsideMissileTubesPort: 20,
  broadsideMissileTubesStbd: 20,
  totalMissileSalvo: 56,
  offensiveLasers: 2,
  offensiveGrasers: 0,
  counterMissileCells: 8,
  pointDefenseLasers: 6, // 2 PD beams
};
SHIP_ARMAMENTS['M-WS'] = SHIP_ARMAMENTS.LIAAL_MEDIUM;

SHIP_ARMAMENTS.LIAAL_HEAVY = {
  bowMissileTubes: 30,
  broadsideMissileTubesPort: 40,
  broadsideMissileTubesStbd: 40,
  totalMissileSalvo: 110,
  offensiveLasers: 4,
  offensiveGrasers: 0,
  counterMissileCells: 12,
  pointDefenseLasers: 9, // 3 PD beams
};
SHIP_ARMAMENTS['H-WS'] = SHIP_ARMAMENTS.LIAAL_HEAVY;

/**
 * Resolves explicit hardware armament mounts for any role or naval abbreviation.
 */
export function getShipArmament(roleOrKey: string): ShipArmamentSpec {
  if (SHIP_ARMAMENTS[roleOrKey]) {
    return SHIP_ARMAMENTS[roleOrKey];
  }
  switch (roleOrKey) {
    case 'FRIGATE':
      return SHIP_ARMAMENTS.FG;
    case 'DESTROYER':
      return SHIP_ARMAMENTS.DD;
    case 'LIGHT_CRUISER':
      return SHIP_ARMAMENTS.CL;
    case 'CRUISER':
    case 'GARN_CRUISER':
      return SHIP_ARMAMENTS.CR;
    case 'HEAVY_CRUISER':
      return SHIP_ARMAMENTS.CH;
    case 'BATTLECRUISER':
      return SHIP_ARMAMENTS.BC;
    case 'BATTLESHIP':
      return SHIP_ARMAMENTS.BB;
    case 'CARRIER':
    case 'CV':
    case 'CVE':
    case 'ESCORT_CARRIER':
      return SHIP_ARMAMENTS.CV;
    case 'DREADNOUGHT':
      return SHIP_ARMAMENTS.DN;
    case 'SUPER_CARRIER':
    case 'CVF':
      return SHIP_ARMAMENTS.CVF;
    case 'CS':
    case 'CITY_SHIP':
      return SHIP_ARMAMENTS.CS;
    case 'LIAAL_LIGHT':
    case 'L-WS':
      return SHIP_ARMAMENTS.LIAAL_LIGHT;
    case 'LIAAL_MEDIUM':
    case 'M-WS':
      return SHIP_ARMAMENTS.LIAAL_MEDIUM;
    case 'LIAAL_HEAVY':
    case 'H-WS':
      return SHIP_ARMAMENTS.LIAAL_HEAVY;
    case 'MINER':
      return SHIP_ARMAMENTS.MINER;
    default:
      return SHIP_ARMAMENTS.FG;
  }
}

export function getShipClassKey(shipOrRole: string | { class?: string; role?: string }): string {
  if (typeof shipOrRole === 'string') {
    if (SHIP_ARMAMENTS[shipOrRole]) return shipOrRole;
    switch (shipOrRole) {
      case 'FRIGATE': return 'FG';
      case 'DESTROYER': return 'DD';
      case 'LIGHT_CRUISER': return 'CL';
      case 'CRUISER':
      case 'GARN_CRUISER': return 'CR';
      case 'HEAVY_CRUISER': return 'CH';
      case 'BATTLECRUISER': return 'BC';
      case 'BATTLESHIP': return 'BB';
      case 'CARRIER':
      case 'ESCORT_CARRIER': return 'CV';
      case 'DREADNOUGHT': return 'DN';
      case 'SUPER_CARRIER': return 'CVF';
      case 'CS':
      case 'CITY_SHIP': return 'CS';
      case 'LIAAL_LIGHT':
      case 'L-WS': return 'L-WS';
      case 'LIAAL_MEDIUM':
      case 'M-WS': return 'M-WS';
      case 'LIAAL_HEAVY':
      case 'H-WS': return 'H-WS';
      case 'MINER': return 'MINER';
      case 'BUILDER': return 'BUILDER';
      default: return 'FG';
    }
  }
  if (shipOrRole.class && SHIP_ARMAMENTS[shipOrRole.class]) {
    return shipOrRole.class;
  }
  return getShipClassKey(shipOrRole.role || 'FRIGATE');
}

/**
 * Applies explicit hardware armament mounts to a ship entity.
 */
export function applyShipArmament(ship: Partial<ShipEntity>, role: string): void {
  const arm = getShipArmament(role);
  const classKey = getShipClassKey(role);
  ship.class = classKey;
  ship.bowMissileTubes = arm.bowMissileTubes;
  ship.broadsideMissileTubesPort = arm.broadsideMissileTubesPort;
  ship.broadsideMissileTubesStbd = arm.broadsideMissileTubesStbd;
  ship.totalMissileSalvo = arm.totalMissileSalvo;
  ship.offensiveLasers = arm.offensiveLasers;
  ship.offensiveGrasers = arm.offensiveGrasers;
  ship.counterMissileCells = arm.counterMissileCells;
  ship.pointDefenseLasers = arm.pointDefenseLasers;
  ship.missileTubes = arm.totalMissileSalvo;
  ship.pdBeams = Math.max(1, Math.min(8, Math.floor(arm.pointDefenseLasers / 3)));
  ship.counterMissilesPerSalvo = Math.max(1, Math.floor(arm.counterMissileCells / 4));

  // Liaal freighters dump massive holds slowly (4.5s / 5.0s / 5.5s); standard ships cycle every 2.4s-3.0s
  if (classKey === 'L-WS' || role === 'LIAAL_LIGHT') {
    ship.baseSalvoCooldownTicks = 135; // 4.5s
    ship.warheadClass = 'MEDIUM';
  } else if (classKey === 'M-WS' || role === 'LIAAL_MEDIUM') {
    ship.baseSalvoCooldownTicks = 150; // 5.0s
    ship.warheadClass = 'MEDIUM';
  } else if (classKey === 'H-WS' || role === 'LIAAL_HEAVY') {
    ship.baseSalvoCooldownTicks = 165; // 5.5s
    ship.warheadClass = 'HEAVY';
  } else if (classKey === 'FG' || classKey === 'DD') {
    ship.baseSalvoCooldownTicks = ship.baseSalvoCooldownTicks ?? 66; // 2.2s
    ship.warheadClass = 'LIGHT';
  } else if (classKey === 'CL' || classKey === 'CR' || classKey === 'CH') {
    ship.baseSalvoCooldownTicks = ship.baseSalvoCooldownTicks ?? 75; // 2.5s
    ship.warheadClass = 'MEDIUM';
  } else {
    ship.baseSalvoCooldownTicks = ship.baseSalvoCooldownTicks ?? 84; // 2.8s
    ship.warheadClass = 'HEAVY';
  }

  ship.salvoCooldownTicksRemaining = ship.salvoCooldownTicksRemaining ?? 0;
  if (classKey === 'CV' || classKey === 'CVE' || role === 'CARRIER') {
    ship.missileRange = 3240; // +35% standoff carrier ordnance reach over 2,400km baseline
  } else if (classKey === 'CVF' || role === 'SUPER_CARRIER') {
    ship.missileRange = 3720; // +55% super-carrier standoff reach over 2,400km baseline
  } else {
    ship.missileRange = BASE_TACTICAL_RANGES.missileLockRangeKm;
  }
  ship.sensorRange = BASE_TACTICAL_RANGES.sensorRangeKm;
  ship.pdplaRange = BASE_TACTICAL_RANGES.pointDefenseRangeKm;
}

export function getShipHullSpec(roleOrEntity: ShipRole | { role?: string; id?: string }): ShipHullSpec {
  let role: string = 'FRIGATE';
  if (typeof roleOrEntity === 'string') {
    role = roleOrEntity;
  } else if (roleOrEntity && typeof roleOrEntity.role === 'string') {
    role = roleOrEntity.role;
  }

  // Handle miner or bastion id hints
  if (typeof roleOrEntity === 'object' && roleOrEntity?.id) {
    if (roleOrEntity.id.includes('miner') || roleOrEntity.id.includes('prospector')) {
      role = 'MINER';
    } else if (roleOrEntity.id.includes('bastion')) {
      role = 'BASTION';
    } else if (roleOrEntity.id.includes('builder')) {
      role = 'BUILDER';
    } else if (roleOrEntity.id.includes('hq')) {
      role = 'HQ';
    }
  }

  return (
    SHIP_HULL_SPECS[role] || {
      role: 'FRIGATE',
      navalAbbr: 'FG',
      className: 'Frigate',
      relativeLengthPct: 0.15,
      renderedLengthPx: 18,
      selectionRadiusPx: 10,
      baseRadius: 6,
    }
  );
}

export {
  type ShipKinematicsSpec,
  SHIP_KINEMATICS,
  getShipKinematics,
  applyShipKinematics,
} from './kinematics';

export interface ShipPrototype {
  id?: string;
  name: string;
  role: ShipRole;
  neridiumCost: number;
  costM?: number;
  costO?: number;
  cost?: { ore?: number; metallic?: number; organic?: number; neridium?: number };
  category?: string;
  isShip?: boolean;
  [key: string]: any;
}

export function getShipNeridiumCost(roleOrCodeOrId: string): number {
  const key = (roleOrCodeOrId || '').toUpperCase().trim();
  switch (key) {
    case 'FRIGATE':
    case 'FG':
    case 'CORVETTE':
    case 'SCOUT':
    case 'VANGUARD':
      return 1;
    case 'DESTROYER':
    case 'DD':
      return 3;
    case 'LIGHT_CRUISER':
    case 'CL':
    case 'CRUISER':
    case 'CR':
    case 'GARN_CRUISER':
      return 8;
    case 'HEAVY_CRUISER':
    case 'CH':
      return 16;
    case 'ESCORT_CARRIER':
    case 'CVE':
      return 16;
    case 'BATTLECRUISER':
    case 'BC':
      return 24;
    case 'BATTLESHIP':
    case 'BB':
      return 34;
    case 'CARRIER':
    case 'CV':
    case 'STANDARD_CARRIER':
      return 34;
    case 'DREADNOUGHT':
    case 'DN':
      return 45;
    case 'SUPER_CARRIER':
    case 'CVF':
    case 'FLEET_CARRIER':
      return 50;
    case 'CITY_SHIP':
    case 'CS':
      return 100;
    case 'LIAAL_LIGHT':
    case 'L-WS':
    case 'L_WS':
      return 3;
    case 'LIAAL_MEDIUM':
    case 'M-WS':
    case 'M_WS':
      return 8;
    case 'LIAAL_HEAVY':
    case 'H-WS':
    case 'H_WS':
      return 24;
    case 'MINER':
    case 'MN':
    case 'BUILDER':
    case 'COLLIER':
    case 'COL':
    case 'TANKER':
    case 'TNK':
    case 'REPAIR':
    case 'REP':
    case 'REP_SHIP':
    case 'SCRAP':
    case 'SALVAGER':
    case 'SCP':
    case 'CARGO':
    case 'HQ':
      return 0;
    default:
      return 0;
  }
}

export interface ShipConfig {
  id: string;
  name: string;
  class: string;
  role: ShipRole;
  requiredShipyardTier: 'HQ_INTEGRATED' | 'SY_LIGHT' | 'SY_MEDIUM' | 'SY_HEAVY' | string;
  techPrereqId: string;
  costM: number;
  costO: number;
  neridiumCost: number;
  buildTicks: number;
  specs?: any;
  description?: string;
}

export const SHIP_CONFIGS: Record<string, ShipConfig> = {
  FG: {
    id: 'FG',
    name: 'Frigate',
    class: 'FG',
    role: 'FRIGATE',
    requiredShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    costM: 200,
    costO: 45,
    neridiumCost: 1,
    buildTicks: 10,
    specs: { hull: 1000, shield: 600, tubes: 4, missilesMax: 80, pdBeams: 1, speed: 1800, range: 1050 },
    description: 'Light screening escort with 4-tube light missile salvo (80-round magazine) and point-defense laser.',
  },
  FRIGATE: {
    id: 'FG',
    name: 'Frigate',
    class: 'FG',
    role: 'FRIGATE',
    requiredShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    costM: 200,
    costO: 45,
    neridiumCost: 1,
    buildTicks: 10,
    specs: { hull: 1000, shield: 600, tubes: 4, missilesMax: 80, pdBeams: 1, speed: 1800, range: 1050 },
    description: 'Light screening escort with 4-tube light missile salvo (80-round magazine) and point-defense laser.',
  },
  DD: {
    id: 'DD',
    name: 'Destroyer',
    class: 'DD',
    role: 'DESTROYER',
    requiredShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: 'mil-t1',
    costM: 800,
    costO: 230,
    neridiumCost: 3,
    buildTicks: 18,
    specs: { hull: 1800, shield: 1000, tubes: 8, missilesMax: 160, pdBeams: 2, speed: 1500, range: 1050 },
    description: 'Guided missile destroyer with 8-tube salvo (160-round magazine) and twin point-defense arrays.',
  },
  DESTROYER: {
    id: 'DD',
    name: 'Destroyer',
    class: 'DD',
    role: 'DESTROYER',
    requiredShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: 'mil-t1',
    costM: 800,
    costO: 230,
    neridiumCost: 3,
    buildTicks: 18,
    specs: { hull: 1800, shield: 1000, tubes: 8, missilesMax: 160, pdBeams: 2, speed: 1500, range: 1050 },
    description: 'Guided missile destroyer with 8-tube salvo (160-round magazine) and twin point-defense arrays.',
  },
  CL: {
    id: 'CL',
    name: 'Light Cruiser',
    class: 'CL',
    role: 'LIGHT_CRUISER',
    requiredShipyardTier: 'SY_LIGHT',
    techPrereqId: 'mil-t2',
    costM: 2500,
    costO: 650,
    neridiumCost: 8,
    buildTicks: 25,
    specs: { hull: 3200, shield: 1800, tubes: 12, missilesMax: 240, pdBeams: 3, speed: 1200, range: 1150 },
    description: 'Combat cruiser screen with 12-tube medium salvo (240-round magazine) and 3 PDPLA arrays.',
  },
  LIGHT_CRUISER: {
    id: 'CL',
    name: 'Light Cruiser',
    class: 'CL',
    role: 'LIGHT_CRUISER',
    requiredShipyardTier: 'SY_LIGHT',
    techPrereqId: 'mil-t2',
    costM: 2500,
    costO: 650,
    neridiumCost: 8,
    buildTicks: 25,
    specs: { hull: 3200, shield: 1800, tubes: 12, missilesMax: 240, pdBeams: 3, speed: 1200, range: 1150 },
    description: 'Combat cruiser screen with 12-tube medium salvo (240-round magazine) and 3 PDPLA arrays.',
  },
  CR: {
    id: 'CR',
    name: 'Garn Line Cruiser',
    class: 'CR',
    role: 'CRUISER',
    requiredShipyardTier: 'SY_LIGHT',
    techPrereqId: 'mil-t2',
    costM: 4200,
    costO: 1100,
    neridiumCost: 8,
    buildTicks: 32,
    specs: { hull: 4600, shield: 2500, tubes: 20, missilesMax: 400, pdBeams: 5, speed: 1080, range: 1150 },
    description: 'Unified Garn fortress cruiser replacing Light & Heavy Cruisers with heavy armor, 5 PD arrays, and 20-tube salvos.',
  },
  CRUISER: {
    id: 'CR',
    name: 'Garn Line Cruiser',
    class: 'CR',
    role: 'CRUISER',
    requiredShipyardTier: 'SY_LIGHT',
    techPrereqId: 'mil-t2',
    costM: 4200,
    costO: 1100,
    neridiumCost: 8,
    buildTicks: 32,
    specs: { hull: 4600, shield: 2500, tubes: 20, missilesMax: 400, pdBeams: 5, speed: 1080, range: 1150 },
    description: 'Unified Garn fortress cruiser replacing Light & Heavy Cruisers with heavy armor, 5 PD arrays, and 20-tube salvos.',
  },
  GARN_CRUISER: {
    id: 'CR',
    name: 'Garn Line Cruiser',
    class: 'CR',
    role: 'CRUISER',
    requiredShipyardTier: 'SY_LIGHT',
    techPrereqId: 'mil-t2',
    costM: 4200,
    costO: 1100,
    neridiumCost: 8,
    buildTicks: 32,
    specs: { hull: 4600, shield: 2500, tubes: 20, missilesMax: 400, pdBeams: 5, speed: 1080, range: 1150 },
    description: 'Unified Garn fortress cruiser replacing Light & Heavy Cruisers with heavy armor, 5 PD arrays, and 20-tube salvos.',
  },
  CH: {
    id: 'CH',
    name: 'Heavy Cruiser',
    class: 'CH',
    role: 'HEAVY_CRUISER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t4',
    costM: 5000,
    costO: 1200,
    neridiumCost: 16,
    buildTicks: 35,
    specs: { hull: 5200, shield: 2900, tubes: 18, missilesMax: 360, pdBeams: 4, speed: 950, range: 1200 },
    description: 'Vanguard strike cruiser mounting an 18-tube medium salvo (360-round magazine), 8 lasers, and 4 grasers.',
  },
  HEAVY_CRUISER: {
    id: 'CH',
    name: 'Heavy Cruiser',
    class: 'CH',
    role: 'HEAVY_CRUISER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t4',
    costM: 5000,
    costO: 1200,
    neridiumCost: 16,
    buildTicks: 35,
    specs: { hull: 5200, shield: 2900, tubes: 18, missilesMax: 360, pdBeams: 4, speed: 950, range: 1200 },
    description: 'Vanguard strike cruiser mounting an 18-tube medium salvo (360-round magazine), 8 lasers, and 4 grasers.',
  },
  CVE: {
    id: 'CVE',
    name: 'Escort Carrier',
    class: 'CVE',
    role: 'CARRIER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t8',
    costM: 6000,
    costO: 1500,
    neridiumCost: 16,
    buildTicks: 40,
    specs: { hull: 6000, shield: 4000, tubes: 24, missilesMax: 432, pdBeams: 5, speed: 750, range: 1500 },
    description: 'Novan escort carrier hull projecting extended-range heavy standoff ordnance.',
  },
  ESCORT_CARRIER: {
    id: 'CVE',
    name: 'Escort Carrier',
    class: 'CVE',
    role: 'CARRIER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t8',
    costM: 6000,
    costO: 1500,
    neridiumCost: 16,
    buildTicks: 40,
    specs: { hull: 6000, shield: 4000, tubes: 24, missilesMax: 432, pdBeams: 5, speed: 750, range: 1500 },
    description: 'Novan escort carrier hull projecting extended-range heavy standoff ordnance.',
  },
  BC: {
    id: 'BC',
    name: 'Battlecruiser',
    class: 'BC',
    role: 'BATTLECRUISER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t6',
    costM: 8500,
    costO: 1800,
    neridiumCost: 24,
    buildTicks: 45,
    specs: { hull: 7800, shield: 4200, tubes: 28, missilesMax: 504, pdBeams: 5, speed: 800, range: 1250 },
    description: 'Capital raider packing a 28-tube heavy salvo (504-round magazine), 12 lasers, and 6 grasers.',
  },
  BATTLECRUISER: {
    id: 'BC',
    name: 'Battlecruiser',
    class: 'BC',
    role: 'BATTLECRUISER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t6',
    costM: 8500,
    costO: 1800,
    neridiumCost: 24,
    buildTicks: 45,
    specs: { hull: 7800, shield: 4200, tubes: 28, missilesMax: 504, pdBeams: 5, speed: 800, range: 1250 },
    description: 'Capital raider packing a 28-tube heavy salvo (504-round magazine), 12 lasers, and 6 grasers.',
  },
  BB: {
    id: 'BB',
    name: 'Battleship',
    class: 'BB',
    role: 'BATTLESHIP',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    costM: 14000,
    costO: 3000,
    neridiumCost: 34,
    buildTicks: 60,
    specs: { hull: 12000, shield: 6500, tubes: 40, missilesMax: 720, pdBeams: 6, speed: 650, range: 1400 },
    description: 'Line battleship citadel with 40-tube heavy salvo (720-round magazine), 16 lasers, and 8 grasers.',
  },
  BATTLESHIP: {
    id: 'BB',
    name: 'Battleship',
    class: 'BB',
    role: 'BATTLESHIP',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    costM: 14000,
    costO: 3000,
    neridiumCost: 34,
    buildTicks: 60,
    specs: { hull: 12000, shield: 6500, tubes: 40, missilesMax: 720, pdBeams: 6, speed: 650, range: 1400 },
    description: 'Line battleship citadel with 40-tube heavy salvo (720-round magazine), 16 lasers, and 8 grasers.',
  },
  DN: {
    id: 'DN',
    name: 'Dreadnought',
    class: 'DN',
    role: 'DREADNOUGHT',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    costM: 25000,
    costO: 5000,
    neridiumCost: 45,
    buildTicks: 90,
    specs: { hull: 18000, shield: 9500, tubes: 60, missilesMax: 960, pdBeams: 8, speed: 500, range: 1500 },
    description: 'Apex fleet command vessel with 60-tube heavy salvo (960-round magazine), 24 lasers, and 12 grasers.',
  },
  DREADNOUGHT: {
    id: 'DN',
    name: 'Dreadnought',
    class: 'DN',
    role: 'DREADNOUGHT',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    costM: 25000,
    costO: 5000,
    neridiumCost: 45,
    buildTicks: 90,
    specs: { hull: 18000, shield: 9500, tubes: 60, missilesMax: 960, pdBeams: 8, speed: 500, range: 1500 },
    description: 'Apex fleet command vessel with 60-tube heavy salvo (960-round magazine), 24 lasers, and 12 grasers.',
  },
  MINER: {
    id: 'MINER',
    name: 'Autonomous Miner',
    class: 'MINER',
    role: 'MINER',
    requiredShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    costM: 1500,
    costO: 400,
    neridiumCost: 0,
    buildTicks: 25,
    specs: { hull: 650, shield: 300, tubes: 0, missilesMax: 0, pdBeams: 1, speed: 900, range: 0 },
    description: 'Autonomous ore extraction vessel with laser drill and 1,000-unit cargo hold.',
  },
  MN: {
    id: 'MINER',
    name: 'Autonomous Miner',
    class: 'MINER',
    role: 'MINER',
    requiredShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    costM: 1500,
    costO: 400,
    neridiumCost: 0,
    buildTicks: 25,
    specs: { hull: 650, shield: 300, tubes: 0, missilesMax: 0, pdBeams: 1, speed: 900, range: 0 },
    description: 'Autonomous ore extraction vessel with laser drill and 1,000-unit cargo hold.',
  },
  COLLIER: {
    id: 'COLLIER',
    name: 'Fleet Collier',
    class: 'COLLIER',
    role: 'COLLIER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 3500,
    costO: 900,
    neridiumCost: 0,
    buildTicks: 28,
    specs: { hull: 1800, shield: 1100, tubes: 0, missilesMax: 2000, pdBeams: 2, speed: 750, range: 0 },
    description: 'Fleet replenishment collier carrying 2,000 missiles for underway magazine restocking.',
  },
  COL: {
    id: 'COLLIER',
    name: 'Fleet Collier',
    class: 'COLLIER',
    role: 'COLLIER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 3500,
    costO: 900,
    neridiumCost: 0,
    buildTicks: 28,
    specs: { hull: 1800, shield: 1100, tubes: 0, missilesMax: 2000, pdBeams: 2, speed: 750, range: 0 },
    description: 'Fleet replenishment collier carrying 2,000 missiles for underway magazine restocking.',
  },
  TANKER: {
    id: 'TANKER',
    name: 'Fuel Tanker',
    class: 'TANKER',
    role: 'TANKER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 3200,
    costO: 1100,
    neridiumCost: 0,
    buildTicks: 28,
    specs: { hull: 1700, shield: 1000, tubes: 0, missilesMax: 0, pdBeams: 2, speed: 700, range: 0 },
    description: 'Mobile fuel tanker transferring liquid hydrogen propellant to fleet warships.',
  },
  TNK: {
    id: 'TANKER',
    name: 'Fuel Tanker',
    class: 'TANKER',
    role: 'TANKER',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 3200,
    costO: 1100,
    neridiumCost: 0,
    buildTicks: 28,
    specs: { hull: 1700, shield: 1000, tubes: 0, missilesMax: 0, pdBeams: 2, speed: 700, range: 0 },
    description: 'Mobile fuel tanker transferring liquid hydrogen propellant to fleet warships.',
  },
  REP_SHIP: {
    id: 'REP_SHIP',
    name: 'Fleet Repair Ship',
    class: 'REP_SHIP',
    role: 'REPAIR',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 4200,
    costO: 1400,
    neridiumCost: 0,
    buildTicks: 32,
    specs: { hull: 2200, shield: 1400, tubes: 0, missilesMax: 0, pdBeams: 2, speed: 750, range: 0 },
    description: 'Dedicated fleet maintenance tender providing field hull repairs.',
  },
  REPAIR: {
    id: 'REP_SHIP',
    name: 'Fleet Repair Ship',
    class: 'REP_SHIP',
    role: 'REPAIR',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 4200,
    costO: 1400,
    neridiumCost: 0,
    buildTicks: 32,
    specs: { hull: 2200, shield: 1400, tubes: 0, missilesMax: 0, pdBeams: 2, speed: 750, range: 0 },
    description: 'Dedicated fleet maintenance tender providing field hull repairs.',
  },
  REP: {
    id: 'REP_SHIP',
    name: 'Fleet Repair Ship',
    class: 'REP_SHIP',
    role: 'REPAIR',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 4200,
    costO: 1400,
    neridiumCost: 0,
    buildTicks: 32,
    specs: { hull: 2200, shield: 1400, tubes: 0, missilesMax: 0, pdBeams: 2, speed: 750, range: 0 },
    description: 'Dedicated fleet maintenance tender providing field hull repairs.',
  },
  SALVAGER: {
    id: 'SALVAGER',
    name: 'Salvager',
    class: 'SALVAGER',
    role: 'SCRAP',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 3000,
    costO: 800,
    neridiumCost: 0,
    buildTicks: 24,
    specs: { hull: 1600, shield: 900, tubes: 0, missilesMax: 0, pdBeams: 1, speed: 700, range: 0 },
    description: 'Autonomous battlefield recovery vessel harvesting scrap and alloy.',
  },
  SCRAP: {
    id: 'SALVAGER',
    name: 'Salvager',
    class: 'SALVAGER',
    role: 'SCRAP',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 3000,
    costO: 800,
    neridiumCost: 0,
    buildTicks: 24,
    specs: { hull: 1600, shield: 900, tubes: 0, missilesMax: 0, pdBeams: 1, speed: 700, range: 0 },
    description: 'Autonomous battlefield recovery vessel harvesting scrap and alloy.',
  },
  SCP: {
    id: 'SALVAGER',
    name: 'Salvager',
    class: 'SALVAGER',
    role: 'SCRAP',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: '',
    costM: 3000,
    costO: 800,
    neridiumCost: 0,
    buildTicks: 24,
    specs: { hull: 1600, shield: 900, tubes: 0, missilesMax: 0, pdBeams: 1, speed: 700, range: 0 },
    description: 'Autonomous battlefield recovery vessel harvesting scrap and alloy.',
  },
  CV: {
    id: 'CV',
    name: 'Fleet Carrier',
    class: 'CV',
    role: 'CARRIER',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    costM: 28000,
    costO: 6500,
    neridiumCost: 34,
    buildTicks: 80,
    specs: { hull: 9500, shield: 6500, tubes: 36, missilesMax: 648, pdBeams: 7, speed: 680, range: 1650 },
    description: 'Novan exclusive standoff strike carrier firing 36 heavy missiles out to 1,650km (648-round magazine).',
  },
  CARRIER: {
    id: 'CV',
    name: 'Fleet Carrier',
    class: 'CV',
    role: 'CARRIER',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    costM: 28000,
    costO: 6500,
    neridiumCost: 34,
    buildTicks: 80,
    specs: { hull: 9500, shield: 6500, tubes: 36, missilesMax: 648, pdBeams: 7, speed: 680, range: 1650 },
    description: 'Novan exclusive standoff strike carrier firing 36 heavy missiles out to 1,650km (648-round magazine).',
  },
  CVF: {
    id: 'CVF',
    name: 'Super-Carrier',
    class: 'CVF',
    role: 'SUPER_CARRIER',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    costM: 38000,
    costO: 9000,
    neridiumCost: 50,
    buildTicks: 110,
    specs: { hull: 15000, shield: 10000, tubes: 52, missilesMax: 936, pdBeams: 8, speed: 520, range: 1850 },
    description: 'Novan apex super-carrier projecting 52-missile heavy salvos out to 1,850km (936-round magazine).',
  },
  SUPER_CARRIER: {
    id: 'CVF',
    name: 'Super-Carrier',
    class: 'CVF',
    role: 'SUPER_CARRIER',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    costM: 38000,
    costO: 9000,
    neridiumCost: 50,
    buildTicks: 110,
    specs: { hull: 15000, shield: 10000, tubes: 52, missilesMax: 936, pdBeams: 8, speed: 520, range: 1850 },
    description: 'Novan apex super-carrier projecting 52-missile heavy salvos out to 1,850km (936-round magazine).',
  },
  CS: {
    id: 'CS',
    name: 'City Ship',
    class: 'CS',
    role: 'CITY_SHIP',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    costM: 52000,
    costO: 16000,
    neridiumCost: 100,
    buildTicks: 140,
    specs: { hull: 24000, shield: 16000, tubes: 48, missilesMax: 960, pdBeams: 8, speed: 420, range: 1500 },
    description: 'Yestiri Tier 10 jump-capable apex mobile civilization fortress requiring 100 Neridium.',
  },
  CITY_SHIP: {
    id: 'CS',
    name: 'City Ship',
    class: 'CS',
    role: 'CITY_SHIP',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t10',
    costM: 52000,
    costO: 16000,
    neridiumCost: 100,
    buildTicks: 140,
    specs: { hull: 24000, shield: 16000, tubes: 48, missilesMax: 960, pdBeams: 8, speed: 420, range: 1500 },
    description: 'Yestiri Tier 10 jump-capable apex mobile civilization fortress requiring 100 Neridium.',
  },
  LIAAL_LIGHT: {
    id: 'LIAAL_LIGHT',
    name: 'Liaal Light Warship',
    class: 'L-WS',
    role: 'LIAAL_LIGHT',
    requiredShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    costM: 1800,
    costO: 500,
    neridiumCost: 3,
    buildTicks: 18,
    specs: { hull: 750, shield: 350, tubes: 28, missilesMax: 84, pdBeams: 1, speed: 1600, range: 1200 },
    description: 'Converted Liaal missile freighter dumping 28 medium missiles per volley (3-volley 84-round magazine; fragile hull).',
  },
  'L-WS': {
    id: 'LIAAL_LIGHT',
    name: 'Liaal Light Warship',
    class: 'L-WS',
    role: 'LIAAL_LIGHT',
    requiredShipyardTier: 'HQ_INTEGRATED',
    techPrereqId: '',
    costM: 1800,
    costO: 500,
    neridiumCost: 3,
    buildTicks: 18,
    specs: { hull: 750, shield: 350, tubes: 28, missilesMax: 84, pdBeams: 1, speed: 1600, range: 1200 },
    description: 'Converted Liaal missile freighter dumping 28 medium missiles per volley (3-volley 84-round magazine; fragile hull).',
  },
  LIAAL_MEDIUM: {
    id: 'LIAAL_MEDIUM',
    name: 'Liaal Medium Warship',
    class: 'M-WS',
    role: 'LIAAL_MEDIUM',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t4',
    costM: 4800,
    costO: 1200,
    neridiumCost: 8,
    buildTicks: 32,
    specs: { hull: 1800, shield: 850, tubes: 56, missilesMax: 168, pdBeams: 2, speed: 1250, range: 1250 },
    description: 'Converted Liaal bulk freighter dumping 56 medium missiles per volley (3-volley 168-round magazine; requires Collier support).',
  },
  'M-WS': {
    id: 'LIAAL_MEDIUM',
    name: 'Liaal Medium Warship',
    class: 'M-WS',
    role: 'LIAAL_MEDIUM',
    requiredShipyardTier: 'SY_MEDIUM',
    techPrereqId: 'mil-t4',
    costM: 4800,
    costO: 1200,
    neridiumCost: 8,
    buildTicks: 32,
    specs: { hull: 1800, shield: 850, tubes: 56, missilesMax: 168, pdBeams: 2, speed: 1250, range: 1250 },
    description: 'Converted Liaal bulk freighter dumping 56 medium missiles per volley (3-volley 168-round magazine; requires Collier support).',
  },
  LIAAL_HEAVY: {
    id: 'LIAAL_HEAVY',
    name: 'Liaal Heavy Warship',
    class: 'H-WS',
    role: 'LIAAL_HEAVY',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    costM: 15000,
    costO: 3800,
    neridiumCost: 24,
    buildTicks: 65,
    specs: { hull: 4200, shield: 1900, tubes: 110, missilesMax: 330, pdBeams: 3, speed: 750, range: 1350 },
    description: 'Super-freighter arsenal ship dumping 110 heavy missiles per volley (3-volley 330-round magazine; glass-cannon framing).',
  },
  'H-WS': {
    id: 'LIAAL_HEAVY',
    name: 'Liaal Heavy Warship',
    class: 'H-WS',
    role: 'LIAAL_HEAVY',
    requiredShipyardTier: 'SY_HEAVY',
    techPrereqId: 'mil-t8',
    costM: 15000,
    costO: 3800,
    neridiumCost: 24,
    buildTicks: 65,
    specs: { hull: 4200, shield: 1900, tubes: 110, missilesMax: 330, pdBeams: 3, speed: 750, range: 1350 },
    description: 'Super-freighter arsenal ship dumping 110 heavy missiles per volley (3-volley 330-round magazine; glass-cannon framing).',
  },
};

export interface ShipPrototypeDefinition {
  id?: string;
  name: string;
  role: ShipRole;
  faction?: string;
  neridiumCost: number;
  cruiseSpeed: number;
  maxSpeed: number;
  hp: number;
  shield: number;
  fuelH2: number;
  baseHullHp?: number;
  baseShieldHp?: number;
  baseSpeed?: number;
  acceleration?: number;
  turnRate?: number;
  cost?: {
    ore?: number;
    metallic?: number;
    organic?: number;
    neridium?: number;
    productionTicks?: number;
  };
  baseRadar?: number;
  basePassive?: number;
  missileTubes?: number;
  missilesMax?: number;
  counterMissilesMax?: number;
  pdBeams?: number;
  massRating?: number;
  baseRadius?: number;
  weapons?: any;
}

export type ShipPrototypeDef = ShipPrototypeDefinition;

export const GARN_CRUISER_PROTOTYPE: ShipPrototypeDefinition = {
  id: 'garn-cruiser',
  name: 'Garn Line Cruiser',
  faction: 'GARN',
  role: 'CRUISER',
  baseHullHp: 4600,         // Raw 4,600 -> 7,590 w/ Garn 1.65x Hull
  baseShieldHp: 2500,       // Raw 2,500 -> 3,375 w/ Garn 1.35x Shield
  baseSpeed: 1080,
  acceleration: 225,
  turnRate: 0.03,
  cost: {
    metallic: 4200,
    organic: 1100,
    neridium: 8,
    productionTicks: 960    // 32s build time
  },
  weapons: {
    missileTubes: 20,
    laserTurrets: 8,
    graserTurrets: 4,
    pdTurrets: 15
  },
  neridiumCost: 8,
  hp: 4600,
  shield: 2500,
  cruiseSpeed: 740,
  maxSpeed: 1080,
  fuelH2: 2400,
  baseRadar: 10000,
  basePassive: 30000,
  missileTubes: 20,
  missilesMax: 400,
  counterMissilesMax: 130,
  pdBeams: 5,
  massRating: 58000,
  baseRadius: 12.0,
};

export const YESTIRI_CITY_SHIP_PROTOTYPE: ShipPrototypeDefinition = {
  id: 'yestiri-city-ship',
  name: 'Yestiri City Ship',
  faction: 'YESTIRI',
  role: 'CITY_SHIP',
  baseHullHp: 24000,
  baseShieldHp: 16000,
  baseSpeed: 420,
  acceleration: 60,
  turnRate: 0.015,
  cost: {
    metallic: 52000,
    organic: 16000,
    neridium: 100,
    productionTicks: 4200
  },
  weapons: {
    missileTubes: 48,
    laserTurrets: 20,
    graserTurrets: 10,
    pdTurrets: 24
  },
  neridiumCost: 100,
  hp: 24000,
  shield: 16000,
  cruiseSpeed: 280,
  maxSpeed: 420,
  fuelH2: 12000,
  baseRadar: 25000,
  basePassive: 60000,
  missileTubes: 48,
  missilesMax: 960,
  counterMissilesMax: 450,
  pdBeams: 8,
  massRating: 450000,
  baseRadius: 36.0,
};

export function resolveShipPrototype(role: string, faction?: string): ShipPrototypeDefinition {
  if (faction === 'GARN' && (role === 'LIGHT_CRUISER' || role === 'HEAVY_CRUISER' || role === 'CRUISER' || role === 'CR' || role === 'GARN_CRUISER')) {
    return GARN_CRUISER_PROTOTYPE;
  }
  if (faction === 'YESTIRI' && (role === 'CITY_SHIP' || role === 'CS')) {
    return YESTIRI_CITY_SHIP_PROTOTYPE;
  }
  return SHIP_PROTOTYPES[role] || SHIP_PROTOTYPES.FRIGATE;
}

export const SHIP_PROTOTYPES: Record<string, ShipPrototypeDefinition> = {
  FRIGATE: {
    name: 'Frigate',
    role: 'FRIGATE',
    neridiumCost: 1,
    cruiseSpeed: 1200,
    maxSpeed: 1800,
    hp: 1000,
    shield: 600,
    fuelH2: 1000,
    baseRadar: 6000,
    basePassive: 18000,
    missileTubes: 4,
    missilesMax: 80,
    counterMissilesMax: 20,
    pdBeams: 1,
    massRating: 18000,
    baseRadius: 4,
  },
  CORVETTE: {
    name: 'Corvette',
    role: 'FRIGATE',
    neridiumCost: 1,
    cruiseSpeed: 1300,
    maxSpeed: 1950,
    hp: 800,
    shield: 450,
    fuelH2: 800,
    baseRadar: 8000,
    basePassive: 24000,
    missileTubes: 4,
    missilesMax: 64,
    counterMissilesMax: 16,
    pdBeams: 1,
    massRating: 12000,
    baseRadius: 3,
  },
  SCOUT: {
    name: 'Scout',
    role: 'SCOUT' as ShipRole,
    neridiumCost: 1,
    cruiseSpeed: 1400,
    maxSpeed: 2100,
    hp: 700,
    shield: 400,
    fuelH2: 1200,
    baseRadar: 9000,
    basePassive: 27000,
    missileTubes: 2,
    missilesMax: 40,
    counterMissilesMax: 16,
    pdBeams: 1,
    massRating: 10000,
    baseRadius: 3,
  },
  MINER: {
    name: 'Miner',
    role: 'MINER',
    neridiumCost: 0,
    cruiseSpeed: 600,
    maxSpeed: 900,
    hp: 650,
    shield: 300,
    fuelH2: 1500,
    baseRadar: 6000,
    basePassive: 18000,
    missileTubes: 0,
    missilesMax: 0,
    counterMissilesMax: 10,
    pdBeams: 1,
    massRating: 25000,
    baseRadius: 5,
  },
  CARGO: {
    name: 'Cargo',
    role: 'CARGO',
    neridiumCost: 0,
    cruiseSpeed: 550,
    maxSpeed: 800,
    hp: 1600,
    shield: 600,
    fuelH2: 2000,
    baseRadar: 6000,
    basePassive: 18000,
    missileTubes: 0,
    missilesMax: 0,
    counterMissilesMax: 20,
    pdBeams: 1,
    massRating: 35000,
    baseRadius: 6,
  },
  DESTROYER: {
    name: 'Destroyer',
    role: 'DESTROYER',
    neridiumCost: 3,
    cruiseSpeed: 1050,
    maxSpeed: 1500,
    hp: 1800,
    shield: 1000,
    fuelH2: 1500,
    baseRadar: 6000,
    basePassive: 18000,
    missileTubes: 8,
    missilesMax: 160,
    counterMissilesMax: 40,
    pdBeams: 2,
    massRating: 32000,
    baseRadius: 6.33,
  },
  LIGHT_CRUISER: {
    name: 'Light Cruiser',
    role: 'LIGHT_CRUISER',
    neridiumCost: 8,
    cruiseSpeed: 800,
    maxSpeed: 1200,
    hp: 3200,
    shield: 1800,
    fuelH2: 2000,
    baseRadar: 10000,
    basePassive: 30000,
    missileTubes: 12,
    missilesMax: 240,
    counterMissilesMax: 70,
    pdBeams: 3,
    massRating: 48000,
    baseRadius: 9.33,
  },
  CRUISER: GARN_CRUISER_PROTOTYPE,
  GARN_CRUISER: GARN_CRUISER_PROTOTYPE,
  HEAVY_CRUISER: {
    name: 'Heavy Cruiser',
    role: 'HEAVY_CRUISER',
    neridiumCost: 16,
    cruiseSpeed: 650,
    maxSpeed: 950,
    hp: 5200,
    shield: 2900,
    fuelH2: 2500,
    baseRadar: 10000,
    basePassive: 30000,
    missileTubes: 18,
    missilesMax: 360,
    counterMissilesMax: 110,
    pdBeams: 4,
    massRating: 65000,
    baseRadius: 13.0,
  },
  ESCORT_CARRIER: {
    name: 'Escort Carrier',
    role: 'CARRIER',
    neridiumCost: 16,
    cruiseSpeed: 520,
    maxSpeed: 750,
    hp: 6000,
    shield: 4000,
    fuelH2: 3000,
    baseRadar: 12000,
    basePassive: 36000,
    missileTubes: 24,
    missilesMax: 432,
    counterMissilesMax: 150,
    pdBeams: 5,
    massRating: 75000,
    baseRadius: 14.0,
  },
  BATTLECRUISER: {
    name: 'Battlecruiser',
    role: 'BATTLECRUISER',
    neridiumCost: 24,
    cruiseSpeed: 550,
    maxSpeed: 800,
    hp: 7800,
    shield: 4200,
    fuelH2: 3500,
    baseRadar: 10000,
    basePassive: 30000,
    missileTubes: 28,
    missilesMax: 504,
    counterMissilesMax: 170,
    pdBeams: 5,
    massRating: 95000,
    baseRadius: 16.67,
  },
  BATTLESHIP: {
    name: 'Battleship',
    role: 'BATTLESHIP',
    neridiumCost: 34,
    cruiseSpeed: 450,
    maxSpeed: 650,
    hp: 12000,
    shield: 6500,
    fuelH2: 5000,
    baseRadar: 11000,
    basePassive: 33000,
    missileTubes: 40,
    missilesMax: 720,
    counterMissilesMax: 260,
    pdBeams: 6,
    massRating: 140000,
    baseRadius: 21.0,
  },
  CARRIER: {
    name: 'Fleet Carrier',
    role: 'CARRIER',
    neridiumCost: 34,
    cruiseSpeed: 470,
    maxSpeed: 680,
    hp: 9500,
    shield: 6500,
    fuelH2: 5000,
    baseRadar: 14000,
    basePassive: 42000,
    missileTubes: 36,
    missilesMax: 648,
    counterMissilesMax: 240,
    pdBeams: 7,
    massRating: 135000,
    baseRadius: 25.0,
  },
  DREADNOUGHT: {
    name: 'Dreadnought',
    role: 'DREADNOUGHT',
    neridiumCost: 45,
    cruiseSpeed: 350,
    maxSpeed: 500,
    hp: 18000,
    shield: 9500,
    fuelH2: 7500,
    baseRadar: 12000,
    basePassive: 36000,
    missileTubes: 60,
    missilesMax: 960,
    counterMissilesMax: 400,
    pdBeams: 8,
    massRating: 200000,
    baseRadius: 27.0,
  },
  SUPER_CARRIER: {
    name: 'Super-Carrier',
    role: 'SUPER_CARRIER',
    neridiumCost: 50,
    cruiseSpeed: 360,
    maxSpeed: 520,
    hp: 15000,
    shield: 10000,
    fuelH2: 9000,
    baseRadar: 16000,
    basePassive: 48000,
    missileTubes: 52,
    missilesMax: 936,
    counterMissilesMax: 380,
    pdBeams: 8,
    massRating: 250000,
    baseRadius: 30.0,
  },
  CITY_SHIP: YESTIRI_CITY_SHIP_PROTOTYPE,
  CS: YESTIRI_CITY_SHIP_PROTOTYPE,
  LIAAL_LIGHT: {
    name: 'Liaal Light Warship',
    role: 'LIAAL_LIGHT',
    neridiumCost: 3,
    cruiseSpeed: 1100,
    maxSpeed: 1600,
    hp: 750,
    shield: 350,
    fuelH2: 1200,
    baseRadar: 6000,
    basePassive: 18000,
    missileTubes: 28,
    missilesMax: 84,
    counterMissilesMax: 10,
    pdBeams: 1,
    massRating: 24000,
    baseRadius: 9.0,
  },
  LIAAL_MEDIUM: {
    name: 'Liaal Medium Warship',
    role: 'LIAAL_MEDIUM',
    neridiumCost: 8,
    cruiseSpeed: 850,
    maxSpeed: 1250,
    hp: 1800,
    shield: 850,
    fuelH2: 2400,
    baseRadar: 8500,
    basePassive: 25500,
    missileTubes: 56,
    missilesMax: 168,
    counterMissilesMax: 20,
    pdBeams: 2,
    massRating: 52000,
    baseRadius: 15.0,
  },
  LIAAL_HEAVY: {
    name: 'Liaal Heavy Warship',
    role: 'LIAAL_HEAVY',
    neridiumCost: 24,
    cruiseSpeed: 500,
    maxSpeed: 750,
    hp: 4200,
    shield: 1900,
    fuelH2: 5500,
    baseRadar: 10500,
    basePassive: 31500,
    missileTubes: 110,
    missilesMax: 330,
    counterMissilesMax: 35,
    pdBeams: 3,
    massRating: 135000,
    baseRadius: 28.0,
  },
};

// ============================================================================
// NOVAN REPUBLIC SUPER-CAPITAL & PARASITE CRAFT PROTOTYPES
// ============================================================================

export const NOVAN_FLEET_CARRIER_PROTOTYPE = {
  id: 'NOVAN_FLEET_CARRIER',
  name: 'Novan Fleet Carrier',
  classification: 'FLEET_CARRIER',
  factionRestriction: 'NOVAN',
  isShip: true,
  neridiumCost: 50,
  cost: {
    ore: 45000,
    metallic: 68000,
    organic: 22000,
    neridium: 50,
  },
  buildTimeSeconds: 180,
  hullHp: 140000,
  armorHp: 95000,
  shieldHp: 220000,
  radius: 2200, // World units
  maxVelocity: 85,
  hangar: {
    lacCapacity: 70,
    gunshipCapacity: 24,
    launchRatePerSec: 6,
    recoveryRatePerSec: 4,
  },
  description: 'Novan supreme command carrier projecting theatre-wide force through 70 screening LACs and 24 anti-ship Gunships.'
};

// Parasite Craft Profiles
export const NOVAN_LAC_PROTOTYPE = {
  id: 'NOVAN_LAC',
  name: 'Light Attack Craft (LAC)',
  classification: 'PARASITE_SCREEN',
  hullHp: 450,
  shieldHp: 300,
  velocity: 420,
  radius: 80,
  dps: 45,
  range: 1200, // Kinetic flak & point defense screening
  targetPriority: ['MISSILE', 'DRONE', 'TORPEDO', 'CORVETTE']
};

export const NOVAN_GUNSHIP_PROTOTYPE = {
  id: 'NOVAN_GUNSHIP',
  name: 'Heavy Gunship',
  classification: 'PARASITE_STRIKE',
  hullHp: 1800,
  shieldHp: 1200,
  velocity: 280,
  radius: 140,
  dps: 180,
  range: 2400, // Torpedoes and plasma lances
  targetPriority: ['DREADNOUGHT', 'BATTLESHIP', 'CARRIER', 'HEAVY_CRUISER']
};

