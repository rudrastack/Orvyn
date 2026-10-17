/**
 * Converts a flat array of file paths into a nested directory tree.
 * Example input: ['package.json', 'src/App.jsx', 'src/assets/logo.png']
 */
export function buildFileTree(files) {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }

  const root = {
    name: 'root',
    path: '',
    isDir: true,
    children: {}
  };

  for (const rawPath of files) {
    if (!rawPath || typeof rawPath !== 'string') continue;
    
    // Normalize path: strip leading slashes
    const cleanPath = rawPath.replace(/^\/+/, '');
    const parts = cleanPath.split('/');

    let current = root;
    let accumulatedPath = '';

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      accumulatedPath = accumulatedPath ? `${accumulatedPath}/${part}` : part;
      const isFile = i === parts.length - 1;

      if (!current.children[part]) {
        current.children[part] = {
          name: part,
          path: accumulatedPath,
          isDir: !isFile,
          children: isFile ? null : {}
        };
      }

      current = current.children[part];
    }
  }

  // Recursively convert children object map to sorted array
  function formatNode(node) {
    if (!node.isDir) {
      return {
        name: node.name,
        path: node.path,
        isDir: false
      };
    }

    const childrenArray = Object.values(node.children || {}).map(formatNode);

    // Sort: directories first, then alphabetical
    childrenArray.sort((a, b) => {
      if (a.isDir && !b.isDir) return -1;
      if (!a.isDir && b.isDir) return 1;
      return a.name.localeCompare(b.name);
    });

    return {
      name: node.name,
      path: node.path,
      isDir: true,
      children: childrenArray
    };
  }

  return Object.values(root.children).map(formatNode).sort((a, b) => {
    if (a.isDir && !b.isDir) return -1;
    if (!a.isDir && b.isDir) return 1;
    return a.name.localeCompare(b.name);
  });
}
