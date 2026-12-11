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
          className="min-h-dvh w-full bg-[#FFF5F5] flex items-center justify-center p-6 text-[#4A4A4A]"
        >
          <div className="max-w-md w-full clay-card p-6 sm:p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl clay-peach text-[#7E414E] mx-auto flex items-center justify-center">
              <span className="material-symbols-outlined text-[34px]">error_outline</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#4A4A4A]">
              Something didn&apos;t load properly
            </h1>
            <p className="text-sm text-[#665E60] leading-relaxed">
              Your family safety protections are still active. You can safely return to the Home
              screen to continue.
            </p>
            <div className="p-3 rounded-2xl clay-subtle text-xs text-[#665E60]">
              Tip: If this keeps happening, try refreshing your browser tab.
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleRecover}
                className="flex-1 min-h-[50px] px-4 py-2.5 rounded-2xl clay-charcoal text-sm font-semibold transition-all cursor-pointer"
              >
                Return to Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 min-h-[50px] px-4 py-2.5 rounded-2xl clay-peach text-[#4A4A4A] text-sm font-semibold transition-all cursor-pointer"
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
