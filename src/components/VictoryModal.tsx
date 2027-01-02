import { ArrowRight, KeyRound, LayoutGrid } from 'lucide-react';
import { ALL_LEVELS } from '../levels/campaignLevels';
import { LEVEL_CODES } from '../levels/levelCodes';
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
  // The final campaign win also opens the first optional challenge in the picker.
  const unlocked = ALL_LEVELS[levelNumber];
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
          {unlocked && (
            <span className="victory-code">
              <KeyRound aria-hidden="true" size={16} />
              Level {String(levelNumber + 1).padStart(2, '0')} code <b>{LEVEL_CODES[unlocked.id]}</b>
            </span>
          )}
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
