import { createSlice } from '@reduxjs/toolkit';
import { getSavedTheme, saveTheme } from '../../utils/storage';

const initialTheme = getSavedTheme();

// Apply theme class to document element immediately
if (typeof document !== 'undefined') {
  if (initialTheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

const initialState = {
  theme: initialTheme, // 'dark' | 'light'
  activeMobileTab: 'editor', // 'editor' | 'preview' | 'chat'
  isSidebarOpen: true,
  isMobileExplorerOpen: false,
  isAiPanelOpen: false, // AI chat side panel in IDE
  ideLayout: 'split', // 'editor' | 'preview' | 'split'
  splitRatio: 50 // percentage for split view divider
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setTheme: (state, action) => {
      state.theme = action.payload;
      saveTheme(action.payload);
      if (typeof document !== 'undefined') {
        if (action.payload === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
    },
    toggleTheme: (state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      state.theme = next;
      saveTheme(next);
      if (typeof document !== 'undefined') {
        if (next === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
    },
    setActiveMobileTab: (state, action) => {
      state.activeMobileTab = action.payload;
    },
    toggleSidebar: (state) => {
      state.isSidebarOpen = !state.isSidebarOpen;
    },
    setSidebarOpen: (state, action) => {
      state.isSidebarOpen = action.payload;
    },
    toggleMobileExplorer: (state) => {
      state.isMobileExplorerOpen = !state.isMobileExplorerOpen;
    },
    setMobileExplorerOpen: (state, action) => {
      state.isMobileExplorerOpen = action.payload;
    },
    toggleAiPanel: (state) => {
      state.isAiPanelOpen = !state.isAiPanelOpen;
    },
    setAiPanelOpen: (state, action) => {
      state.isAiPanelOpen = action.payload;
    },
    setIdeLayout: (state, action) => {
      state.ideLayout = action.payload;
    },
    setSplitRatio: (state, action) => {
      state.splitRatio = Math.max(20, Math.min(80, action.payload));
    }
  }
});

export const {
  setTheme,
  toggleTheme,
  setActiveMobileTab,
  toggleSidebar,
  setSidebarOpen,
  toggleMobileExplorer,
  setMobileExplorerOpen,
  toggleAiPanel,
  setAiPanelOpen,
  setIdeLayout,
  setSplitRatio
} = uiSlice.actions;

export default uiSlice.reducer;
