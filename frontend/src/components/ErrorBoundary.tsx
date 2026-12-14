import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background text-foreground px-4">
          <h1 className="text-2xl font-bold mb-4">Something went wrong.</h1>
          <p className="text-destructive">{this.state.error?.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground font-semibold"
          >
            Retry / Reload
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
