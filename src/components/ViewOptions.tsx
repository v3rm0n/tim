import { Crosshair, Route } from 'lucide-react';

export interface ViewOptionsProps {
  placementGuides: boolean;
  togglePlacementGuides: () => void;
  ballTrails: boolean;
  toggleBallTrails: () => void;
}

export function ViewOptions({ placementGuides, togglePlacementGuides, ballTrails, toggleBallTrails }: ViewOptionsProps) {
  return (
    <>
      <button className="view-option" aria-pressed={placementGuides} onClick={togglePlacementGuides}>
        <Crosshair size={19} aria-hidden="true" />Placement guides
      </button>
      <button className="view-option" aria-pressed={ballTrails} onClick={toggleBallTrails}>
        <Route size={19} aria-hidden="true" />Ball ghost trails
      </button>
    </>
  );
}
