import { useSelector, useDispatch } from 'react-redux';
import { 
  toggleTheme, 
  setActiveMobileTab, 
  toggleSidebar, 
  toggleAiPanel, 
  setIdeLayout 
} from '../store/slices/uiSlice';
import { toggleTerminal } from '../store/slices/terminalSlice';
import { setViewMode } from '../store/slices/workspaceSlice';
import { 
  Sun, 
  Moon, 
  Terminal as TerminalIcon, 
  Sparkles, 
  ArrowLeft, 
  Columns, 
  Code, 
  Eye, 
  PanelLeft,
  FolderTree,
  MessageSquare
} from 'lucide-react';

export default function Header() {
  const dispatch = useDispatch();

  const theme = useSelector((state) => state.ui.theme);
  const activeMobileTab = useSelector((state) => state.ui.activeMobileTab);
  const isTerminalOpen = useSelector((state) => state.terminal.isOpen);
  const terminalStatus = useSelector((state) => state.terminal.status);
  const isAiPanelOpen = useSelector((state) => state.ui.isAiPanelOpen);
  const ideLayout = useSelector((state) => state.ui.ideLayout);
  const isSidebarOpen = useSelector((state) => state.ui.isSidebarOpen);

  const workspaceStatus = useSelector((state) => state.workspace.status);
  const aiStatus = useSelector((state) => state.chat.aiStatus);
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const projectName = useSelector((state) => state.workspace.projectName);

  const handleBackToLauncher = () => {
    dispatch(setViewMode('launcher'));
  };

  // Determine dynamic project status pill
  const getStatusBadge = () => {
    if (aiStatus === 'streaming') {
      return {
        text: 'AI Generating',
        color: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
        dot: 'bg-amber-500 animate-pulse'
      };
    }
    if (workspaceStatus === 'starting' || workspaceStatus === 'creating') {
      return {
        text: 'Starting Sandbox',
        color: 'text-blue-500 bg-blue-500/10 border-blue-500/30',
        dot: 'bg-blue-500 animate-ping'
      };
    }
    if (workspaceStatus === 'error') {
      return {
        text: 'Error',
        color: 'text-red-500 bg-red-500/10 border-red-500/30',
        dot: 'bg-red-500'
      };
    }
    if (sandboxId) {
      return {
        text: 'Running',
        color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30',
        dot: 'bg-emerald-500'
      };
    }
    return {
      text: 'Standby',
      color: 'text-text-muted bg-surface-elevated border-subtle',
      dot: 'bg-text-muted'
    };
  };

  const statusBadge = getStatusBadge();

  return (
    <header className="h-13 border-b border-subtle bg-surface-panel flex items-center justify-between px-3 md:px-4 select-none shrink-0 z-30">
      {/* Left: Brand + Navigation back to Launcher + Project Name */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Return to Launcher Button */}
        <button
          onClick={handleBackToLauncher}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors cursor-pointer"
          title="Return to Project Launcher"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Projects</span>
        </button>

        <div className="h-4 w-px bg-surface-elevated" />

        {/* Sidebar Toggle Button */}
        <button
          onClick={() => dispatch(toggleSidebar())}
          className={`p-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
            isSidebarOpen
              ? 'bg-surface-elevated text-text-primary border-subtle'
              : 'text-text-muted border-transparent hover:text-text-primary hover:bg-surface-elevated'
          }`}
          title="Toggle File Explorer (Ctrl+B)"
        >
          <PanelLeft className="w-3.5 h-3.5" />
        </button>

        {/* Brand & Project Info */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded border-2 border-accent text-accent-primary flex items-center justify-center font-bold text-xs tracking-tighter">
            O
          </div>
          <span className="font-bold text-xs tracking-tight text-text-primary hidden md:inline">
            ORVYN
          </span>

          <span className="text-text-muted text-xs hidden md:inline">/</span>

          <span className="text-xs font-semibold text-text-primary max-w-[150px] sm:max-w-[200px] truncate">
            {projectName || 'Project'}
          </span>

          {/* Dynamic Status Indicator */}
          <div className={`hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${statusBadge.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
            <span>{statusBadge.text}</span>
          </div>
        </div>
      </div>

      {/* Center: Layout Switcher Tabs (Desktop) */}
      <div className="hidden lg:flex items-center p-0.5 rounded-lg bg-surface-elevated border border-subtle">
        <button
          onClick={() => dispatch(setIdeLayout('editor'))}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
            ideLayout === 'editor'
              ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Code Editor Tab"
        >
          <Code className="w-3.5 h-3.5" />
          <span>Editor</span>
        </button>

        <button
          onClick={() => dispatch(setIdeLayout('split'))}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
            ideLayout === 'split'
              ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Split View (Editor + Live Preview)"
        >
          <Columns className="w-3.5 h-3.5" />
          <span>Split View</span>
        </button>

        <button
          onClick={() => dispatch(setIdeLayout('preview'))}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
            ideLayout === 'preview'
              ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Live Preview Tab"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview</span>
        </button>
      </div>

      {/* Mobile Tabs Switcher */}
      <div className="flex md:hidden items-center p-0.5 rounded-lg bg-surface-elevated border border-subtle">
        <button
          onClick={() => dispatch(setActiveMobileTab('files'))}
          className={`p-1.5 rounded-md transition-colors ${
            activeMobileTab === 'files' ? 'bg-surface-panel text-text-primary shadow-xs' : 'text-text-muted'
          }`}
          title="Files"
        >
          <FolderTree className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => dispatch(setActiveMobileTab('editor'))}
          className={`p-1.5 rounded-md transition-colors ${
            activeMobileTab === 'editor' ? 'bg-surface-panel text-text-primary shadow-xs' : 'text-text-muted'
          }`}
          title="Editor"
        >
          <Code className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => dispatch(setActiveMobileTab('preview'))}
          className={`p-1.5 rounded-md transition-colors ${
            activeMobileTab === 'preview' ? 'bg-surface-panel text-text-primary shadow-xs' : 'text-text-muted'
          }`}
          title="Preview"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => dispatch(setActiveMobileTab('chat'))}
          className={`p-1.5 rounded-md transition-colors ${
            activeMobileTab === 'chat' ? 'bg-surface-panel text-text-primary shadow-xs' : 'text-text-muted'
          }`}
          title="AI Chat"
        >
          <MessageSquare className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right Action Controls */}
      <div className="flex items-center gap-1.5">
        {/* AI Assistant Toggle Button */}
        <button
          onClick={() => dispatch(toggleAiPanel())}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
            isAiPanelOpen
              ? 'bg-accent text-white border-accent shadow-xs'
              : 'bg-surface-elevated text-text-secondary border-subtle hover:text-text-primary hover:bg-surface-subtle'
          }`}
          title="Toggle AI Assistant"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">AI Assistant</span>
        </button>

        {/* Terminal Toggle Button */}
        <button
          onClick={() => dispatch(toggleTerminal())}
          className={`relative p-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
            isTerminalOpen
              ? 'bg-accent-subtle text-accent border-accent-subtle'
              : 'bg-surface-elevated text-text-secondary border-subtle hover:text-text-primary'
          }`}
          title="Toggle Terminal Drawer"
          aria-label="Toggle Terminal Drawer"
        >
          <TerminalIcon className="w-4 h-4" />
          {terminalStatus === 'connected' && (
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-500" />
          )}
        </button>

        {/* Theme Toggle Button */}
        <button
          onClick={() => dispatch(toggleTheme())}
          className="p-1.5 rounded-lg bg-surface-elevated hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-subtle transition-colors cursor-pointer"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
}
