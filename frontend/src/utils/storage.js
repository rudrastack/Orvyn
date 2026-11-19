// LocalStorage persistence helpers for theme and active workspace session

const THEME_KEY = 'orvyn_theme';
const WORKSPACE_KEY = 'orvyn_active_workspace';

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch (e) {
    console.warn('Failed to read theme from localStorage', e);
  }
  if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'dark'; // Default to dark for modern developer workspace
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (e) {
    console.warn('Failed to save theme to localStorage', e);
  }
}

export function getSavedWorkspace() {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.sandboxId || parsed.projectId)) {
      return parsed;
    }
  } catch (e) {
    console.warn('Failed to restore workspace from localStorage', e);
  }
  return null;
}

export function saveWorkspace(workspaceData) {
  try {
    if (!workspaceData) {
      localStorage.removeItem(WORKSPACE_KEY);
    } else {
      localStorage.setItem(
        WORKSPACE_KEY,
        JSON.stringify({
          projectId: workspaceData.projectId || null,
          projectName: workspaceData.projectName || workspaceData.title || null,
          sandboxId: workspaceData.sandboxId || null,
          previewUrl: workspaceData.previewUrl || null,
          agentUrl: workspaceData.agentUrl || null,
          savedAt: Date.now()
        })
      );
    }
  } catch (e) {
    console.warn('Failed to save workspace to localStorage', e);
  }
}

export function clearSavedWorkspace() {
  try {
    localStorage.removeItem(WORKSPACE_KEY);
  } catch (e) {
    console.warn('Failed to clear workspace from localStorage', e);
  }
}
