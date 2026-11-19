import { useState, useRef, useCallback, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Header from './Header';
import Sidebar from './Sidebar';
import CodeEditor from './CodeEditor';
import PreviewPanel from './PreviewPanel';
import ChatPanel from './ChatPanel';
import TerminalDrawer from './TerminalDrawer';
import FileViewerModal from './FileViewerModal';
import ErrorBoundary from './ErrorBoundary';
import { setSplitRatio } from '../store/slices/uiSlice';

export default function IdeWorkspace() {
  const dispatch = useDispatch();

  const isSidebarOpen = useSelector((state) => state.ui.isSidebarOpen);
  const isAiPanelOpen = useSelector((state) => state.ui.isAiPanelOpen);
  const ideLayout = useSelector((state) => state.ui.ideLayout); // 'editor' | 'preview' | 'split'
  const splitRatio = useSelector((state) => state.ui.splitRatio); // 20 to 80
  const activeMobileTab = useSelector((state) => state.ui.activeMobileTab);

  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);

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
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-surface-base text-text-primary">
      {/* Top Navigation */}
      <Header />

      {/* Main Workspace Body */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Desktop View */}
        <div className="hidden md:flex w-full h-full overflow-hidden">
          {/* Collapsible Left Sidebar */}
          {isSidebarOpen && (
            <ErrorBoundary panelTitle="File Explorer">
              <Sidebar />
            </ErrorBoundary>
          )}

          {/* Central Split/Tab Area (Code Editor + Preview) */}
          <div 
            ref={containerRef} 
            className={`flex-1 flex h-full overflow-hidden relative ${isDragging ? 'select-none pointer-events-none' : ''}`}
          >
            {/* Split View Mode */}
            {ideLayout === 'split' && (
              <>
                {/* Left Pane: Code Editor */}
                <div 
                  style={{ width: `${splitRatio}%` }} 
                  className="h-full flex flex-col overflow-hidden min-w-[280px]"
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
                  className="h-full flex flex-col overflow-hidden min-w-[280px]"
                >
                  <ErrorBoundary panelTitle="Live Preview">
                    <PreviewPanel />
                  </ErrorBoundary>
                </div>
              </>
            )}

            {/* Editor-Only Tab Mode (Keep preview mounted to preserve iframe state) */}
            {ideLayout === 'editor' && (
              <div className="w-full h-full flex flex-col overflow-hidden">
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
              <div className="w-full h-full flex flex-col overflow-hidden">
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

          {/* Collapsible AI Assistant Side Panel */}
          {isAiPanelOpen && (
            <div className="w-80 lg:w-96 h-full border-l border-subtle flex flex-col overflow-hidden shrink-0 animate-in slide-in-from-right duration-200">
              <ErrorBoundary panelTitle="AI Assistant">
                <ChatPanel />
              </ErrorBoundary>
            </div>
          )}
        </div>

        {/* Mobile / Tablet Tabbed View */}
        <div className="flex md:hidden w-full h-full overflow-hidden">
          {activeMobileTab === 'files' && (
            <div className="w-full h-full">
              <ErrorBoundary panelTitle="File Explorer">
                <Sidebar />
              </ErrorBoundary>
            </div>
          )}
          {activeMobileTab === 'editor' && (
            <div className="w-full h-full">
              <ErrorBoundary panelTitle="Code Editor">
                <CodeEditor />
              </ErrorBoundary>
            </div>
          )}
          {activeMobileTab === 'preview' && (
            <div className="w-full h-full">
              <ErrorBoundary panelTitle="Live Preview">
                <PreviewPanel />
              </ErrorBoundary>
            </div>
          )}
          {activeMobileTab === 'chat' && (
            <div className="w-full h-full">
              <ErrorBoundary panelTitle="AI Assistant">
                <ChatPanel />
              </ErrorBoundary>
            </div>
          )}
        </div>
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
