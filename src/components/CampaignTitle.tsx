import { useRef, useState } from 'react';
import { Bell, ChevronRight, LockOpen, RotateCcw, X } from 'lucide-react';
import workshopMark from '../../assets/icon.svg';

interface CampaignTitleProps {
  solved: number;
  unlocked: number;
  onResetGame: () => boolean;
}

export function CampaignTitle({ solved, unlocked, onResetGame }: CampaignTitleProps) {
  const taps = useRef({ count: 0, last: 0 });
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<'menu' | 'confirm' | 'warning'>('menu');

  function tapTitle() {
    // Touch browsers don't always increment click.detail for repeated taps.
    const now = performance.now();
    const sequence = taps.current;
    sequence.count = now - sequence.last <= 500 ? sequence.count + 1 : 1;
    sequence.last = now;
    if (sequence.count === 3) {
      sequence.count = 0;
      dialog.current!.showModal();
    }
  }

  return (
    <>
      <div className="workshop-title">
        <img src={workshopMark} alt="" />
        <div>
          <h1>
            <button type="button" aria-haspopup="dialog" aria-description="Activate three times to open the debug menu."
              onClick={tapTitle} onBlur={() => { taps.current.count = 0; }}>
              The Indirect Method
            </button>
          </h1>
          <p>Workshop Puzzles</p>
        </div>
      </div>
      <dialog ref={dialog} className="menu-dialog debug-dialog frosted-pill" aria-labelledby="debug-title"
        onClose={() => setStep('menu')}
        onClick={event => { if (event.target === event.currentTarget) dialog.current!.close(); }}>
        <section>
          <button type="button" className="dialog-close" aria-label="Close" onClick={() => dialog.current!.close()}><X /></button>
          {step === 'menu' && <>
            <h2 id="debug-title">Debug menu</h2>
            <p className="debug-counts">
              <Bell aria-hidden="true" /> {solved} solved
              <LockOpen aria-hidden="true" /> {unlocked} unlocked
            </p>
            <button type="button" className="debug-reset" onClick={() => setStep('confirm')}>
              <RotateCcw aria-hidden="true" /> Reset game state <ChevronRight aria-hidden="true" />
            </button>
          </>}
          {step === 'confirm' && <>
            <h2 id="debug-title">Reset game state?</h2>
            <p>This permanently erases wins, best scores, code unlocks and all saved builds in this browser, including Sandbox. Sound and workshop settings stay the same.</p>
            <div className="debug-actions">
              <button type="button" autoFocus onClick={() => setStep('menu')}>Cancel</button>
              <button type="button" className="debug-confirm" onClick={() => {
                if (onResetGame()) dialog.current!.close();
                else setStep('warning');
              }}>Reset game</button>
            </div>
          </>}
          {step === 'warning' && <>
            <h2 id="debug-title">Reset incomplete</h2>
            <p role="alert">Progress reset for this tab only. The browser couldn’t clear saved data, so builds and progress may return.</p>
          </>}
        </section>
      </dialog>
    </>
  );
}
