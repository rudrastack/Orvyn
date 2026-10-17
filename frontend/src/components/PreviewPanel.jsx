import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setViewportMode, triggerRefresh } from '../store/slices/previewSlice';
import { 
  Monitor, 
  Tablet, 
  Smartphone, 
  RefreshCw, 
  ExternalLink, 
  Copy, 
  Check, 
  Globe, 
  AlertTriangle 
} from 'lucide-react';

export default function PreviewPanel() {
  const dispatch = useDispatch();
  const previewUrl = useSelector((state) => state.workspace.previewUrl);
  const viewportMode = useSelector((state) => state.preview.viewportMode);
  const refreshKey = useSelector((state) => state.preview.refreshKey);
  const [copied, setCopied] = useState(false);
  const [iframeError, setIframeError] = useState(false);

  const handleCopyUrl = () => {
    if (previewUrl) {
      navigator.clipboard.writeText(previewUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenExternal = () => {
    if (previewUrl) {
      window.open(previewUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const getViewportWidth = () => {
    switch (viewportMode) {
      case 'mobile':
        return 'w-[375px]';
      case 'tablet':
        return 'w-[768px]';
      case 'desktop':
      default:
        return 'w-full';
    }
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-surface-base overflow-hidden select-none">
      {/* Preview Toolbar */}
      <div className="h-10 px-3 border-b border-subtle bg-surface-panel flex items-center justify-between gap-2 shrink-0">
        {/* Left: Viewport Controls */}
        <div className="flex items-center gap-1 bg-surface-elevated p-0.5 rounded-lg border border-subtle">
          <button
            onClick={() => dispatch(setViewportMode('desktop'))}
            className={`p-1 rounded-md text-xs transition-colors ${
              viewportMode === 'desktop'
                ? 'bg-surface-panel text-text-primary shadow-xs'
                : 'text-text-muted hover:text-text-secondary'
            }`}
            title="Desktop View"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => dispatch(setViewportMode('tablet'))}
            className={`p-1 rounded-md text-xs transition-colors ${
              viewportMode === 'tablet'
                ? 'bg-surface-panel text-text-primary shadow-xs'
                : 'text-text-muted hover:text-text-secondary'
            }`}
            title="Tablet View"
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => dispatch(setViewportMode('mobile'))}
            className={`p-1 rounded-md text-xs transition-colors ${
              viewportMode === 'mobile'
                ? 'bg-surface-panel text-text-primary shadow-xs'
                : 'text-text-muted hover:text-text-secondary'
            }`}
            title="Mobile View"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center: Address Bar */}
        <div className="flex-1 max-w-md mx-2 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-elevated border border-subtle text-xs text-text-secondary">
          <Globe className="w-3 h-3 text-text-muted shrink-0" />
          <span className="truncate select-all text-[11px] font-mono flex-1">
            {previewUrl || 'about:blank'}
          </span>
          {previewUrl && (
            <button
              onClick={handleCopyUrl}
              className="p-0.5 rounded hover:bg-surface-subtle text-text-muted hover:text-text-primary transition-colors"
              title="Copy URL"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            </button>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setIframeError(false);
              dispatch(triggerRefresh());
            }}
            disabled={!previewUrl}
            className="p-1.5 rounded-md hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors disabled:opacity-40"
            title="Reload Preview"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleOpenExternal}
            disabled={!previewUrl}
            className="p-1.5 rounded-md hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors disabled:opacity-40"
            title="Open in New Tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Preview Frame Container */}
      <div className="flex-1 bg-surface-base p-2 md:p-3 flex items-center justify-center overflow-auto">
        {!previewUrl ? (
          <div className="text-center p-8 max-w-sm flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-subtle flex items-center justify-center text-text-muted">
              <Globe className="w-6 h-6 stroke-1.5" />
            </div>
            <h3 className="text-sm font-semibold text-text-primary">
              Live Preview Waiting
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              When a sandbox is created, your application will load here live with automatic Vite HMR updates.
            </p>
          </div>
        ) : iframeError ? (
          <div className="text-center p-6 bg-surface-panel border border-subtle rounded-xl max-w-md flex flex-col items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-amber-500" />
            <h4 className="text-xs font-semibold text-text-primary">
              Unable to reach sandbox preview
            </h4>
            <p className="text-[11px] text-text-secondary leading-relaxed">
              The preview at <code className="text-xs font-mono bg-surface-elevated px-1 py-0.5 rounded">{previewUrl}</code> could not be displayed inside this frame. Check your network or open directly.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setIframeError(false);
                  dispatch(triggerRefresh());
                }}
                className="px-3 py-1.5 text-xs rounded-md bg-accent-primary text-white font-medium hover:opacity-90 transition-opacity"
              >
                Retry Load
              </button>
              <button
                onClick={handleOpenExternal}
                className="px-3 py-1.5 text-xs rounded-md bg-surface-elevated text-text-primary font-medium hover:bg-surface-subtle border border-subtle transition-colors"
              >
                Open External
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`h-full ${getViewportWidth()} bg-surface-panel rounded-lg border border-subtle shadow-sm overflow-hidden transition-all duration-200 flex flex-col`}
          >
            <iframe
              key={refreshKey}
              src={previewUrl}
              title="Orvyn Live Preview"
              onError={() => setIframeError(true)}
              className="w-full h-full border-none bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            />
          </div>
        )}
      </div>
    </div>
  );
}
