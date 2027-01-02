import { useEffect, useRef, useState } from 'react';
import { KeyRound, LockOpen, X } from 'lucide-react';
import { decodeLevelCode, UNLOCK_ALL_CODE } from '../levels/levelCodes';

export function LevelCodeEntry({ onUnlock }: { onUnlock: (target: number | 'all') => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [invalid, setInvalid] = useState(false);
  const [showNotice, setShowNotice] = useState(false);

  useEffect(() => {
    // The cheat also works when typed directly on the level picker.
    let keys = '';
    function onKey(event: KeyboardEvent) {
      if (event.repeat || event.key === 'Shift') return;
      if (dialog.current?.open || event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
          event.key.length !== 1 || event.target instanceof HTMLInputElement) {
        keys = '';
        return;
      }
      keys = (keys + event.key.toUpperCase()).slice(-UNLOCK_ALL_CODE.length);
      if (keys === UNLOCK_ALL_CODE) {
        onUnlock('all');
        setShowNotice(true);
      }
    }
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onUnlock]);

  useEffect(() => {
    if (!showNotice) return;
    const timer = window.setTimeout(() => setShowNotice(false), 2500);
    return () => window.clearTimeout(timer);
  }, [showNotice]);

  return (
    <>
      <button className="code-open frosted-pill" title="Enter level code" aria-label="Enter level code"
        aria-haspopup="dialog" onClick={() => {
          setInvalid(false);
          input.current!.value = '';
          dialog.current!.showModal();
        }}>
        <KeyRound aria-hidden="true" /><span>Code</span>
      </button>
      <dialog ref={dialog} className="level-code-dialog frosted-pill" aria-labelledby="code-label"
        onClick={event => { if (event.target === event.currentTarget) dialog.current!.close(); }}>
        <form onSubmit={event => {
          event.preventDefault();
          const target = decodeLevelCode(input.current!.value);
          if (target === undefined) {
            setInvalid(true);
            input.current!.select();
            return;
          }
          dialog.current!.close();
          onUnlock(target);
          if (target === 'all') setShowNotice(true);
        }}>
          <label id="code-label" htmlFor="level-code">Level code</label>
          <p>Finish the previous level or enter a five-letter code to jump to a puzzle.</p>
          <div>
            <input id="level-code" ref={input} type="text" autoComplete="off" autoCapitalize="characters"
              autoCorrect="off" spellCheck={false} enterKeyHint="go" required
              aria-invalid={invalid} aria-describedby={invalid ? 'code-error' : undefined}
              onChange={() => setInvalid(false)} />
            <button type="submit">Unlock</button>
          </div>
          {invalid && <p role="alert" id="code-error">Unknown code. Try again.</p>}
          <button type="button" aria-label="Close" onClick={() => dialog.current!.close()}><X /></button>
        </form>
      </dialog>
      {showNotice && <div className="code-notice frosted-pill" role="status">
        <LockOpen aria-hidden="true" />All levels unlocked
      </div>}
    </>
  );
}
