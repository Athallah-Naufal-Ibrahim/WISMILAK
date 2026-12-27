import { Component, ErrorInfo, ReactNode } from 'react';
import { getQuotaUpgradeLink, isQuotaExceededError } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isQuota: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
    isQuota: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    const quota = isQuotaExceededError(error);
    return {
      hasError: true,
      message: error.message,
      isQuota: quota,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled app error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0a0908] px-4 text-[#f5f0e6]">
          <div className="max-w-lg rounded-lg border border-[rgba(232,190,90,0.4)] bg-[#13110e] p-6 text-center">
            <h1
              className="text-xl font-bold text-[#e8be5a]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {this.state.isQuota ? 'Database Quota Reached' : 'Something went wrong'}
            </h1>
            <p className="mt-2 text-sm text-[#a89f92]">
              {this.state.isQuota
                ? 'The free daily database limit was reached. It resets automatically at midnight Pacific.'
                : 'A database or application error occurred. Reload the page to try again.'}
            </p>
            {this.state.isQuota && (
              <a
                href={getQuotaUpgradeLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block text-sm font-medium text-[#e8be5a] underline hover:text-[#f7d982]"
              >
                Open Firebase database usage
              </a>
            )}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="gold-cta-button cursor-pointer rounded-md px-5 py-2 text-sm font-bold"
              >
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
