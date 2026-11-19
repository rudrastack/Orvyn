import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import ProjectLauncher from './components/ProjectLauncher';
import IdeWorkspace from './components/IdeWorkspace';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { fetchFiles, openTab } from './store/slices/filesSlice';
import { connectTerminalSocket, isTerminalConnected } from './services/socket';
import { 
  appendTerminalOutput, 
  setTerminalStatus, 
  setTerminalError 
} from './store/slices/terminalSlice';

export default function App() {
  const dispatch = useDispatch();
  const viewMode = useSelector((state) => state.workspace.viewMode); // 'launcher' | 'ide'
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const agentUrl = useSelector((state) => state.workspace.agentUrl);
  const files = useSelector((state) => state.files.files);
  const activeTab = useSelector((state) => state.files.activeTab);

  // Restore/reconnect session on refresh if sandboxId was persisted
  useEffect(() => {
    if (sandboxId) {
      if (!isTerminalConnected()) {
        dispatch(setTerminalStatus('connecting'));
      }
      connectTerminalSocket({
        sandboxId,
        onConnected: (payload) => {
          dispatch(setTerminalStatus('connected'));
          dispatch(appendTerminalOutput(`[Terminal]: ${payload.message || 'Restored connection to sandbox agent'}\r\n`));
        },
        onOutput: (output) => {
          dispatch(appendTerminalOutput(output));
        },
        onDisconnect: () => {
          dispatch(setTerminalStatus('disconnected'));
        },
        onError: (err) => {
          dispatch(setTerminalError(err));
        }
      });
    }
  }, [sandboxId, dispatch]);

  // Fetch project files when agentUrl is available
  useEffect(() => {
    if (agentUrl) {
      dispatch(fetchFiles(agentUrl));
    }
  }, [agentUrl, dispatch]);

  // Auto-open primary application file if none is open
  useEffect(() => {
    if (files && files.length > 0 && !activeTab) {
      const preferredFiles = [
        'src/App.jsx',
        '/src/App.jsx',
        'src/App.tsx',
        '/src/App.tsx',
        'src/main.jsx',
        '/src/main.jsx',
        'index.html',
        '/index.html',
        'package.json',
        '/package.json'
      ];
      const match = preferredFiles.find((p) => files.includes(p)) || files[0];
      if (match) {
        dispatch(openTab(match));
      }
    }
  }, [files, activeTab, dispatch]);

  return (
    <ToastProvider>
      <ErrorBoundary panelTitle="Application">
        <div className="w-screen h-screen overflow-hidden bg-surface-base text-text-primary">
          {viewMode === 'launcher' || !sandboxId ? (
            <ProjectLauncher />
          ) : (
            <IdeWorkspace />
          )}
        </div>
      </ErrorBoundary>
    </ToastProvider>
  );
}
