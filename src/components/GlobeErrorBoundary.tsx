import { Component, type ReactNode } from "react";
import { useLanguage } from "./LanguageProvider";

export class GlobeErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <GlobeError />;
  }
}

function GlobeError() {
  const { texts } = useLanguage();
  return (
    <div role="alert" className="absolute inset-0 grid place-content-center gap-4 p-8 text-center">
      <p>{texts.globeFailed}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="panel justify-self-center rounded-full px-5 py-2.5"
      >
        {texts.reloadPage}
      </button>
    </div>
  );
}
