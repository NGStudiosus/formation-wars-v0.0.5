import React from 'react';
import { FlaskConical } from 'lucide-react';

interface HUDOverlayProps {
  onOpenResearchModal: () => void;
  militaryCount?: number;
  civicCount?: number;
  expansionCount?: number;
}

/**
 * HUDOverlay / Upper Ribbon Beaker Trigger
 * Anchored below center resource stats in the designated upper-center area.
 */
export const HUDOverlay: React.FC<HUDOverlayProps> = ({
  onOpenResearchModal,
  militaryCount = 0,
  civicCount = 0,
  expansionCount = 0,
}) => {
  const totalActiveLabs = militaryCount + civicCount + expansionCount;

  return (
    <div
      id="research-archive-ribbon-trigger"
      onClick={onOpenResearchModal}
      title="ACCESS FACTION RESEARCH ARCHIVE [R]"
      className="fixed top-[44px] left-1/2 -translate-x-1/2 z-44 flex items-center gap-2 px-3 py-[3px] bg-[#090d16]/92 backdrop-blur-md border border-[#00f0ff]/40 rounded-md shadow-[0_4px_14px_rgba(0,0,0,0.6)] cursor-pointer pointer-events-auto font-mono text-xs transition-all duration-200 hover:border-[#00f0ff] hover:shadow-[0_0_14px_rgba(0,240,255,0.45)] group select-none"
    >
      <FlaskConical className="w-4 h-4 text-[#00f0ff] group-hover:scale-110 transition-transform flex-shrink-0" />

      <span className="font-bold tracking-wider text-cyan-200 group-hover:text-white uppercase text-[11px]">
        RESEARCH ARCHIVE
      </span>

      {totalActiveLabs > 0 && (
        <span className="text-[9px] px-1.5 py-0.2 bg-cyan-950/90 border border-cyan-400/50 text-cyan-300 rounded font-bold">
          {totalActiveLabs} LAB{totalActiveLabs > 1 ? 'S' : ''}
        </span>
      )}

      <span className="text-[9px] px-1.5 py-0.5 bg-slate-900 border border-cyan-500/30 text-cyan-400 rounded font-bold group-hover:border-cyan-400 group-hover:text-cyan-200">
        [R]
      </span>
    </div>
  );
};
