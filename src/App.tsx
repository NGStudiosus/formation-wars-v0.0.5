import React, { useState, useRef, useEffect, useCallback } from 'react';
import { SimulationEngine } from './simulation/engine';
import { SCENARIOS, ScenarioDefinition } from './simulation/scenarios';
import { TacticalCanvas } from './components/TacticalCanvas';
import { UpperSystemBar } from './components/UpperSystemBar';
import { InfoStreamPanel } from './components/InfoStreamPanel';
import { FleetRibbon } from './components/FleetRibbon';
import { LowerCommandDeck } from './components/LowerCommandDeck';
import { TestBenchModal } from './components/TestBenchModal';
import { SettingsModal } from './components/SettingsModal';
import { ResearchModal } from './components/ResearchModal';
import { ResearchErrorBoundary } from './components/ResearchErrorBoundary';
import { DiplomacyModal } from './components/DiplomacyModal';
import { DebugConsole } from './components/DebugConsole';
import { StructureType, Vec2D } from './types';
import { determineFlagship } from './simulation/fleetController';
import { NewCampaignMenu } from './components/NewCampaignMenu';
import { GameSetupConfig } from './types';
import { GameStatus, state as globalState } from './state/gameState';

export default function App() {
  const [currentScenario, setCurrentScenario] = useState<ScenarioDefinition>(SCENARIOS[0]);
  const engineRef = useRef<SimulationEngine>(
    new SimulationEngine(currentScenario.ships, currentScenario.jumpGate, currentScenario.defaultConfig)
  );

  const [gameStatus, setGameStatus] = useState<GameStatus>('SETUP');

  const [selectedShipId, setSelectedShipId] = useState<string | null>(
    engineRef.current.ships[0]?.id || null
  );
  const [selectedShipIds, setSelectedShipIds] = useState<string[]>(
    engineRef.current.ships[0]?.id ? [engineRef.current.ships[0].id] : []
  );
  const [cameraFocusTarget, setCameraFocusTarget] = useState<Vec2D | null>(null);

  const [moveModeActive, setMoveModeActive] = useState(false);
  const [jumpModeActive, setJumpModeActive] = useState(false);
  const [buildStructureType, setBuildStructureType] = useState<StructureType | null>(null);
  const [isTestBenchOpen, setIsTestBenchOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isResearchModalOpen, setIsResearchModalOpen] = useState(false);
  const [isDiplomacyOpen, setIsDiplomacyOpen] = useState(false);
  const [, setFrameTrigger] = useState(0);
  const [outcomeDismissed, setOutcomeDismissed] = useState(false);
  const wasPausedBeforeResearchRef = useRef(false);

  // Sync VICTORY / DEFEAT gameStatus transitions from HQ Siege & Elimination in SimulationEngine
  useEffect(() => {
    const engine = engineRef.current;
    const unsub = engine.subscribeTick(() => {
      const engStatus = engine.gameStatus as GameStatus | undefined;
      if ((engStatus === 'VICTORY' || engStatus === 'DEFEAT') && engStatus !== gameStatus) {
        setGameStatus(engStatus);
      }
    });
    return () => unsub();
  }, [gameStatus]);

  const handleOpenDiplomacy = useCallback(() => {
    setIsDiplomacyOpen(true);
  }, []);

  const handleCloseDiplomacy = useCallback(() => {
    setIsDiplomacyOpen(false);
  }, []);

  const handleToggleDiplomacy = useCallback(() => {
    setIsDiplomacyOpen((prev) => !prev);
  }, []);

  const handleOpenResearchModal = useCallback(() => {
    wasPausedBeforeResearchRef.current = engineRef.current.isPaused;
    if (!engineRef.current.isPaused) {
      engineRef.current.isPaused = true;
      engineRef.current.addLog('TACTICAL', 'RESEARCH ARCHIVE OPENED — Simulation PAUSED', 'info');
    }
    setIsResearchModalOpen(true);
  }, []);

  const handleCloseResearchModal = useCallback(() => {
    setIsResearchModalOpen(false);
    if (!wasPausedBeforeResearchRef.current) {
      engineRef.current.isPaused = false;
      engineRef.current.addLog('TACTICAL', 'RESEARCH ARCHIVE CLOSED — Simulation RESUMED', 'info');
    }
  }, []);

  const handleToggleResearchModal = useCallback(() => {
    setIsResearchModalOpen((prev) => {
      if (prev) {
        if (!wasPausedBeforeResearchRef.current) {
          engineRef.current.isPaused = false;
          engineRef.current.addLog('TACTICAL', 'RESEARCH ARCHIVE CLOSED — Simulation RESUMED', 'info');
        }
        return false;
      } else {
        wasPausedBeforeResearchRef.current = engineRef.current.isPaused;
        if (!engineRef.current.isPaused) {
          engineRef.current.isPaused = true;
          engineRef.current.addLog('TACTICAL', 'RESEARCH ARCHIVE OPENED — Simulation PAUSED', 'info');
        }
        return true;
      }
    });
  }, []);

  const handleSelectShip = useCallback((id: string | null) => {
    engineRef.current.selectedShipId = id;
    setSelectedShipId(id);
    setSelectedShipIds(id ? [id] : []);
    engineRef.current.selectedShipIds = id ? [id] : [];
    setBuildStructureType(null);
  }, []);

  const handleSelectShips = useCallback((ids: string[]) => {
    if (ids.length === 0) {
      engineRef.current.selectedShipId = null;
      engineRef.current.selectedShipIds = [];
      setSelectedShipId(null);
      setSelectedShipIds([]);
      setBuildStructureType(null);
      return;
    }
    setSelectedShipIds(ids);
    engineRef.current.selectedShipIds = [...ids];
    const operational: typeof engineRef.current.ships = [];
    for (let i = 0; i < ids.length; i++) {
      const s = engineRef.current.getShipById(ids[i]);
      if (s) operational.push(s);
    }
    const flagship = determineFlagship(operational);
    const primaryId = flagship ? flagship.id : ids[0];
    engineRef.current.selectedShipId = primaryId;
    setSelectedShipId(primaryId);
    setBuildStructureType(null);
  }, []);

  const handleLoadScenario = useCallback((scenario: ScenarioDefinition) => {
    setCurrentScenario(scenario);
    engineRef.current.resetToScenario(scenario);
    const firstId = scenario.ships[0]?.id || null;
    setSelectedShipId(firstId);
    setSelectedShipIds(firstId ? [firstId] : []);
    setMoveModeActive(false);
    setJumpModeActive(false);
    setBuildStructureType(null);
  }, []);

  const handleStartCampaign = useCallback((setupConfig: GameSetupConfig | number) => {
    const engine = engineRef.current;
    engine.startCampaign(setupConfig, Date.now());

    // Center camera smoothly over System 0 Homeworld
    const homeworld = engine.systems?.[0];
    const targetPos =
      homeworld?.solarSystem?.primaryHabitablePlanet?.pos ||
      homeworld?.center || { x: 0, y: 0 };
    setCameraFocusTarget({ x: targetPos.x, y: targetPos.y });

    // Select flagship or first friendly ship
    const friendly = engine.ships.filter((s) => s.faction === 'FRIENDLY');
    const flagship = determineFlagship(friendly);
    const firstId = flagship ? flagship.id : friendly[0]?.id || null;
    setSelectedShipId(firstId);
    setSelectedShipIds(firstId ? [firstId] : []);
    engine.selectedShipId = firstId;
    engine.selectedShipIds = firstId ? [firstId] : [];

    setGameStatus('ACTIVE');
    setOutcomeDismissed(false);
    globalState.gameStatus = 'ACTIVE';
    engine.gameStatus = 'ACTIVE';
  }, []);

  const handleResetScenario = useCallback(() => {
    engineRef.current.gameStatus = 'SETUP';
    globalState.gameStatus = 'SETUP';
    setGameStatus('SETUP');
    setOutcomeDismissed(false);
    engineRef.current.resetToScenario(currentScenario);
    const firstId = currentScenario.ships[0]?.id || null;
    setSelectedShipId(firstId);
    setSelectedShipIds(firstId ? [firstId] : []);
    setMoveModeActive(false);
    setJumpModeActive(false);
    setBuildStructureType(null);
  }, [currentScenario]);

  // Global Keyboard Hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameStatus === 'SETUP') return;
      if (isTestBenchOpen || isSettingsOpen || isDiplomacyOpen) return;
      // Skip if typing in an input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      // Prevent duplicate action firing on key repeat
      if (e.repeat) return;

      const engine = engineRef.current;
      const key = e.key.toLowerCase();
      const ship = engine.getSelectedShip();

      // If research modal is open, let the modal handle its own Escape/R/Space hotkeys
      if (isResearchModalOpen) {
        return;
      }

      // Space: Toggle Pause / Resume
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        engine.togglePause();
        return;
      }

      if (key === 'p') {
        if (ship) {
          if (ship.role === 'MINER') {
            const current = (ship as any).minerStance || 'TIMID';
            engine.setMinerStance(ship.id, current === 'TIMID' ? 'CARELESS' : 'TIMID');
          } else {
            engine.setCombatStance(ship.id, 'PASSIVE');
          }
        }
      } else if (key === 'd') {
        if (e.shiftKey) {
          if (ship && ship.role !== 'MINER') engine.setCombatStance(ship.id, 'DEFENSIVE');
        } else {
          // Toggle Diplomacy Matrix Modal [D]
          e.preventDefault();
          handleToggleDiplomacy();
          return;
        }
      } else if (key === 'a') {
        if (ship && ship.role !== 'MINER') {
          const current = ship.combatStance || 'DEFENSIVE';
          const next =
            current === 'PASSIVE'
              ? 'DEFENSIVE'
              : current === 'DEFENSIVE'
              ? 'AGGRESSIVE'
              : 'PASSIVE';
          engine.setCombatStance(ship.id, next);
        }
      } else if (key === 'm') {
        // Toggle Move Order Mode
        setMoveModeActive((prev) => !prev);
      } else if (key === 's') {
        // Retro-Burn / Hold Vector
        if (ship) engine.holdVector(ship.id);
      } else if (key === 'f') {
        // Salvo Fire
        if (ship && ship.faction === 'FRIENDLY') {
          engine.fireManualSalvo(ship.id);
        }
      } else if (key === 't') {
        // TOT Mode Toggle
        if (ship && ship.faction === 'FRIENDLY') {
          engine.toggleTotMode(ship.id);
        }
      } else if (key === 'o') {
        // PD Mode Cycle
        if (ship && ship.faction === 'FRIENDLY') {
          engine.cyclePdMode(ship.id);
        }
      } else if (key === 'r') {
        // Toggle Research Archive Modal [R]
        e.preventDefault();
        handleToggleResearchModal();
        return;
      } else if (key === 'c') {
        // E-War / Jamming Chaff
        engine.toggleFms();
      } else if (key === 'j') {
        // Toggle Subspace Jump Targeting Mode (guard sublight-only hulls like starting Yestiri HQ)
        if (ship && ship.faction === 'FRIENDLY' && ship.canFtlJump !== false && !ship.isStationary) {
          setJumpModeActive((prev) => !prev);
          setMoveModeActive(false);
        }
      } else if (key === 'escape') {
        if (isResearchModalOpen) {
          handleCloseResearchModal();
        } else if (buildStructureType) {
          setBuildStructureType(null);
        } else if (jumpModeActive) {
          setJumpModeActive(false);
        } else if (moveModeActive) {
          setMoveModeActive(false);
        } else {
          setIsSettingsOpen(true);
        }
      } else if (key === ',') {
        setIsSettingsOpen(true);
      } else if (key >= '1' && key <= '9') {
        const slot = parseInt(key, 10);
        if (engine.fleetGroups.has(slot)) {
          const ids = engine.selectFleetGroup(slot);
          if (ids.length > 0) {
            handleSelectShips(ids);
          }
        } else {
          const idx = slot - 1;
          const friendlyShips = (engine.ships ?? []).filter(
            (s) => s.faction === 'FRIENDLY' && s.hullState !== 'DESTROYED'
          );
          if (friendlyShips[idx]) {
            handleSelectShip(friendlyShips[idx].id);
          } else if (engine.ships[idx]) {
            handleSelectShip(engine.ships[idx].id);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    gameStatus,
    isTestBenchOpen,
    isSettingsOpen,
    isResearchModalOpen,
    isDiplomacyOpen,
    handleSelectShip,
    handleSelectShips,
    handleToggleResearchModal,
    handleCloseResearchModal,
    handleToggleDiplomacy,
    jumpModeActive,
    moveModeActive,
    buildStructureType,
  ]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#080c12] select-none">
      {/* 1. Interactive Tactical 2.5D Canvas Viewport */}
      <TacticalCanvas
        engine={engineRef.current}
        onSelectShip={handleSelectShip}
        selectedShipId={selectedShipId}
        selectedShipIds={selectedShipIds}
        onSelectShips={handleSelectShips}
        moveModeActive={moveModeActive}
        onMoveModeHandled={() => setMoveModeActive(false)}
        jumpModeActive={jumpModeActive}
        onJumpModeHandled={() => setJumpModeActive(false)}
        buildStructureType={buildStructureType}
        onBuildModeHandled={() => setBuildStructureType(null)}
        cameraFocusTarget={cameraFocusTarget}
        onCameraFocusHandled={() => setCameraFocusTarget(null)}
        onOpenResearchModal={handleOpenResearchModal}
      />

      {/* Persistent Floating Debug & Cheat Console */}
      <DebugConsole
        state={engineRef.current}
        onStateModified={() => {
          setFrameTrigger((prev) => prev + 1);
        }}
      />

      {/* 2. Fixed Upper System Bar (40px Compact Top Ribbon) */}
      <UpperSystemBar
        engine={engineRef.current}
        onOpenTestBench={() => setIsTestBenchOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenResearchModal={handleOpenResearchModal}
        onOpenDiplomacy={handleOpenDiplomacy}
        onResetScenario={handleResetScenario}
        onFocusCoordinates={(pos) => setCameraFocusTarget({ ...pos })}
      />

      {/* 2.2 Floating Live Tactical Info Stream & Telemetry Panel (Second Level Right) */}
      <InfoStreamPanel engine={engineRef.current} />

      {/* 2.5 Quick-Select Fleet Binding Ribbon (Second Level Left) */}
      <FleetRibbon
        engine={engineRef.current}
        selectedShipIds={selectedShipIds}
        onSelectShip={handleSelectShip}
        onSelectShips={handleSelectShips}
        onFocusCoordinates={(pos) => setCameraFocusTarget({ ...pos })}
      />

      {/* 3. Fixed Lower Command Deck (110px Bottom Ribbon) */}
      <LowerCommandDeck
        engine={engineRef.current}
        onSelectShip={handleSelectShip}
        selectedShipIds={selectedShipIds}
        moveModeActive={moveModeActive}
        onToggleMoveMode={() => {
          setMoveModeActive((prev) => !prev);
          setJumpModeActive(false);
          setBuildStructureType(null);
        }}
        jumpModeActive={jumpModeActive}
        onToggleJumpMode={() => {
          setJumpModeActive((prev) => !prev);
          setMoveModeActive(false);
          setBuildStructureType(null);
        }}
        buildStructureType={buildStructureType}
        onSelectBuildStructure={(st) => {
          setBuildStructureType(st);
          if (st) {
            setMoveModeActive(false);
            setJumpModeActive(false);
          }
        }}
        onOpenResearchModal={handleOpenResearchModal}
      />

      {/* Scenario Benchmark & Tuning Modal */}
      <TestBenchModal
        engine={engineRef.current}
        isOpen={isTestBenchOpen}
        onClose={() => setIsTestBenchOpen(false)}
        onLoadScenario={handleLoadScenario}
      />

      {/* System Settings & Display Scaling Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Faction Research Archive & System Research Matrix Modal */}
      <ResearchErrorBoundary onClose={handleCloseResearchModal}>
        <ResearchModal
          isOpen={isResearchModalOpen}
          onClose={handleCloseResearchModal}
          engine={engineRef.current}
        />
      </ResearchErrorBoundary>

      {/* Strategic Diplomacy Matrix & 8-Team Modal */}
      <DiplomacyModal
        isOpen={isDiplomacyOpen}
        onClose={handleCloseDiplomacy}
        engine={engineRef.current}
      />

      {/* Sovereign HQ Siege Victory / Defeat Modal */}
      {(gameStatus === 'VICTORY' || gameStatus === 'DEFEAT') && !outcomeDismissed && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm font-mono">
          <div
            className={`w-[440px] max-w-[92vw] rounded-xl border p-6 shadow-2xl text-center ${
              gameStatus === 'VICTORY'
                ? 'bg-slate-950/95 border-emerald-500/70'
                : 'bg-slate-950/95 border-rose-500/70'
            }`}
          >
            <div
              className={`text-xs font-bold tracking-[0.25em] uppercase mb-1 ${
                gameStatus === 'VICTORY' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {gameStatus === 'VICTORY' ? 'Sector Supremacy Achieved' : 'Sovereign Command Lost'}
            </div>
            <h2
              className={`text-3xl font-black tracking-wider mb-3 ${
                gameStatus === 'VICTORY' ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {gameStatus}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed mb-5">
              {gameStatus === 'VICTORY'
                ? 'All rival sovereign Headquarters Citadels across the sector have been destroyed.'
                : 'Your sovereign Headquarters has fallen in combat. Sector command authority is terminated.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setOutcomeDismissed(true)}
                className="px-4 py-2 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer transition"
              >
                CONTINUE OBSERVING
              </button>
              <button
                onClick={handleResetScenario}
                className={`px-4 py-2 rounded border text-xs font-bold cursor-pointer transition ${
                  gameStatus === 'VICTORY'
                    ? 'border-emerald-500 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200'
                    : 'border-rose-500 bg-rose-950/80 hover:bg-rose-900 text-rose-200'
                }`}
              >
                NEW CAMPAIGN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Campaign Sector Commission Setup Modal */}
      {gameStatus === 'SETUP' && (
        <NewCampaignMenu onLaunchCampaign={handleStartCampaign} />
      )}
    </div>
  );
}
