import React from 'react';
import { RefreshCw, Home } from 'lucide-react';
import { isChunkLoadError, triggerSingleReload } from '../utils/lazyWithRetry';

export class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, isChunk: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    const isChunk = isChunkLoadError(error);
    return {
      hasError: true,
      isChunk,
      message: error?.message || 'Unexpected error loading this view.',
    };
  }

  componentDidCatch(error) {
    if (isChunkLoadError(error)) {
      triggerSingleReload();
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[65vh] flex items-center justify-center px-6 bg-[#F9F8F6] text-[#111111]">
        <div className="max-w-md w-full bg-white border border-[#E5E5E0] p-8 text-center space-y-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6B6B6B]">
            {this.state.isChunk ? 'Updated Version Available' : 'Navigation Error'}
          </p>
          <h1 className="text-xl font-semibold">
            {this.state.isChunk
              ? 'Loading the latest version…'
              : 'Something interrupted this page'}
          </h1>
          <p className="text-xs text-[#6B6B6B] leading-relaxed">
            {this.state.isChunk
              ? 'A newer version of KOVA Studio was deployed while this tab was open. Reload once to continue.'
              : this.state.message}
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reload Page
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#E5E5E0] font-mono text-[11px] uppercase tracking-[0.12em] hover:border-[#111111]"
            >
              <Home className="w-3.5 h-3.5" /> Home
            </a>
          </div>
        </div>
      </div>
    );
  }
}

export default RouteErrorBoundary;
