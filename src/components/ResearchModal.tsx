import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { SimulationEngine } from '../simulation/engine';
import {
  TechNodeDefinition,
  ResearchBranch,
  STATIC_BRANCH_GRIDS,
  getBranchGridForFaction,
  queueResearchNode,
  calculateResearchTokens,
  ResearchTokens,
  getBranchDependencyTrace,
} from '../simulation/researchManager';
import {
  X,
  Sparkles,
  Target,
  Cpu,
  Globe,
  RotateCcw,
  Shield,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Crosshair,
  Eye,
  EyeOff,
  GitBranch,
} from 'lucide-react';
import { ResearchNode, NodeHighlightRole } from './ResearchNode';
import { CommandTooltipCard, ActiveTooltipState } from './CommandTooltipCard';
import { ResearchErrorBoundary } from './ResearchErrorBoundary';

interface ResearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  engine: SimulationEngine;
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const;
const VALID_BRANCHES: readonly ResearchBranch[] = [
  'MILITARY',
  'CIVILIAN',
  'EXPANSION',
  'HEADQUARTERS',
] as const;

// Deterministic Virtual Blueprint Stage Geometry
const COL_WIDTH = 228;
const ROW_HEIGHT = 114;
const CARD_WIDTH = 188;
const CARD_HEIGHT = 86;
const STAGE_PAD_X = 36;
const HEADER_HEIGHT = 48;
const STAGE_PAD_BOTTOM = 28;
const STAGE_WIDTH = STAGE_PAD_X * 2 + 10 * COL_WIDTH; // 2352px
const STAGE_HEIGHT = HEADER_HEIGHT + 4 * ROW_HEIGHT + STAGE_PAD_BOTTOM; // 532px

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.45;

const TRACK_LABELS: Record<ResearchBranch, readonly [string, string, string, string]> = {
  MILITARY: [
    'TRACK A // WARSHIP HULLS &DOCTRINE',
    'TRACK B // ORDNANCE & FIREPOWER',
    'TRACK C // ARMOR & BULKHEADS',
    'TRACK D // SHIELDS & POINT DEFENSE',
  ],
  CIVILIAN: [
    'TRACK A // REFINING & METALLURGY',
    'TRACK B // MINING & EXTRACTION',
    'TRACK C // LOGISTICS & FLEET SUPPLY',
    'TRACK D // FOUNDRIES & SLIPWAYS',
  ],
  EXPANSION: [
    'TRACK A // PLANETARY COLONIZATION',
    'TRACK B // SENSORS & TELEMETRY',
    'TRACK C // FTL & PROPULSION',
    'TRACK D // SECTOR INFRASTRUCTURE',
  ],
  HEADQUARTERS: [
    'TRACK A // CITADEL COMMAND',
    'TRACK B // ORBITAL EXPANSION',
    'TRACK C // AUXILIARY SYSTEMS',
    'TRACK D // STRATEGIC PROTOCOLS',
  ],
};

/**
 * Inner modal content component with all React hooks declared unconditionally
 * at the root level before any logic or returns.
 */
const ResearchModalContent: React.FC<ResearchModalProps> = ({
  isOpen,
  onClose,
  engine,
}) => {
  const [, setRefreshTick] = useState(0);
  const [activeTab, setActiveTab] = useState<ResearchBranch>('MILITARY');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hideIncompatibleNodes, setHideIncompatibleNodes] = useState<boolean>(false);

  // Interactive Pan & Zoom Camera State
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number>(0.88);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 16, y: 12 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  }>({
    clientX: 0,
    clientY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
  });

  // Single pre-allocated hover tooltip target for zero-allocation performance
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltipState>({
    visible: false,
    slotIndex: 0,
    actionType: 'RESEARCH_NODE',
    payload: null,
    anchorRect: null,
    anchorX: 0,
    anchorY: 0,
  });

  const safeBranch: ResearchBranch = VALID_BRANCHES.includes(activeTab as ResearchBranch)
    ? (activeTab as ResearchBranch)
    : 'MILITARY';

  const playerFaction = engine?.playerFaction || 'NOVAN';
  const branchCatalog = useMemo(() => {
    return getBranchGridForFaction
      ? getBranchGridForFaction(safeBranch, playerFaction)
      : STATIC_BRANCH_GRIDS[safeBranch];
  }, [safeBranch, playerFaction]);

  // Flatten branch nodes and compute deterministic node coordinates on the virtual stage
  const { flatNodes, nodePositions, incompatibleCount } = useMemo(() => {
    const list: TechNodeDefinition[] = [];
    const posMap = new Map<
      string,
      {
        node: TechNodeDefinition;
        tierIndex: number;
        slotIndex: number;
        x: number;
        y: number;
        outX: number;
        outY: number;
        inX: number;
        inY: number;
      }
    >();
    let disabledTotal = 0;

    for (let t = 0; t < 10; t++) {
      for (let s = 0; s < 4; s++) {
        const node = branchCatalog?.[t]?.[s];
        if (!node || !node.id) continue;
        list.push(node);
        if (node.isDisabledForFaction) {
          disabledTotal++;
        }
        const x = STAGE_PAD_X + t * COL_WIDTH + (COL_WIDTH - CARD_WIDTH) / 2;
        const y = HEADER_HEIGHT + s * ROW_HEIGHT + (ROW_HEIGHT - CARD_HEIGHT) / 2;
        posMap.set(node.id, {
          node,
          tierIndex: t,
          slotIndex: s,
          x,
          y,
          outX: x + CARD_WIDTH,
          outY: y + CARD_HEIGHT / 2,
          inX: x,
          inY: y + CARD_HEIGHT / 2,
        });
      }
    }

    return { flatNodes: list, nodePositions: posMap, incompatibleCount: disabledTotal };
  }, [branchCatalog]);

  // Compute upstream prerequisite and downstream dependent sets when hovering a node
  const hoverTrace = useMemo(() => {
    if (!hoveredNodeId) return null;
    return getBranchDependencyTrace(hoveredNodeId, flatNodes);
  }, [hoveredNodeId, flatNodes]);

  // Clamp pan within reasonable bounds around the virtual stage
  const clampPan = useCallback((nextX: number, nextY: number, nextZoom: number) => {
    const vp = viewportRef.current;
    const vpW = vp ? vp.clientWidth : 1200;
    const vpH = vp ? vp.clientHeight : 520;
    const scaledW = STAGE_WIDTH * nextZoom;
    const scaledH = STAGE_HEIGHT * nextZoom;

    const minX = Math.min(24, vpW - scaledW - 36);
    const maxX = 48;
    const minY = Math.min(12, vpH - scaledH - 24);
    const maxY = 36;

    return {
      x: Math.max(minX, Math.min(maxX, nextX)),
      y: Math.max(minY, Math.min(maxY, nextY)),
    };
  }, []);

  // Fit entire 10-tier matrix into viewport
  const handleFitAllTiers = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const vpW = vp.clientWidth || 1250;
    const vpH = vp.clientHeight || 520;
    const fitZ = Math.max(
      MIN_ZOOM,
      Math.min(1.0, Math.min((vpW - 24) / STAGE_WIDTH, (vpH - 20) / STAGE_HEIGHT))
    );
    const centeredX = (vpW - STAGE_WIDTH * fitZ) / 2;
    const centeredY = Math.max(8, (vpH - STAGE_HEIGHT * fitZ) / 2);
    setZoom(Number(fitZ.toFixed(2)));
    setPan({ x: centeredX, y: centeredY });
  }, []);

  // Focus camera on a specific tier (0-indexed) at comfortable reading scale
  const handleFocusTier = useCallback(
    (tierIndex: number, targetZoom: number = 0.92) => {
      const vp = viewportRef.current;
      const vpW = vp ? vp.clientWidth : 1200;
      const vpH = vp ? vp.clientHeight : 520;
      const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
      const tierCenterX = STAGE_PAD_X + tierIndex * COL_WIDTH + COL_WIDTH / 2;
      const desiredX = vpW / 2 - tierCenterX * clampedZoom;
      const desiredY = Math.max(8, (vpH - STAGE_HEIGHT * clampedZoom) / 2);
      setZoom(clampedZoom);
      setPan(clampPan(desiredX, desiredY, clampedZoom));
    },
    [clampPan]
  );

  // Center on active project or earliest available tier
  const handleCenterOnActive = useCallback(() => {
    const activeProj = engine?.researchManager?.getActiveProject(safeBranch);
    if (activeProj) {
      handleFocusTier(Math.max(0, (activeProj.tier ?? 1) - 1), 0.95);
      return;
    }
    // Find lowest tier node that isn't completed or disabled
    for (let t = 0; t < 10; t++) {
      const col = branchCatalog?.[t] || [];
      const hasIncomplete = col.some(
        (n) =>
          n &&
          !n.isDisabledForFaction &&
          !engine?.researchManager?.isNodeCompleted(n.id, playerFaction)
      );
      if (hasIncomplete) {
        handleFocusTier(Math.max(0, Math.min(8, t)), 0.92);
        return;
      }
    }
    handleFocusTier(0, 0.92);
  }, [engine, safeBranch, branchCatalog, playerFaction, handleFocusTier]);

  const handleZoomDelta = useCallback(
    (delta: number, focalClientX?: number, focalClientY?: number) => {
      setZoom((prevZoom) => {
        const nextZoom = Number(
          Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prevZoom + delta)).toFixed(2)
        );
        if (nextZoom === prevZoom) return prevZoom;

        const vp = viewportRef.current;
        if (vp) {
          const rect = vp.getBoundingClientRect();
          const fx = focalClientX !== undefined ? focalClientX - rect.left : rect.width / 2;
          const fy = focalClientY !== undefined ? focalClientY - rect.top : rect.height / 2;
          setPan((prevPan) => {
            const worldX = (fx - prevPan.x) / prevZoom;
            const worldY = (fy - prevPan.y) / prevZoom;
            const newPanX = fx - worldX * nextZoom;
            const newPanY = fy - worldY * nextZoom;
            return clampPan(newPanX, newPanY, nextZoom);
          });
        }
        return nextZoom;
      });
    },
    [clampPan]
  );

  const handleNodeHover = useCallback(
    (node: TechNodeDefinition, elementOrRect: HTMLElement | DOMRect) => {
      if (!node || !elementOrRect) return;
      setHoveredNodeId(node.id);
      try {
        const rect =
          'getBoundingClientRect' in (elementOrRect as any)
            ? (elementOrRect as HTMLElement).getBoundingClientRect()
            : (elementOrRect as DOMRect);

        setActiveTooltip({
          visible: true,
          slotIndex: node.tier ?? 0,
          actionType: 'RESEARCH_NODE',
          payload: {
            node: {
              ...node,
              costM: node.costMetallic ?? (node as any).costM ?? 0,
              costO: node.costOrganic ?? (node as any).costO ?? 0,
            },
          },
          anchorRect: rect,
          anchorX: rect.left + rect.width / 2,
          anchorY: rect.top,
        });
      } catch (err) {
        console.warn('Tooltip anchor calculation error:', err);
      }
    },
    []
  );

  const handleNodeHoverEnd = useCallback(() => {
    setHoveredNodeId(null);
    setActiveTooltip((prev) => (prev.visible ? { ...prev, visible: false, payload: null } : prev));
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    if (typeof engine?.updateResearchStationsCount === 'function') {
      engine.updateResearchStationsCount();
    }

    const unsubscribe = engine.subscribeTick((tickCount) => {
      if (tickCount % 2 === 0) {
        engine.updateResearchStationsCount();
        setRefreshTick((t) => t + 1);
      }
    });

    return () => unsubscribe();
  }, [isOpen, engine]);

  // Reset hover state when switching branch tabs
  useEffect(() => {
    setHoveredNodeId(null);
    setActiveTooltip((prev) => (prev.visible ? { ...prev, visible: false, payload: null } : prev));
  }, [safeBranch]);

  // Keyboard hotkeys: Escape/R closes; Space toggles pause; +/- zooms; F fits view
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'Escape' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        engine.togglePause();
        setRefreshTick((t) => t + 1);
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        handleZoomDelta(0.12);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoomDelta(-0.12);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleFitAllTiers();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose, engine, handleZoomDelta, handleFitAllTiers]);

  if (!isOpen) return null;

  if (typeof engine?.updateResearchStationsCount === 'function') {
    engine.updateResearchStationsCount();
  }

  const engineState =
    (engine && typeof (engine as any).state === 'object' ? (engine as any).state : null) ?? {};

  const researchStations =
    engine?.researchStations ??
    engineState?.researchStations ??
    { military: 0, civic: 0, expansion: 0 };

  const activeResearch =
    (typeof engine?.researchManager?.getActiveResearch === 'function'
      ? engine.researchManager.getActiveResearch()
      : null) ??
    engineState?.activeResearch ??
    { military: null, civic: null, expansion: null };

  const tokens: ResearchTokens = engine
    ? calculateResearchTokens(engine)
    : { military: 0, civilian: 0, expansion: 0, headquarters: 0 };

  const militaryCount = tokens.military;
  const civicCount = tokens.civilian;
  const expansionCount = tokens.expansion;
  const totalHQTokens = tokens.headquarters;

  const hqResources =
    typeof engine?.getHQResources === 'function'
      ? engine.getHQResources()
      : {
          ore: 0,
          maxOre: 16000,
          metallic: 0,
          maxMetallic: 100000,
          organic: 0,
          maxOrganic: 100000,
        };

  const isHQ = safeBranch === 'HEADQUARTERS';

  const getBranchStationCount = (branch: ResearchBranch) => {
    switch (branch) {
      case 'MILITARY':
        return militaryCount;
      case 'CIVILIAN':
        return civicCount;
      case 'EXPANSION':
        return expansionCount;
      case 'HEADQUARTERS':
        return totalHQTokens;
      default:
        return 0;
    }
  };

  const currentStations = getBranchStationCount(safeBranch);
  const activeBranchProject =
    (typeof engine?.researchManager?.getActiveProject === 'function'
      ? engine.researchManager.getActiveProject(safeBranch)
      : null) ??
    (safeBranch === 'MILITARY'
      ? activeResearch?.military
      : safeBranch === 'CIVILIAN'
      ? activeResearch?.civic
      : safeBranch === 'EXPANSION'
      ? activeResearch?.expansion
      : (activeResearch as any)?.headquarters ?? (activeResearch as any)?.hq) ??
    null;

  const requiredForActiveTier = activeBranchProject
    ? isHQ
      ? (activeBranchProject.tier ?? 1) * 3
      : (activeBranchProject.tier ?? 1)
    : isHQ
    ? 30
    : 10;

  const currentBranchQueue =
    (typeof engine?.researchManager?.getQueue === 'function'
      ? engine.researchManager.getQueue(safeBranch)
      : []) ?? [];

  const activeNodeDef = activeBranchProject?.nodeId
    ? typeof engine?.researchManager?.getNode === 'function'
      ? engine.researchManager.getNode(activeBranchProject.nodeId, playerFaction)
      : null
    : null;

  const handleInitiateResearch = (nodeId: string) => {
    if (dragStartRef.current.moved) return;
    if (!engine) return;
    if (engine.isPaused) {
      engine.isPaused = false;
      engine.addLog?.(
        'TACTICAL',
        '⚡ Simulation RESUMED for active research synthesis protocol.',
        'info'
      );
    }

    let success = false;
    let error: string | undefined;

    if (typeof engine.initiateResearch === 'function') {
      const res = engine.initiateResearch(nodeId);
      success = res.success;
      error = res.error;
    } else if (engine.researchManager) {
      const res = engine.researchManager.initiateResearch(
        nodeId,
        researchStations,
        hqResources,
        (m, o) => {
          const hq = engine.getHQ?.();
          if (hq && hq.resources) {
            hq.resources.metallic = Math.max(0, hq.resources.metallic - m);
            hq.resources.organic = Math.max(0, hq.resources.organic - o);
          }
        },
        (cat, msg, lvl) => engine.addLog?.(cat as any, msg, lvl)
      );
      success = res.success;
      error = res.error;
    } else {
      success = queueResearchNode(nodeId, engine);
      if (!success) {
        error = 'Station capacity threshold or stockpile solvency not met.';
      }
    }

    if (!success && error) {
      engine.addLog?.('RESEARCH', `⚠️ Initiation blocked: ${error}`, 'warn');
    }
    setRefreshTick((t) => t + 1);
  };

  const handleCancelResearch = (branch: ResearchBranch) => {
    if (!engine) return;
    if (typeof engine.cancelResearch === 'function') {
      engine.cancelResearch(branch);
    } else if (engine.researchManager) {
      engine.researchManager.cancelResearch(
        branch,
        (m, o) => {
          const hq = engine.getHQ?.();
          if (hq && hq.resources) {
            hq.resources.metallic = Math.min(
              hq.resources.maxMetallic ?? 100000,
              hq.resources.metallic + m
            );
            hq.resources.organic = Math.min(
              hq.resources.maxOrganic ?? 100000,
              hq.resources.organic + o
            );
          }
        },
        (cat, msg, lvl) => engine.addLog?.(cat as any, msg, lvl)
      );
    }
    setRefreshTick((t) => t + 1);
  };

  const handleRemoveFromQueue = (nodeId: string) => {
    if (!engine) return;
    if (typeof engine.removeFromResearchQueue === 'function') {
      engine.removeFromResearchQueue(nodeId);
    } else if (engine.researchManager) {
      engine.researchManager.dequeueNode(nodeId, (cat, msg, lvl) =>
        engine.addLog?.(cat as any, msg, lvl)
      );
    }
    setRefreshTick((t) => t + 1);
  };

  const handleClearQueue = (branch: ResearchBranch) => {
    if (!engine) return;
    if (typeof engine.clearResearchQueue === 'function') {
      engine.clearResearchQueue(branch);
    } else if (engine.researchManager) {
      engine.researchManager.clearQueue(branch);
    }
    setRefreshTick((t) => t + 1);
  };

  const branchAccentHex =
    safeBranch === 'MILITARY'
      ? '#f43f5e'
      : safeBranch === 'CIVILIAN'
      ? '#22d3ee'
      : safeBranch === 'EXPANSION'
      ? '#10b981'
      : '#f59e0b';

  // Build SVG Dependency Edges for the active branch
  const dependencyEdges = useMemo(() => {
    const edges: Array<{
      id: string;
      sourceId: string;
      targetId: string;
      path: string;
      outX: number;
      outY: number;
      inX: number;
      inY: number;
      isBypassedBridge: boolean;
      isCompleted: boolean;
      isAvailable: boolean;
      highlightType: 'NONE' | 'UPSTREAM' | 'DOWNSTREAM' | 'DIMMED';
    }> = [];

    for (const targetNode of flatNodes) {
      if (targetNode.isDisabledForFaction && hideIncompatibleNodes) continue;
      const targetPos = nodePositions.get(targetNode.id);
      if (!targetPos) continue;

      const prereqs = targetNode.prereqs || [];
      for (const reqId of prereqs) {
        const sourcePos = nodePositions.get(reqId);
        if (!sourcePos) continue;
        if (sourcePos.node.isDisabledForFaction && hideIncompatibleNodes) continue;

        const { outX, outY } = sourcePos;
        const { inX, inY } = targetPos;
        const dx = Math.max(42, (inX - outX) * 0.45);
        const path = `M ${outX} ${outY} C ${outX + dx} ${outY}, ${inX - dx} ${inY}, ${inX} ${inY}`;

        const sourceDone = Boolean(
          engine?.researchManager?.isNodeCompleted(reqId, playerFaction)
        );
        const targetDone = Boolean(
          engine?.researchManager?.isNodeCompleted(targetNode.id, playerFaction)
        );
        const isCompleted = sourceDone && targetDone;
        const isAvailable = sourceDone && !targetDone && !targetNode.isDisabledForFaction;
        const isBypassedBridge = Boolean(
          targetNode.bypassedPrereqIds && targetNode.bypassedPrereqIds.length > 0
        );

        let highlightType: 'NONE' | 'UPSTREAM' | 'DOWNSTREAM' | 'DIMMED' = 'NONE';
        if (hoverTrace && hoveredNodeId) {
          const isUpstreamEdge =
            (targetNode.id === hoveredNodeId && hoverTrace.upstreamIds.has(reqId)) ||
            (hoverTrace.upstreamIds.has(targetNode.id) && hoverTrace.upstreamIds.has(reqId));
          const isDownstreamEdge =
            (reqId === hoveredNodeId && hoverTrace.downstreamIds.has(targetNode.id)) ||
            (hoverTrace.downstreamIds.has(reqId) &&
              hoverTrace.downstreamIds.has(targetNode.id));

          if (isUpstreamEdge) {
            highlightType = 'UPSTREAM';
          } else if (isDownstreamEdge) {
            highlightType = 'DOWNSTREAM';
          } else {
            highlightType = 'DIMMED';
          }
        }

        edges.push({
          id: `${reqId}->${targetNode.id}`,
          sourceId: reqId,
          targetId: targetNode.id,
          path,
          outX,
          outY,
          inX,
          inY,
          isBypassedBridge,
          isCompleted,
          isAvailable,
          highlightType,
        });
      }
    }

    return edges;
  }, [
    flatNodes,
    nodePositions,
    hideIncompatibleNodes,
    engine,
    playerFaction,
    hoverTrace,
    hoveredNodeId,
  ]);

  return (
    <div
      id="research-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md select-none p-2 sm:p-4"
    >
      <div
        id="research-modal-container"
        style={{
          width: '96vw',
          maxWidth: '1540px',
          height: '88vh',
          maxHeight: '840px',
          overflow: 'hidden',
        }}
        className="relative flex flex-col bg-[#060b13]/98 border border-slate-700/80 rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.95)] overflow-hidden font-mono text-slate-200"
      >
        {/* ========================================================= */}
        {/* 1. WINDOW HEADER & HEADER STATUS BAR                      */}
        {/* ========================================================= */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 bg-[#050912] border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded bg-cyan-950/80 border border-cyan-500/50 text-cyan-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-slate-100 text-xs sm:text-sm tracking-wider">
                  RESEARCH ARCHIVE // {playerFaction} TECHNOLOGICAL CODEX
                </h2>
                <span className="px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-cyan-300 text-[9px] font-bold hidden sm:inline">
                  INTERACTIVE 10-TIER DEPENDENCY CANVAS
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {isHQ ? (
                  <>
                    HQ RESEARCH TOKENS:{' '}
                    <span className="text-amber-300 font-bold tabular-nums">{totalHQTokens}</span> /{' '}
                    <span className="text-slate-300 font-bold tabular-nums">
                      {requiredForActiveTier}
                    </span>{' '}
                    (1 TOKEN YIELD PER ACTIVE LAB)
                  </>
                ) : (
                  <>
                    BRANCH CAPACITY:{' '}
                    <span className="text-cyan-300 font-bold tabular-nums">{currentStations}</span>{' '}
                    /{' '}
                    <span className="text-slate-300 font-bold tabular-nums">
                      {requiredForActiveTier}
                    </span>{' '}
                    STATIONS ONLINE
                  </>
                )}
                {activeBranchProject && (
                  <span className="inline-flex items-center gap-1.5 ml-2">
                    <span className="text-amber-300 font-bold animate-pulse tabular-nums">
                      • PROJECT ACTIVE (
                      {(
                        (activeBranchProject.totalTicks - activeBranchProject.currentTicks) /
                        30
                      ).toFixed(1)}
                      s)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCancelResearch(safeBranch)}
                      className="px-1.5 py-0.5 rounded bg-rose-950/90 hover:bg-rose-900 border border-rose-500/80 text-rose-300 text-[9px] font-bold transition cursor-pointer flex items-center gap-1 shadow-xs"
                      title="Cancel research project and refund 100% of materials committed"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      CANCEL & REFUND
                    </button>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 text-[10px] text-slate-400 bg-slate-950/80 px-2.5 py-1 rounded border border-slate-800 tabular-nums">
              <span className="text-slate-500">HQ RESERVES:</span>
              <span className="text-amber-300 font-bold">
                {Math.floor(hqResources.metallic).toLocaleString()} MET
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-300 font-bold">
                {Math.floor(hqResources.organic).toLocaleString()} ORG
              </span>
            </div>

            <button
              type="button"
              id="btn-close-research-modal"
              onClick={onClose}
              className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-rose-300 transition cursor-pointer"
              title="Close Research Archive [ESC]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 2. TAB NAVIGATION & CANVAS CAMERA CONTROLS BAR            */}
        {/* ========================================================= */}
        <div
          id="research-tab-bar"
          className="flex flex-wrap items-center justify-between px-4 sm:px-6 bg-[#040810] border-b border-slate-800 text-[11px] font-mono gap-2"
        >
          <div className="flex items-center gap-1.5 w-full lg:w-auto overflow-x-auto">
            {/* MILITARY TAB */}
            <button
              type="button"
              id="tab-military-matrix"
              onClick={() => setActiveTab('MILITARY')}
              className={`px-3.5 py-2 flex items-center justify-center gap-2 font-mono font-bold text-xs transition cursor-pointer border-b-2 ${
                activeTab === 'MILITARY'
                  ? 'border-[#ff3344] text-rose-300 bg-rose-950/40 shadow-[0_2px_12px_rgba(255,51,68,0.3)]'
                  : 'border-transparent text-slate-400 hover:text-rose-400 hover:bg-slate-900/40'
              }`}
            >
              <Target className="w-3.5 h-3.5 text-rose-400" />
              <span>[MILITARY]</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-400 tabular-nums">
                {militaryCount}/10
              </span>
            </button>

            {/* CIVILIAN TAB */}
            <button
              type="button"
              id="tab-civilian-industry"
              onClick={() => setActiveTab('CIVILIAN')}
              className={`px-3.5 py-2 flex items-center justify-center gap-2 font-mono font-bold text-xs transition cursor-pointer border-b-2 ${
                activeTab === 'CIVILIAN'
                  ? 'border-[#00f0ff] text-cyan-300 bg-cyan-950/40 shadow-[0_2px_12px_rgba(0,240,255,0.3)]'
                  : 'border-transparent text-slate-400 hover:text-cyan-400 hover:bg-slate-900/40'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>[CIVILIAN]</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-400 tabular-nums">
                {civicCount}/10
              </span>
            </button>

            {/* EXPANSION TAB */}
            <button
              type="button"
              id="tab-expansion-domain"
              onClick={() => setActiveTab('EXPANSION')}
              className={`px-3.5 py-2 flex items-center justify-center gap-2 font-mono font-bold text-xs transition cursor-pointer border-b-2 ${
                activeTab === 'EXPANSION'
                  ? 'border-[#00ff88] text-emerald-300 bg-emerald-950/40 shadow-[0_2px_12px_rgba(0,255,136,0.3)]'
                  : 'border-transparent text-slate-400 hover:text-emerald-400 hover:bg-slate-900/40'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>[EXPANSION]</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-400 tabular-nums">
                {expansionCount}/10
              </span>
            </button>

            {/* HEADQUARTERS TAB */}
            <button
              type="button"
              id="tab-headquarters-citadel"
              onClick={() => setActiveTab('HEADQUARTERS')}
              className={`px-3.5 py-2 flex items-center justify-center gap-2 font-mono font-bold text-xs transition cursor-pointer border-b-2 ${
                activeTab === 'HEADQUARTERS'
                  ? 'border-[#ffb700] text-amber-300 bg-amber-950/40 shadow-[0_2px_12px_rgba(255,183,0,0.3)]'
                  : 'border-transparent text-slate-400 hover:text-amber-400 hover:bg-slate-900/40'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>[HEADQUARTERS]</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-400 tabular-nums">
                {totalHQTokens}/30
              </span>
            </button>
          </div>

          {/* Interactive Camera & Doctrine Filter Controls */}
          <div className="flex items-center gap-2 py-1">
            {incompatibleCount > 0 && (
              <button
                type="button"
                onClick={() => setHideIncompatibleNodes((prev) => !prev)}
                className={`px-2.5 py-1 rounded border text-[10px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  hideIncompatibleNodes
                    ? 'bg-amber-950/80 border-amber-500/70 text-amber-300'
                    : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
                title="Hide or show hull unlock nodes incompatible with your faction's shipbuilding doctrine"
              >
                {hideIncompatibleNodes ? (
                  <EyeOff className="w-3 h-3 text-amber-400" />
                ) : (
                  <Eye className="w-3 h-3 text-cyan-400" />
                )}
                <span>
                  {hideIncompatibleNodes
                    ? `BYPASSED HULLS HIDDEN (${incompatibleCount})`
                    : `HIDE INCOMPATIBLE HULLS (${incompatibleCount})`}
                </span>
              </button>
            )}

            <div className="flex items-center bg-slate-950 border border-slate-800 rounded p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => handleZoomDelta(-0.12)}
                className="p-1 rounded hover:bg-slate-800 text-slate-300 transition cursor-pointer"
                title="Zoom Out [-]"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[10px] font-bold text-cyan-300 tabular-nums min-w-[44px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleZoomDelta(0.12)}
                className="p-1 rounded hover:bg-slate-800 text-slate-300 transition cursor-pointer"
                title="Zoom In [+]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-3.5 bg-slate-800 mx-0.5" />
              <button
                type="button"
                onClick={handleFitAllTiers}
                className="px-2 py-0.5 rounded hover:bg-slate-800 text-[9px] font-bold text-slate-300 hover:text-cyan-300 flex items-center gap-1 transition cursor-pointer"
                title="Fit all 10 Tiers in viewport [F]"
              >
                <Maximize2 className="w-3 h-3" />
                <span>FIT 10 TIERS</span>
              </button>
              <button
                type="button"
                onClick={handleCenterOnActive}
                className="px-2 py-0.5 rounded hover:bg-slate-800 text-[9px] font-bold text-slate-300 hover:text-amber-300 flex items-center gap-1 transition cursor-pointer"
                title="Center on active or next available tier"
              >
                <Crosshair className="w-3 h-3" />
                <span>FOCUS</span>
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 2.5 ACTIVE SYNTHESIS, QUEUE TRAY & HOVER DEPENDENCY LEGEND */}
        {/* ========================================================= */}
        <div className="flex flex-wrap items-center justify-between px-4 sm:px-6 py-1.5 bg-[#03060c] border-b border-slate-800/80 text-[10px] font-mono gap-2 min-h-[34px]">
          {/* Active Synthesis Project */}
          <div className="flex items-center gap-2 flex-1 min-w-[260px]">
            {activeBranchProject && activeNodeDef ? (
              <div className="flex items-center gap-2 bg-slate-900/90 border border-cyan-500/50 px-2 py-0.5 rounded shadow-xs max-w-md">
                <span className="text-cyan-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  SYNTHESIZING:
                </span>
                <span
                  className="font-bold text-slate-100 truncate max-w-[140px]"
                  title={activeNodeDef.name}
                >
                  {activeNodeDef.name}
                </span>
                <span className="text-amber-300 font-mono font-bold tabular-nums">
                  {(
                    (activeBranchProject.totalTicks - activeBranchProject.currentTicks) /
                    30.0
                  ).toFixed(1)}
                  s
                </span>
                <div className="w-16 h-1.5 bg-slate-950 rounded overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all duration-100"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          (activeBranchProject.currentTicks /
                            (activeBranchProject.totalTicks || 300)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleCancelResearch(safeBranch)}
                  className="px-1 py-0.2 rounded bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-500/60 text-[8px] font-bold transition cursor-pointer"
                  title="Cancel active project and restore 100% upfront materials"
                >
                  CANCEL
                </button>
              </div>
            ) : (
              <div className="text-slate-400 flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <GitBranch className="w-3 h-3 text-cyan-400" />
                  <span>
                    DRAG TO PAN • SCROLL TO ZOOM • HOVER ANY NODE TO TRACE PREREQUISITES
                  </span>
                </span>
                <span className="hidden xl:inline-flex items-center gap-2 text-[9px] text-slate-500">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <span className="w-2 h-0.5 bg-amber-400 inline-block" /> PREREQUISITE
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <span className="w-2 h-0.5 bg-sky-400 inline-block" /> UNLOCKS NEXT
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <span className="w-2 h-0.5 bg-emerald-400 inline-block" /> COMPLETED LINK
                  </span>
                </span>
              </div>
            )}
          </div>

          {/* Research Queue Chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400 font-bold text-[9px] uppercase tracking-wider flex items-center gap-1">
              <span>QUEUE:</span>
              <span
                className={`px-1 py-0.2 rounded text-[8px] font-mono tabular-nums ${
                  currentBranchQueue.length > 0
                    ? 'bg-amber-950 border border-amber-500/60 text-amber-300 font-bold'
                    : 'bg-slate-900 text-slate-500'
                }`}
              >
                {currentBranchQueue.length}
              </span>
            </span>

            {currentBranchQueue.length > 0 ? (
              <>
                {currentBranchQueue.slice(0, 4).map((qId, idx) => {
                  const qNode =
                    typeof engine?.researchManager?.getNode === 'function'
                      ? engine.researchManager.getNode(qId, playerFaction)
                      : null;
                  const durS = (qNode?.totalTicks || 300) / 30;
                  const durText =
                    durS < 60
                      ? `${durS.toFixed(0)}s`
                      : `${Math.floor(durS / 60)}m ${Math.round(durS % 60)}s`;
                  return (
                    <div
                      key={qId}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-950/60 border border-amber-500/50 rounded text-amber-200 text-[9px] shadow-xs"
                    >
                      <span className="font-bold text-amber-400">#{idx + 1}</span>
                      <span
                        className="max-w-[100px] truncate text-slate-200"
                        title={qNode?.name || qId}
                      >
                        {qNode?.name || qId}
                      </span>
                      <span className="text-slate-400 text-[8px] tabular-nums">({durText})</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromQueue(qId)}
                        className="ml-0.5 text-rose-400 hover:text-rose-200 hover:bg-rose-950/80 px-1 py-0.2 rounded cursor-pointer font-bold"
                        title="Remove from research queue"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
                {currentBranchQueue.length > 4 && (
                  <span className="text-[9px] text-amber-400 font-bold">
                    +{currentBranchQueue.length - 4} more
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleClearQueue(safeBranch)}
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-rose-950/80 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-500/60 text-[8px] font-bold transition cursor-pointer"
                  title="Clear all queued research in this branch"
                >
                  CLEAR QUEUE
                </button>
              </>
            ) : (
              <span className="text-slate-500 text-[9px] italic">
                (Click available protocols to research or queue ahead)
              </span>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* 3. INTERACTIVE ZOOMABLE & PANNABLE TECH TREE CANVAS        */}
        {/* ========================================================= */}
        <div
          ref={viewportRef}
          id="research-node-grid"
          onMouseDown={(e) => {
            if (e.button !== 0 && e.button !== 1) return;
            dragStartRef.current = {
              clientX: e.clientX,
              clientY: e.clientY,
              startPanX: pan.x,
              startPanY: pan.y,
              moved: false,
            };
            setIsDragging(true);
          }}
          onMouseMove={(e) => {
            if (!isDragging) return;
            const dx = e.clientX - dragStartRef.current.clientX;
            const dy = e.clientY - dragStartRef.current.clientY;
            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
              dragStartRef.current.moved = true;
              if (activeTooltip.visible) {
                setActiveTooltip((prev) => ({ ...prev, visible: false, payload: null }));
              }
            }
            setPan(
              clampPan(
                dragStartRef.current.startPanX + dx,
                dragStartRef.current.startPanY + dy,
                zoom
              )
            );
          }}
          onMouseUp={() => {
            setIsDragging(false);
          }}
          onMouseLeave={() => {
            setIsDragging(false);
          }}
          onWheel={(e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.09 : -0.09;
            handleZoomDelta(delta, e.clientX, e.clientY);
          }}
          className={`relative flex-1 w-full overflow-hidden bg-[#040811] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px), linear-gradient(to right, rgba(30, 41, 59, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(30, 41, 59, 0.22) 1px, transparent 1px)',
            backgroundSize: `${24 * zoom}px ${24 * zoom}px, ${COL_WIDTH * zoom}px ${
              ROW_HEIGHT * zoom
            }px, ${COL_WIDTH * zoom}px ${ROW_HEIGHT * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
          {/* Transformed Virtual Stage */}
          <div
            style={{
              width: `${STAGE_WIDTH}px`,
              height: `${STAGE_HEIGHT}px`,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
            className="relative select-none"
          >
            {/* 3A. Horizontal Track Swimlanes */}
            {TRACK_LABELS[safeBranch].map((trackTitle, slotIdx) => {
              const rowTop = HEADER_HEIGHT + slotIdx * ROW_HEIGHT;
              return (
                <div
                  key={trackTitle}
                  style={{
                    top: `${rowTop}px`,
                    height: `${ROW_HEIGHT}px`,
                    left: '12px',
                    right: '12px',
                  }}
                  className={`absolute rounded-lg border pointer-events-none ${
                    slotIdx % 2 === 0
                      ? 'bg-slate-900/20 border-slate-800/40'
                      : 'bg-slate-950/25 border-slate-800/30'
                  }`}
                >
                  <span className="absolute top-1.5 left-3 text-[8px] font-mono font-bold tracking-widest text-slate-600 uppercase">
                    {trackTitle}
                  </span>
                </div>
              );
            })}

            {/* 3B. Vertical Tier Columns & Header Banners (Tiers I - X) */}
            {ROMAN_NUMERALS.map((roman, tierIdx) => {
              const tierNum = tierIdx + 1;
              const reqCap = isHQ ? tierNum * 3 : tierNum;
              const isUnlocked = currentStations >= reqCap;
              const colLeft = STAGE_PAD_X + tierIdx * COL_WIDTH;

              return (
                <div
                  key={tierNum}
                  style={{
                    left: `${colLeft}px`,
                    width: `${COL_WIDTH}px`,
                    top: 0,
                    height: `${STAGE_HEIGHT}px`,
                  }}
                  className="absolute pointer-events-none border-r border-dashed border-slate-800/60 last:border-r-0"
                >
                  <div
                    className={`mx-2 mt-1.5 px-2.5 py-1 rounded border flex items-center justify-between ${
                      isUnlocked
                        ? 'bg-slate-900/90 border-slate-700/80 text-slate-200'
                        : 'bg-slate-950/80 border-slate-800/60 text-slate-500'
                    }`}
                  >
                    <span className="text-[10px] font-bold tracking-wider">
                      TIER {roman}
                    </span>
                    <span
                      className={`text-[8.5px] font-mono px-1.5 py-0.2 rounded tabular-nums ${
                        isUnlocked
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-900 text-slate-500 border border-slate-800'
                      }`}
                    >
                      {isHQ ? `${reqCap} TOKENS` : `${tierNum} LAB${tierNum > 1 ? 'S' : ''}`}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* 3C. SVG Cubic-Bezier Dependency Connector Layer */}
            <svg
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
              className="absolute inset-0 pointer-events-none z-0 overflow-visible"
            >
              <defs>
                <filter id="glow-upstream" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="glow-downstream" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {dependencyEdges.map((edge) => {
                let stroke = '#334155';
                let strokeWidth = 1.75;
                let strokeDasharray: string | undefined = '4 4';
                let opacity = 0.5;
                let filter: string | undefined = undefined;

                if (edge.highlightType === 'UPSTREAM') {
                  stroke = edge.isCompleted ? '#10b981' : '#f59e0b';
                  strokeWidth = 3.2;
                  strokeDasharray = undefined;
                  opacity = 1;
                  filter = 'url(#glow-upstream)';
                } else if (edge.highlightType === 'DOWNSTREAM') {
                  stroke = '#38bdf8';
                  strokeWidth = 3.0;
                  strokeDasharray = edge.isCompleted ? undefined : '6 3';
                  opacity = 1;
                  filter = 'url(#glow-downstream)';
                } else if (edge.highlightType === 'DIMMED') {
                  stroke = '#1e293b';
                  strokeWidth = 1.25;
                  strokeDasharray = '3 3';
                  opacity = 0.16;
                } else {
                  // Default unhovered connector styling
                  if (edge.isCompleted) {
                    stroke = '#10b981';
                    strokeWidth = 2.2;
                    strokeDasharray = undefined;
                    opacity = 0.85;
                  } else if (edge.isAvailable) {
                    stroke = branchAccentHex;
                    strokeWidth = 2.2;
                    strokeDasharray = edge.isBypassedBridge ? '7 3' : undefined;
                    opacity = 0.85;
                  } else if (edge.isBypassedBridge) {
                    stroke = '#f59e0b';
                    strokeWidth = 1.8;
                    strokeDasharray = '6 4';
                    opacity = 0.65;
                  } else {
                    stroke = '#475569';
                    strokeWidth = 1.5;
                    strokeDasharray = '4 4';
                    opacity = 0.42;
                  }
                }

                return (
                  <g key={edge.id} style={{ opacity }}>
                    <path
                      d={edge.path}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      strokeDasharray={strokeDasharray}
                      filter={filter}
                      strokeLinecap="round"
                    />
                    {/* Output port node dot */}
                    <circle
                      cx={edge.outX}
                      cy={edge.outY}
                      r={edge.highlightType === 'UPSTREAM' || edge.highlightType === 'DOWNSTREAM' ? 4 : 2.8}
                      fill={stroke}
                    />
                    {/* Input port arrowhead / terminal dot */}
                    <circle
                      cx={edge.inX}
                      cy={edge.inY}
                      r={edge.highlightType === 'UPSTREAM' || edge.highlightType === 'DOWNSTREAM' ? 4.2 : 3}
                      fill={stroke}
                    />
                  </g>
                );
              })}
            </svg>

            {/* 3D. Positioned Tactical Node Cards */}
            {Array.from(nodePositions.values()).map((pos) => {
              const { node, x, y } = pos;
              let highlightRole: NodeHighlightRole = 'NONE';
              if (hoverTrace && hoveredNodeId) {
                if (node.id === hoveredNodeId) {
                  highlightRole = 'HOVERED';
                } else if (hoverTrace.directPrereqIds.has(node.id)) {
                  highlightRole = 'DIRECT_PREREQ';
                } else if (hoverTrace.upstreamIds.has(node.id)) {
                  highlightRole = 'UPSTREAM_PREREQ';
                } else if (hoverTrace.directDependentIds.has(node.id)) {
                  highlightRole = 'DIRECT_DEPENDENT';
                } else if (hoverTrace.downstreamIds.has(node.id)) {
                  highlightRole = 'DOWNSTREAM_DEPENDENT';
                } else {
                  highlightRole = 'DIMMED';
                }
              }

              return (
                <div
                  key={node.id}
                  style={{
                    position: 'absolute',
                    left: `${x}px`,
                    top: `${y}px`,
                    width: `${CARD_WIDTH}px`,
                    height: `${CARD_HEIGHT}px`,
                  }}
                  className="z-10"
                >
                  <ResearchNode
                    node={node}
                    engine={engine}
                    activeTab={safeBranch}
                    onInitiate={handleInitiateResearch}
                    onCancel={(_nodeId, branch) => handleCancelResearch(branch)}
                    onHover={handleNodeHover}
                    onHoverEnd={handleNodeHoverEnd}
                    highlightRole={highlightRole}
                    hideIncompatibleNodes={hideIncompatibleNodes}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================= */}
        {/* 4. BOTTOM TIER QUICK-JUMP SCRUBBER BAR (ROMAN I TO X)     */}
        {/* ========================================================= */}
        <div className="grid grid-cols-10 px-4 sm:px-5 py-1.5 bg-[#050912]/95 border-t border-slate-800 text-[10px] font-mono font-bold text-slate-400 select-none gap-1">
          {ROMAN_NUMERALS.map((roman, idx) => {
            const tierNum = idx + 1;
            const reqCap = isHQ ? tierNum * 3 : tierNum;
            const isUnlocked = currentStations >= reqCap;
            return (
              <button
                key={roman}
                type="button"
                onClick={() => handleFocusTier(idx, 0.95)}
                className={`py-1 rounded border text-center tracking-wider transition cursor-pointer flex items-center justify-center gap-1 ${
                  isUnlocked
                    ? 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/80 text-slate-200 hover:text-cyan-300'
                    : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800/60 text-slate-500 hover:text-slate-300'
                }`}
                title={`Pan camera to Tier ${roman}`}
              >
                <span>TIER {roman}</span>
              </button>
            );
          })}
        </div>

        {/* ========================================================= */}
        {/* 5. FOOTER STATUS BAR                                      */}
        {/* ========================================================= */}
        <div className="px-4 sm:px-6 py-2 bg-[#050910] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 font-mono">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              SYSTEM MATRIX SYNCHRONIZED
            </span>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <span className="hidden sm:inline tabular-nums">
              MILITARY: {militaryCount}/10 • CIVILIAN: {civicCount}/10 • EXPANSION:{' '}
              {expansionCount}/10 • HQ TOKENS: {totalHQTokens}/30
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-500 hidden md:inline">
              HOTKEYS: [DRAG] PAN • [WHEEL/+/-] ZOOM • [F] FIT ALL • [SPACE] PAUSE • [ESC] CLOSE
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs transition cursor-pointer"
            >
              CLOSE [ESC]
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 6. DYNAMIC GLOBAL COMMAND TOOLTIP (ZERO-ALLOC PRE-ALLOC)  */}
      {/* ========================================================= */}
      <CommandTooltipCard
        tooltip={activeTooltip}
        engine={engine}
        hqResources={hqResources}
      />
    </div>
  );
};

/**
 * Top-level ResearchModal with localized error boundary protection.
 * Catches and displays localized diagnostics without blanking out the parent canvas.
 */
export const ResearchModal: React.FC<ResearchModalProps> = (props) => {
  if (!props.isOpen) return null;

  return (
    <ResearchErrorBoundary onClose={props.onClose}>
      <ResearchModalContent {...props} />
    </ResearchErrorBoundary>
  );
};
