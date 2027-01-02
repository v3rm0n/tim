import { ChartNoAxesColumn, CircleAlert, Flag, Info, Lightbulb, Link2Off, ToggleLeft, Wrench, Zap } from 'lucide-react';
import type { LinkType } from '../types/game';
import { linkTools } from './linkTools';

interface BoardMessagesProps {
  goal?: string;
  hint?: string;
  progress?: string;
  failure?: string | null;
  tip?: string;
  power?: string;
  wire?: string;
  toast?: string | null;
  connection?: { type: LinkType; text: string; disconnect?: () => void };
  alignRight?: boolean;
}

export function BoardMessages({ goal, hint, progress, failure, tip, power, wire, toast, connection, alignRight }: BoardMessagesProps) {
  if (!goal && !hint && !progress && !failure && !tip && !power && !wire && !toast && !connection) return null;
  const LinkIcon = connection && linkTools[connection.type].icon;
  return (
    <div className={`board-messages${alignRight ? ' on-right' : ''}`}>
      {goal && <p className="board-message frosted-pill" data-kind="goal"><Flag aria-hidden="true" />{goal}</p>}
      {hint && <p className="board-message frosted-pill" data-kind="hint" role="status"><Lightbulb aria-hidden="true" />{hint}</p>}
      {progress && <p className="board-message frosted-pill" data-kind="progress"><ChartNoAxesColumn aria-hidden="true" />{progress}</p>}
      {failure && <p className="board-message frosted-pill" data-kind="failure" role="alert"><CircleAlert aria-hidden="true" />{failure}</p>}
      {power && <p className="board-message frosted-pill" data-kind="power" role="status"><Zap aria-hidden="true" />{power}</p>}
      {wire && <p className="board-message frosted-pill" data-kind="wire" role="status"><ToggleLeft aria-hidden="true" />{wire}</p>}
      {tip && <p className="board-message frosted-pill" data-kind="tip"><Wrench aria-hidden="true" />{tip}</p>}
      {connection && LinkIcon ? (
        <div className="board-message frosted-pill" data-kind="connection" data-link-type={connection.type}>
          <LinkIcon aria-hidden="true" />
          <span role="status">{connection.text}</span>
          {connection.disconnect && (
            <button type="button" className="disconnect" onClick={connection.disconnect}>
              <Link2Off aria-hidden="true" /> Disconnect
            </button>
          )}
        </div>
      ) : toast && (
        <p className="board-message frosted-pill" data-kind="toast" role="status"><Info aria-hidden="true" />{toast}</p>
      )}
    </div>
  );
}
