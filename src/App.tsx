import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ALL_LEVELS, nextInSet } from './levels/campaignLevels';
import { loadCampaignProgress, recordPuzzleResult } from './levels/campaignProgress';
import { CampaignMenu } from './components/CampaignMenu';
import { WorkshopErrorBoundary } from './components/WorkshopErrorBoundary';
import { soundEngine } from './audio/soundEngine';

const FactoryPrototype = lazy(() => import('./factory/ui/FactoryPrototype'));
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

type ScreenState =
  | { view: 'menu'; returnToId?: number }
  | { view: 'level'; levelId: number }
  | { view: 'factory' }
  | { view: 'sandbox' };

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenState>(() =>
    new URLSearchParams(window.location.search).get('factory') === '1' ? { view: 'factory' } : { view: 'menu' },
  );
  const [progress, setProgress] = useState(loadCampaignProgress);
  const progressRef = useRef(progress);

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

  const handleLevelComplete = useCallback((levelId: number, parts: number, seconds: number) => {
    const result = recordPuzzleResult(progressRef.current, levelId, { parts, seconds });
    progressRef.current = result.progress;
    setProgress(result.progress);
    return result.bests;
  }, []);

  if (screen.view === 'menu') {
    return (
      <CampaignMenu
        completedIds={progress.completed}
        records={progress.records}
        returnToId={screen.returnToId}
        onSelectLevel={(levelId) => {
          soundEngine.playUiClick(620);
          setScreen({ view: 'level', levelId });
        }}
        onOpenFactory={() => setScreen({ view: 'factory' })}
        onOpenSandbox={() => {
          soundEngine.playUiClick(660);
          setScreen({ view: 'sandbox' });
        }}
      />
    );
  }

  if (screen.view === 'factory') {
    const onBack = () => setScreen({ view: 'menu' });
    return (
      <WorkshopErrorBoundary onBack={onBack}>
        <Suspense fallback={<main className="game-shell">Opening Factory Lab…</main>}>
          <FactoryPrototype onBack={onBack} />
        </Suspense>
      </WorkshopErrorBoundary>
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

  const currentLevel = ALL_LEVELS.find(l => l.id === screen.levelId) ?? ALL_LEVELS[0];
  const nextLevel = nextInSet(currentLevel);

  return (
    <WorkshopScreen
      key={currentLevel.slug}
      level={currentLevel}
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
