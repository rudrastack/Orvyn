import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.handleReset);
      }

      return (
        <div className="flex-1 w-full h-full min-h-[160px] p-6 flex flex-col items-center justify-center text-center bg-surface-panel/80 border border-subtle rounded-xl select-none">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 mb-3">
            <AlertTriangle className="w-5 h-5 stroke-1.5" />
          </div>
          <h3 className="text-sm font-semibold text-text-primary mb-1">
            {this.props.panelTitle || 'Component'} Encountered an Error
          </h3>
          <p className="text-xs text-text-secondary max-w-sm mb-4 leading-relaxed break-words">
            {this.state.error?.message || 'An unexpected runtime error occurred.'}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-elevated hover:bg-surface-subtle text-text-primary border border-subtle transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reload Panel</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
