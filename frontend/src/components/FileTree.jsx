import { useState } from 'react';
import { 
  Folder, 
  FolderOpen, 
  FileCode, 
  FileText, 
  FileJson, 
  Image as ImageIcon, 
  File, 
  ChevronRight, 
  ChevronDown 
} from 'lucide-react';

function getFileIcon(name) {
  const ext = name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jsx':
    case 'js':
    case 'tsx':
    case 'ts':
      return <FileCode className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    case 'css':
    case 'scss':
      return <FileCode className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    case 'json':
      return <FileJson className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    case 'html':
      return <FileText className="w-3.5 h-3.5 text-orange-400 shrink-0" />;
    case 'svg':
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'ico':
      return <ImageIcon className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
    case 'md':
      return <FileText className="w-3.5 h-3.5 text-text-muted shrink-0" />;
    default:
      return <File className="w-3.5 h-3.5 text-text-muted shrink-0" />;
  }
}

function TreeNode({ node, level = 0, selectedFile, onSelectFile }) {
  const [isOpen, setIsOpen] = useState(true);

  if (node.isDir) {
    return (
      <div className="select-none">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center gap-1.5 px-2 py-2 md:py-1 min-h-[36px] md:min-h-0 text-[13px] md:text-xs text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded transition-colors text-left cursor-pointer"
          style={{ paddingLeft: `${level * 12 + 8}px` }}
        >
          {isOpen ? (
            <ChevronDown className="w-3 h-3 text-text-muted shrink-0" />
          ) : (
            <ChevronRight className="w-3 h-3 text-text-muted shrink-0" />
          )}
          {isOpen ? (
            <FolderOpen className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
          ) : (
            <Folder className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
          )}
          <span className="truncate font-medium">{node.name}</span>
        </button>

        {isOpen && node.children && (
          <div className="flex flex-col">
            {node.children.map((child) => (
              <TreeNode
                key={child.path}
                node={child}
                level={level + 1}
                selectedFile={selectedFile}
                onSelectFile={onSelectFile}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isSelected = selectedFile === node.path;

  return (
    <button
      type="button"
      onClick={() => onSelectFile(node.path)}
      className={`w-full flex items-center gap-1.5 px-2 py-2 md:py-1 min-h-[36px] md:min-h-0 text-[13px] md:text-xs rounded transition-colors text-left cursor-pointer ${
        isSelected
          ? 'bg-accent-subtle text-accent-primary font-medium border-l-2 border-accent'
          : 'text-text-secondary hover:text-text-primary hover:bg-surface-elevated'
      }`}
      style={{ paddingLeft: `${level * 12 + 18}px` }}
      title={node.path}
    >
      {getFileIcon(node.name)}
      <span className="truncate">{node.name}</span>
    </button>
  );
}

export default function FileTree({ tree, selectedFile, onSelectFile }) {
  if (!tree || tree.length === 0) {
    return null;
  }

  return (
    <div className="py-1">
      {tree.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          selectedFile={selectedFile}
          onSelectFile={onSelectFile}
        />
      ))}
    </div>
  );
}
