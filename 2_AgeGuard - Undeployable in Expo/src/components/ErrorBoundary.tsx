import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected screen error occurred.',
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-dvh w-full bg-surface flex items-center justify-center p-6 text-on-surface"
        >
          <div className="max-w-md w-full bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-lg border border-surface-container text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-error-container text-error mx-auto flex items-center justify-center">
              <span className="material-symbols-outlined text-[34px]">error_outline</span>
            </div>
            <h1 className="font-display text-xl font-bold text-on-surface">
              Something didn&apos;t load properly
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Your family safety protections are still active. You can safely return to the Home
              screen to continue.
            </p>
            <div className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface-variant">
              Tip: If this keeps happening, try refreshing your browser tab.
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleRecover}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-primary-container text-on-primary text-sm font-semibold hover:bg-inverse-surface transition-colors cursor-pointer"
              >
                Return to Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-surface-container text-on-surface text-sm font-semibold hover:bg-surface-container-high transition-colors cursor-pointer"
              >
                Refresh Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
