import React from 'react';
import { SimulationEngine } from '../simulation/engine';
import {
  TechNodeDefinition,
  ResearchBranch,
  calculateResearchTokens,
} from '../simulation/researchManager';
import {
  Target,
  Cpu,
  Globe,
  Anchor,
  Shield,
  ShieldCheck,
  Crosshair,
  Flame,
  Boxes,
  Wrench,
  Atom,
  Radio,
  Orbit,
  Lock,
  Check,
  AlertTriangle,
  Zap,
  Ban,
} from 'lucide-react';

export type NodeHighlightRole =
  | 'NONE'
  | 'HOVERED'
  | 'DIRECT_PREREQ'
  | 'UPSTREAM_PREREQ'
  | 'DIRECT_DEPENDENT'
  | 'DOWNSTREAM_DEPENDENT'
  | 'DIMMED';

/**
 * Returns an appropriate minimalist icon glyph representing the technology node
 */
export function getTechGlyph(node?: TechNodeDefinition | null) {
  if (!node || !node.name) return Target;
  const name = node.name.toLowerCase();

  if (
    name.includes('dreadnought') ||
    name.includes('battleship') ||
    name.includes('battlecruiser') ||
    name.includes('fleet') ||
    name.includes('city ship')
  ) {
    return Anchor;
  }
  if (
    name.includes('cruiser') ||
    name.includes('destroyer') ||
    name.includes('frigate') ||
    name.includes('hull') ||
    name.includes('escort') ||
    name.includes('warship')
  ) {
    return Crosshair;
  }
  if (name.includes('shield') || name.includes('barrier') || name.includes('deflector')) {
    return Shield;
  }
  if (
    name.includes('armor') ||
    name.includes('composite') ||
    name.includes('bulkhead') ||
    name.includes('plating')
  ) {
    return ShieldCheck;
  }
  if (
    name.includes('missile') ||
    name.includes('torpedo') ||
    name.includes('warhead') ||
    name.includes('ordnance') ||
    name.includes('munition')
  ) {
    return Target;
  }
  if (
    name.includes('laser') ||
    name.includes('plasma') ||
    name.includes('coilgun') ||
    name.includes('railgun') ||
    name.includes('beam') ||
    name.includes('ballistic') ||
    name.includes('point defense') ||
    name.includes('pd') ||
    name.includes('graser')
  ) {
    return Zap;
  }
  if (
    name.includes('refin') ||
    name.includes('smelt') ||
    name.includes('extract') ||
    name.includes('min') ||
    name.includes('ore') ||
    name.includes('quarry')
  ) {
    return Flame;
  }
  if (
    name.includes('logistics') ||
    name.includes('freight') ||
    name.includes('cargo') ||
    name.includes('hauler') ||
    name.includes('conveyor') ||
    name.includes('supply') ||
    name.includes('collier') ||
    name.includes('tanker')
  ) {
    return Boxes;
  }
  if (
    name.includes('nano') ||
    name.includes('fabricat') ||
    name.includes('assembl') ||
    name.includes('foundry') ||
    name.includes('slip')
  ) {
    return Wrench;
  }
  if (
    name.includes('compute') ||
    name.includes('logic') ||
    name.includes('ai') ||
    name.includes('processor') ||
    name.includes('algorithm') ||
    name.includes('matrix')
  ) {
    return Cpu;
  }
  if (
    name.includes('reactor') ||
    name.includes('fusion') ||
    name.includes('generator') ||
    name.includes('energy') ||
    name.includes('power') ||
    name.includes('core')
  ) {
    return Atom;
  }
  if (
    name.includes('terran') ||
    name.includes('planet') ||
    name.includes('colony') ||
    name.includes('coloniz') ||
    name.includes('biome') ||
    name.includes('biosphere') ||
    name.includes('genesis') ||
    name.includes('desert') ||
    name.includes('ice') ||
    name.includes('volcanic') ||
    name.includes('barren') ||
    name.includes('oceanic')
  ) {
    return Globe;
  }
  if (
    name.includes('sensor') ||
    name.includes('radar') ||
    name.includes('tachyon') ||
    name.includes('optics') ||
    name.includes('scan') ||
    name.includes('recon') ||
    name.includes('telemetry')
  ) {
    return Radio;
  }
  if (
    name.includes('orbit') ||
    name.includes('gravity') ||
    name.includes('jump') ||
    name.includes('slipstream') ||
    name.includes('transit') ||
    name.includes('gateway')
  ) {
    return Orbit;
  }

  // Branch fallbacks
  if (node.branch === 'MILITARY') return Target;
  if (node.branch === 'CIVILIAN') return Cpu;
  if (node.branch === 'HEADQUARTERS') return Shield;
  return Globe;
}

export interface CircularResearchProgressProps {
  progressRatio: number;
  strokeColor: string;
  isPaused?: boolean;
}

export const CircularResearchProgress: React.FC<CircularResearchProgressProps> = ({
  progressRatio,
  strokeColor,
  isPaused = false,
}) => {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(progressRatio) ? progressRatio : 0));
  const percent = Math.round(clamped * 100);
  const size = 38;
  const center = size / 2;
  const radius = 15.5;
  const strokeWidth = 3;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped);
  const activeStroke = isPaused ? '#f59e0b' : strokeColor;

  return (
    <div
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Research completion ${percent}%`}
      className="relative w-[38px] h-[38px] flex items-center justify-center shrink-0"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-full overflow-visible"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="rgba(2, 6, 23, 0.8)"
          stroke="rgba(30, 41, 59, 0.95)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={activeStroke}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
          className="transition-[stroke-dashoffset] duration-150 ease-out"
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center text-[9px] font-mono font-bold tabular-nums tracking-tight ${
          isPaused ? 'text-amber-300' : 'text-slate-100'
        }`}
      >
        {percent}%
      </span>
    </div>
  );
};

export interface ResearchNodeProps {
  node?: TechNodeDefinition | null;
  engine: SimulationEngine;
  activeTab: ResearchBranch;
  onInitiate: (nodeId: string) => void;
  onCancel?: (nodeId: string, branch: ResearchBranch) => void;
  onHover: (node: TechNodeDefinition, elementOrRect: HTMLElement | DOMRect) => void;
  onHoverEnd: () => void;
  highlightRole?: NodeHighlightRole;
  hideIncompatibleNodes?: boolean;
}

export const ResearchNode: React.FC<ResearchNodeProps> = ({
  node,
  engine,
  activeTab,
  onInitiate,
  onCancel,
  onHover,
  onHoverEnd,
  highlightRole = 'NONE',
  hideIncompatibleNodes = false,
}) => {
  if (!node || !node.id) {
    return (
      <div className="research-node-empty flex items-center justify-center w-[188px] h-[86px] relative select-none pointer-events-none">
        <div className="w-full h-full rounded-md border border-dashed border-slate-800/35 bg-slate-950/15 flex items-center justify-center">
          <span className="text-[9px] font-mono text-slate-700/60 tracking-widest">EMPTY SLOT</span>
        </div>
      </div>
    );
  }

  const playerFaction = engine?.playerFaction || 'NOVAN';
  const tokens = calculateResearchTokens(engine);
  const hqResources =
    typeof engine?.getHQResources === 'function'
      ? engine.getHQResources()
      : { metallic: 0, organic: 0 };

  const nodeState = (typeof engine?.researchManager?.getNodeStatus === 'function'
    ? engine.researchManager.getNodeStatus(node, tokens, hqResources, playerFaction)
    : null) ?? {
    status: 'LOCKED' as const,
    progressRatio: 0,
    remainingSeconds: (node.totalTicks ?? 300) / 30.0,
  };

  const isDisabledFaction =
    Boolean(node.isDisabledForFaction) || nodeState.status === 'DISABLED_FACTION';
  const isBaselineFaction = Boolean(node.isBaselineForFaction);

  // If the user toggled "Hide Incompatible Hulls", render a subtle pass-through conduit pill
  if (isDisabledFaction && hideIncompatibleNodes) {
    return (
      <div
        className="w-[188px] h-[86px] flex items-center justify-center relative select-none"
        onMouseEnter={(e) => {
          if (node && e?.currentTarget) {
            onHover(node, e.currentTarget.getBoundingClientRect());
          }
        }}
        onMouseLeave={onHoverEnd}
      >
        <div className="px-2.5 py-1 rounded border border-dashed border-slate-800/70 bg-slate-950/60 text-[9px] font-mono text-slate-500 flex items-center gap-1.5">
          <Ban className="w-3 h-3 text-slate-600 shrink-0" />
          <span className="truncate max-w-[130px]">{node.code} BYPASSED</span>
        </div>
      </div>
    );
  }

  const GlyphIcon = isDisabledFaction ? Ban : getTechGlyph(node);

  const costM = node.costMetallic ?? (node as any).costM ?? 0;
  const costO = node.costOrganic ?? (node as any).costO ?? 0;
  const hasMetallicDeficit = costM > (hqResources.metallic ?? 0);
  const hasOrganicDeficit = costO > (hqResources.organic ?? 0);

  const isLocked = nodeState.status === 'LOCKED';
  const isResearching =
    nodeState.status === 'RESEARCHING' || nodeState.status === 'PAUSED_LACKING_CAPACITY';
  const isPausedCapacity = nodeState.status === 'PAUSED_LACKING_CAPACITY';
  const isQueued = nodeState.status === 'QUEUED';
  const qPos =
    typeof engine?.researchManager?.getQueuePosition === 'function'
      ? engine.researchManager.getQueuePosition(node.id)
      : null;
  const isCompleted = nodeState.status === 'COMPLETED';
  const isInsufficientMaterials =
    !isDisabledFaction &&
    (hasMetallicDeficit || hasOrganicDeficit || nodeState.status === 'UNAVAILABLE') &&
    !isCompleted &&
    !isResearching &&
    !isQueued &&
    !isLocked;
  const isAvailable =
    !isDisabledFaction &&
    (nodeState.status === 'AVAILABLE' ||
      (!isLocked && !isCompleted && !isResearching && !isQueued)) &&
    !isInsufficientMaterials;

  const durationSec = Math.round((node.totalTicks ?? 300) / 30);

  // Branch-specific theme classes
  const getBranchClasses = () => {
    switch (activeTab) {
      case 'MILITARY':
        return {
          availableBorder:
            'border-rose-500/80 shadow-[0_0_14px_rgba(255,51,68,0.28)] hover:border-rose-400',
          completedBg:
            'bg-rose-950/55 border-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.25)]',
          ringStroke: '#fb7185',
          codeText: 'text-rose-300/90',
          iconAvailable: 'text-rose-300 bg-rose-950/80 border-rose-500/50',
        };
      case 'CIVILIAN':
        return {
          availableBorder:
            'border-cyan-400/80 shadow-[0_0_14px_rgba(0,240,255,0.28)] hover:border-cyan-300',
          completedBg:
            'bg-cyan-950/55 border-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.25)]',
          ringStroke: '#22d3ee',
          codeText: 'text-cyan-300/90',
          iconAvailable: 'text-cyan-300 bg-cyan-950/80 border-cyan-500/50',
        };
      case 'EXPANSION':
        return {
          availableBorder:
            'border-emerald-400/80 shadow-[0_0_14px_rgba(0,255,136,0.28)] hover:border-emerald-300',
          completedBg:
            'bg-emerald-950/55 border-emerald-400/90 shadow-[0_0_12px_rgba(16,185,129,0.3)]',
          ringStroke: '#34d399',
          codeText: 'text-emerald-300/90',
          iconAvailable: 'text-emerald-300 bg-emerald-950/80 border-emerald-500/50',
        };
      case 'HEADQUARTERS':
        return {
          availableBorder:
            'border-amber-400/80 shadow-[0_0_14px_rgba(255,183,0,0.28)] hover:border-amber-300',
          completedBg:
            'bg-amber-950/55 border-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.25)]',
          ringStroke: '#fbbf24',
          codeText: 'text-amber-300/90',
          iconAvailable: 'text-amber-300 bg-amber-950/80 border-amber-500/50',
        };
      default:
        return {
          availableBorder: 'border-cyan-400/80',
          completedBg: 'bg-cyan-950/55 border-emerald-500/80',
          ringStroke: '#22d3ee',
          codeText: 'text-cyan-300/90',
          iconAvailable: 'text-cyan-300 bg-cyan-950/80 border-cyan-500/50',
        };
    }
  };

  const branchStyles = getBranchClasses();

  // Hover dependency highlight ring & badge
  let highlightClasses = '';
  let dependencyRoleBadge: { label: string; className: string } | null = null;

  if (highlightRole === 'HOVERED') {
    highlightClasses =
      'ring-2 ring-white/90 shadow-[0_0_24px_rgba(56,189,248,0.55)] z-20 scale-[1.02]';
  } else if (highlightRole === 'DIRECT_PREREQ') {
    highlightClasses =
      'ring-2 ring-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.5)] z-10 scale-[1.01]';
    dependencyRoleBadge = {
      label: 'PREREQUISITE',
      className: 'bg-amber-500 text-slate-950 border-amber-200',
    };
  } else if (highlightRole === 'UPSTREAM_PREREQ') {
    highlightClasses = 'ring-1 ring-amber-500/80 shadow-[0_0_12px_rgba(245,158,11,0.3)] z-10';
    dependencyRoleBadge = {
      label: 'UPSTREAM',
      className: 'bg-amber-950 text-amber-300 border-amber-500/70',
    };
  } else if (highlightRole === 'DIRECT_DEPENDENT') {
    highlightClasses =
      'ring-2 ring-sky-400 shadow-[0_0_18px_rgba(56,189,248,0.5)] z-10 scale-[1.01]';
    dependencyRoleBadge = {
      label: 'UNLOCKS NEXT',
      className: 'bg-sky-400 text-slate-950 border-sky-200',
    };
  } else if (highlightRole === 'DOWNSTREAM_DEPENDENT') {
    highlightClasses = 'ring-1 ring-sky-500/80 shadow-[0_0_12px_rgba(56,189,248,0.3)] z-10';
    dependencyRoleBadge = {
      label: 'DOWNSTREAM',
      className: 'bg-sky-950 text-sky-300 border-sky-500/70',
    };
  } else if (highlightRole === 'DIMMED') {
    highlightClasses = 'opacity-30 saturate-50';
  }

  return (
    <div className="flex items-center justify-center w-[188px] h-[86px] relative">
      <button
        type="button"
        id={`tech-icon-${node.id}`}
        aria-label={
          isDisabledFaction
            ? 'DOCTRINE BYPASS: INCOMPATIBLE FACTION HULL'
            : isInsufficientMaterials
            ? 'UNAVAILABLE: INSUFFICIENT MATERIALS'
            : isQueued
            ? `QUEUED #${qPos?.position || 1}`
            : node.name
        }
        onClick={(e) => {
          e.stopPropagation();
          if (isDisabledFaction) return;
          if (isResearching || isQueued) {
            onCancel?.(node.id, node.branch);
            return;
          }
          if ((isAvailable || (!isCompleted && !isLocked)) && !isInsufficientMaterials && node.id) {
            onInitiate(node.id);
          }
        }}
        onDoubleClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseEnter={(e) => {
          if (node && e?.currentTarget) {
            const rect = e.currentTarget.getBoundingClientRect();
            onHover(node, rect);
          }
        }}
        onMouseLeave={() => {
          onHoverEnd();
        }}
        className={`relative w-[188px] h-[86px] rounded-md p-2 flex flex-col justify-between text-left transition-all duration-150 select-none ${
          isDisabledFaction
            ? 'bg-slate-950/65 border border-dashed border-slate-700/60 text-slate-500 cursor-not-allowed opacity-60'
            : isCompleted
            ? `${branchStyles.completedBg} border cursor-default`
            : isResearching
            ? isPausedCapacity
              ? 'bg-slate-900/95 border-2 border-amber-500 shadow-[0_0_16px_rgba(245,158,11,0.45)] cursor-pointer'
              : `bg-slate-900/95 border-2 ${branchStyles.availableBorder} cursor-pointer`
            : isQueued
            ? 'bg-amber-950/45 border-2 border-dashed border-amber-400/90 shadow-[0_0_14px_rgba(245,158,11,0.35)] cursor-pointer hover:border-rose-400'
            : isInsufficientMaterials
            ? 'bg-slate-950/90 border border-rose-500/60 cursor-not-allowed shadow-[0_0_8px_rgba(255,51,68,0.18)]'
            : isAvailable
            ? `bg-[#091322]/95 border ${branchStyles.availableBorder} cursor-pointer hover:bg-[#0d1b30]`
            : 'bg-[#060c16]/90 border border-slate-800/90 cursor-not-allowed opacity-70'
        } ${highlightClasses}`}
      >
        {/* Optional Dependency Trace Floating Pill on Hover */}
        {dependencyRoleBadge && (
          <div
            className={`absolute -top-2 left-2 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold border shadow-sm tracking-wider ${dependencyRoleBadge.className}`}
          >
            {dependencyRoleBadge.label}
          </div>
        )}

        {/* Bypassed Upstream Indicator Dot */}
        {!isDisabledFaction && node.bypassedPrereqIds && node.bypassedPrereqIds.length > 0 && (
          <div
            className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950 shadow-[0_0_6px_rgba(245,158,11,0.8)]"
            title="Prerequisite auto-linked past faction-incompatible node"
          />
        )}

        {isResearching ? (
          <>
            {/* ACTIVE RESEARCH UPPER LAYOUT: Left Info + Right Circular Progress Ring */}
            <div className="flex items-center justify-between gap-2 w-full">
              <div className="flex flex-col min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                      isPausedCapacity
                        ? 'bg-amber-950 border-amber-400 text-amber-300'
                        : 'bg-cyan-950 border-cyan-400 text-cyan-300'
                    }`}
                  >
                    <GlyphIcon className="w-2.5 h-2.5" />
                  </div>
                  <span
                    className={`text-[9px] font-mono font-bold tracking-wider truncate ${
                      isPausedCapacity ? 'text-amber-300' : branchStyles.codeText
                    }`}
                  >
                    {node.code}
                  </span>
                </div>
                <div className="text-[10px] font-bold leading-[13px] line-clamp-2 mt-1 text-slate-100">
                  {node.name}
                </div>
              </div>

              <CircularResearchProgress
                progressRatio={nodeState.progressRatio}
                strokeColor={branchStyles.ringStroke}
                isPaused={isPausedCapacity}
              />
            </div>

            {/* ACTIVE RESEARCH FOOTER: Remaining Time / Paused Diagnostic + Cancel */}
            <div className="w-full pt-1 border-t border-white/10 flex items-center justify-between text-[8.5px] font-mono tabular-nums">
              {isPausedCapacity ? (
                <span className="text-amber-300 font-bold flex items-center gap-1 truncate">
                  <AlertTriangle className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                  <span>PAUSED · LOW LABS</span>
                </span>
              ) : (
                <span className="text-cyan-200 font-semibold">
                  {nodeState.remainingSeconds.toFixed(1)}s remaining
                </span>
              )}
              <span className="text-rose-300/90 font-semibold shrink-0">Cancel</span>
            </div>
          </>
        ) : (
          <>
            {/* TOP ROW: Glyph + Code + Status Badge */}
            <div className="flex items-center justify-between gap-1.5 w-full">
              <div className="flex items-center gap-1.5 min-w-0">
                <div
                  className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                    isDisabledFaction
                      ? 'bg-slate-900 border-slate-700/70 text-slate-500'
                      : isCompleted
                      ? 'bg-emerald-950/90 border-emerald-500/70 text-emerald-300'
                      : isQueued
                      ? 'bg-amber-950 border-amber-400 text-amber-300'
                      : isAvailable
                      ? branchStyles.iconAvailable
                      : 'bg-slate-900/90 border-slate-800 text-slate-500'
                  }`}
                >
                  <GlyphIcon className="w-3 h-3" />
                </div>
                <span
                  className={`text-[9px] font-mono font-bold tracking-wider truncate ${
                    isDisabledFaction
                      ? 'text-slate-500 line-through'
                      : isCompleted
                      ? 'text-emerald-300'
                      : isAvailable
                      ? branchStyles.codeText
                      : 'text-slate-400'
                  }`}
                >
                  {node.code}
                </span>
              </div>

              {/* Right Status Indicator */}
              <div className="shrink-0 flex items-center">
                {isDisabledFaction ? (
                  <span className="text-[8px] font-mono font-bold text-slate-400">
                    BYPASS
                  </span>
                ) : isCompleted ? (
                  <span className="text-[8px] font-mono font-bold text-emerald-300 flex items-center gap-0.5">
                    <Check className="w-2.5 h-2.5 text-emerald-400" />
                    {isBaselineFaction ? 'BASE' : 'DONE'}
                  </span>
                ) : isQueued ? (
                  <span className="px-1 py-0.2 rounded bg-amber-400 text-slate-950 border border-amber-200 text-[8px] font-mono font-black tabular-nums">
                    Q#{qPos?.position || 1}
                  </span>
                ) : isInsufficientMaterials ? (
                  <span className="text-[8px] font-mono font-bold text-rose-300">
                    LOW RES
                  </span>
                ) : isAvailable ? (
                  <span className="text-[8px] font-mono font-bold text-emerald-300">
                    READY
                  </span>
                ) : (
                  <Lock className="w-3 h-3 text-slate-500" />
                )}
              </div>
            </div>

            {/* MIDDLE ROW: Technology Title */}
            <div
              className={`text-[10px] font-bold leading-tight line-clamp-2 my-0.5 ${
                isDisabledFaction
                  ? 'text-slate-500 line-through'
                  : isCompleted
                  ? 'text-white'
                  : isAvailable || isQueued
                  ? 'text-slate-100'
                  : 'text-slate-400'
              }`}
            >
              {node.name}
            </div>

            {/* BOTTOM ROW: Cost & Time / Doctrine Status */}
            <div className="w-full pt-1 border-t border-white/10 flex items-center justify-between text-[9px] font-mono tabular-nums">
              {isDisabledFaction ? (
                <span className="text-[8px] text-slate-500 tracking-wide truncate">
                  AUTO-ROUTED DOCTRINE
                </span>
              ) : isCompleted ? (
                <span className="text-[8px] text-emerald-300/90 font-bold tracking-wider">
                  {isBaselineFaction ? 'DOCTRINE BASELINE (T=0)' : 'PROTOCOL SYNTHESIZED'}
                </span>
              ) : (
                <>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={
                        hasMetallicDeficit && !isCompleted
                          ? 'text-rose-400 font-bold'
                          : 'text-amber-300/90'
                      }
                    >
                      {costM >= 1000 ? `${(costM / 1000).toFixed(1)}k` : costM}M
                    </span>
                    <span className="text-slate-600">/</span>
                    <span
                      className={
                        hasOrganicDeficit && !isCompleted
                          ? 'text-rose-400 font-bold'
                          : 'text-emerald-300/90'
                      }
                    >
                      {costO >= 1000 ? `${(costO / 1000).toFixed(1)}k` : costO}O
                    </span>
                  </div>
                  <span className="text-slate-400 text-[8px]">{durationSec}s</span>
                </>
              )}
            </div>
          </>
        )}
      </button>
    </div>
  );
};
