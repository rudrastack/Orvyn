import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  fetchRecentProjects, 
  createAndStartProject, 
  startExistingProject,
  setSelectedProjectId,
  clearWorkspaceError
} from '../store/slices/workspaceSlice';
import { toggleTheme } from '../store/slices/uiSlice';
import { useToast } from './Toast';
import { 
  Sparkles, 
  ArrowRight, 
  FolderGit2, 
  Clock, 
  RefreshCw, 
  Sun, 
  Moon, 
  AlertCircle, 
  Loader2, 
  Layers, 
  Search,
  Code2,
  Play
} from 'lucide-react';

function formatRelativeTime(date) {
  if (!date || isNaN(date.getTime())) return 'Recently';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getProjectDate(project) {
  if (project.createdAt) {
    return new Date(project.createdAt);
  }
  if (project._id && typeof project._id === 'string' && /^[0-9a-fA-F]{24}$/.test(project._id)) {
    const timestamp = parseInt(project._id.substring(0, 8), 16) * 1000;
    return new Date(timestamp);
  }
  return null;
}

const TEMPLATE_SUGGESTIONS = [
  'Full-Stack SaaS Platform',
  'AI Analytics Dashboard',
  'Next.js E-Commerce Store',
  'Developer Portfolio & Blog'
];

export default function ProjectLauncher() {
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const theme = useSelector((state) => state.ui.theme);
  const recentProjects = useSelector((state) => state.workspace.recentProjects);
  const isLoadingProjects = useSelector((state) => state.workspace.isLoadingProjects);
  const projectsError = useSelector((state) => state.workspace.projectsError);
  const workspaceStatus = useSelector((state) => state.workspace.status);
  const currentStep = useSelector((state) => state.workspace.currentStep);
  const workspaceError = useSelector((state) => state.workspace.error);
  const selectedProjectId = useSelector((state) => state.workspace.selectedProjectId);

  const [projectNameInput, setProjectNameInput] = useState('');
  const [validationError, setValidationError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [startingProjectId, setStartingProjectId] = useState(null);

  const isProcessing = workspaceStatus === 'creating' || workspaceStatus === 'starting';

  // Load recent projects on mount
  useEffect(() => {
    dispatch(fetchRecentProjects());
  }, [dispatch]);

  const handleCreateProject = async (e) => {
    if (e) e.preventDefault();
    const trimmed = projectNameInput.trim();

    if (!trimmed) {
      setValidationError('Please enter a project name to start.');
      return;
    }

    setValidationError('');
    dispatch(clearWorkspaceError());

    try {
      showToast(`Creating "${trimmed}"...`, 'info', 2500);
      await dispatch(createAndStartProject({ title: trimmed })).unwrap();
      showToast('Project & Sandbox initialized successfully!', 'success');
    } catch (err) {
      showToast(err || 'Failed to initialize project', 'error');
    }
  };

  const handleStartExistingProject = async (project) => {
    if (isProcessing) return;
    dispatch(setSelectedProjectId(project._id));
    setStartingProjectId(project._id);
    dispatch(clearWorkspaceError());

    try {
      showToast(`Starting sandbox for "${project.title}"...`, 'info', 2500);
      await dispatch(startExistingProject({ projectId: project._id, projectName: project.title })).unwrap();
      showToast('Sandbox is ready!', 'success');
    } catch (err) {
      showToast(err || 'Failed to start sandbox', 'error');
    } finally {
      setStartingProjectId(null);
    }
  };

  const filteredProjects = recentProjects.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (p.title && p.title.toLowerCase().includes(q)) || (p._id && p._id.toLowerCase().includes(q));
  });

  return (
    <div className="min-h-screen w-full bg-surface-base text-text-primary flex flex-col overflow-y-auto selection:bg-accent-subtle selection:text-accent-primary">
      {/* Top Header */}
      <header className="h-14 border-b border-subtle bg-surface-panel/80 backdrop-blur-md sticky top-0 z-20 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg border-2 border-accent text-accent-primary flex items-center justify-center font-bold text-xs tracking-tighter bg-accent-subtle/40">
            O
          </div>
          <span className="font-bold text-sm tracking-tight text-text-primary">
            ORVYN
          </span>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-surface-elevated text-text-muted border border-subtle">
            AI Studio
          </span>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="http://www.orvynai.dpdns.org"
            onClick={(e) => { e.preventDefault(); dispatch(fetchRecentProjects()); }}
            className="text-xs text-text-muted hover:text-text-primary transition-colors flex items-center gap-1.5"
            title="Refresh projects"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingProjects ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </a>

          <div className="h-4 w-px bg-surface-elevated" />

          {/* Theme Toggle Button */}
          <button
            onClick={() => dispatch(toggleTheme())}
            className="p-1.5 rounded-lg bg-surface-elevated hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-subtle transition-colors"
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

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 flex flex-col justify-center animate-in fade-in duration-300">
        {/* Hero Section */}
        <div className="text-center space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-subtle/60 border border-accent-border/40 text-accent-primary text-xs font-medium mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Generation AI Development IDE</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-text-primary">
            What are we building today?
          </h1>
          <p className="text-sm sm:text-base text-text-secondary max-w-lg mx-auto font-normal">
            Create a project and start building with AI.
          </p>
        </div>

        {/* Project Creator Form Card */}
        <div className="w-full bg-surface-panel border border-subtle rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all duration-200">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-accent via-indigo-500 to-sky-400 opacity-80" />

          <form onSubmit={handleCreateProject} className="space-y-4">
            <div className="space-y-2">
              <label 
                htmlFor="projectNameInput"
                className="block text-xs font-semibold uppercase tracking-wider text-text-secondary"
              >
                Project Name
              </label>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    id="projectNameInput"
                    type="text"
                    value={projectNameInput}
                    onChange={(e) => {
                      setProjectNameInput(e.target.value);
                      if (validationError) setValidationError('');
                    }}
                    placeholder="Enter Project Name"
                    disabled={isProcessing}
                    autoFocus
                    className={`w-full px-4 py-3 rounded-xl bg-surface-elevated/70 border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all font-medium ${
                      validationError ? 'border-red-500 focus:ring-red-500/30' : 'border-subtle focus:border-accent'
                    } disabled:opacity-60`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-6 py-3 rounded-xl bg-accent text-white font-semibold text-sm hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-md shadow-accent/20 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shrink-0"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Initializing...</span>
                    </>
                  ) : (
                    <>
                      <span>Create & Start Building</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              {/* Validation error */}
              {validationError && (
                <p className="text-xs text-red-400 flex items-center gap-1.5 pt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{validationError}</span>
                </p>
              )}
            </div>

            {/* Quick Inspiration Chips */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-text-muted font-medium">Ideas:</span>
              {TEMPLATE_SUGGESTIONS.map((template) => (
                <button
                  key={template}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => {
                    setProjectNameInput(template);
                    setValidationError('');
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-surface-elevated hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-subtle transition-colors cursor-pointer"
                >
                  {template}
                </button>
              ))}
            </div>

            {/* Live Progress Feedback Bar */}
            {isProcessing && (
              <div className="mt-4 p-3.5 rounded-xl bg-accent-subtle/50 border border-accent-border/30 flex items-center gap-3 animate-in fade-in">
                <Loader2 className="w-4 h-4 text-accent-primary animate-spin shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-accent-primary">
                    {currentStep || 'Setting up your development container...'}
                  </p>
                  <p className="text-[11px] text-text-secondary truncate mt-0.5">
                    Provisioning isolated pod, preview route, and WebSocket agent...
                  </p>
                </div>
              </div>
            )}

            {/* Error display with Retry */}
            {workspaceError && !isProcessing && (
              <div className="mt-4 p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 flex items-start justify-between gap-3 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-red-300">
                      Initialization Error
                    </p>
                    <p className="text-xs text-red-300/80 leading-relaxed break-words">
                      {workspaceError}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCreateProject}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-900/60 hover:bg-red-900 text-red-100 border border-red-500/40 transition-colors shrink-0"
                >
                  Retry
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Recent Projects Section */}
        <section className="mt-12 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-text-secondary" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
                Recent Projects
              </h2>
              {recentProjects.length > 0 && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-elevated text-text-muted border border-subtle">
                  {recentProjects.length}
                </span>
              )}
            </div>

            {/* Search filter if more than 3 projects */}
            {recentProjects.length > 3 && (
              <div className="relative w-48 sm:w-60">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter projects..."
                  className="w-full pl-8 pr-3 py-1 text-xs rounded-lg bg-surface-panel border border-subtle text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
            )}
          </div>

          {/* Skeleton Loaders */}
          {isLoadingProjects && recentProjects.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div 
                  key={i} 
                  className="p-4 rounded-xl border border-subtle bg-surface-panel space-y-3 animate-pulse"
                >
                  <div className="h-4 bg-surface-elevated rounded w-2/3" />
                  <div className="h-3 bg-surface-elevated rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : projectsError ? (
            <div className="p-6 rounded-xl border border-red-500/20 bg-surface-panel text-center space-y-2">
              <AlertCircle className="w-6 h-6 text-red-400 mx-auto" />
              <p className="text-xs font-medium text-text-primary">Failed to load recent projects</p>
              <p className="text-xs text-text-muted">{projectsError}</p>
              <button
                onClick={() => dispatch(fetchRecentProjects())}
                className="mt-2 px-3 py-1 text-xs rounded-lg bg-surface-elevated hover:bg-surface-subtle text-text-primary border border-subtle"
              >
                Try Again
              </button>
            </div>
          ) : recentProjects.length === 0 ? (
            /* Empty State */
            <div className="p-10 rounded-2xl border border-dashed border-subtle bg-surface-panel/40 text-center flex flex-col items-center justify-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-subtle flex items-center justify-center text-text-muted">
                <Layers className="w-6 h-6 stroke-1 text-text-muted" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-text-primary">
                  No projects yet. Create your first project to get started.
                </p>
                <p className="text-xs text-text-muted max-w-sm">
                  Enter a project name above to immediately spin up a cloud sandbox container with AI coding assistant.
                </p>
              </div>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="p-8 rounded-xl border border-subtle bg-surface-panel/40 text-center text-xs text-text-muted">
              No projects found matching &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            /* Projects Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredProjects.map((project) => {
                const projectDate = getProjectDate(project);
                const isStartingThis = startingProjectId === project._id;
                const isSelected = selectedProjectId === project._id;

                return (
                  <div
                    key={project._id}
                    onClick={() => dispatch(setSelectedProjectId(project._id))}
                    className={`group relative p-4 rounded-xl border bg-surface-panel transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 hover:border-accent-border hover:shadow-md ${
                      isSelected
                        ? 'border-accent bg-accent-subtle/20 ring-1 ring-accent'
                        : 'border-subtle'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Code2 className="w-4 h-4 text-accent-primary shrink-0" />
                          <h3 className="text-sm font-bold text-text-primary truncate">
                            {project.title || 'Untitled Project'}
                          </h3>
                        </div>

                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-accent shrink-0 mt-1" />
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-text-muted font-mono">
                        {projectDate && (
                          <span className="flex items-center gap-1 font-sans">
                            <Clock className="w-3 h-3 text-text-muted" />
                            {formatRelativeTime(projectDate)}
                          </span>
                        )}
                        <span className="truncate opacity-70">
                          ID: {project._id.substring(0, 10)}...
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-subtle-faint flex items-center justify-between">
                      <span className="text-[11px] font-medium text-text-muted group-hover:text-text-secondary transition-colors">
                        Ready to launch
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartExistingProject(project);
                        }}
                        disabled={isProcessing}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface-elevated hover:bg-accent hover:text-white text-text-primary border border-subtle transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isStartingThis ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Starting...</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>Open in IDE</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="py-6 border-t border-subtle text-center text-xs text-text-muted font-medium">
        Orvyn AI Workspace &bull; Cloud Sandbox Environment
      </footer>
    </div>
  );
}
