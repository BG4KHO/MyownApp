import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryState {
  message: string;
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { message: "" };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message || "页面发生未知错误" };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Application error", error, info);
  }

  render() {
    if (this.state.message) {
      return (
        <main className="fatal-error">
          <h1>页面暂时无法显示</h1>
          <p>{this.state.message}</p>
          <button type="button" onClick={() => window.location.reload()}>
            重新加载
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
