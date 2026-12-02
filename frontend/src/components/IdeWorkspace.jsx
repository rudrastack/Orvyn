import { useState, useRef, useCallback, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { FolderTree, Code, Eye, Sparkles } from 'lucide-react';
import Header from './Header';
import Sidebar from './Sidebar';
import CodeEditor from './CodeEditor';
import PreviewPanel from './PreviewPanel';
import ChatPanel from './ChatPanel';
import TerminalDrawer from './TerminalDrawer';
import FileViewerModal from './FileViewerModal';
import ErrorBoundary from './ErrorBoundary';
import {
  setSplitRatio,
  setActiveMobileTab,
  setMobileExplorerOpen,
  setSidebarOpen,
  setAiPanelOpen
} from '../store/slices/uiSlice';

export default function IdeWorkspace() {
  const dispatch = useDispatch();

  const isSidebarOpen = useSelector((state) => state.ui.isSidebarOpen);
  const isMobileExplorerOpen = useSelector((state) => state.ui.isMobileExplorerOpen);
  const isAiPanelOpen = useSelector((state) => state.ui.isAiPanelOpen);
  const ideLayout = useSelector((state) => state.ui.ideLayout); // 'editor' | 'preview' | 'split'
  const splitRatio = useSelector((state) => state.ui.splitRatio); // 20 to 80
  const activeMobileTab = useSelector((state) => state.ui.activeMobileTab);

  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);

  const handleCloseMobileExplorer = useCallback(() => {
    dispatch(setMobileExplorerOpen(false));
    requestAnimationFrame(() => {
      window.dispatchEvent(new CustomEvent('orvyn:focus-editor'));
    });
  }, [dispatch]);

  // Escape key closes mobile explorer drawer and returns focus to editor
  useEffect(() => {
    if (!isMobileExplorerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleCloseMobileExplorer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileExplorerOpen, handleCloseMobileExplorer]);

  // Split-pane resizing logic
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const totalWidth = rect.width;
      if (totalWidth <= 0) return;

      const percentage = (offsetX / totalWidth) * 100;
      dispatch(setSplitRatio(percentage));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dispatch]);

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-surface-base text-text-primary">
      {/* Top Navigation */}
      <Header />

      {/* Main Workspace Body */}
      <main className="flex-1 min-h-0 min-w-0 flex overflow-hidden relative">
        {/* Desktop & Tablet View */}
        <div className="hidden md:flex w-full h-full min-h-0 min-w-0 overflow-hidden relative">
          {/* Collapsible Left Sidebar (overlay on tablet < lg to avoid crushing panes, static on desktop lg+) */}
          {isSidebarOpen && (
            <>
              <div
                onClick={() => dispatch(setSidebarOpen(false))}
                className="fixed inset-0 bg-black/40 z-20 lg:hidden"
                aria-hidden="true"
              />
              <div className="absolute inset-y-0 left-0 z-30 h-full lg:static lg:z-auto shadow-2xl lg:shadow-none">
                <ErrorBoundary panelTitle="File Explorer">
                  <Sidebar />
                </ErrorBoundary>
              </div>
            </>
          )}

          {/* Central Split/Tab Area (Code Editor + Preview) */}
          <div 
            ref={containerRef} 
            className={`flex-1 min-w-0 min-h-0 flex h-full overflow-hidden relative ${isDragging ? 'select-none pointer-events-none' : ''}`}
          >
            {/* Split View Mode */}
            {ideLayout === 'split' && (
              <>
                {/* Left Pane: Code Editor */}
                <div 
                  style={{ width: `${splitRatio}%` }} 
                  className="h-full min-w-0 lg:min-w-[260px] flex flex-col overflow-hidden"
                >
                  <ErrorBoundary panelTitle="Code Editor">
                    <CodeEditor />
                  </ErrorBoundary>
                </div>

                {/* Resizable Divider Handle */}
                <div
                  onMouseDown={handleMouseDown}
                  className={`w-1.5 h-full hover:w-2 bg-subtle hover:bg-accent cursor-col-resize flex items-center justify-center transition-all duration-150 z-20 group shrink-0 ${
                    isDragging ? 'bg-accent w-2' : ''
                  }`}
                  title="Drag to resize split"
                >
                  <div className="h-6 w-0.5 bg-text-muted/40 group-hover:bg-white rounded-full pointer-events-none" />
                </div>

                {/* Right Pane: Live Preview */}
                <div 
                  style={{ width: `${100 - splitRatio}%` }} 
                  className="h-full min-w-0 lg:min-w-[260px] flex flex-col overflow-hidden"
                >
                  <ErrorBoundary panelTitle="Live Preview">
                    <PreviewPanel />
                  </ErrorBoundary>
                </div>
              </>
            )}

            {/* Editor-Only Tab Mode (Keep preview mounted to preserve iframe state) */}
            {ideLayout === 'editor' && (
              <div className="w-full h-full min-w-0 min-h-0 flex flex-col overflow-hidden">
                <ErrorBoundary panelTitle="Code Editor">
                  <CodeEditor />
                </ErrorBoundary>
                <div className="hidden">
                  <ErrorBoundary panelTitle="Live Preview">
                    <PreviewPanel />
                  </ErrorBoundary>
                </div>
              </div>
            )}

            {/* Preview-Only Tab Mode (Keep editor mounted to preserve buffers) */}
            {ideLayout === 'preview' && (
              <div className="w-full h-full min-w-0 min-h-0 flex flex-col overflow-hidden">
                <ErrorBoundary panelTitle="Live Preview">
                  <PreviewPanel />
                </ErrorBoundary>
                <div className="hidden">
                  <ErrorBoundary panelTitle="Code Editor">
                    <CodeEditor />
                  </ErrorBoundary>
                </div>
              </div>
            )}
          </div>

          {/* Collapsible AI Assistant Side Panel (overlay on tablet < lg, docked on desktop lg+) */}
          {isAiPanelOpen && (
            <>
              <div
                onClick={() => dispatch(setAiPanelOpen(false))}
                className="fixed inset-0 bg-black/40 z-20 lg:hidden"
                aria-hidden="true"
              />
              <div className="absolute inset-y-0 right-0 z-30 w-80 lg:static lg:z-auto lg:w-80 xl:w-96 h-full border-l border-subtle flex flex-col overflow-hidden shrink-0 shadow-2xl lg:shadow-none animate-in slide-in-from-right duration-200">
                <ErrorBoundary panelTitle="AI Assistant">
                  <ChatPanel />
                </ErrorBoundary>
              </div>
            </>
          )}
        </div>

        {/* Dedicated Mobile Layout (< 768px) */}
        <div className="flex flex-col md:hidden w-full h-full min-h-0 min-w-0 overflow-hidden">
          {/* Mobile Workspace Switcher Bar */}
          <div className="h-11 px-2 border-b border-subtle bg-surface-panel flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => dispatch(setMobileExplorerOpen(true))}
              className="h-8 px-2.5 rounded-lg bg-surface-elevated border border-subtle text-xs font-medium text-text-secondary hover:text-text-primary flex items-center gap-1.5 shrink-0 cursor-pointer"
              title="Open File Explorer"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>Files</span>
            </button>

            <div className="flex-1 min-w-0 grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-surface-elevated border border-subtle">
              <button
                type="button"
                onClick={() => dispatch(setActiveMobileTab('editor'))}
                className={`h-7 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeMobileTab === 'editor' || activeMobileTab === 'files'
                    ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
                    : 'text-text-muted'
                }`}
              >
                <Code className="w-3.5 h-3.5 shrink-0" />
                <span>Editor</span>
              </button>

              <button
                type="button"
                onClick={() => dispatch(setActiveMobileTab('preview'))}
                className={`h-7 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeMobileTab === 'preview'
                    ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
                    : 'text-text-muted'
                }`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                onClick={() => dispatch(setActiveMobileTab('chat'))}
                className={`h-7 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeMobileTab === 'chat'
                    ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
                    : 'text-text-muted'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>AI</span>
              </button>
            </div>
          </div>

          {/* Mobile Active View Content */}
          <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
            {activeMobileTab === 'preview' ? (
              <div className="w-full h-full min-h-0 min-w-0 flex flex-col">
                <ErrorBoundary panelTitle="Live Preview">
                  <PreviewPanel />
                </ErrorBoundary>
              </div>
            ) : activeMobileTab === 'chat' ? (
              <div className="w-full h-full min-h-0 min-w-0 flex flex-col">
                <ErrorBoundary panelTitle="AI Assistant">
                  <ChatPanel />
                </ErrorBoundary>
              </div>
            ) : (
              <div className="w-full h-full min-h-0 min-w-0 flex flex-col">
                <ErrorBoundary panelTitle="Code Editor">
                  <CodeEditor />
                </ErrorBoundary>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Mobile File Explorer & Navigation Drawer */}
        {isMobileExplorerOpen && (
          <div
            onClick={handleCloseMobileExplorer}
            className="fixed inset-0 z-50 md:hidden bg-black/60 backdrop-blur-[1px] flex"
            role="dialog"
            aria-modal="true"
            aria-label="File Explorer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-[82vw] max-w-[300px] h-full bg-surface-panel border-r border-subtle shadow-2xl flex flex-col overflow-hidden"
            >
              <ErrorBoundary panelTitle="File Explorer">
                <Sidebar isMobileDrawer onCloseDrawer={handleCloseMobileExplorer} />
              </ErrorBoundary>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Terminal Drawer */}
      <ErrorBoundary panelTitle="Terminal">
        <TerminalDrawer />
      </ErrorBoundary>

      {/* Modal for viewing files if opened as modal */}
      <ErrorBoundary panelTitle="File Viewer Modal">
        <FileViewerModal />
      </ErrorBoundary>
    </div>
  );
}
