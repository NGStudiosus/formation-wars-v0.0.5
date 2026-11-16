import { FactionId, FactionMetadata } from '../../types';

export interface FactionDoctrineModifiers {
  hullHpMult: number;
  armorHpMult: number;
  shieldCapMult: number;
  shieldRegenMult: number;
  armorMitigationBonus: number;
  speedMult: number;
  accelMult: number;
  civilianSpeedMult: number;
  pdAccuracyBonus: number;
  missileAccuracyBonus: number;
  lightCruiserOffenseMult: number;
  pdRangeMult: number;
  beamRangeMult: number;
  missileRangeMult: number;
  shipMetallicCostMult: number;
  shipOrganicCostMult: number;
  shipStrategicCostMult: number;
  shipBuildTimeMult: number;
  lightShipBuildTimeMult: number;
  heavyShipBuildTimeMult: number;
  fixedDefenseMult: number;
  startingParallelSlips: number;
  refinerySpeedMult: number;
  cargoCapMult: number;
  collierTransferMult: number;
  colonyCapMult: number;
  popGrowthMult: number;
}

export interface FactionTraitFlags {
  microJumpOverdrive?: boolean;
  disruptionImmunity?: boolean;
  coldShieldReboot?: boolean;
  planetaryRingHQ?: boolean;
  theaterDefenseGrid?: boolean;
  slabArmorBrawlers?: boolean;
  overclockedSmelting?: boolean;
  noFrigates?: boolean;
  startsAtDestroyer?: boolean;
  mobileCityShipHQ?: boolean;
  threeNativeWarshipsOnly?: boolean;
  proxyAlliedShipyards?: boolean;
  volumeOverQualitySwarm?: boolean;
}

export interface FactionDoctrineProfile extends FactionMetadata {
  modifiers: FactionDoctrineModifiers;
  traits: FactionTraitFlags;
}

export const FACTION_REGISTRY: Record<FactionId, FactionDoctrineProfile> = {
  NOVAN: {
    id: 'NOVAN',
    name: 'Novan Republic',
    tag: 'NR',
    primaryColor: '#00f0ff',
    accentColor: '#38bdf8',
    description:
      'Disciplined naval all-rounders fielding +12% faster ships with +12% higher shield capacity & regen, disruption-immune micro-jumps, cold shield reboot, and exclusive Fleet Carriers.',
    doctrineBrief:
      'REPUBLIC DOCTRINE: 1.00x hull baseline, +12% shield capacity & regen, +12% sublight speed, disruption-immune micro-jumps, cold shield reboot, and Carrier supremacy.',
    modifiers: {
      hullHpMult: 1.0,
      armorHpMult: 1.0,
      shieldCapMult: 1.12,
      shieldRegenMult: 1.12,
      armorMitigationBonus: 0.0,
      speedMult: 1.12,
      accelMult: 1.12,
      civilianSpeedMult: 1.12,
      pdAccuracyBonus: 0.0,
      missileAccuracyBonus: 0.0,
      lightCruiserOffenseMult: 1.0,
      pdRangeMult: 1.0,
      beamRangeMult: 1.0,
      missileRangeMult: 1.0,
      shipMetallicCostMult: 1.0,
      shipOrganicCostMult: 1.0,
      shipStrategicCostMult: 1.0,
      shipBuildTimeMult: 1.0,
      lightShipBuildTimeMult: 1.0,
      heavyShipBuildTimeMult: 1.0,
      fixedDefenseMult: 1.0,
      startingParallelSlips: 1,
      refinerySpeedMult: 1.0,
      cargoCapMult: 1.0,
      collierTransferMult: 1.0,
      colonyCapMult: 1.0,
      popGrowthMult: 1.0,
    },
    traits: {
      microJumpOverdrive: true,
      disruptionImmunity: true,
      coldShieldReboot: true,
    },
  },
  GARN: {
    id: 'GARN',
    name: 'Garn Hegemony',
    tag: 'GH',
    primaryColor: '#22c55e',
    accentColor: '#4ade80',
    description:
      'Defensive turtle bastions (+65% hull, +35% shield, +25% PD accuracy, 0.65x combat speed) trading -25% escort/cruiser fleet offense for radar-guided intra-system missile artillery.',
    doctrineBrief:
      'FORTRESS DOCTRINE: +65% hull, +35% shields, +25% PD accuracy, 0.65x speed, -25% FG/DD/CR direct offense; Military Tier 5 unlocks radar-locked intra-system Ring/Pod artillery.',
    modifiers: {
      hullHpMult: 1.65,
      armorHpMult: 1.65,
      shieldCapMult: 1.35,
      shieldRegenMult: 1.0,
      armorMitigationBonus: 0.0,
      speedMult: 0.65,
      accelMult: 0.65,
      civilianSpeedMult: 0.85,
      pdAccuracyBonus: 0.25,
      missileAccuracyBonus: 0.0,
      lightCruiserOffenseMult: 0.75,
      pdRangeMult: 1.0,
      beamRangeMult: 1.0,
      missileRangeMult: 1.0,
      shipMetallicCostMult: 1.0,
      shipOrganicCostMult: 1.0,
      shipStrategicCostMult: 1.0,
      shipBuildTimeMult: 1.0,
      lightShipBuildTimeMult: 1.0,
      heavyShipBuildTimeMult: 1.0,
      fixedDefenseMult: 1.25,
      startingParallelSlips: 1,
      refinerySpeedMult: 1.0,
      cargoCapMult: 1.0,
      collierTransferMult: 1.0,
      colonyCapMult: 1.0,
      popGrowthMult: 1.0,
    },
    traits: {
      planetaryRingHQ: true,
      theaterDefenseGrid: true,
    },
  },
  ALDONAH: {
    id: 'ALDONAH',
    name: 'Alondahan Monarchy',
    tag: 'AM',
    primaryColor: '#eab308',
    accentColor: '#fde047',
    description:
      'Flying tanks (+30% hull, +35% shields, 30% flat armor mitigation, -25% PD accuracy) backed by +50% smelting and late-game Civic Foundry slipway scaling down to 0.65x build time.',
    doctrineBrief:
      'FLYING TANK DOCTRINE: +30% hull, +35% shields, 30% armor mitigation, -25% PD accuracy, +50% smelting, -15% Metallic cost, and Civic T6–T10 rapid dual-slipway production.',
    modifiers: {
      hullHpMult: 1.3,
      armorHpMult: 1.5,
      shieldCapMult: 1.35,
      shieldRegenMult: 1.0,
      armorMitigationBonus: 0.3,
      speedMult: 0.85,
      accelMult: 0.8,
      civilianSpeedMult: 0.9,
      pdAccuracyBonus: -0.25,
      missileAccuracyBonus: 0.0,
      lightCruiserOffenseMult: 1.0,
      pdRangeMult: 1.0,
      beamRangeMult: 1.0,
      missileRangeMult: 1.0,
      shipMetallicCostMult: 0.85,
      shipOrganicCostMult: 1.1,
      shipStrategicCostMult: 1.0,
      shipBuildTimeMult: 1.05,
      lightShipBuildTimeMult: 1.05,
      heavyShipBuildTimeMult: 1.05,
      fixedDefenseMult: 1.2,
      startingParallelSlips: 1,
      refinerySpeedMult: 1.5,
      cargoCapMult: 1.0,
      collierTransferMult: 1.0,
      colonyCapMult: 1.0,
      popGrowthMult: 1.0,
    },
    traits: {
      slabArmorBrawlers: true,
      overclockedSmelting: true,
    },
  },
  YESTIRI: {
    id: 'YESTIRI',
    name: 'Yestiri Sodality',
    tag: 'YS',
    primaryColor: '#c084fc',
    accentColor: '#d8b4fe',
    description:
      'Homeworldless nomads commanded from a sublight City-Ship HQ (+40% shields, +50% regen, +20% beam range). Starts with Destroyers, endures 0.80x mid-game refining, and dominates Tiers 8–10.',
    doctrineBrief:
      'NOMADIC DOCTRINE: No homeworld or frigates; sublight City-Ship HQ parks by asteroid belts at T=0, builds Destroyers natively, 0.80x refining, and +25% Tier 8–10 capital scaling.',
    modifiers: {
      hullHpMult: 1.15,
      armorHpMult: 1.0,
      shieldCapMult: 1.4,
      shieldRegenMult: 1.5,
      armorMitigationBonus: 0.0,
      speedMult: 0.9,
      accelMult: 0.85,
      civilianSpeedMult: 1.0,
      pdAccuracyBonus: 0.0,
      missileAccuracyBonus: 0.0,
      lightCruiserOffenseMult: 1.0,
      pdRangeMult: 1.0,
      beamRangeMult: 1.2,
      missileRangeMult: 1.0,
      shipMetallicCostMult: 1.0,
      shipOrganicCostMult: 1.0,
      shipStrategicCostMult: 1.0,
      shipBuildTimeMult: 1.0,
      lightShipBuildTimeMult: 1.0,
      heavyShipBuildTimeMult: 1.0,
      fixedDefenseMult: 1.0,
      startingParallelSlips: 1,
      refinerySpeedMult: 0.8,
      cargoCapMult: 1.0,
      collierTransferMult: 1.0,
      colonyCapMult: 1.0,
      popGrowthMult: 1.0,
    },
    traits: {
      noFrigates: true,
      startsAtDestroyer: true,
      mobileCityShipHQ: true,
    },
  },
  LIAAL: {
    id: 'LIAAL',
    name: 'Liaal Consortium',
    tag: 'LAC',
    primaryColor: '#f97316',
    accentColor: '#fb923c',
    description:
      'Economic syndicate fielding 3 glass-cannon missile freighters (28/56/110 salvo, 3-volley magazines, -22% missile accuracy) alongside Allied Proxy-Build shipyard contracts (10% fee to ally).',
    doctrineBrief:
      'CONSORTIUM DOCTRINE: 2x cargo, 2.5x silos, +35% refining, 1.5x Collier re-arm, 3-volley saturation freighters (L-WS/M-WS/H-WS), and Allied Shipyard Proxy Commissioning.',
    modifiers: {
      hullHpMult: 1.0,
      armorHpMult: 1.0,
      shieldCapMult: 1.0,
      shieldRegenMult: 1.0,
      armorMitigationBonus: 0.0,
      speedMult: 1.05,
      accelMult: 1.05,
      civilianSpeedMult: 1.15,
      pdAccuracyBonus: -0.2,
      missileAccuracyBonus: -0.22,
      lightCruiserOffenseMult: 1.0,
      pdRangeMult: 1.0,
      beamRangeMult: 1.0,
      missileRangeMult: 1.15,
      shipMetallicCostMult: 1.0,
      shipOrganicCostMult: 1.0,
      shipStrategicCostMult: 1.0,
      shipBuildTimeMult: 1.0,
      lightShipBuildTimeMult: 1.0,
      heavyShipBuildTimeMult: 1.0,
      fixedDefenseMult: 0.85,
      startingParallelSlips: 1,
      refinerySpeedMult: 1.35,
      cargoCapMult: 2.0,
      collierTransferMult: 1.5,
      colonyCapMult: 1.25,
      popGrowthMult: 1.5,
    },
    traits: {
      threeNativeWarshipsOnly: true,
      proxyAlliedShipyards: true,
    },
  },
  KOVAK: {
    id: 'KOVAK',
    name: 'Kovak Enclave',
    tag: 'KE',
    primaryColor: '#ef4444',
    accentColor: '#f87171',
    description:
      'Rhomboid swarm enclave paying 50% ship & Neridium costs with dual parallel light slipways and fast escort printing, offset by 60% hull, 30% shields, -18% missile accuracy, 1.35x capital build times, and 0.55x fragile static defenses.',
    doctrineBrief:
      'SWARM DOCTRINE: 50% ship & Neridium costs, 2 parallel slots on HQ/Light Yards, 0.85x FG/DD build time, 1.35x Cruiser/Capital build time, ~1.6:1 combat inferiority, 0.55x fixed defenses.',
    modifiers: {
      hullHpMult: 0.6,
      armorHpMult: 0.6,
      shieldCapMult: 0.3,
      shieldRegenMult: 0.35,
      armorMitigationBonus: 0.0,
      speedMult: 1.1,
      accelMult: 1.15,
      civilianSpeedMult: 1.05,
      pdAccuracyBonus: -0.25,
      missileAccuracyBonus: -0.18,
      lightCruiserOffenseMult: 1.0,
      pdRangeMult: 0.9,
      beamRangeMult: 1.0,
      missileRangeMult: 1.0,
      shipMetallicCostMult: 0.5,
      shipOrganicCostMult: 0.5,
      shipStrategicCostMult: 0.5,
      shipBuildTimeMult: 1.0,
      lightShipBuildTimeMult: 0.85,
      heavyShipBuildTimeMult: 1.35,
      fixedDefenseMult: 0.55,
      startingParallelSlips: 2,
      refinerySpeedMult: 1.0,
      cargoCapMult: 1.0,
      collierTransferMult: 1.0,
      colonyCapMult: 1.0,
      popGrowthMult: 1.0,
    },
    traits: {
      volumeOverQualitySwarm: true,
    },
  },
};

export const ALL_FACTION_IDS: FactionId[] = [
  'NOVAN',
  'GARN',
  'ALDONAH',
  'YESTIRI',
  'LIAAL',
  'KOVAK',
];

export function getFactionDoctrine(factionId?: FactionId | string): FactionDoctrineProfile {
  if (factionId && factionId in FACTION_REGISTRY) {
    return FACTION_REGISTRY[factionId as FactionId];
  }
  return FACTION_REGISTRY.NOVAN;
}
