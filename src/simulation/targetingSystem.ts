import { ShipEntity, MissileEntity, Vec2D } from '../types';
import { BASE_TACTICAL_RANGES, TacticalRanges } from './sensorController';
import { areEntitiesAllied } from './diplomacyController';
import { state as globalGameState } from '../state/gameState';

export { type TacticalRanges, BASE_TACTICAL_RANGES };

export interface TargetingContext {
  ships: ShipEntity[];
  shipById?: Map<string, ShipEntity>;
  missiles: MissileEntity[];
  effectiveMissileRange: number;
  requireActiveRadarBeyondRange?: number;
  isTargetInFriendlyVisualRange?: (pos: Vec2D) => boolean;
}

/**
 * Verifies whether a firing unit has confirmed active radar lock (3.5x radar, never passive blip) on candidate.
 */
export function hasConfirmedAlliedRadarLock(
  shooter: ShipEntity,
  candidate: ShipEntity,
  allShips: ShipEntity[]
): boolean {
  if (!shooter || !candidate) return false;
  if (shooter.systemId && candidate.systemId && shooter.systemId !== candidate.systemId) {
    return false;
  }
  if (shooter.faction === 'FRIENDLY') {
    const tier = candidate.visibilityTier;
    return (tier === 'RADAR' || tier === 'FULL') && candidate.visibilityState !== 'BLIP_ONLY' && candidate.visibilityState !== 'HIDDEN';
  }
  // For AI / hostile shooters: verify at least one living allied vessel/station in the same system has active radar lock on candidate
  const len = allShips.length;
  for (let i = 0; i < len; i++) {
    const ally = allShips[i];
    if (!ally || ally.hullState === 'DESTROYED' || ally.isUnderConstruction) continue;
    if (ally.systemId && candidate.systemId && ally.systemId !== candidate.systemId) continue;
    if (areShipsHostile(shooter, ally)) continue;
    // Pirates are neutral to pirates, not radar allies of sovereign factions
    const allyIsPirate = Boolean(ally.isPirate || ally.factionId === 'PIRATE');
    const shooterIsPirate = Boolean(shooter.isPirate || shooter.factionId === 'PIRATE');
    if (allyIsPirate !== shooterIsPirate) continue;
    const radarR =
      ally.radarRange ||
      (ally.role === 'HQ'
        ? (ally.factionId === 'NOVAN' ? 21000 : 14000)
        : BASE_TACTICAL_RANGES.radarRangeKm);
    const dx = candidate.pos.x - ally.pos.x;
    const dy = candidate.pos.y - ally.pos.y;
    if (dx * dx + dy * dy <= radarR * radarR) {
      return true;
    }
  }
  return false;
}

// Module-scoped scratch vectors to eliminate dynamic object allocations
export const VEC_A: Vec2D = { x: 0, y: 0 };
export const VEC_B: Vec2D = { x: 0, y: 0 };

// Pre-allocated scratch scalars for high-frequency 30Hz loops
let scratchDx = 0;
let scratchDy = 0;
let scratchDistSq = 0;
let scratchClosestDistSq = Infinity;
let scratchBestTarget: ShipEntity | null = null;
let scratchEnvelope = 0;
let scratchEnvelopeSq = 0;
let scratchMaxPersistenceSq = 0;
let scratchThreatDx = 0;
let scratchThreatDy = 0;

/**
 * Determines whether two ships are hostile to one another.
 * Rules:
 * - Ships in different star systems cannot target or engage each other.
 * - NPCs/pirates are default hostile to all except each other (NPCs never fight NPCs).
 * - Sovereign factions (player vs AI factions, AI vs AI) are hostile if different factions unless diplomatically allied or on the same team.
 */
export function areShipsHostile(a: ShipEntity, b: ShipEntity): boolean {
  if (!a || !b || a.id === b.id) return false;
  if (a.hullState === 'DESTROYED' || b.hullState === 'DESTROYED') return false;
  if ((a.hullHp !== undefined && a.hullHp <= 0) || (b.hullHp !== undefined && b.hullHp <= 0)) return false;

  // Interstellar isolation: ships in different star systems cannot target each other
  if (a.systemId && b.systemId && a.systemId !== b.systemId) {
    return false;
  }

  // NPC / Pirate faction rule:
  // "and the NPC's are default hostile to all except each other."
  const aIsNpc = Boolean(a.isPirate || a.factionId === 'PIRATE' || (a.faction as string) === 'PIRATE' || a.id.startsWith('pirate-'));
  const bIsNpc = Boolean(b.isPirate || b.factionId === 'PIRATE' || (b.faction as string) === 'PIRATE' || b.id.startsWith('pirate-'));

  if (aIsNpc && bIsNpc) {
    // NPCs never attack other NPCs!
    return false;
  }

  if (aIsNpc || bIsNpc) {
    // NPCs are default hostile to all non-NPC ships (player and sovereign AI factions alike)
    return true;
  }

  // Check team and diplomacy alliance status
  const diplomacyState = (globalGameState as any)?.diplomacyState;
  if (areEntitiesAllied(a, b, diplomacyState)) {
    return false;
  }

  // Non-NPC sovereign entities: evaluate faction tags
  if (a.factionId && b.factionId) {
    return a.factionId !== b.factionId;
  }
  return a.faction !== b.faction;
}

/**
 * Fast deterministic integer hash of ship ID without string splitting or array allocation
 */
export function getShipIdHash(id: string): number {
  let hash = 0;
  for (let i = 0, len = id.length; i < len; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return hash;
}

/**
 * ACQUIRE TARGETS (ZERO-ALLOCATION 30Hz TARGETING PIPELINE)
 *
 * Performance characteristics:
 * - O(1) Target-Stickiness: retains valid locked target within 1.20x envelope without full world sweep.
 * - Staggered Acquisition: non-firing ships refresh targets at 10Hz (staggered across 3 tick slices).
 * - Monomorphic indexed loops with cached array lengths. Strictly zero .filter/.map/allocations.
 * - Pure squared Euclidean distance comparisons (D^2 <= R^2) bypassing Math.sqrt().
 * - No hardcoded ship ID checks.
 */
export function acquireTargets(
  ship: ShipEntity,
  context: TargetingContext,
  simulationTick?: number,
  shipIndex?: number
): ShipEntity | null {
  if (ship.hullState === 'DESTROYED' || ship.hullState === 'DISABLED') {
    ship.targetEntityId = null;
    return null;
  }

  // PASSIVE posture or RETURNING_TO_PATROL suppresses all offensive targeting acquisition
  const stance = ship.combatStance;
  if (stance === 'PASSIVE' || ship.npcPatrolState?.behaviorState === 'RETURNING_TO_PATROL') {
    ship.targetEntityId = null;
    return null;
  }

  const isAggressive = stance === 'AGGRESSIVE' || (stance as string) === 'FIGHT' || Boolean(ship.autoFire);
  const isDefensive = stance === 'DEFENSIVE' || (stance as string) === 'DEFEND';
  if (!isAggressive && !isDefensive) {
    ship.targetEntityId = null;
    return null;
  }

  scratchEnvelope = context.effectiveMissileRange;
  scratchEnvelopeSq = scratchEnvelope * scratchEnvelope;
  // 1.20x target-stickiness envelope threshold
  const persistenceEnvelope = scratchEnvelope * 1.20;
  scratchMaxPersistenceSq = persistenceEnvelope * persistenceEnvelope;

  const doctrine = ship.aggressiveDoctrine || 'KILL';
  const allShips = context.ships;
  const shipCount = allShips.length;

    const isGarnRing = Boolean(ship.isGarnRing || (ship.role === 'HQ' && (ship.factionId === 'GARN' || (ship.faction as any) === 'GARN')));
    const ringRadius = isGarnRing ? (ship.radius || 700) : 0;
    const radarGateDist = context.requireActiveRadarBeyondRange ?? 0;
    const radarGateDistSq = radarGateDist > 0 ? radarGateDist * radarGateDist : 0;

    // 1. TARGET-STICKINESS CHECK
    // Verify existing locked target in O(1) via shipById map (with linear fallback)
    if (ship.targetEntityId) {
      let candidate: ShipEntity | undefined = context.shipById
        ? context.shipById.get(ship.targetEntityId)
        : undefined;
      if (!candidate && !context.shipById) {
        for (let i = 0; i < shipCount; i++) {
          if (allShips[i].id === ship.targetEntityId) {
            candidate = allShips[i];
            break;
          }
        }
      }

      if (candidate) {
        const candidateAlive = candidate.hullState !== 'DESTROYED' && candidate.hullHp > 0;
        const candidateHostile = areShipsHostile(ship, candidate);
        const disableAllowed = !(doctrine === 'DISABLE' && (candidate.hullState === 'CRIPPLED' || candidate.hullState === 'DISABLED'));

        if (candidateAlive && candidateHostile && disableAllowed) {
          scratchDx = candidate.pos.x - ship.pos.x;
          scratchDy = candidate.pos.y - ship.pos.y;
          if (ringRadius > 0) {
            const rawDist = Math.hypot(scratchDx, scratchDy);
            const effectiveDist = Math.max(0, rawDist - ringRadius);
            scratchDistSq = effectiveDist * effectiveDist;
          } else {
            scratchDistSq = scratchDx * scratchDx + scratchDy * scratchDy;
          }

          const requiresRadarAtThisDist = radarGateDistSq > 0 && scratchDistSq > radarGateDistSq;
          const radarOrVisualAllowed = requiresRadarAtThisDist
            ? hasConfirmedAlliedRadarLock(ship, candidate, allShips)
            : !(
                ship.faction === 'FRIENDLY' &&
                context.isTargetInFriendlyVisualRange &&
                !context.isTargetInFriendlyVisualRange(candidate.pos)
              );

          const maxPersistSq = ship.npcPatrolState?.behaviorState === 'PURSUIT_ENGAGE'
            ? Math.max(scratchMaxPersistenceSq, 8400.0 * 8400.0)
            : scratchMaxPersistenceSq;
          if (radarOrVisualAllowed && scratchDistSq <= maxPersistSq) {
            return candidate;
          }
        }
      }

      // Target destroyed, crippled under DISABLE doctrine, lost radar lock, or escaped 1.20x envelope
      ship.targetEntityId = null;
    }

  // 2. STAGGERED TARGET ACQUISITION SWEEPS
  // Non-firing ships offset broad-phase sweeps across 3 simulation tick slices (10Hz target refresh)
  // rather than re-evaluating every 30Hz frame.
  if (simulationTick !== undefined) {
    const isReloading = (ship.salvoCooldownTicksRemaining ?? 0) > 0;
    if (isReloading) {
      const shipSlice = ((shipIndex !== undefined ? shipIndex : getShipIdHash(ship.id)) % 3 + 3) % 3;
      const currentSlice = simulationTick % 3;
      if (shipSlice !== currentSlice) {
        // Non-firing ship waiting for its staggered 10Hz slice; skip costly broad-phase scan
        return null;
      }
    }
  }

  // 3. BROAD-PHASE TARGET SELECTION (SQUARED EUCLIDEAN DISTANCES ONLY)
  scratchClosestDistSq = Infinity;
  scratchBestTarget = null;

  if (isAggressive) {
    // AGGRESSIVE: Lock onto the closest hostile within the engagement envelope
    for (let i = 0; i < shipCount; i++) {
      const candidate = allShips[i];
      if (!areShipsHostile(ship, candidate)) {
        continue;
      }
      if (doctrine === 'DISABLE' && (candidate.hullState === 'CRIPPLED' || candidate.hullState === 'DISABLED')) {
        continue;
      }

      scratchDx = candidate.pos.x - ship.pos.x;
      scratchDy = candidate.pos.y - ship.pos.y;
      if (ringRadius > 0) {
        const rawDist = Math.hypot(scratchDx, scratchDy);
        const effectiveDist = Math.max(0, rawDist - ringRadius);
        scratchDistSq = effectiveDist * effectiveDist;
      } else {
        scratchDistSq = scratchDx * scratchDx + scratchDy * scratchDy;
      }

      if (scratchDistSq > scratchEnvelopeSq || scratchDistSq >= scratchClosestDistSq) {
        continue;
      }

      if (radarGateDistSq > 0 && scratchDistSq > radarGateDistSq) {
        if (!hasConfirmedAlliedRadarLock(ship, candidate, allShips)) {
          continue;
        }
      } else if (
        ship.faction === 'FRIENDLY' &&
        context.isTargetInFriendlyVisualRange &&
        !context.isTargetInFriendlyVisualRange(candidate.pos)
      ) {
        continue;
      }

      scratchClosestDistSq = scratchDistSq;
      scratchBestTarget = candidate;
    }

    if (scratchBestTarget) {
      ship.targetEntityId = scratchBestTarget.id;
      return scratchBestTarget;
    }
  } else if (isDefensive) {
    // DEFENSIVE: Targets hostiles actively firing on this ship or allied escorts within defensive sphere (600km)
    const defensiveSphereSq = 600.0 * 600.0;
    const missiles = context.missiles;
    const missileCount = missiles.length;

    for (let i = 0; i < shipCount; i++) {
      const candidate = allShips[i];
      if (!areShipsHostile(ship, candidate)) {
        continue;
      }
      if (doctrine === 'DISABLE' && (candidate.hullState === 'CRIPPLED' || candidate.hullState === 'DISABLED')) {
        continue;
      }

      scratchDx = candidate.pos.x - ship.pos.x;
      scratchDy = candidate.pos.y - ship.pos.y;
      if (ringRadius > 0) {
        const rawDistDef = Math.hypot(scratchDx, scratchDy);
        const effectiveDistDef = Math.max(0, rawDistDef - ringRadius);
        scratchDistSq = effectiveDistDef * effectiveDistDef;
      } else {
        scratchDistSq = scratchDx * scratchDx + scratchDy * scratchDy;
      }
      if (scratchDistSq > scratchEnvelopeSq) continue;

      if (radarGateDistSq > 0 && scratchDistSq > radarGateDistSq) {
        if (!hasConfirmedAlliedRadarLock(ship, candidate, allShips)) {
          continue;
        }
      } else if (
        ship.faction === 'FRIENDLY' &&
        context.isTargetInFriendlyVisualRange &&
        !context.isTargetInFriendlyVisualRange(candidate.pos)
      ) {
        continue;
      }

      let isActivelyAttacking = candidate.targetEntityId === ship.id;

      // Check if hostile is attacking allied escort within defensive sphere
      if (!isActivelyAttacking && candidate.targetEntityId) {
        let ally: ShipEntity | undefined = context.shipById
          ? context.shipById.get(candidate.targetEntityId)
          : undefined;
        if (!ally && !context.shipById) {
          for (let a = 0; a < shipCount; a++) {
            if (allShips[a].id === candidate.targetEntityId) {
              ally = allShips[a];
              break;
            }
          }
        }
        if (ally && !areShipsHostile(ship, ally) && ally.hullState !== 'DESTROYED') {
          scratchThreatDx = ally.pos.x - ship.pos.x;
          scratchThreatDy = ally.pos.y - ship.pos.y;
          if (scratchThreatDx * scratchThreatDx + scratchThreatDy * scratchThreatDy <= defensiveSphereSq) {
            isActivelyAttacking = true;
          }
        }
      }

      // Check in-flight missiles originating from this hostile targeting this ship
      if (!isActivelyAttacking && missileCount > 0) {
        for (let m = 0; m < missileCount; m++) {
          const mis = missiles[m];
          if (mis && mis.alive && mis.sourceShipId === candidate.id && mis.targetId === ship.id) {
            isActivelyAttacking = true;
            break;
          }
        }
      }

      if (isActivelyAttacking && scratchDistSq < scratchClosestDistSq) {
        scratchClosestDistSq = scratchDistSq;
        scratchBestTarget = candidate;
      }
    }

    if (scratchBestTarget) {
      ship.targetEntityId = scratchBestTarget.id;
      return scratchBestTarget;
    }
  }

  return null;
}
