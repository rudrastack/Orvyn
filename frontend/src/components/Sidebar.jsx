import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchFiles, fetchFileContent, openTab } from '../store/slices/filesSlice';
import { setActiveMobileTab } from '../store/slices/uiSlice';
import FileTree from './FileTree';
import { 
  RefreshCw, 
  FolderTree, 
  AlertCircle, 
  Sparkles, 
  Search, 
  X,
  FileCode
} from 'lucide-react';

export default function Sidebar() {
  const dispatch = useDispatch();
  const agentUrl = useSelector((state) => state.workspace.agentUrl);
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const fileTree = useSelector((state) => state.files.fileTree);
  const files = useSelector((state) => state.files.files);
  const selectedFile = useSelector((state) => state.files.activeTab || state.files.selectedFile);
  const isLoadingFiles = useSelector((state) => state.files.isLoadingFiles);
  const filesError = useSelector((state) => state.files.error);

  const [filterQuery, setFilterQuery] = useState('');

  const handleRefreshFiles = () => {
    if (agentUrl) {
      dispatch(fetchFiles(agentUrl));
    }
  };

  const handleSelectFile = (filePath) => {
    if (agentUrl && filePath) {
      dispatch(openTab(filePath));
      dispatch(fetchFileContent({ agentUrl, filePath }));
      // On mobile switch to editor view
      dispatch(setActiveMobileTab('editor'));
    }
  };

  // Filtered flat list if user is searching
  const filteredFiles = filterQuery.trim()
    ? files.filter((f) => f.toLowerCase().includes(filterQuery.toLowerCase()))
    : null;

  return (
    <aside className="w-60 md:w-64 h-full border-r border-subtle bg-surface-panel flex flex-col shrink-0 select-none">
      {/* Sidebar Header */}
      <div className="h-10 px-3 border-b border-subtle flex items-center justify-between text-xs text-text-secondary font-medium">
        <div className="flex items-center gap-1.5">
          <FolderTree className="w-3.5 h-3.5 text-text-muted" />
          <span className="font-semibold text-text-primary">Explorer</span>
        </div>

        {sandboxId && (
          <button
            onClick={handleRefreshFiles}
            disabled={isLoadingFiles}
            className="p-1 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors disabled:opacity-50 cursor-pointer"
            title="Refresh files"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {/* Filter / Search input when files exist */}
      {sandboxId && files && files.length > 5 && (
        <div className="p-2 border-b border-subtle-faint">
          <div className="relative">
            <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search files..."
              className="w-full pl-6 pr-6 py-1 text-[11px] rounded bg-surface-elevated border border-subtle text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
            {filterQuery && (
              <button
                onClick={() => setFilterQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary p-0.5"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Sidebar Content */}
      <div className="flex-1 overflow-y-auto px-1 py-1">
        {!sandboxId ? (
          <div className="p-4 text-center text-xs text-text-muted flex flex-col items-center justify-center h-48 gap-2">
            <Sparkles className="w-6 h-6 text-text-muted/60 stroke-1" />
            <p className="font-medium text-text-secondary">No Active Project</p>
            <p className="leading-relaxed text-[11px]">
              Start a sandbox to explore workspace files.
            </p>
          </div>
        ) : isLoadingFiles && (!fileTree || fileTree.length === 0) ? (
          <div className="p-3 space-y-2">
            <div className="h-4 bg-surface-elevated rounded animate-pulse w-3/4" />
            <div className="h-4 bg-surface-elevated rounded animate-pulse w-1/2" />
            <div className="h-4 bg-surface-elevated rounded animate-pulse w-5/6" />
            <div className="h-4 bg-surface-elevated rounded animate-pulse w-2/3" />
          </div>
        ) : filesError ? (
          <div className="p-4 text-xs text-center text-text-muted flex flex-col items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <span className="text-red-400 font-medium">Failed to load files</span>
            <p className="text-[11px] leading-relaxed break-words">{filesError}</p>
            <button
              onClick={handleRefreshFiles}
              className="mt-1 px-2.5 py-1 text-xs rounded bg-surface-elevated hover:bg-surface-subtle text-text-primary border border-subtle cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : filteredFiles ? (
          /* Search results view */
          <div className="space-y-0.5">
            {filteredFiles.length === 0 ? (
              <div className="p-3 text-[11px] text-text-muted text-center">
                No files matching &ldquo;{filterQuery}&rdquo;
              </div>
            ) : (
              filteredFiles.map((f) => (
                <button
                  key={f}
                  onClick={() => handleSelectFile(f)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded text-left transition-colors truncate ${
                    selectedFile === f
                      ? 'bg-accent-subtle text-accent-primary font-medium'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-elevated'
                  }`}
                  title={f}
                >
                  <FileCode className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span className="truncate">{f}</span>
                </button>
              ))
            )}
          </div>
        ) : fileTree && fileTree.length > 0 ? (
          <FileTree
            tree={fileTree}
            selectedFile={selectedFile}
            onSelectFile={handleSelectFile}
          />
        ) : (
          <div className="p-4 text-xs text-text-muted text-center">
            No files found in workspace.
          </div>
        )}
      </div>
    </aside>
  );
}
