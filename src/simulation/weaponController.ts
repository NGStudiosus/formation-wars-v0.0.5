import { ShipEntity, MissileEntity, Vec2D, MissileClass } from '../types';
import { SHIP_ARMAMENTS, getShipArmament, getShipClassKey } from './shipPrototypes';
import { computeSplineTangents } from './hermite';
import { DEFAULT_MISSILE_SPEED } from './systemConstants';
import { BASE_TACTICAL_RANGES } from './sensorController';
import { getFactionDoctrine } from './factions/factionRegistry';
import { hasConfirmedAlliedRadarLock } from './targetingSystem';

export interface CombatModifiers {
  missileReloadMultiplier: number;
  laserRangeMultiplier: number;
  laserDpsMultiplier: number;
  graserArmorPiercingMultiplier: number;
  radarMultiplier?: number;
  passiveMultiplier?: number;
  radarRangeMult?: number;
  passiveRangeMult?: number;
  sensorRangeMult?: number;
  missileRangeMult?: number;
  cmRangeMult?: number;
  beamRangeMult?: number;
  pdRangeMult?: number;
}

export interface WeaponContext {
  missiles: MissileEntity[];
  ships?: ShipEntity[];
  combatModifiers: CombatModifiers;
  completedTechNodes?: Set<string>;
  addLog: (
    category: string,
    message: string,
    severity?: 'info' | 'warn' | 'crit' | 'success',
    isPlayerOwned?: boolean,
    sourceFaction?: string
  ) => void;
  applyHitToShip?: (target: ShipEntity, damage: number) => void;
  nextMissileId: () => string;
}

// Pre-allocated reusable scratch vectors at module scope to eliminate GC churn
export const VEC_A: Vec2D = { x: 0, y: 0 };
export const VEC_B: Vec2D = { x: 0, y: 0 };
const VEC_ORIGIN: Vec2D = { x: 0, y: 0 };

function resolveMissileClass(ship: ShipEntity, specKey: string): MissileClass {
  if (ship.warheadClass) return ship.warheadClass;
  const role = ship.role;
  if (role === 'FRIGATE' || role === 'DESTROYER' || specKey === 'FG' || specKey === 'DD') {
    return 'LIGHT';
  }
  if (role === 'HQ' && ship.hqType === 'YESTIRI_CITY_SHIP') {
    return 'MEDIUM';
  }
  if (
    role === 'LIGHT_CRUISER' ||
    role === 'CRUISER' ||
    role === 'HEAVY_CRUISER' ||
    role === 'LIAAL_LIGHT' ||
    role === 'LIAAL_MEDIUM' ||
    role === 'MISSILE_BATTERY' ||
    specKey === 'CL' ||
    specKey === 'CR' ||
    specKey === 'CH' ||
    specKey === 'L-WS' ||
    specKey === 'M-WS'
  ) {
    return 'MEDIUM';
  }
  return 'HEAVY';
}

function resolveWarheadBaseDamage(missileClass: MissileClass, isPirate: boolean): number {
  if (isPirate) return 65.0;
  if (missileClass === 'LIGHT') return 140.0;
  if (missileClass === 'MEDIUM') return 180.0;
  return 240.0;
}

function isGarnLightToCruiser(ship: ShipEntity, effFaction: string, specKey: string): boolean {
  if (effFaction !== 'GARN') return false;
  return (
    specKey === 'FG' ||
    specKey === 'DD' ||
    specKey === 'CR' ||
    ship.role === 'FRIGATE' ||
    ship.role === 'DESTROYER' ||
    ship.role === 'CRUISER'
  );
}

function isYestiriApexCapital(ship: ShipEntity, effFaction: string, specKey: string): boolean {
  if (effFaction !== 'YESTIRI' || ship.role === 'HQ') return false;
  return (
    specKey === 'BB' ||
    specKey === 'DN' ||
    specKey === 'CS' ||
    ship.role === 'BATTLESHIP' ||
    ship.role === 'DREADNOUGHT' ||
    ship.role === 'CITY_SHIP'
  );
}

export function isGarnArtilleryPlatformUnlocked(ship: ShipEntity, completedNodes?: Set<string>): boolean {
  const effFaction = (ship.proxyFaction || ship.factionId || 'NOVAN') as string;
  const isGarnTheaterDefense =
    Boolean(ship.isGarnLongRange) ||
    (ship.role as string) === 'GARN_MISSILE_POD' ||
    ship.structureType === 'GARN_MISSILE_POD' ||
    (effFaction === 'GARN' && ship.role === 'HQ');
  if (!isGarnTheaterDefense) return false;
  if (ship.faction === 'FRIENDLY') {
    return Boolean(completedNodes && (completedNodes.has('mil-t5-torpedo') || completedNodes.has('mil-t5')));
  }
  return Boolean((ship as any).artilleryUnlocked);
}

/**
 * 1. ZERO-ALLOCATION SALVO FIRING PIPELINE
 * Discharges Port Broadsides, Starboard Broadsides, and Bow Tubes.
 */
export function fireMissiles(
  ship: ShipEntity,
  target: ShipEntity,
  state: WeaponContext
): void {
  const specKey = ship.class || getShipClassKey(ship);
  const spec = SHIP_ARMAMENTS[specKey] || getShipArmament(ship.role);
  if (!spec || spec.totalMissileSalvo === 0) return;

  // Discrete 30Hz weapon reload cooldown tick check
  if (ship.salvoCooldownTicksRemaining && ship.salvoCooldownTicksRemaining > 0) {
    ship.salvoCooldownTicksRemaining--;
    ship.missileCooldown = ship.salvoCooldownTicksRemaining / 30;
    return;
  }

  // Target validity & intra-system isolation checks
  const isTargetAlive = target.hullState !== 'DESTROYED' && (target.hullHp > 0 || (target.hull ?? 1) > 0);
  if (!isTargetAlive || ship.missiles <= 0) return;
  if (ship.systemId && target.systemId && ship.systemId !== target.systemId) return;

  const effFaction = (ship.proxyFaction || ship.factionId || 'NOVAN') as string;
  const fMods = getFactionDoctrine(effFaction).modifiers;
  const isGarnRing = Boolean(ship.isGarnRing || (ship.role === 'HQ' && effFaction === 'GARN'));
  const ringRadius = isGarnRing ? (ship.radius || 700) : 0;

  const modifiers: Partial<CombatModifiers> = state.combatModifiers || {};
  const baseShipMissileRange = Math.max(
    BASE_TACTICAL_RANGES.missileLockRangeKm,
    ship.missileRange || 0
  );
  const localMissileRange =
    baseShipMissileRange *
    fMods.missileRangeMult *
    (ship.faction === 'FRIENDLY' ? (modifiers.missileRangeMult ?? 1.0) : 1.0);

  const garnArtilleryUnlocked = isGarnArtilleryPlatformUnlocked(ship, state.completedTechNodes);
  const effectiveMissileRange = garnArtilleryUnlocked ? 999999999 : localMissileRange;

  const targetDx = target.pos.x - ship.pos.x;
  const targetDy = target.pos.y - ship.pos.y;
  const targetDist = Math.hypot(targetDx, targetDy);
  const effectiveTargetDist = Math.max(0, targetDist - ringRadius);
  if (effectiveTargetDist > effectiveMissileRange) {
    return;
  }

  const isArtilleryShot = garnArtilleryUnlocked && effectiveTargetDist > localMissileRange;
  if (isArtilleryShot) {
    if (!hasConfirmedAlliedRadarLock(ship, target, state.ships || [])) {
      return;
    }
  }

  const availableMissiles = Math.floor(ship.missiles);
  if (availableMissiles <= 0) return;

  const portTubes = spec.broadsideMissileTubesPort;
  const stbdTubes = spec.broadsideMissileTubesStbd;
  const bowTubes = spec.bowMissileTubes;
  const totalSalvoCapacity = spec.totalMissileSalvo;

  let firingBudget = Math.min(availableMissiles, totalSalvoCapacity);
  const initialBudget = firingBudget;

  // 1. Fire Port Broadsides (-Math.PI / 2)
  const portToFire = Math.min(portTubes, firingBudget);
  if (portToFire > 0) {
    spawnBroadsideMissiles(ship, target, portToFire, -Math.PI / 2, state, isArtilleryShot, effectiveTargetDist, localMissileRange);
    firingBudget -= portToFire;
  }

  // 2. Fire Starboard Broadsides (+Math.PI / 2)
  const stbdToFire = Math.min(stbdTubes, firingBudget);
  if (stbdToFire > 0) {
    spawnBroadsideMissiles(ship, target, stbdToFire, Math.PI / 2, state, isArtilleryShot, effectiveTargetDist, localMissileRange);
    firingBudget -= stbdToFire;
  }

  // 3. Fire Bow Tubes (DD, CH, BC, BB, DN, Pods)
  if (bowTubes > 0 && firingBudget > 0) {
    const bowToFire = Math.min(bowTubes, firingBudget);
    spawnBowMissiles(ship, target, bowToFire, state, isArtilleryShot, effectiveTargetDist, localMissileRange);
    firingBudget -= bowToFire;
  }

  const actuallyFired = initialBudget - firingBudget;
  ship.missiles = Math.max(0, ship.missiles - actuallyFired);

  // Reset reload timer using ship prototype baseline, research modifiers, and Garn -25% escort/cruiser ROF penalty
  const baseTicks = ship.baseSalvoCooldownTicks || 66;
  let reloadMult = ship.faction === 'FRIENDLY'
    ? (state.combatModifiers?.missileReloadMultiplier ?? 1.0)
    : 1.0;
  if (isGarnLightToCruiser(ship, effFaction, specKey)) {
    // -25% rate-of-fire (0.75x ROF => 1.3333x reload interval)
    reloadMult *= 1.0 / Math.max(0.25, fMods.lightCruiserOffenseMult || 0.75);
  }
  ship.salvoCooldownTicksRemaining = Math.max(1, Math.round(baseTicks * reloadMult));
  ship.missileCooldown = ship.salvoCooldownTicksRemaining / 30;

  const prefix = ship.faction === 'HOSTILE' ? '🚨 ' : '';
  const isPlayerOwned = ship.faction === 'FRIENDLY';
  const tag = isArtilleryShot ? 'Intra-System Radar Artillery' : 'Broadside/Bow';
  state.addLog(
    'ORDNANCE',
    `${prefix}${ship.name} [${ship.faction}]: ${tag} salvo of ${actuallyFired} missiles launched at ${target.name}!`,
    'warn',
    isPlayerOwned,
    ship.faction
  );
}

// Backward-compatible alias
export const fireMissileSalvo = fireMissiles;

/**
 * Spawns broadside missiles with cubic Hermite spline physics.
 */
export function spawnBroadsideMissiles(
  ship: ShipEntity,
  target: ShipEntity,
  count: number,
  flankNormalAngle: number,
  state: WeaponContext,
  isArtilleryShot: boolean = false,
  launchDistance?: number,
  localMissileRange?: number
): void {
  if (count <= 0) return;
  const r = ship.radius || 18;
  const heading = ship.heading || 0;
  const flankAngle = heading + flankNormalAngle;
  const flankDirX = Math.cos(flankAngle);
  const flankDirY = Math.sin(flankAngle);
  const fwdDirX = Math.cos(heading);
  const fwdDirY = Math.sin(heading);

  const specKey = ship.class || getShipClassKey(ship);
  const effFaction = (ship.proxyFaction || ship.factionId || 'NOVAN') as string;
  const isPirateShooter = Boolean(
    ship.isPirate || ship.factionId === 'PIRATE' || (ship.faction as string) === 'PIRATE' || ship.id.includes('pirate')
  );
  const missileClass = resolveMissileClass(ship, specKey);
  let effectiveMissileDamage = resolveWarheadBaseDamage(missileClass, isPirateShooter);
  if (!isPirateShooter && isYestiriApexCapital(ship, effFaction, specKey)) {
    effectiveMissileDamage = Math.round(effectiveMissileDamage * 1.25);
  }

  const rawDist = launchDistance ?? Math.hypot(target.pos.x - ship.pos.x, target.pos.y - ship.pos.y);
  const baseRange = localMissileRange ?? BASE_TACTICAL_RANGES.missileLockRangeKm;
  const missileRange = isArtilleryShot ? Math.max(rawDist * 1.25, 400000) : baseRange;
  const maxPoweredDist = isArtilleryShot ? Math.max(rawDist * 1.25, 400000) : missileRange * 1.15;
  const maxLifetime = isArtilleryShot ? 1200.0 : 25.0;
  const doctrine = ship.aggressiveDoctrine || 'KILL';
  const sourceFactionTag = isPirateShooter ? 'PIRATE' : (effFaction as any);

  for (let k = 0; k < count; k++) {
    const spacing = count > 1 ? (k / (count - 1) - 0.5) * (r * 1.3) : 0;
    const originX = ship.pos.x + flankDirX * (r * 0.75) + fwdDirX * spacing;
    const originY = ship.pos.y + flankDirY * (r * 0.75) + fwdDirY * spacing;

    VEC_ORIGIN.x = originX;
    VEC_ORIGIN.y = originY;

    const { m0, m1, duration } = computeSplineTangents(
      VEC_ORIGIN,
      flankAngle,
      130,
      target.pos,
      DEFAULT_MISSILE_SPEED
    );

    const m: MissileEntity = {
      id: state.nextMissileId(),
      origin: { x: originX, y: originY },
      pos: { x: originX, y: originY },
      targetId: target.id,
      sourceShipId: ship.id,
      faction: ship.faction,
      sourceFactionId: sourceFactionTag,
      isSystemArtillery: isArtilleryShot,
      requiresContinuousRadarLock: isArtilleryShot,
      launchDistance: rawDist,
      speed: DEFAULT_MISSILE_SPEED,
      maxLifetime,
      lifetime: 0,
      alive: true,
      damage: effectiveMissileDamage,
      visualSeed: Math.random() * 100,
      trail: [],
      trailSampleTimer: 0,
      range: missileRange,
      maxPoweredDistance: maxPoweredDist,
      distanceTraveled: 0,
      underPower: true,
      fuelExhausted: false,
      burnoutTimer: 0,
      doctrine,
      status: 'TRACKING',
      missileClass,
      heading: flankAngle,
      isBroadsideEjection: true,
      ejectionTimer: 0.35,
      ejectionDuration: 0.35,
      ejectionHeading: flankAngle,
      sustainerActive: false,
      splineP0: { x: originX, y: originY },
      splineM0: { x: m0.x, y: m0.y },
      splineP1: { x: target.pos.x, y: target.pos.y },
      splineM1: { x: m1.x, y: m1.y },
      splineT: 0,
      splineDuration: Math.max(duration, 0.8),
    };

    state.missiles.push(m);
  }
}

/**
 * Spawns missiles from forward bow tubes.
 */
export function spawnBowMissiles(
  ship: ShipEntity,
  target: ShipEntity,
  count: number,
  state: WeaponContext,
  isArtilleryShot: boolean = false,
  launchDistance?: number,
  localMissileRange?: number
): void {
  if (count <= 0) return;
  const r = ship.radius || 18;
  const heading = ship.heading || 0;
  const fwdDirX = Math.cos(heading);
  const fwdDirY = Math.sin(heading);
  const latDirX = -fwdDirY;
  const latDirY = fwdDirX;

  const specKey = ship.class || getShipClassKey(ship);
  const effFaction = (ship.proxyFaction || ship.factionId || 'NOVAN') as string;
  const isPirateShooter = Boolean(
    ship.isPirate || ship.factionId === 'PIRATE' || (ship.faction as string) === 'PIRATE' || ship.id.includes('pirate')
  );
  const missileClass = resolveMissileClass(ship, specKey);
  let effectiveMissileDamage = resolveWarheadBaseDamage(missileClass, isPirateShooter);
  if (!isPirateShooter && isYestiriApexCapital(ship, effFaction, specKey)) {
    effectiveMissileDamage = Math.round(effectiveMissileDamage * 1.25);
  }

  const rawDist = launchDistance ?? Math.hypot(target.pos.x - ship.pos.x, target.pos.y - ship.pos.y);
  const baseRange = localMissileRange ?? BASE_TACTICAL_RANGES.missileLockRangeKm;
  const missileRange = isArtilleryShot ? Math.max(rawDist * 1.25, 400000) : baseRange;
  const maxPoweredDist = isArtilleryShot ? Math.max(rawDist * 1.25, 400000) : missileRange * 1.15;
  const maxLifetime = isArtilleryShot ? 1200.0 : 25.0;
  const doctrine = ship.aggressiveDoctrine || 'KILL';
  const sourceFactionTag = isPirateShooter ? 'PIRATE' : (effFaction as any);

  for (let k = 0; k < count; k++) {
    const spacing = count > 1 ? (k / (count - 1) - 0.5) * (r * 0.55) : 0;
    const originX = ship.pos.x + fwdDirX * (r * 0.95) + latDirX * spacing;
    const originY = ship.pos.y + fwdDirY * (r * 0.95) + latDirY * spacing;

    const initialHeading = Math.atan2(target.pos.y - originY, target.pos.x - originX);

    const m: MissileEntity = {
      id: state.nextMissileId(),
      origin: { x: originX, y: originY },
      pos: { x: originX, y: originY },
      targetId: target.id,
      sourceShipId: ship.id,
      faction: ship.faction,
      sourceFactionId: sourceFactionTag,
      isSystemArtillery: isArtilleryShot,
      requiresContinuousRadarLock: isArtilleryShot,
      launchDistance: rawDist,
      speed: DEFAULT_MISSILE_SPEED,
      maxLifetime,
      lifetime: 0,
      alive: true,
      damage: effectiveMissileDamage,
      visualSeed: Math.random() * 100,
      trail: [],
      trailSampleTimer: 0,
      range: missileRange,
      maxPoweredDistance: maxPoweredDist,
      distanceTraveled: 0,
      underPower: true,
      fuelExhausted: false,
      burnoutTimer: 0,
      doctrine,
      status: 'TRACKING',
      missileClass,
      heading: initialHeading,
      sustainerActive: true,
    };

    state.missiles.push(m);
  }
}

/**
 * 2. DIRECT-FIRE ENERGY WEAPONS (CONTINUOUS LASERS & GRASERS)
 * Scales DPS with mount counts and per-ship faction offense/beam-range modifiers (zero global bleed).
 */
export function updateDirectFireWeapons(
  ship: ShipEntity,
  target: ShipEntity,
  state: WeaponContext,
  dt: number
): void {
  const specKey = ship.class || getShipClassKey(ship);
  const spec = SHIP_ARMAMENTS[specKey] || getShipArmament(ship.role);
  if (!spec) return;

  const effFaction = (ship.proxyFaction || ship.factionId || 'NOVAN') as string;
  const fMods = getFactionDoctrine(effFaction).modifiers;

  const dx = target.pos.x - ship.pos.x;
  const dy = target.pos.y - ship.pos.y;
  const isGarnRing = Boolean(ship.isGarnRing || (ship.role === 'HQ' && effFaction === 'GARN'));
  const ringRadius = isGarnRing ? (ship.radius || 700) : 0;
  const rawDist = Math.hypot(dx, dy);
  const effectiveDist = Math.max(0, rawDist - ringRadius);
  const dSq = effectiveDist * effectiveDist;

  // Per-ship beam range (Yestiri +20% beam range without bleeding to enemies)
  const researchBeamMult =
    ship.faction === 'FRIENDLY'
      ? (state.combatModifiers?.beamRangeMult ?? state.combatModifiers?.laserRangeMultiplier ?? 1.0)
      : 1.0;
  const effectiveBeamRange =
    BASE_TACTICAL_RANGES.offensiveBeamRangeKm * fMods.beamRangeMult * researchBeamMult;
  const beamRangeSq = effectiveBeamRange * effectiveBeamRange;

  if (dSq > beamRangeSq) {
    if ((ship.offensiveLaserCooldown || 0) > 0) {
      ship.offensiveLaserCooldown = Math.max(0, (ship.offensiveLaserCooldown || 0) - dt);
    }
    if ((ship.offensiveGraserCooldown || 0) > 0) {
      ship.offensiveGraserCooldown = Math.max(0, (ship.offensiveGraserCooldown || 0) - dt);
    }
    ship.offensiveLaserActive = false;
    ship.offensiveGraserActive = false;
    return;
  }

  let factionBeamOffenseMult = 1.0;
  if (isGarnLightToCruiser(ship, effFaction, specKey)) {
    factionBeamOffenseMult = fMods.lightCruiserOffenseMult || 0.75; // -25% Garn FG/DD/CR direct offense
  } else if (isYestiriApexCapital(ship, effFaction, specKey)) {
    factionBeamOffenseMult = 1.25; // +25% Yestiri Tier 8-10 Apex Resonance
  }

  // --- Offensive Continuous Lasers (25 DPS per mount for 3.0s) ---
  if ((ship.offensiveLaserCooldown || 0) > 0) {
    ship.offensiveLaserCooldown = Math.max(0, (ship.offensiveLaserCooldown || 0) - dt);
  }

  if (spec.offensiveLasers > 0) {
    const laserDps = 25.0 * spec.offensiveLasers * factionBeamOffenseMult;
    if (ship.offensiveLaserTimer && ship.offensiveLaserTimer > 0) {
      ship.offensiveLaserTimer -= dt;
      ship.offensiveLaserActive = true;
      if (!ship.offensiveLaserTarget) {
        ship.offensiveLaserTarget = { x: target.pos.x, y: target.pos.y };
      } else {
        ship.offensiveLaserTarget.x = target.pos.x;
        ship.offensiveLaserTarget.y = target.pos.y;
      }
      ship.offensiveLaserTargetId = target.id;

      const dpsMult = ship.faction === 'FRIENDLY' ? (state.combatModifiers?.laserDpsMultiplier || 1.0) : 1.0;
      const damage = laserDps * dt * dpsMult;
      applyEnergyDamage(target, damage, false, state);

      if (ship.offensiveLaserTimer <= 0) {
        ship.offensiveLaserActive = false;
        ship.offensiveLaserTarget = null;
        ship.offensiveLaserCooldown = 3.5;
      }
    } else if ((ship.offensiveLaserCooldown || 0) <= 0 && dSq <= beamRangeSq) {
      ship.offensiveLaserTimer = 3.0;
      ship.offensiveLaserActive = true;
      if (!ship.offensiveLaserTarget) {
        ship.offensiveLaserTarget = { x: target.pos.x, y: target.pos.y };
      } else {
        ship.offensiveLaserTarget.x = target.pos.x;
        ship.offensiveLaserTarget.y = target.pos.y;
      }
      ship.offensiveLaserTargetId = target.id;
      const isPlayerOwned = ship.faction === 'FRIENDLY';
      state.addLog(
        'ENERGY',
        `⚡ ${ship.name}: Fired ${spec.offensiveLasers} Offensive Lasers at ${target.name} [${Math.round(laserDps)} DPS, 3.0s beam, <= ${Math.round(effectiveBeamRange)}km]`,
        'info',
        isPlayerOwned,
        ship.faction
      );
    }
  }

  // --- Heavy Grasers (45 DPS per mount for 3.0s) ---
  if ((ship.offensiveGraserCooldown || 0) > 0) {
    ship.offensiveGraserCooldown = Math.max(0, (ship.offensiveGraserCooldown || 0) - dt);
  }

  if (spec.offensiveGrasers > 0) {
    const graserDps = 45.0 * spec.offensiveGrasers * factionBeamOffenseMult;
    if (ship.offensiveGraserTimer && ship.offensiveGraserTimer > 0) {
      ship.offensiveGraserTimer -= dt;
      ship.offensiveGraserActive = true;
      if (!ship.offensiveGraserTarget) {
        ship.offensiveGraserTarget = { x: target.pos.x, y: target.pos.y };
      } else {
        ship.offensiveGraserTarget.x = target.pos.x;
        ship.offensiveGraserTarget.y = target.pos.y;
      }
      ship.offensiveGraserTargetId = target.id;

      const apMult = ship.faction === 'FRIENDLY' ? (state.combatModifiers?.graserArmorPiercingMultiplier || 1.0) : 1.0;
      const damage = graserDps * dt * apMult;
      applyEnergyDamage(target, damage, true, state);

      if (ship.offensiveGraserTimer <= 0) {
        ship.offensiveGraserActive = false;
        ship.offensiveGraserTarget = null;
        ship.offensiveGraserCooldown = 4.5;
      }
    } else if ((ship.offensiveGraserCooldown || 0) <= 0 && dSq <= beamRangeSq) {
      ship.offensiveGraserTimer = 3.0;
      ship.offensiveGraserActive = true;
      if (!ship.offensiveGraserTarget) {
        ship.offensiveGraserTarget = { x: target.pos.x, y: target.pos.y };
      } else {
        ship.offensiveGraserTarget.x = target.pos.x;
        ship.offensiveGraserTarget.y = target.pos.y;
      }
      ship.offensiveGraserTargetId = target.id;
      const isPlayerOwned = ship.faction === 'FRIENDLY';
      state.addLog(
        'ENERGY',
        `⚛️ ${ship.name}: ${spec.offensiveGrasers} Heavy Grasers engaged ${target.name} [${Math.round(graserDps)} DPS, Armor Piercing, 3.0s beam]!`,
        'warn',
        isPlayerOwned,
        ship.faction
      );
    }
  }
}

/**
 * 3. HULL & SHIELD ENERGY DAMAGE RESOLUTION (WITH ARMOR MITIGATION & HQ SIEGE)
 */
export function applyEnergyDamage(
  target: ShipEntity,
  damage: number,
  isPiercing: boolean,
  state: WeaponContext
): void {
  if (state.applyHitToShip) {
    state.applyHitToShip(target, damage);
    return;
  }

  if (target.hullState === 'DESTROYED') return;
  const armorMit = Math.min(0.75, Math.max(0, target.armorMitigation ?? 0));

  // Shield resolution
  if (!target.shieldOverheated && target.shieldHp > 0) {
    let effectiveDmg = damage;
    if ((target.shieldHardeningTimer ?? 0) > 0) {
      effectiveDmg *= 0.80;
    }
    if (isPiercing) {
      const shieldDmg = effectiveDmg * 0.5;
      const hullDmg = damage * 0.5 * (1.0 - armorMit);
      target.shieldHp -= shieldDmg;
      target.shieldHeat += shieldDmg * 0.28;
      target.hullHp = Math.max(0, target.hullHp - hullDmg);
    } else {
      target.shieldHp -= effectiveDmg;
      target.shieldHeat += effectiveDmg * 0.28;
    }
    if (target.currentShield !== undefined) {
      target.currentShield = target.shieldHp;
    }

    if (target.shieldHeat >= target.shieldHeatMax || target.shieldHp <= 0) {
      target.shieldOverheated = true;
      target.shieldHp = 0;
      target.shieldCooldownTimer = 3.0;
    }
    return;
  }

  // Direct hull degradation with Aldonah / HQ armor mitigation
  const mitigatedHullDmg = damage * (1.0 - armorMit);
  target.hullHp = Math.max(0, target.hullHp - mitigatedHullDmg);
  if (target.hullHp <= 0 && target.hullState === 'OPERATIONAL') {
    target.hullState = target.role === 'HQ' ? 'DESTROYED' : 'CRIPPLED';
    target.splineActive = false;
  }
}
