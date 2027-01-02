import { useState, type ComponentProps } from 'react';
import { ArrowLeft, Check, Ellipsis, FlipHorizontal2, Info, Lightbulb, Link2Off, Lock, RotateCcw,
  RotateCw, Ruler, Trash2, Unlock, type LucideIcon } from 'lucide-react';
import { PART_CATALOG, partDescription } from '../engine/partCatalog';
import { PartLength } from './PartLength';
import { PhoneDialog } from './PhoneDialog';
import type { SelectedPartActions } from './SelectedPartActions';
import { linkTools } from './linkTools';

export type EditorActions = ComponentProps<typeof SelectedPartActions>;

interface Tool {
  label: string;
  title: string;
  icon: LucideIcon;
  run: () => void;
  danger?: boolean;
  linkType?: keyof typeof linkTools;
}

interface EditorProps {
  actions: EditorActions;
  height: number;
  detail?: string;
  onDone: () => void;
}

export function PhoneEditor({ actions, height, detail, onDone }: EditorProps) {
  const { part, options, singleLink, length, onToggleCandle, isSandbox } = actions;
  const [panel, setPanel] = useState<'more' | 'length' | 'info'>();
  const spec = PART_CATALOG[part.type];

  if (length && panel === 'length') return (
    <div className="phone-size">
      <button className="phone-key" onClick={() => setPanel(undefined)}><ArrowLeft />Back</button>
      <PartLength part={part} parts={length.parts} onBeginDrag={length.begin} onChange={length.change} />
    </div>
  );

  const tools: Tool[] = [];
  if (!part.locked && spec.rotatable) tools.push(
    { icon: RotateCcw, label: '−15°', title: 'Rotate Left (Q)', run: () => actions.onRotate(-15) },
    { icon: RotateCw, label: '+15°', title: 'Rotate Right (E)', run: () => actions.onRotate(15) },
  );
  if (length) tools.push({ icon: Ruler, label: 'Length', title: 'Adjust length', run: () => setPanel('length') });
  for (const option of options) {
    const end = option.fromSide === -1 ? 'Left' : 'Right';
    const { name, icon } = linkTools[option.type];
    tools.push({
      icon, linkType: option.type, label: option.fromSide ? end + ' rope' : name,
      title: option.fromSide ? 'Tie the ' + end.toLowerCase() + ' end' : 'Connect ' + name,
      run: () => actions.onLink(option),
    });
  }
  if (!part.locked && spec.flippable) tools.push({
    icon: FlipHorizontal2, label: 'Flip', title: 'Flip Direction (F)', run: actions.onFlip,
  });
  if (singleLink) tools.push({
    icon: Link2Off, label: 'Unlink', title: 'Disconnect ' + linkTools[singleLink.type].name, run: () => actions.onDisconnect(singleLink),
  });
  if (onToggleCandle) {
    const label = part.props?.initiallyPowered === false ? 'Start lit' : 'Start unlit';
    tools.push({ icon: Lightbulb, label, title: label, run: onToggleCandle });
  }
  if (isSandbox) tools.push({
    icon: part.locked ? Unlock : Lock, label: part.locked ? 'Unlock' : 'Lock',
    title: part.locked ? 'Unlock piece' : 'Lock piece', run: actions.onLock,
  });
  if (isSandbox || detail || part.locked) tools.push({
    icon: Info, label: 'Info', title: 'About ' + spec.name, run: () => setPanel('info'),
  });
  if (!part.locked) tools.push({
    icon: Trash2, label: 'Remove', title: 'Remove part (Delete)', run: actions.onDelete, danger: true,
  });

  // Give overflow tools their own sheet so short screens never shrink touch targets.
  const capacity = Math.max(2, Math.floor((height - 60) / 44));
  const split = tools.length > capacity ? capacity - 1 : tools.length;
  const button = ({ title, label, icon: Icon, run, danger, linkType }: Tool) => (
    <button className={danger ? 'phone-danger' : ''} key={title} title={title} aria-label={title}
      data-link-type={linkType}
      onClick={() => { setPanel(undefined); run(); }}><Icon />{label}</button>
  );

  return (
    <>
      <button className="phone-key phone-primary" onClick={onDone}><Check />Done</button>
      <div className="phone-cluster phone-tools">
        {tools.slice(0, split).map(button)}
        {split < tools.length && <button onClick={() => setPanel('more')}><Ellipsis />More</button>}
      </div>
      {panel && <PhoneDialog title={spec.name} onClose={() => setPanel(undefined)}>
        {panel === 'info' ? <>
          <p>{partDescription(spec, actions.ports.wire)}</p>
          {detail && <p>{detail}</p>}
        </> : <div className="phone-options">{tools.slice(split).map(button)}</div>}
      </PhoneDialog>}
    </>
  );
}
