import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ChatPanel from './components/ChatPanel';
import PreviewPanel from './components/PreviewPanel';
import TerminalDrawer from './components/TerminalDrawer';
import FileViewerModal from './components/FileViewerModal';
import { fetchFiles } from './store/slices/filesSlice';
import { connectTerminalSocket, isTerminalConnected } from './services/socket';
import { 
  appendTerminalOutput, 
  setTerminalStatus, 
  setTerminalError 
} from './store/slices/terminalSlice';

export default function App() {
  const dispatch = useDispatch();
  const activeMobileTab = useSelector((state) => state.ui.activeMobileTab);
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const agentUrl = useSelector((state) => state.workspace.agentUrl);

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

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-surface-base text-text-primary">
      {/* Top Navigation */}
      <Header />

      {/* Main Workspace Area */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Desktop View (3-panel layout) */}
        <div className="hidden md:flex w-full h-full overflow-hidden">
          <Sidebar />
          <ChatPanel />
          <PreviewPanel />
        </div>

        {/* Mobile / Tablet Tab View */}
        <div className="flex md:hidden w-full h-full overflow-hidden">
          {activeMobileTab === 'files' && (
            <div className="w-full h-full">
              <Sidebar />
            </div>
          )}
          {activeMobileTab === 'chat' && (
            <div className="w-full h-full">
              <ChatPanel />
            </div>
          )}
          {activeMobileTab === 'preview' && (
            <div className="w-full h-full">
              <PreviewPanel />
            </div>
          )}
        </div>
      </main>

      {/* Bottom Terminal Drawer */}
      <TerminalDrawer />

      {/* File Viewer / Editor Modal */}
      <FileViewerModal />
    </div>
  );
}
