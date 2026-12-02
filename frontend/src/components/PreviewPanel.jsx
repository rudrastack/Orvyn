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
  AlertTriangle,
  Loader2 
} from 'lucide-react';

export default function PreviewPanel() {
  const dispatch = useDispatch();
  const previewUrl = useSelector((state) => state.workspace.previewUrl);
  const workspaceStatus = useSelector((state) => state.workspace.status);
  const viewportMode = useSelector((state) => state.preview.viewportMode);
  const refreshKey = useSelector((state) => state.preview.refreshKey);

  const [copied, setCopied] = useState(false);
  const [iframeError, setIframeError] = useState(false);
  const [loadedToken, setLoadedToken] = useState('');

  // Key tracking to declaratively determine loading state without setState in effects
  const currentToken = previewUrl ? `${previewUrl}-${refreshKey}` : '';
  const isIframeLoading = Boolean(previewUrl && loadedToken !== currentToken && !iframeError);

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
        return 'w-full md:w-[375px] max-w-full';
      case 'tablet':
        return 'w-full md:w-[768px] max-w-full';
      case 'desktop':
      default:
        return 'w-full';
    }
  };

  return (
    <div className="flex-1 min-w-0 min-h-0 h-full flex flex-col bg-surface-base overflow-hidden select-none">
      {/* Preview Toolbar */}
      <div className="h-11 md:h-10 px-2.5 md:px-3 border-b border-subtle bg-surface-panel flex items-center justify-between gap-1.5 sm:gap-2 shrink-0">
        {/* Left: Viewport Controls (Tablet/Desktop) */}
        <div className="hidden md:flex items-center gap-1 bg-surface-elevated p-0.5 rounded-lg border border-subtle shrink-0">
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
        <div className="flex-1 min-w-0 max-w-md flex items-center gap-1.5 px-2.5 py-1.5 md:py-1 rounded-md bg-surface-elevated border border-subtle text-xs text-text-secondary">
          <Globe className="w-3 h-3 text-text-muted shrink-0" />
          <span className="truncate select-all text-[11px] font-mono flex-1 min-w-0">
            {previewUrl || 'Waiting for sandbox...'}
          </span>
          {previewUrl && (
            <button
              type="button"
              onClick={handleCopyUrl}
              className="p-1 md:p-0.5 rounded hover:bg-surface-subtle text-text-muted hover:text-text-primary transition-colors cursor-pointer shrink-0"
              title="Copy URL"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            </button>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIframeError(false);
              dispatch(triggerRefresh());
            }}
            disabled={!previewUrl}
            className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 p-1.5 rounded-md hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors disabled:opacity-40 cursor-pointer flex items-center justify-center"
            title="Reload Preview"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isIframeLoading && previewUrl ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleOpenExternal}
            disabled={!previewUrl}
            className="min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 p-1.5 rounded-md hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors disabled:opacity-40 cursor-pointer flex items-center justify-center"
            title="Open in New Tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Preview Frame Container */}
      <div className="flex-1 min-h-0 min-w-0 bg-surface-base p-1.5 sm:p-2 md:p-3 flex items-center justify-center overflow-auto touch-scroll relative">
        {!previewUrl ? (
          <div className="text-center p-8 max-w-sm flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-subtle flex items-center justify-center text-text-muted">
              {workspaceStatus === 'starting' ? (
                <Loader2 className="w-6 h-6 animate-spin text-accent-primary" />
              ) : (
                <Globe className="w-6 h-6 stroke-1.5" />
              )}
            </div>
            <h3 className="text-sm font-semibold text-text-primary">
              {workspaceStatus === 'starting' ? 'Starting Sandbox Preview...' : 'Live Preview Waiting'}
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              {workspaceStatus === 'starting'
                ? 'Sandbox container is booting up. Live preview will automatically load when ready.'
                : 'When a sandbox is created, your application will load here live with automatic Vite HMR updates.'}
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
                className="px-3 py-1.5 text-xs rounded-md bg-accent text-white font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                Retry Load
              </button>
              <button
                onClick={handleOpenExternal}
                className="px-3 py-1.5 text-xs rounded-md bg-surface-elevated text-text-primary font-medium hover:bg-surface-subtle border border-subtle transition-colors cursor-pointer"
              >
                Open External
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`h-full ${getViewportWidth()} bg-surface-panel rounded-lg border border-subtle shadow-sm overflow-hidden transition-all duration-200 flex flex-col relative`}
          >
            {isIframeLoading && (
              <div className="absolute inset-0 bg-surface-base/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 z-10 text-xs text-text-muted">
                <Loader2 className="w-5 h-5 animate-spin text-accent" />
                <span>Loading preview...</span>
              </div>
            )}
            <iframe
              key={refreshKey}
              src={previewUrl}
              title="Orvyn Live Preview"
              onLoad={() => setLoadedToken(currentToken)}
              onError={() => {
                setLoadedToken(currentToken);
                setIframeError(true);
              }}
              className="w-full h-full border-none bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            />
          </div>
        )}
      </div>
    </div>
  );
}
