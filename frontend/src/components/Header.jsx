import { useSelector, useDispatch } from 'react-redux';
import { toggleTheme, setActiveMobileTab } from '../store/slices/uiSlice';
import { toggleTerminal } from '../store/slices/terminalSlice';
import { resetWorkspace } from '../store/slices/workspaceSlice';
import { clearChat } from '../store/slices/chatSlice';
import { clearFiles } from '../store/slices/filesSlice';
import { disconnectTerminalSocket } from '../services/socket';
import { 
  Sun, 
  Moon, 
  Terminal as TerminalIcon, 
  Plus, 
  MessageSquare, 
  Eye, 
  FolderTree 
} from 'lucide-react';

export default function Header() {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);
  const activeMobileTab = useSelector((state) => state.ui.activeMobileTab);
  const isTerminalOpen = useSelector((state) => state.terminal.isOpen);
  const terminalStatus = useSelector((state) => state.terminal.status);
  const workspaceStatus = useSelector((state) => state.workspace.status);
  const aiStatus = useSelector((state) => state.chat.aiStatus);
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const projectName = useSelector((state) => state.workspace.projectName);

  const handleNewProject = () => {
    if (sandboxId && !window.confirm('Start a new project? Your current sandbox session will be cleared.')) {
      return;
    }
    disconnectTerminalSocket();
    dispatch(resetWorkspace());
    dispatch(clearChat());
    dispatch(clearFiles());
  };

  // Determine dynamic project status pill
  const getStatusBadge = () => {
    if (aiStatus === 'streaming') {
      return {
        text: 'AI Working',
        color: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
        dot: 'bg-amber-500 animate-pulse'
      };
    }
    if (workspaceStatus === 'starting') {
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
    if (workspaceStatus === 'ready' && sandboxId) {
      return {
        text: 'Sandbox Ready',
        color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30',
        dot: 'bg-emerald-500'
      };
    }
    return {
      text: 'Not Started',
      color: 'text-text-muted bg-surface-elevated border-subtle',
      dot: 'bg-text-muted'
    };
  };

  const statusBadge = getStatusBadge();

  return (
    <header className="h-13 border-b border-subtle bg-surface-panel flex items-center justify-between px-3 md:px-4 select-none shrink-0 z-30">
      {/* Brand / Logo + Project info */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          {/* Custom Geometric O Mark */}
          <div className="w-6 h-6 rounded border-2 border-accent text-accent-primary flex items-center justify-center font-bold text-xs tracking-tighter">
            O
          </div>
          <span className="font-semibold text-sm tracking-tight text-text-primary">
            ORVYN
          </span>
        </div>

        <div className="h-4 w-px bg-surface-elevated mx-1 hidden sm:block" />

        {/* Project Name & Status Pill */}
        <div className="hidden sm:flex items-center gap-2">
          <span className="text-xs font-medium text-text-secondary max-w-[130px] truncate">
            {projectName}
          </span>
          <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${statusBadge.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
            <span>{statusBadge.text}</span>
          </div>
        </div>
      </div>

      {/* Mobile Tabs Switcher */}
      <div className="flex md:hidden items-center p-0.5 rounded-lg bg-surface-elevated border border-subtle">
        <button
          onClick={() => dispatch(setActiveMobileTab('chat'))}
          className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
            activeMobileTab === 'chat'
              ? 'bg-surface-panel text-text-primary shadow-sm'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Chat Tab"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Chat</span>
        </button>
        <button
          onClick={() => dispatch(setActiveMobileTab('preview'))}
          className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
            activeMobileTab === 'preview'
              ? 'bg-surface-panel text-text-primary shadow-sm'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Preview Tab"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview</span>
        </button>
        <button
          onClick={() => dispatch(setActiveMobileTab('files'))}
          className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
            activeMobileTab === 'files'
              ? 'bg-surface-panel text-text-primary shadow-sm'
              : 'text-text-muted hover:text-text-secondary'
          }`}
          title="Files Tab"
        >
          <FolderTree className="w-3.5 h-3.5" />
          <span>Files</span>
        </button>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={handleNewProject}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-surface-elevated hover:bg-surface-subtle text-text-primary border border-subtle transition-colors"
          title="New Project"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">New Project</span>
        </button>

        {/* Terminal Toggle Button */}
        <button
          onClick={() => dispatch(toggleTerminal())}
          className={`relative p-1.5 rounded-md border text-xs font-medium transition-colors ${
            isTerminalOpen
              ? 'bg-accent-subtle text-accent-primary border-accent-subtle'
              : 'bg-surface-elevated text-text-secondary border-subtle hover:text-text-primary'
          }`}
          title="Toggle Terminal"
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
          className="p-1.5 rounded-md bg-surface-elevated hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-subtle transition-colors"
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
