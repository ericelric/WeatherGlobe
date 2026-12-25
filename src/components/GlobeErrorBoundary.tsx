import { Component, type ReactNode } from "react";

export class GlobeErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="absolute inset-0 grid place-content-center gap-4 p-8 text-center">
        <p>The globe couldn’t load. Your browser may not support 3D graphics, or the connection dropped.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="panel justify-self-center rounded-full px-5 py-2.5"
        >
          Reload page
        </button>
      </div>
    );
  }
}
