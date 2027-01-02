import { Crosshair, Link2, Route } from 'lucide-react';

export interface ViewOptionsProps {
  connectionHints: boolean;
  toggleConnectionHints: () => void;
  placementGuides: boolean;
  togglePlacementGuides: () => void;
  ballTrails: boolean;
  toggleBallTrails: () => void;
}

export function ViewOptions({ placementGuides, togglePlacementGuides, ballTrails, toggleBallTrails,
  connectionHints, toggleConnectionHints }: ViewOptionsProps) {
  return (
    <>
      <button className="view-option" aria-pressed={placementGuides} onClick={togglePlacementGuides}>
        <Crosshair size={19} aria-hidden="true" />Placement guides
      </button>
      <button className="view-option" aria-pressed={ballTrails} onClick={toggleBallTrails}>
        <Route size={19} aria-hidden="true" />Ball ghost trails
      </button>
      <button className="view-option" aria-pressed={connectionHints} onClick={toggleConnectionHints}>
        <Link2 size={19} aria-hidden="true" />Connection hints
      </button>
    </>
  );
}
