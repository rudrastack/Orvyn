
import { useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';

import {
  setTerminalOpen,
  clearTerminalLogs
} from '../store/slices/terminalSlice';

import { sendTerminalInput } from '../services/socket';

import {
  Terminal as TerminalIcon,
  X,
  Trash2
} from 'lucide-react';

import { Terminal as XTerminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';

import '@xterm/xterm/css/xterm.css';

export default function TerminalDrawer() {
  const dispatch = useDispatch();

  const isOpen = useSelector((state) => state.terminal.isOpen);
  const status = useSelector((state) => state.terminal.status);
  const logs = useSelector((state) => state.terminal.logs);
  const latestOutput = useSelector(
    (state) => state.terminal.latestOutput
  );
  const outputSequence = useSelector(
    (state) => state.terminal.outputSequence
  );
  const clearVersion = useSelector(
    (state) => state.terminal.clearVersion
  );

  const sandboxId = useSelector(
    (state) => state.workspace.sandboxId
  );

  const terminalContainerRef = useRef(null);
  const terminalRef = useRef(null);
  const lastOutputSequenceRef = useRef(0);

  // Create and initialize xterm.js.
  useEffect(() => {
    if (!isOpen || !terminalContainerRef.current) return;

    const terminal = new XTerminal({
      cursorBlink: true,
      convertEol: false,
      scrollback: 5000,
      fontSize: 12,
      fontFamily: "'Cascadia Code', 'Fira Code', monospace",
      theme: {
        background: '#0b0f14',
        foreground: '#d4d4d4',
        cursor: '#ffffff',
        selectionBackground: '#264f78'
      }
    });

    const fitAddon = new FitAddon();

    terminal.loadAddon(fitAddon);
    terminal.open(terminalContainerRef.current);

    terminalRef.current = terminal;

    // Fit terminal to its available container size.
    requestAnimationFrame(() => {
      if (terminalContainerRef.current) {
        fitAddon.fit();
        terminal.focus();
      }
    });

    // Replay existing terminal output when the drawer opens.
    logs.forEach((chunk) => {
      terminal.write(String(chunk));
    });

    lastOutputSequenceRef.current = outputSequence;

    // Send raw keyboard input to the existing Socket.IO backend.
    const inputDisposable = terminal.onData((data) => {
      sendTerminalInput(data);
    });

    // Automatically fit when the terminal container or mobile keyboard changes size.
    const handleFit = () => {
      try {
        fitAddon.fit();
      } catch (error) {
        console.warn('Terminal resize failed:', error);
      }
    };

    const resizeObserver = new ResizeObserver(handleFit);
    resizeObserver.observe(terminalContainerRef.current);

    if (typeof window !== 'undefined' && window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleFit);
    }

    return () => {
      inputDisposable.dispose();
      resizeObserver.disconnect();
      if (typeof window !== 'undefined' && window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleFit);
      }

      terminal.dispose();
      terminalRef.current = null;
    };
  }, [isOpen, sandboxId]);

  // Write newly received raw PTY output incrementally.
  useEffect(() => {
    const terminal = terminalRef.current;

    if (!terminal || outputSequence <= lastOutputSequenceRef.current) {
      return;
    }

    terminal.write(latestOutput);

    lastOutputSequenceRef.current = outputSequence;
  }, [outputSequence, latestOutput]);

  // Clear the actual xterm display when Redux logs are cleared.
  useEffect(() => {
    if (!terminalRef.current) return;

    terminalRef.current.clear();
    lastOutputSequenceRef.current = outputSequence;
  }, [clearVersion]);

  if (!isOpen) return null;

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
    <div className="h-[36dvh] min-h-[150px] max-h-[45dvh] md:h-64 md:max-h-none border-t border-subtle bg-terminal-bg text-terminal-text flex flex-col shrink-0 select-none z-40 transition-all duration-200 pb-[env(safe-area-inset-bottom)]">

      {/* Terminal Header */}
      <div className="h-9 md:h-8 px-3 border-b border-subtle/40 bg-surface-panel/40 flex items-center justify-between gap-2 text-xs text-text-muted shrink-0">

        <div className="flex items-center gap-2 min-w-0">
          <TerminalIcon className="w-3.5 h-3.5 text-text-muted shrink-0" />

          <span className="font-mono text-[11px] font-semibold text-text-secondary truncate">
            Terminal {sandboxId ? `— ${sandboxId.substring(0, 8)}` : ''}
          </span>

          <div className="flex items-center gap-1.5 ml-1 sm:ml-2 text-[10px] shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full ${getStatusColor()}`}
            />

            <span className="capitalize">{status}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => dispatch(clearTerminalLogs())}
            className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 p-1.5 md:p-1 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors flex items-center justify-center cursor-pointer"
            title="Clear terminal"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => dispatch(setTerminalOpen(false))}
            className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 p-1.5 md:p-1 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors flex items-center justify-center cursor-pointer"
            title="Close terminal"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* xterm.js Terminal */}
      <div className="flex-1 min-h-0 min-w-0 overflow-auto touch-scroll p-2">
        <div
          ref={terminalContainerRef}
          className="w-full h-full"
        />
      </div>
    </div>
  );
}
