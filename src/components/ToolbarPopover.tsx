import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ToolbarPopoverProps {
  label: string;
  icon: ReactNode;
  children: ReactNode;
  menu?: boolean;
  onOpen?: () => void;
}

export function ToolbarPopover({ label, icon, children, menu, onOpen }: ToolbarPopoverProps) {
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);

  return (
    <>
      <button
        title={label}
        aria-label={label}
        className={menu ? 'toolbar-trigger frosted-pill' : 'toolbar-trigger'}
        popoverTarget={panelId}
        onKeyDown={event => event.stopPropagation()}
        onClick={event => {
          onOpen?.();
          const rect = event.currentTarget.getBoundingClientRect();
          const style = panel.current!.style;
          const beside = !menu && getComputedStyle(event.currentTarget.parentElement!).flexDirection === 'column';
          const left = menu ? rect.right - 246 : beside ? rect.right + 8 : rect.left;
          style.setProperty('--anchor-x', `${left}px`);
          style.setProperty('--anchor-y', `${beside ? rect.top - 48 : rect.bottom + 8}px`);
        }}
      >
        {icon}
      </button>
      {createPortal(
        <div
          id={panelId}
          ref={panel}
          popover="auto"
          className="toolbar-popover frosted-pill"
          role="group"
          aria-label={label}
          onKeyDown={event => event.stopPropagation()}
        >
          {children}
        </div>,
        document.body,
      )}
    </>
  );
}
