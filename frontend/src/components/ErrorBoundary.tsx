import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

// Catches render errors anywhere below so the app shows a message
// instead of a blank screen.
class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Uncaught render error:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      const saved = localStorage.getItem("language");

      const isThai = saved
        ? saved === "th"
        : navigator.language?.toLowerCase().startsWith("th");

      return (
        <div className="container">
          <div className="auth-card">
            <h1>{isThai ? "เกิดข้อผิดพลาด" : "Something went wrong"}</h1>
            <h2>
              {isThai
                ? "หน้านี้พบข้อผิดพลาดที่ไม่คาดคิด"
                : "The page hit an unexpected error."}
            </h2>

            <p className="error">{this.state.message}</p>

            <button onClick={() => window.location.reload()}>
              {isThai ? "โหลดหน้าใหม่" : "Reload Page"}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
