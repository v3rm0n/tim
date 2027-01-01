import { ArrowRight, LayoutGrid } from 'lucide-react';
import type { PersonalBests } from '../levels/campaignProgress';
import { VictoryBell } from './VictoryBell';
import './VictoryModal.css';

interface VictoryModalProps {
  levelNumber: number;
  levelTitle: string;
  partsUsed: number;
  elapsedSeconds: number;
  bests?: PersonalBests;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
}

export function VictoryModal({
  levelNumber,
  levelTitle,
  partsUsed,
  elapsedSeconds,
  bests,
  hasNextLevel,
  onNextLevel,
  onReplay,
}: VictoryModalProps) {
  const padded = String(levelNumber).padStart(2, '0');
  const records = [bests?.parts && 'Fewest parts', bests?.time && 'Fastest time'].filter(Boolean);

  return (
    <div className="victory">
      <section
        className="victory-panel frosted-pill"
        role="dialog"
        aria-label={`Level ${padded} complete, ${levelTitle}`}
        aria-describedby="victory-stats"
      >
        <VictoryBell />
        <h2>LEVEL {padded} COMPLETE</h2>
        <p id="victory-stats">
          <span>{partsUsed} {partsUsed === 1 ? 'part' : 'parts'} used</span> · {elapsedSeconds.toFixed(1)}s
          {records.length > 0 && <strong className="victory-best">New best · {records.join(' · ')}</strong>}
        </p>
        <div className="victory-actions">
          <button type="button" className="victory-next" onClick={onNextLevel} autoFocus>
            {hasNextLevel ? (
              <>Next Level <ArrowRight aria-hidden="true" /></>
            ) : (
              <><LayoutGrid aria-hidden="true" /> All Levels</>
            )}
          </button>
          <button type="button" className="victory-replay" onClick={onReplay}>Replay</button>
        </div>
      </section>
    </div>
  );
}
