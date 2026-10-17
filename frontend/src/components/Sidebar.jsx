import { useSelector, useDispatch } from 'react-redux';
import { fetchFiles, fetchFileContent } from '../store/slices/filesSlice';
import FileTree from './FileTree';
import { RefreshCw, FolderTree, AlertCircle, Sparkles } from 'lucide-react';

export default function Sidebar() {
  const dispatch = useDispatch();
  const agentUrl = useSelector((state) => state.workspace.agentUrl);
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const fileTree = useSelector((state) => state.files.fileTree);
  const selectedFile = useSelector((state) => state.files.selectedFile);
  const isLoadingFiles = useSelector((state) => state.files.isLoadingFiles);
  const filesError = useSelector((state) => state.files.error);

  const handleRefreshFiles = () => {
    if (agentUrl) {
      dispatch(fetchFiles(agentUrl));
    }
  };

  const handleSelectFile = (filePath) => {
    if (agentUrl && filePath) {
      dispatch(fetchFileContent({ agentUrl, filePath }));
    }
  };

  return (
    <aside className="w-60 md:w-64 h-full border-r border-subtle bg-surface-panel flex flex-col shrink-0 select-none">
      {/* Sidebar Header */}
      <div className="h-10 px-3 border-b border-subtle flex items-center justify-between text-xs text-text-secondary font-medium">
        <div className="flex items-center gap-1.5">
          <FolderTree className="w-3.5 h-3.5 text-text-muted" />
          <span>Files Explorer</span>
        </div>

        {sandboxId && (
          <button
            onClick={handleRefreshFiles}
            disabled={isLoadingFiles}
            className="p-1 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors disabled:opacity-50"
            title="Refresh files"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {/* Sidebar Content */}
      <div className="flex-1 overflow-y-auto px-1 py-1">
        {!sandboxId ? (
          <div className="p-4 text-center text-xs text-text-muted flex flex-col items-center justify-center h-48 gap-2">
            <Sparkles className="w-6 h-6 text-text-muted/60 stroke-1" />
            <p className="font-medium text-text-secondary">No Active Project</p>
            <p className="leading-relaxed">
              Describe an idea in the chat to spin up a sandbox and generate files.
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
              className="mt-1 px-2.5 py-1 text-xs rounded bg-surface-elevated hover:bg-surface-subtle text-text-primary border border-subtle"
            >
              Retry
            </button>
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
