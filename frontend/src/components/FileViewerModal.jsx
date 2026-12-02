import { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { clearSelectedFile, saveFileContent } from '../store/slices/filesSlice';
import { 
  X, 
  Copy, 
  Check, 
  Save, 
  FileCode, 
  Loader2, 
  Edit3, 
  RotateCcw,
  FileText,
  FileJson,
  Image as ImageIcon,
  File
} from 'lucide-react';

function getFileIcon(path) {
  if (!path) return <File className="w-4 h-4 text-text-muted shrink-0" />;
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jsx':
    case 'js':
    case 'tsx':
    case 'ts':
      return <FileCode className="w-4 h-4 text-blue-400 shrink-0" />;
    case 'css':
    case 'scss':
      return <FileCode className="w-4 h-4 text-amber-400 shrink-0" />;
    case 'json':
      return <FileJson className="w-4 h-4 text-emerald-400 shrink-0" />;
    case 'html':
      return <FileText className="w-4 h-4 text-orange-400 shrink-0" />;
    case 'svg':
    case 'png':
    case 'jpg':
      return <ImageIcon className="w-4 h-4 text-purple-400 shrink-0" />;
    default:
      return <FileText className="w-4 h-4 text-text-muted shrink-0" />;
  }
}

function CodeEditorView({ filePath, initialContent, onSave, isUpdating, onClose }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editBuffer, setEditBuffer] = useState(null);
  const [copied, setCopied] = useState(false);

  const textareaRef = useRef(null);
  const lineNumbersRef = useRef(null);

  // Derived content: user edits if present, otherwise initial content
  const editableContent = editBuffer !== null ? editBuffer : (initialContent || '');

  // Escape key handler to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleCopy = () => {
    navigator.clipboard.writeText(editableContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveClick = async () => {
    await onSave(editableContent);
    setEditBuffer(null);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditBuffer(null);
    setIsEditing(false);
  };

  const lines = editableContent.split('\n');
  const lineCount = Math.max(lines.length, 1);

  // Sync line numbers scroll with textarea scroll in edit mode
  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  // Tab key indents with 2 spaces
  const handleKeyDownInTextarea = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const val = e.target.value;
      const nextVal = val.substring(0, start) + '  ' + val.substring(end);
      setEditBuffer(nextVal);
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
        }
      }, 0);
    }
  };

  return (
    <div 
      onClick={(e) => e.stopPropagation()} 
      className="w-full max-w-4xl h-[88dvh] sm:h-[82dvh] bg-surface-panel border border-subtle rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 select-none"
    >
      {/* Header */}
      <div className="h-13 px-3 sm:px-4 border-b border-subtle flex items-center justify-between gap-2 bg-surface-elevated/40 shrink-0">
        <div className="flex items-center gap-2 min-w-0 pr-1">
          {getFileIcon(filePath)}
          <span className="text-xs font-semibold text-text-primary truncate">
            {filePath}
          </span>
          {isEditing ? (
            <span className="hidden sm:inline-flex text-[10px] uppercase font-bold tracking-wider text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20 shrink-0">
              Editing
            </span>
          ) : (
            <span className="hidden sm:inline-flex text-[10px] uppercase font-medium tracking-wider text-text-muted bg-surface-elevated px-2 py-0.5 rounded-full border border-subtle shrink-0">
              Read Only
            </span>
          )}
        </div>

        {/* Action Controls - Evenly Sized and Aligned */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isEditing ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditBuffer(initialContent || '');
                  setIsEditing(true);
                }}
                className="h-8 px-2.5 sm:px-3 rounded-lg text-xs font-medium bg-surface-panel hover:bg-surface-elevated text-text-secondary hover:text-text-primary border border-subtle transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                title="Edit this file"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="hidden sm:inline-flex h-8 px-3 rounded-lg text-xs font-medium bg-surface-panel hover:bg-surface-elevated text-text-secondary hover:text-text-primary border border-subtle transition-colors items-center gap-1 cursor-pointer"
                title="Close viewer"
              >
                <span>Cancel</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="h-8 px-2.5 sm:px-3 rounded-lg text-xs font-medium bg-surface-panel hover:bg-surface-elevated text-text-secondary hover:text-text-primary border border-subtle transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                title="Cancel changes"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cancel Edit</span>
              </button>

              <button
                type="button"
                onClick={handleSaveClick}
                disabled={isUpdating}
                className="h-8 px-3 rounded-lg text-xs font-semibold bg-accent text-white hover:opacity-95 transition-opacity disabled:opacity-50 inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                title="Save changes"
              >
                {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save</span>
              </button>
            </>
          )}

          <div className="h-4 w-px bg-surface-elevated mx-0.5" />

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            className="h-8 w-8 rounded-lg bg-surface-panel hover:bg-surface-elevated text-text-secondary hover:text-text-primary border border-subtle transition-colors inline-flex items-center justify-center cursor-pointer shrink-0"
            title="Copy content"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {/* Close X Button */}
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-surface-panel hover:bg-surface-elevated text-text-secondary hover:text-text-primary border border-subtle transition-colors inline-flex items-center justify-center cursor-pointer shrink-0"
            title="Close viewer (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Content Body with Uniform Line Numbers in Both View and Edit Modes */}
      <div className="flex-1 flex overflow-hidden relative bg-code-bg text-text-primary font-mono text-xs">
        {/* Line Numbers Column */}
        <div
          ref={lineNumbersRef}
          className="w-12 py-3 bg-surface-panel/40 border-r border-subtle-faint text-right pr-3 select-none overflow-hidden text-text-muted/50 font-mono text-[11px] leading-5 shrink-0"
          aria-hidden="true"
        >
          {Array.from({ length: lineCount }).map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        {/* Code Content Area */}
        <div className="flex-1 relative h-full overflow-hidden">
          {isEditing ? (
            <textarea
              ref={textareaRef}
              value={editableContent}
              onChange={(e) => setEditBuffer(e.target.value)}
              onKeyDown={handleKeyDownInTextarea}
              onScroll={handleScroll}
              className="w-full h-full p-3 font-mono text-[12px] leading-5 bg-transparent text-text-primary resize-none outline-none overflow-auto whitespace-pre select-text"
              spellCheck={false}
              autoFocus
            />
          ) : (
            <div className="w-full h-full p-3 font-mono text-[12px] leading-5 overflow-auto whitespace-pre select-text text-text-primary">
              {lines.map((line, idx) => (
                <div key={idx} className="hover:bg-surface-elevated/40 px-1 -mx-1 rounded-xs">
                  {line || '\n'}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Bar */}
      <div className="h-9 px-4 bg-surface-panel border-t border-subtle flex items-center justify-between text-xs text-text-muted shrink-0">
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span>Lines: {lineCount}</span>
          <span>Chars: {editableContent.length}</span>
        </div>

        <div className="flex items-center gap-2">
          {isEditing && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="text-xs text-text-muted hover:text-text-primary underline cursor-pointer"
            >
              Discard edits
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 text-xs rounded-md bg-surface-elevated hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-subtle transition-colors cursor-pointer"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
}

export default function FileViewerModal() {
  const dispatch = useDispatch();
  const selectedFile = useSelector((state) => state.files.selectedFile);
  const isFileModalOpen = useSelector((state) => state.files.isFileModalOpen);
  const selectedFileContent = useSelector((state) => state.files.selectedFileContent);
  const isLoadingContent = useSelector((state) => state.files.isLoadingContent);
  const isUpdating = useSelector((state) => state.files.isUpdating);
  const agentUrl = useSelector((state) => state.workspace.agentUrl);

  // Only render modal when explicitly requested
  if (!isFileModalOpen || !selectedFile) return null;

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
    <div 
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      {isLoadingContent ? (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-4xl h-[88dvh] sm:h-[82dvh] bg-surface-panel border border-subtle rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header with working Cancel button while loading */}
          <div className="h-13 px-4 border-b border-subtle flex items-center justify-between bg-surface-elevated/40 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {getFileIcon(selectedFile)}
              <span className="text-xs font-semibold text-text-primary truncate">
                {selectedFile}
              </span>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="h-8 px-3 rounded-lg text-xs font-medium bg-surface-panel hover:bg-surface-elevated text-text-secondary hover:text-text-primary border border-subtle transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {/* Loading Body */}
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-text-secondary text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
            <span>Loading file content for {selectedFile}...</span>
          </div>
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
