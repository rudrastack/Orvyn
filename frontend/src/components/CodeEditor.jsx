import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  closeTab, 
  setActiveTab, 
  updateFileBuffer, 
  discardFileChanges, 
  saveFileContent,
  openFileModal 
} from '../store/slices/filesSlice';
import { setMobileExplorerOpen } from '../store/slices/uiSlice';
import { useToast } from './Toast';
import { 
  FileCode, 
  FileText, 
  FileJson, 
  Image as ImageIcon, 
  File, 
  X, 
  Save, 
  RotateCcw, 
  Copy, 
  Check, 
  Loader2, 
  Code2, 
  FolderOpen,
  Maximize2
} from 'lucide-react';

function getFileIcon(path) {
  if (!path) return <File className="w-3.5 h-3.5 text-text-muted shrink-0" />;
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jsx':
    case 'js':
    case 'tsx':
    case 'ts':
      return <FileCode className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    case 'css':
    case 'scss':
      return <FileCode className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    case 'json':
      return <FileJson className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    case 'html':
      return <FileText className="w-3.5 h-3.5 text-orange-400 shrink-0" />;
    case 'svg':
    case 'png':
    case 'jpg':
      return <ImageIcon className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
    default:
      return <FileText className="w-3.5 h-3.5 text-text-muted shrink-0" />;
  }
}

function getFileName(path) {
  if (!path) return '';
  return path.split('/').pop() || path;
}

export default function CodeEditor() {
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const agentUrl = useSelector((state) => state.workspace.agentUrl);
  const openTabs = useSelector((state) => state.files.openTabs);
  const activeTab = useSelector((state) => state.files.activeTab);
  const fileBuffers = useSelector((state) => state.files.fileBuffers);
  const dirtyTabs = useSelector((state) => state.files.dirtyTabs);
  const selectedFileContent = useSelector((state) => state.files.selectedFileContent);
  const isLoadingContent = useSelector((state) => state.files.isLoadingContent);
  const isUpdating = useSelector((state) => state.files.isUpdating);

  const [copied, setCopied] = useState(false);
  const textareaRef = useRef(null);
  const lineNumbersRef = useRef(null);

  // Content for active file: buffered edits if modified, or saved content
  const currentContent = activeTab
    ? (fileBuffers[activeTab] !== undefined ? fileBuffers[activeTab] : (selectedFileContent || ''))
    : '';

  const isCurrentFileDirty = activeTab ? !!dirtyTabs[activeTab] : false;

  const lines = currentContent.split('\n');
  const lineCount = Math.max(lines.length, 1);

  const handleSave = useCallback(async () => {
    if (!activeTab || !agentUrl) return;

    try {
      await dispatch(
        saveFileContent({
          agentUrl,
          filePath: activeTab,
          content: currentContent
        })
      ).unwrap();
      showToast(`Saved ${getFileName(activeTab)}`, 'success', 2000);
    } catch (err) {
      showToast(err || 'Failed to save file', 'error');
    }
  }, [activeTab, agentUrl, currentContent, dispatch, showToast]);

  // Keyboard shortcut: Ctrl+S or Cmd+S to save
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (activeTab && isCurrentFileDirty && !isUpdating) {
          handleSave();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, isCurrentFileDirty, isUpdating, handleSave]);

  // Return focus to editor when mobile explorer drawer closes
  useEffect(() => {
    const handleFocusEditor = () => {
      if (textareaRef.current) {
        textareaRef.current.focus({ preventScroll: true });
      }
    };
    window.addEventListener('orvyn:focus-editor', handleFocusEditor);
    return () => window.removeEventListener('orvyn:focus-editor', handleFocusEditor);
  }, []);

  // Sync line numbers scroll with textarea scroll
  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleTextChange = (e) => {
    if (!activeTab) return;
    dispatch(updateFileBuffer({ filePath: activeTab, content: e.target.value }));
  };

  // Handle Tab key to insert 2 spaces instead of shifting focus
  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const value = e.target.value;

      const newValue = value.substring(0, start) + '  ' + value.substring(end);
      dispatch(updateFileBuffer({ filePath: activeTab, content: newValue }));

      // Restore selection after state update
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
        }
      }, 0);
    }
  };

  const handleDiscard = () => {
    if (!activeTab) return;
    dispatch(discardFileChanges(activeTab));
    showToast(`Discarded unsaved changes in ${getFileName(activeTab)}`, 'info', 2000);
  };

  const handleCopy = () => {
    if (!currentContent) return;
    navigator.clipboard.writeText(currentContent);
    setCopied(true);
    showToast('Code copied to clipboard', 'info', 2000);
    setTimeout(() => setCopied(false), 2000);
  };

  // Empty state when no tabs are open
  if (!activeTab || openTabs.length === 0) {
    return (
      <div className="flex-1 min-w-0 min-h-0 h-full flex flex-col items-center justify-center bg-surface-base text-text-muted p-6 select-none overflow-y-auto touch-scroll">
        <div className="w-16 h-16 rounded-2xl bg-surface-panel border border-subtle flex items-center justify-center mb-4 text-text-secondary">
          <Code2 className="w-8 h-8 stroke-1 text-accent-primary" />
        </div>
        <h3 className="text-base font-bold text-text-primary mb-1">
          No File Open
        </h3>
        <p className="text-xs text-text-muted text-center max-w-sm mb-5 leading-relaxed">
          Select a file from the explorer to start editing. Changes can be saved directly with <kbd className="px-1.5 py-0.5 rounded bg-surface-elevated border border-subtle font-mono text-[10px] text-text-secondary">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-surface-elevated border border-subtle font-mono text-[10px] text-text-secondary">S</kbd>.
        </p>

        <button
          type="button"
          onClick={() => dispatch(setMobileExplorerOpen(true))}
          className="md:hidden mb-5 px-4 py-2 rounded-lg bg-accent text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <FolderOpen className="w-4 h-4" />
          <span>Open File Explorer</span>
        </button>

        <div className="grid grid-cols-2 gap-3 text-xs max-w-xs w-full">
          <div className="p-2.5 rounded-lg bg-surface-panel border border-subtle text-left">
            <span className="font-semibold text-text-secondary block mb-0.5 font-mono text-[11px]">Ctrl + S</span>
            <span className="text-[11px] text-text-muted">Save file</span>
          </div>
          <div className="p-2.5 rounded-lg bg-surface-panel border border-subtle text-left">
            <span className="font-semibold text-text-secondary block mb-0.5 font-mono text-[11px]">Tab</span>
            <span className="text-[11px] text-text-muted">Indent 2 spaces</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-w-0 min-h-0 h-full flex flex-col bg-surface-base overflow-hidden select-none">
      {/* File Tabs Bar */}
      <div className="h-11 md:h-10 px-2 bg-surface-panel border-b border-subtle flex items-center gap-1 overflow-x-auto touch-scroll shrink-0 scrollbar-none">
        {openTabs.map((tabPath) => {
          const isActive = tabPath === activeTab;
          const isDirty = !!dirtyTabs[tabPath];
          const fileName = getFileName(tabPath);

          return (
            <div
              key={tabPath}
              onClick={() => dispatch(setActiveTab(tabPath))}
              className={`group flex items-center gap-2 px-3 py-2 md:py-1.5 rounded-t-lg border-t-2 text-xs font-medium transition-all cursor-pointer shrink-0 max-w-[180px] sm:max-w-[200px] ${
                isActive
                  ? 'bg-surface-base text-text-primary border-accent shadow-xs'
                  : 'bg-surface-elevated/40 hover:bg-surface-elevated text-text-muted hover:text-text-secondary border-transparent'
              }`}
              title={tabPath}
            >
              {getFileIcon(tabPath)}
              <span className="truncate">{fileName}</span>

              {/* Dirty indicator dot / Close button */}
              <div className="flex items-center ml-1">
                {isDirty ? (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch(closeTab(tabPath));
                    }}
                    className="hidden md:inline-block w-2 h-2 rounded-full bg-accent group-hover:hidden"
                    title="Unsaved changes"
                  />
                ) : null}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    dispatch(closeTab(tabPath));
                  }}
                  className={`p-1 md:p-0.5 rounded hover:bg-surface-subtle text-text-muted hover:text-text-primary transition-colors ${
                    isDirty ? 'md:hidden md:group-hover:block' : ''
                  }`}
                  title="Close tab"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Editor Toolbar & Breadcrumb */}
      <div className="min-h-9 px-2.5 sm:px-3 py-1 border-b border-subtle-faint bg-surface-base/80 flex items-center justify-between gap-2 text-xs text-text-muted shrink-0">
        <div className="flex items-center gap-1.5 min-w-0 font-mono text-[11px]">
          <FolderOpen className="w-3.5 h-3.5 text-text-muted shrink-0" />
          <span className="text-text-secondary truncate">{activeTab}</span>
          {isCurrentFileDirty && (
            <span className="px-1.5 py-0.2 rounded text-[10px] font-sans font-bold bg-amber-500/10 text-amber-500 border border-amber-500/30 shrink-0">
              Unsaved
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Discard changes if dirty */}
          {isCurrentFileDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="flex items-center gap-1 px-2 py-1 min-h-[30px] md:min-h-0 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary text-[11px] transition-colors cursor-pointer"
              title="Discard changes"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Discard</span>
            </button>
          )}

          {/* Save button */}
          <button
            type="button"
            onClick={handleSave}
            disabled={!isCurrentFileDirty || isUpdating}
            className={`flex items-center gap-1 px-2.5 py-1 min-h-[30px] md:min-h-0 rounded text-xs font-semibold transition-all cursor-pointer ${
              isCurrentFileDirty
                ? 'bg-accent text-white hover:opacity-95 shadow-xs'
                : 'bg-surface-elevated text-text-muted opacity-60 cursor-default'
            }`}
            title="Save file (Ctrl + S)"
          >
            {isUpdating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Save</span>
          </button>

          <div className="h-3 w-px bg-surface-elevated mx-0.5" />

          {/* Copy button */}
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 md:p-1 min-w-[30px] min-h-[30px] md:min-w-0 md:min-h-0 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors cursor-pointer flex items-center justify-center"
            title="Copy file content"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {/* Open in Modal / Maximize button */}
          <button
            type="button"
            onClick={() => dispatch(openFileModal(activeTab))}
            className="p-1.5 md:p-1 min-w-[30px] min-h-[30px] md:min-w-0 md:min-h-0 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors cursor-pointer flex items-center justify-center"
            title="Open in focused modal view"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 min-h-0 min-w-0 flex overflow-hidden relative bg-code-bg font-mono text-xs">
        {isLoadingContent ? (
          <div className="flex-1 flex items-center justify-center gap-2 text-text-muted">
            <Loader2 className="w-4 h-4 animate-spin text-accent-primary" />
            <span className="text-xs">Loading file content...</span>
          </div>
        ) : (
          <>
            {/* Line Numbers Gutter */}
            <div
              ref={lineNumbersRef}
              className="w-10 sm:w-12 py-3 bg-surface-panel/40 border-r border-subtle-faint text-right pr-2 sm:pr-3 select-none overflow-hidden text-text-muted/50 font-mono text-[11px] leading-5 shrink-0"
              aria-hidden="true"
            >
              {Array.from({ length: lineCount }).map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            {/* Editable Textarea with synced scroll */}
            <div className="flex-1 min-w-0 min-h-0 relative h-full overflow-hidden">
              <textarea
                ref={textareaRef}
                value={currentContent}
                onChange={handleTextChange}
                onKeyDown={handleKeyDown}
                onScroll={handleScroll}
                className="w-full h-full p-3 font-mono text-[13px] md:text-[12px] leading-5 bg-transparent text-text-primary resize-none outline-none overflow-auto touch-scroll whitespace-pre tab-2 select-text"
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
              />
            </div>
          </>
        )}
      </div>

      {/* Status Bar */}
      <div className="h-6 px-3 bg-surface-panel border-t border-subtle-faint flex items-center justify-between text-[11px] font-mono text-text-muted shrink-0">
        <div className="flex items-center gap-3">
          <span>Lines: {lineCount}</span>
          <span>Chars: {currentContent.length}</span>
        </div>
        <div className="flex items-center gap-3">
          <span>UTF-8</span>
          <span>2 Spaces</span>
        </div>
      </div>
    </div>
  );
}
