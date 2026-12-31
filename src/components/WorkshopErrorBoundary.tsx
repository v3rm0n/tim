import { Component, type ReactNode } from 'react';

export class WorkshopErrorBoundary extends Component<{
  children: ReactNode;
  onBack: () => void;
}, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="game-shell">
        <div className="workshop-unavailable frosted-pill">
          <p role="alert">The workshop could not open.</p>
          <button onClick={this.props.onBack}>Back to Levels</button>
        </div>
      </main>
    );
  }
}
