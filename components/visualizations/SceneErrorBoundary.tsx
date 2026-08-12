"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  failed: boolean;
}

export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };
  static getDerivedStateFromError(): State {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    if (process.env.NODE_ENV === "development") {
      console.error("Visualization failure", error, info);
    }
  }
  render() {
    if (this.state.failed) {
      return (
        this.props.fallback ?? (
          <div className="webgl-fallback" role="alert">
            <strong>The visual scene could not render.</strong>
            <p>
              The algebra, numerical output, and text description are still
              available.
            </p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => this.setState({ failed: false })}
            >
              Try the scene again
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
