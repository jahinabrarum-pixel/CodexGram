import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Something went wrong while loading Codexgram.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Please reload the page to try again.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error?.includes('Quota exceeded')) {
          friendly = 'Daily database quota has been reached. Quota resets at midnight Pacific time.';
        } else if (parsed.error?.includes('Missing or insufficient permissions')) {
          friendly = 'Your account does not have permission for this action. Please sign in again.';
        } else if (parsed.error) {
          friendly = parsed.error;
        }
      } catch {
        friendly = this.state.message;
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FCFDFE] px-6 py-12">
          <div className="w-full max-w-[440px] rounded-3xl border border-[#EDF0F6] bg-white p-7 text-center shadow-[0_12px_36px_rgba(13,21,41,0.06)]">
            <h1 className="text-[20px] font-bold text-[#0D1529]">Unable to complete request</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[#65718B]">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 h-11 w-full rounded-full bg-[#087EFF] text-[14px] font-semibold text-white hover:bg-[#006CE0]"
            >
              Reload Codexgram
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
