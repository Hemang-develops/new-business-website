import React from "react";
import logger from "@/utils/logger";

class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    logger.error(error, {
      componentStack: errorInfo.componentStack,
      info: "Caught by GlobalErrorBoundary",
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--site-background)] text-[var(--site-text-muted)] flex flex-col items-center justify-center p-6 selection:bg-[var(--site-brand-primary)]/30 relative overflow-hidden">
          {/* Visual Accents */}
          <div className="pointer-events-none absolute inset-0 bg-[var(--site-surface)]" />
          
          <div className="relative z-10 max-w-md w-full text-center space-y-6">
            <div className="h-16 w-16 mx-auto rounded-2xl bg-[var(--site-brand-primary)]/10 flex items-center justify-center border border-[var(--site-brand-primary)]/20 text-[var(--site-brand-primary-text)]">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>
            
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--site-text)]">Something went wrong</h1>
              <p className="text-sm text-[var(--site-text-muted)] leading-relaxed">
                An unexpected error occurred. The details have been automatically logged, and we are investigating the issue.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => window.location.reload()}
                className="rounded-full bg-[var(--site-brand-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)] shadow-lg cursor-pointer"
              >
                Reload Page
              </button>
              <button
                onClick={() => window.location.href = "/"}
                className="rounded-full border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-6 py-2.5 text-sm font-medium text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)]/10 cursor-pointer"
              >
                Go to Home
              </button>
            </div>

            {import.meta.env.DEV && this.state.error && (
              <div className="mt-8 text-left p-4 rounded-2xl bg-[var(--site-background)]/40 border border-[var(--site-border)] font-mono text-xs text-[var(--site-brand-accent-text)] overflow-auto max-h-40">
                <p className="font-bold mb-1">{this.state.error.toString()}</p>
                <p className="text-[var(--site-text-muted)] whitespace-pre-wrap">Check console for component stack trace.</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default GlobalErrorBoundary;
