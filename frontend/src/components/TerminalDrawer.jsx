import { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  setTerminalOpen, 
  clearTerminalLogs 
} from '../store/slices/terminalSlice';
import { sendTerminalInput } from '../services/socket';
import { 
  Terminal as TerminalIcon, 
  X, 
  Trash2, 
  CornerDownLeft 
} from 'lucide-react';

export default function TerminalDrawer() {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.terminal.isOpen);
  const status = useSelector((state) => state.terminal.status);
  const logs = useSelector((state) => state.terminal.logs);
  const sandboxId = useSelector((state) => state.workspace.sandboxId);

  const [inputCommand, setInputCommand] = useState('');
  const terminalEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isOpen]);

  if (!isOpen) return null;

  const handleCommandSubmit = (e) => {
    e.preventDefault();
    const cmd = inputCommand.trim();
    if (!cmd) return;

    // Send command to Socket.IO backend via terminal-input event
    // Sending command with \r carriage return
    sendTerminalInput(cmd + '\r');
    setInputCommand('');
  };

  const getStatusColor = () => {
    switch (status) {
      case 'connected':
        return 'bg-emerald-500';
      case 'connecting':
        return 'bg-amber-500 animate-pulse';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="h-64 border-t border-subtle bg-terminal-bg text-terminal-text flex flex-col shrink-0 select-none z-40 transition-all duration-200">
      {/* Terminal Title Bar */}
      <div className="h-8 px-3 border-b border-subtle/40 bg-surface-panel/40 flex items-center justify-between text-xs text-text-muted">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-3.5 h-3.5 text-text-muted" />
          <span className="font-mono text-[11px] font-semibold text-text-secondary">
            Terminal {sandboxId ? `— ${sandboxId.substring(0, 8)}` : ''}
          </span>
          <div className="flex items-center gap-1.5 ml-2 text-[10px]">
            <span className={`w-1.5 h-1.5 rounded-full ${getStatusColor()}`} />
            <span className="capitalize">{status}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => dispatch(clearTerminalLogs())}
            className="p-1 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors"
            title="Clear output"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => dispatch(setTerminalOpen(false))}
            className="p-1 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors"
            title="Close terminal"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Output Logs */}
      <div className="flex-1 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed select-text space-y-0.5">
        {logs.map((log, index) => (
          <div key={index} className="whitespace-pre-wrap break-all opacity-90">
            {log}
          </div>
        ))}
        <div ref={terminalEndRef} />
      </div>

      {/* Command Input Bar */}
      <form
        onSubmit={handleCommandSubmit}
        className="h-9 px-3 border-t border-subtle/40 bg-surface-panel/30 flex items-center gap-2 shrink-0"
      >
        <span className="text-emerald-400 font-mono text-xs select-none">$</span>
        <input
          type="text"
          value={inputCommand}
          onChange={(e) => setInputCommand(e.target.value)}
          placeholder={status === 'connected' ? 'Type a command and press Enter...' : 'Terminal not connected to active sandbox'}
          disabled={status !== 'connected'}
          className="flex-1 bg-transparent font-mono text-xs text-terminal-text placeholder:text-text-muted/50 focus:outline-none"
        />
        <button
          type="submit"
          disabled={status !== 'connected' || !inputCommand.trim()}
          className="text-text-muted hover:text-terminal-text disabled:opacity-30 transition-colors"
          title="Send"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
