import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Loader2 } from 'lucide-react';
import ProjectLauncher from './components/ProjectLauncher';
import IdeWorkspace from './components/IdeWorkspace';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import OrvynLogo from './components/OrvynLogo';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { useAuth } from './context/useAuth';
import { useRouter } from './utils/router';
import { fetchFiles, openTab } from './store/slices/filesSlice';
import { connectTerminalSocket, isTerminalConnected } from './services/socket';
import { 
  appendTerminalOutput, 
  setTerminalStatus, 
  setTerminalError 
} from './store/slices/terminalSlice';

const PROTECTED_PATHS = ['/workspace', '/projects', '/ide'];

function normalizePath(path) {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

function isProtectedPath(path) {
  return PROTECTED_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function AuthLoadingScreen({ label = 'Verifying session...' }) {
  return (
    <div className="h-full w-full bg-[#0a0b0e] text-[#f8fafc] flex flex-col items-center justify-center gap-4">
      <OrvynLogo size="lg" />
      <div className="flex items-center gap-2 text-xs font-mono text-[#94a3b8]">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2dd4bf]" />
        <span>{label}</span>
      </div>
    </div>
  );
}

export default function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, isLoading } = useAuth();
  const { pathname, search, navigate } = useRouter();
  const currentPath = normalizePath(pathname);

  const viewMode = useSelector((state) => state.workspace.viewMode); // 'launcher' | 'ide'
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const agentUrl = useSelector((state) => state.workspace.agentUrl);
  const files = useSelector((state) => state.files.files);
  const activeTab = useSelector((state) => state.files.activeTab);

  // Enforce route guards once auth status is resolved
  useEffect(() => {
    if (isLoading) return;

    if (isProtectedPath(currentPath) && !isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }

    if ((currentPath === '/login' || currentPath === '/register') && isAuthenticated) {
      navigate('/workspace', { replace: true });
    }
  }, [currentPath, isAuthenticated, isLoading, navigate]);

  // Restore/reconnect session on refresh if authenticated and sandboxId was persisted
  useEffect(() => {
    if (!isAuthenticated || !sandboxId) return;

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
  }, [isAuthenticated, sandboxId, dispatch]);

  // Fetch project files when authenticated and agentUrl is available
  useEffect(() => {
    if (isAuthenticated && agentUrl) {
      dispatch(fetchFiles(agentUrl));
    }
  }, [isAuthenticated, agentUrl, dispatch]);

  // Auto-open primary application file if none is open
  useEffect(() => {
    if (isAuthenticated && files && files.length > 0 && !activeTab) {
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
  }, [isAuthenticated, files, activeTab, dispatch]);

  const renderRoute = () => {
    if (currentPath === '/') {
      return <LandingPage />;
    }

    if (currentPath === '/login' || currentPath === '/register') {
      if (isLoading) {
        return <AuthLoadingScreen />;
      }
      if (isAuthenticated) {
        return <AuthLoadingScreen label="Redirecting to workspace..." />;
      }
      return <AuthPage mode={currentPath === '/register' ? 'register' : 'login'} search={search} />;
    }

    if (isProtectedPath(currentPath)) {
      if (isLoading) {
        return <AuthLoadingScreen />;
      }
      if (!isAuthenticated) {
        return <AuthLoadingScreen label="Redirecting to sign in..." />;
      }
      return viewMode === 'launcher' || !sandboxId ? (
        <ProjectLauncher />
      ) : (
        <IdeWorkspace />
      );
    }

    // Fallback: public landing page for unknown routes
    return <LandingPage />;
  };

  return (
    <ToastProvider>
      <ErrorBoundary panelTitle="Application">
        <div className="w-full h-full overflow-hidden bg-surface-base text-text-primary">
          {renderRoute()}
        </div>
      </ErrorBoundary>
    </ToastProvider>
  );
}
