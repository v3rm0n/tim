import { ArrowRight, LayoutGrid } from 'lucide-react';
import { VictoryBell } from './VictoryBell';
import './VictoryModal.css';

interface VictoryModalProps {
  levelNumber: number;
  levelTitle: string;
  partsUsed: number;
  elapsedSeconds: number;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
}

export function VictoryModal({
  levelNumber,
  levelTitle,
  partsUsed,
  elapsedSeconds,
  hasNextLevel,
  onNextLevel,
  onReplay,
}: VictoryModalProps) {
  const padded = String(levelNumber).padStart(2, '0');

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
