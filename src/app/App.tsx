import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "./routes";
import { ErrorBoundary } from "../shared/components/ErrorBoundary";
import { ToastProvider } from "../shared/components/ToastProvider";
import "./app.css";
import "./macos.css";
import "./interface-styles.css";

export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  );
}
