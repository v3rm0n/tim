import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bell, LockKeyhole, LockOpen, Play, RotateCcw, Wrench } from 'lucide-react';
import { LevelDefinition } from '../types/game';
import { ALL_LEVELS, CAMPAIGN_LEVELS, levelNumber } from '../levels/campaignLevels';
import { LEVEL_CODES } from '../levels/levelCodes';
import type { PuzzleRecord } from '../levels/campaignProgress';
import { paintCampaignBackdrop } from '../renderer/campaignBackdrop';
import { subscribeSpriteLoad } from '../renderer/spriteAtlas';
import { AudioControls } from './AudioControls';
import { CampaignTitle } from './CampaignTitle';
import { LevelCodeEntry } from './LevelCodeEntry';
import { PartThumbnail } from './PartThumbnail';
import { workshopPorts } from '../engine/connectors';
import './CampaignMenu.css';

interface CampaignMenuProps {
  completedIds: Set<number>;
  unlockedIds: Set<number>;
  records: Map<number, PuzzleRecord>;
  returnToId?: number;
  onSelectLevel: (levelId: number) => void;
  onResetGame: () => boolean;
  onUnlock: (target: number | 'all') => void;
  onOpenSandbox: () => void;
}

const ACTS: { act: Exclude<LevelDefinition['act'], 'custom'>; heading: string }[] = [
  { act: 1, heading: 'Gravity & Motion' },
  { act: 2, heading: 'Power & Forces' },
  { act: 3, heading: 'Triggers & Precision' },
  { act: 4, heading: 'Workshop Machines' },
  { act: 5, heading: 'Master Inventor' },
  { act: 6, heading: 'Ropes & Gravity' },
  { act: 7, heading: 'Mechanical Mischief' },
  { act: 8, heading: 'Power & Timing' },
  { act: 9, heading: 'Sparks & Smoke' },
  { act: 10, heading: 'Animal Antics' },
  { act: 11, heading: 'Clockwork Chaos' },
  { act: 'bonus', heading: 'Optional Challenges' },
];

const PAGES = Array.from({ length: Math.ceil(ACTS.length / 3) }, (_, i) => ACTS.slice(i * 3, i * 3 + 3));
const padded = (n: number) => String(n).padStart(2, '0');

function MenuBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const paint = () => paintCampaignBackdrop(canvas);
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    const unsubscribe = subscribeSpriteLoad(paint);
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}

export function CampaignMenu({ completedIds, unlockedIds, records, returnToId, onSelectLevel, onResetGame, onUnlock, onOpenSandbox }: CampaignMenuProps) {
  const solved = (group: LevelDefinition[]) => group.filter(l => completedIds.has(l.id)).length;
  const nextLevel = ALL_LEVELS.find(l => unlockedIds.has(l.id) && !completedIds.has(l.id));
  const start = ALL_LEVELS.find(l => l.id === returnToId) ?? nextLevel ?? ALL_LEVELS[0];
  const initialPage = PAGES.findIndex(page => page.some(group => group.act === start.act));
  const [page, setPage] = useState(initialPage);
  const [notice, setNotice] = useState<'unlocked' | 'reset'>();
  const picker = useRef<HTMLDivElement>(null);
  const requestedPage = useRef({ index: initialPage, top: 0 });

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(undefined), 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleUnlock = useCallback((target: number | 'all') => {
    onUnlock(target);
    if (target === 'all') setNotice('unlocked');
  }, [onUnlock]);

  function jumpTo(index: number, restoreAct?: LevelDefinition['act']) {
    const list = picker.current!;
    const group = list.children[index] as HTMLElement;
    const target = restoreAct && group.offsetHeight > list.clientHeight
      ? group.querySelector<HTMLElement>(`[data-act="${restoreAct}"]`)!
      : group;
    const top = target.offsetTop - Math.max(0, (list.clientHeight - target.offsetHeight) / 2);
    // Both final ranges can fit at the same scroll offset on a tall phone.
    requestedPage.current = { index, top: Math.max(0, Math.min(top, list.scrollHeight - list.clientHeight)) };
    setPage(index);
    list.scrollTo({ top, behavior: restoreAct ? 'instant' : 'auto' });
  }

  // The display order and persistent save IDs differ, particularly in the last act.
  useLayoutEffect(() => jumpTo(initialPage, start.act), [initialPage, start.act]);

  return (
    <div className="game-shell menu-shell">
      <div className="game-frame menu-frame">
        <MenuBackdrop />
        <div className="menu-content">
          <header className="menu-header">
            <CampaignTitle solved={solved(ALL_LEVELS)} unlocked={unlockedIds.size} onResetGame={() => {
              const persisted = onResetGame();
              jumpTo(0, 1);
              setNotice(persisted ? 'reset' : undefined);
              return persisted;
            }} />
            <nav className="level-ranges frosted-pill" aria-label="Puzzle ranges">
              {PAGES.map((groups, i) => {
                const inRange = ALL_LEVELS.filter(l => groups.some(group => group.act === l.act));
                const first = levelNumber(inRange[0].id);
                return (
                  <button
                    key={first}
                    aria-current={page === i ? 'page' : undefined}
                    onClick={() => jumpTo(i)}
                  >
                    {padded(first)}–{padded(first + inRange.length - 1)}
                  </button>
                );
              })}
              <span className="campaign-progress" title={`${solved(CAMPAIGN_LEVELS)} of ${CAMPAIGN_LEVELS.length} campaign puzzles solved`}>
                <Bell aria-hidden="true" /> {solved(CAMPAIGN_LEVELS)} / {CAMPAIGN_LEVELS.length}
              </span>
            </nav>
            <div className="menu-tools">
              {nextLevel && (
                <button className="next-puzzle frosted-pill" onClick={() => onSelectLevel(nextLevel.id)}>
                  <Play aria-hidden="true" fill="currentColor" />
                  <span>{padded(levelNumber(nextLevel.id))} · {nextLevel.title}</span>
                </button>
              )}
              <LevelCodeEntry onUnlock={handleUnlock} />
              <button onClick={onOpenSandbox} className="frosted-pill sandbox-open" aria-label="Sandbox Mode">
                <Wrench aria-hidden="true" />
                <span>Sandbox</span>
              </button>
              <AudioControls menu />
            </div>
          </header>
          {notice && <div className="menu-notice frosted-pill" role="status">
            {notice === 'unlocked' ? <><LockOpen aria-hidden="true" />All levels unlocked</>
              : <><RotateCcw aria-hidden="true" />Game state reset</>}
          </div>}

          <div
            className="campaign-scroll"
            ref={picker}
            onScroll={event => {
              const list = event.currentTarget;
              if (Math.abs(list.scrollTop - requestedPage.current.top) <= 1) {
                setPage(requestedPage.current.index);
                return;
              }
              if (list.scrollTop + list.clientHeight >= list.scrollHeight - 1) {
                setPage(PAGES.length - 1);
                return;
              }
              const middle = list.scrollTop + list.clientHeight / 2;
              const index = Array.from(list.children).findIndex(p => (p as HTMLElement).offsetTop > middle);
              setPage(index < 0 ? PAGES.length - 1 : Math.max(0, index - 1));
            }}
          >
            {PAGES.map(groups => (
              <div key={groups[0].act} className="level-groups">
                {groups.map(({ act, heading }) => {
                  const extra = act === 'bonus';
                  const actLevels = ALL_LEVELS.filter(l => l.act === act);
                  return (
                    <section key={act} className="level-group frosted-pill" data-act={act}>
                      <h2>
                        {extra ? heading : `Act ${padded(act)} · ${heading}`}
                        {extra && <span> · {solved(actLevels)} / {actLevels.length} solved</span>}
                      </h2>
                      <div className="level-tiles">
                        {actLevels.map(lvl => {
                          const done = completedIds.has(lvl.id);
                          const locked = !unlockedIds.has(lvl.id);
                          const isCurrent = lvl === nextLevel;
                          const number = levelNumber(lvl.id);
                          const num = padded(number);
                          const label = `${num} · ${lvl.title}`;
                          const status = locked ? ', locked' : done ? ', completed' : isCurrent ? `, code ${LEVEL_CODES[lvl.id]}` : '';
                          const record = records.get(lvl.id);
                          const parts = record && `${record.parts} ${record.parts === 1 ? 'part' : 'parts'}`;
                          const time = record && `${record.seconds.toFixed(1)}s`;
                          const score = record && `${parts} · ${time}`;
                          const icon = lvl.parts.find(p => p.type === lvl.icon) ?? lvl.inventory.find(p => p.type === lvl.icon);
                          return (
                            <button
                              key={lvl.slug}
                              disabled={locked}
                              onClick={() => onSelectLevel(lvl.id)}
                              aria-label={`${label}${status}${score ? `, best ${score}` : ''}`}
                              title={locked ? `${label} — Finish level ${padded(number - 1)} or enter a code.`
                                : `${label} — ${lvl.goalDescription}${score ? ` Best ${score}` : ''}`}
                              aria-current={isCurrent ? 'step' : undefined}
                            >
                              {locked && <LockKeyhole className="level-lock" aria-hidden="true" />}
                              {done && (
                                <span className="level-complete" title="Completed">
                                  <Bell aria-hidden="true" size="62%" fill="currentColor" />
                                </span>
                              )}
                              {isCurrent && <Play aria-hidden="true" className="level-next" fill="currentColor" />}
                              <span className="level-icon">
                                {lvl.picture ? (
                                  <img
                                    src={`${import.meta.env.BASE_URL}levels/${lvl.slug}.webp`}
                                    alt=""
                                    decoding="async"
                                    draggable={false}
                                  />
                                ) : (
                                  <PartThumbnail type={lvl.icon} ports={workshopPorts(lvl)(icon ?? { type: lvl.icon })}
                                    load={lvl.iconLoad} size={100} levelIcon />
                                )}
                              </span>
                              <span className="level-number">{num}<span> · {lvl.title}</span></span>
                              {isCurrent && <span className="level-code"><span>Code </span><b>{LEVEL_CODES[lvl.id]}</b></span>}
                              {score && <span className="level-best">{parts}<span> · </span>{time}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
