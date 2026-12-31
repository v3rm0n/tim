import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ALL_LEVELS, nextInSet } from './levels/campaignLevels';
import { CampaignMenu } from './components/CampaignMenu';
import { WorkshopErrorBoundary } from './components/WorkshopErrorBoundary';
import { soundEngine } from './audio/soundEngine';

const STORAGE_KEY = 'tim_completed_levels_v1';

const loadWorkshop = () => import('./components/WorkshopBoard');
const WorkshopBoard = lazy(async () => ({ default: (await loadWorkshop()).WorkshopBoard }));

function WorkshopScreen(props: React.ComponentProps<typeof WorkshopBoard>) {
  return (
    <WorkshopErrorBoundary onBack={props.onBack}>
      <Suspense fallback={
        <main className="game-shell">
          <div className="workshop-unavailable frosted-pill" role="status">Opening workshop…</div>
        </main>
      }>
        <WorkshopBoard {...props} />
      </Suspense>
    </WorkshopErrorBoundary>
  );
}

function loadCompleted(): Set<number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) return new Set(arr.filter((x) => typeof x === 'number'));
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function saveCompleted(ids: Set<number>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

type ScreenState =
  | { view: 'menu'; returnToId?: number }
  | { view: 'level'; levelId: number }
  | { view: 'sandbox' };

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenState>({ view: 'menu' });
  const [completedIds, setCompletedIds] = useState<Set<number>>(() => loadCompleted());

  useEffect(() => {
    if (screen.view !== 'menu') return;
    const warmWorkshop = () => { void loadWorkshop().catch(() => undefined); };
    if (typeof window.requestIdleCallback === 'function') {
      const request = window.requestIdleCallback(warmWorkshop);
      return () => window.cancelIdleCallback(request);
    }
    const timer = window.setTimeout(warmWorkshop, 250);
    return () => window.clearTimeout(timer);
  }, [screen.view]);

  const handleLevelComplete = useCallback((levelId: number) => {
    setCompletedIds((prev) => {
      if (prev.has(levelId)) return prev;
      const next = new Set(prev);
      next.add(levelId);
      saveCompleted(next);
      return next;
    });
  }, []);

  if (screen.view === 'menu') {
    return (
      <CampaignMenu
        levels={ALL_LEVELS}
        completedIds={completedIds}
        returnToId={screen.returnToId}
        onSelectLevel={(levelId) => {
          soundEngine.playUiClick(620);
          setScreen({ view: 'level', levelId });
        }}
        onOpenSandbox={() => {
          soundEngine.playUiClick(660);
          setScreen({ view: 'sandbox' });
        }}
      />
    );
  }

  if (screen.view === 'sandbox') {
    return (
      <WorkshopScreen
        isSandbox={true}
        onBack={() => {
          soundEngine.playUiClick(460);
          setScreen({ view: 'menu' });
        }}
      />
    );
  }

  const currentIdx = ALL_LEVELS.findIndex((l) => l.id === screen.levelId);
  const currentLevel = ALL_LEVELS[Math.max(0, currentIdx)];
  const nextLevel = nextInSet(currentLevel);

  return (
    <WorkshopScreen
      key={currentLevel.id}
      level={currentLevel}
      levelNumber={currentIdx + 1}
      isSandbox={false}
      hasNextLevel={Boolean(nextLevel)}
      onBack={() => {
        soundEngine.playUiClick(460);
        setScreen({ view: 'menu', returnToId: currentLevel.id });
      }}
      onLevelComplete={handleLevelComplete}
      onNextLevel={() => {
        if (nextLevel) {
          soundEngine.playUiClick(680);
          setScreen({ view: 'level', levelId: nextLevel.id });
        } else {
          setScreen({ view: 'menu', returnToId: currentLevel.id });
        }
      }}
    />
  );
};

export default App;
