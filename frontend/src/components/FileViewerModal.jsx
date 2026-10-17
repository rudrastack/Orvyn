import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { clearSelectedFile, saveFileContent } from '../store/slices/filesSlice';
import { X, Copy, Check, Save, FileCode, Loader2 } from 'lucide-react';

function CodeEditorView({ filePath, initialContent, onSave, isUpdating, onClose }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editableContent, setEditableContent] = useState(initialContent || '');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const textToCopy = isEditing ? editableContent : (initialContent || '');
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveClick = async () => {
    await onSave(editableContent);
    setIsEditing(false);
  };

  const lines = (isEditing ? editableContent : (initialContent || '')).split('\n');

  return (
    <div className="w-full max-w-4xl h-[82vh] bg-surface-panel border border-subtle rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      {/* Header */}
      <div className="h-12 px-4 border-b border-subtle flex items-center justify-between bg-surface-elevated/50 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode className="w-4 h-4 text-accent-primary shrink-0" />
          <span className="text-xs font-semibold text-text-primary truncate">
            {filePath}
          </span>
          {isEditing && (
            <span className="text-[10px] uppercase font-bold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
              Editing
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!isEditing ? (
            <button
              onClick={() => {
                setEditableContent(initialContent || '');
                setIsEditing(true);
              }}
              className="px-2.5 py-1 text-xs font-medium rounded bg-surface-panel hover:bg-surface-elevated text-text-secondary border border-subtle transition-colors"
            >
              Edit
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditableContent(initialContent || '');
                }}
                className="px-2.5 py-1 text-xs font-medium rounded bg-surface-panel hover:bg-surface-elevated text-text-secondary border border-subtle transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveClick}
                disabled={isUpdating}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded bg-accent-primary text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save</span>
              </button>
            </>
          )}

          <button
            onClick={handleCopy}
            className="p-1.5 rounded hover:bg-surface-elevated text-text-secondary hover:text-text-primary transition-colors"
            title="Copy content"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-surface-elevated text-text-secondary hover:text-text-primary transition-colors"
            title="Close viewer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-auto bg-code-bg text-text-primary font-mono text-xs p-4 leading-relaxed">
        {isEditing ? (
          <textarea
            value={editableContent}
            onChange={(e) => setEditableContent(e.target.value)}
            className="w-full h-full bg-transparent font-mono text-xs resize-none outline-none text-text-primary"
            spellCheck={false}
          />
        ) : (
          <div className="table w-full">
            {lines.map((line, idx) => (
              <div key={idx} className="table-row hover:bg-surface-elevated/40">
                <span className="table-cell select-none pr-4 text-right text-text-muted/60 text-[11px] w-10">
                  {idx + 1}
                </span>
                <span className="table-cell whitespace-pre-wrap break-all">
                  {line || '\n'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function FileViewerModal() {
  const dispatch = useDispatch();
  const selectedFile = useSelector((state) => state.files.selectedFile);
  const selectedFileContent = useSelector((state) => state.files.selectedFileContent);
  const isLoadingContent = useSelector((state) => state.files.isLoadingContent);
  const isUpdating = useSelector((state) => state.files.isUpdating);
  const agentUrl = useSelector((state) => state.workspace.agentUrl);

  if (!selectedFile) return null;

  const handleSave = async (content) => {
    if (!agentUrl || !selectedFile) return;
    await dispatch(
      saveFileContent({
        agentUrl,
        filePath: selectedFile,
        content
      })
    );
  };

  const handleClose = () => {
    dispatch(clearSelectedFile());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      {isLoadingContent ? (
        <div className="w-full max-w-md p-6 bg-surface-panel border border-subtle rounded-xl shadow-2xl flex items-center justify-center gap-3 text-text-secondary text-xs">
          <Loader2 className="w-5 h-5 animate-spin text-accent-primary" />
          <span>Loading file content for {selectedFile}...</span>
        </div>
      ) : (
        <CodeEditorView
          key={selectedFile}
          filePath={selectedFile}
          initialContent={selectedFileContent}
          onSave={handleSave}
          isUpdating={isUpdating}
          onClose={handleClose}
        />
      )}
    </div>
  );
}
