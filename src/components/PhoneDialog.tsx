import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface PhoneDialogProps {
  title: string;
  caption?: string;
  accessory?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

export function PhoneDialog({ title, caption, accessory, onClose, children }: PhoneDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className="phone-dialog" aria-label={title} onCancel={onClose}
      onKeyDown={event => event.stopPropagation()}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section>
        <header>
          <div>
            {caption && <small>{caption}</small>}
            <h2>{title}</h2>
          </div>
          {accessory}
          <button aria-label="Close" onClick={onClose}><X /></button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
