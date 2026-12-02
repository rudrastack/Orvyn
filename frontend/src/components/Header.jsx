import { useSelector, useDispatch } from 'react-redux';
import { 
  toggleTheme, 
  setActiveMobileTab, 
  toggleSidebar, 
  toggleMobileExplorer,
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
  Menu
} from 'lucide-react';
import OrvynLogo from './OrvynLogo';
import UserProfileMenu from './UserProfileMenu';

export default function Header() {
  const dispatch = useDispatch();

  const theme = useSelector((state) => state.ui.theme);
  const activeMobileTab = useSelector((state) => state.ui.activeMobileTab);
  const isTerminalOpen = useSelector((state) => state.terminal.isOpen);
  const terminalStatus = useSelector((state) => state.terminal.status);
  const isAiPanelOpen = useSelector((state) => state.ui.isAiPanelOpen);
  const ideLayout = useSelector((state) => state.ui.ideLayout);
  const isIdeSidebarOpen = useSelector((state) => state.ui.isSidebarOpen);
  const isMobileExplorerOpen = useSelector((state) => state.ui.isMobileExplorerOpen);

  const workspaceStatus = useSelector((state) => state.workspace.status);
  const aiStatus = useSelector((state) => state.chat.aiStatus);
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const projectName = useSelector((state) => state.workspace.projectName);

  const handleBackToLauncher = () => {
    dispatch(setViewMode('launcher'));
  };

  const handleMobileAiToggle = () => {
    dispatch(setActiveMobileTab(activeMobileTab === 'chat' ? 'editor' : 'chat'));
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
    <header className="h-13 border-b border-subtle bg-surface-panel flex items-center justify-between gap-2 px-2.5 sm:px-3 md:px-4 select-none shrink-0 z-30">
      {/* Left: Navigation, Brand & Project Name */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 md:flex-initial">
        {/* Mobile Explorer / Navigation Drawer Button */}
        <button
          type="button"
          onClick={() => dispatch(toggleMobileExplorer())}
          className={`md:hidden min-w-[36px] min-h-[36px] p-1.5 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            isMobileExplorerOpen
              ? 'bg-surface-elevated text-text-primary border-subtle'
              : 'bg-surface-elevated/60 text-text-secondary border-subtle hover:text-text-primary'
          }`}
          title="Open Workspace Navigation & Explorer"
          aria-label="Open Workspace Navigation & Explorer"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Return to Launcher Button (Tablet/Desktop) */}
        <button
          type="button"
          onClick={handleBackToLauncher}
          className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors cursor-pointer shrink-0"
          title="Return to Project Launcher"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Projects</span>
        </button>

        <div className="hidden md:block h-4 w-px bg-surface-elevated shrink-0" />

        {/* Sidebar Toggle Button (Tablet/Desktop) */}
        <button
          type="button"
          onClick={() => dispatch(toggleSidebar())}
          className={`hidden md:flex p-1.5 rounded-md border text-xs transition-colors cursor-pointer shrink-0 ${
            isIdeSidebarOpen
              ? 'bg-surface-elevated text-text-primary border-subtle'
              : 'text-text-muted border-transparent hover:text-text-primary hover:bg-surface-elevated'
          }`}
          title="Toggle File Explorer (Ctrl+B)"
        >
          <PanelLeft className="w-3.5 h-3.5" />
        </button>

        {/* Brand & Project Info */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <OrvynLogo size="sm" showWordmark={false} />
          <span className="font-bold text-xs tracking-[0.14em] text-text-primary hidden lg:inline shrink-0">
            ORVYN
          </span>

          <span className="text-text-muted text-xs hidden lg:inline shrink-0">/</span>

          <span className="text-xs font-semibold text-text-primary max-w-[115px] sm:max-w-[180px] lg:max-w-[200px] truncate">
            {projectName || 'Project'}
          </span>

          {/* Compact Status Dot on Mobile */}
          <span
            className={`sm:hidden w-2 h-2 rounded-full shrink-0 ${statusBadge.dot}`}
            title={statusBadge.text}
          />

          {/* Dynamic Status Indicator */}
          <div className={`hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${statusBadge.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
            <span>{statusBadge.text}</span>
          </div>
        </div>
      </div>

      {/* Center: Layout Switcher Tabs (Tablet & Desktop) */}
      <div className="hidden md:flex items-center p-0.5 rounded-lg bg-surface-elevated border border-subtle shrink-0">
        <button
          type="button"
          onClick={() => dispatch(setIdeLayout('editor'))}
          className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
            ideLayout === 'editor'
              ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Code Editor Tab"
        >
          <Code className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Editor</span>
        </button>

        <button
          type="button"
          onClick={() => dispatch(setIdeLayout('split'))}
          className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
            ideLayout === 'split'
              ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Split View (Editor + Live Preview)"
        >
          <Columns className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Split View</span>
        </button>

        <button
          type="button"
          onClick={() => dispatch(setIdeLayout('preview'))}
          className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
            ideLayout === 'preview'
              ? 'bg-surface-panel text-text-primary shadow-xs font-semibold'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Live Preview Tab"
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Preview</span>
        </button>
      </div>

      {/* Right Action Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* AI Assistant Toggle Button (Mobile switches to chat view; Tablet/Desktop toggles panel) */}
        <button
          type="button"
          onClick={handleMobileAiToggle}
          className={`md:hidden min-h-[36px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
            activeMobileTab === 'chat'
              ? 'bg-accent text-white border-accent shadow-xs'
              : 'bg-surface-elevated text-text-secondary border-subtle hover:text-text-primary'
          }`}
          title="Open AI Assistant"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">AI</span>
        </button>

        <button
          type="button"
          onClick={() => dispatch(toggleAiPanel())}
          className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
            isAiPanelOpen
              ? 'bg-accent text-white border-accent shadow-xs'
              : 'bg-surface-elevated text-text-secondary border-subtle hover:text-text-primary hover:bg-surface-subtle'
          }`}
          title="Toggle AI Assistant"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">AI Assistant</span>
        </button>

        {/* Terminal Toggle Button */}
        <button
          type="button"
          onClick={() => dispatch(toggleTerminal())}
          className={`relative min-w-[36px] min-h-[36px] md:min-w-0 md:min-h-0 p-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer flex items-center justify-center ${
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

        {/* Theme Toggle Button (Desktop/Tablet; on Mobile available inside Drawer) */}
        <button
          type="button"
          onClick={() => dispatch(toggleTheme())}
          className="hidden md:flex p-1.5 rounded-lg bg-surface-elevated hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-subtle transition-colors cursor-pointer"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {/* Authenticated User Profile Menu */}
        <UserProfileMenu compact />
      </div>
    </header>
  );
}
