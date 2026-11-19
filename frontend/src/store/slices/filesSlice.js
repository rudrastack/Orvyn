import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { listProjectFiles, readProjectFile, updateProjectFiles } from '../../services/api';
import { buildFileTree } from '../../utils/fileTree';

const initialState = {
  files: [],
  fileTree: [],
  selectedFile: null,
  selectedFileContent: null,
  isFileModalOpen: false, // Explicit modal viewer open state
  openTabs: [], // array of open file paths
  activeTab: null, // current active file path
  fileBuffers: {}, // { [filePath]: string } (current edited text)
  dirtyTabs: {}, // { [filePath]: boolean } (true if unsaved changes exist)
  isLoadingFiles: false,
  isLoadingContent: false,
  isUpdating: false,
  error: null
};

export const fetchFiles = createAsyncThunk(
  'files/fetchFiles',
  async (agentUrl, { rejectWithValue }) => {
    try {
      const fileList = await listProjectFiles(agentUrl);
      return fileList;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to list files');
    }
  }
);

export const fetchFileContent = createAsyncThunk(
  'files/fetchFileContent',
  async ({ agentUrl, filePath }, { rejectWithValue }) => {
    try {
      const content = await readProjectFile(agentUrl, filePath);
      return { filePath, content };
    } catch (err) {
      return rejectWithValue({ filePath, error: err.message || 'Failed to read file' });
    }
  }
);

export const saveFileContent = createAsyncThunk(
  'files/saveFileContent',
  async ({ agentUrl, filePath, content }, { rejectWithValue }) => {
    try {
      const normalizedPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
      await updateProjectFiles(agentUrl, [{ file: normalizedPath, content }]);
      return { filePath, content };
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update file');
    }
  }
);

export const filesSlice = createSlice({
  name: 'files',
  initialState,
  reducers: {
    selectFile: (state, action) => {
      const filePath = action.payload;
      state.selectedFile = filePath;
      state.isFileModalOpen = true;
    },
    openFileModal: (state, action) => {
      const filePath = action.payload;
      state.selectedFile = filePath;
      state.isFileModalOpen = true;
    },
    closeFileModal: (state) => {
      state.selectedFile = null;
      state.isFileModalOpen = false;
    },
    openTab: (state, action) => {
      const filePath = action.payload;
      if (!filePath) return;
      if (!state.openTabs.includes(filePath)) {
        state.openTabs.push(filePath);
      }
      state.activeTab = filePath;
    },
    closeTab: (state, action) => {
      const filePath = action.payload;
      const index = state.openTabs.indexOf(filePath);
      if (index === -1) return;

      state.openTabs = state.openTabs.filter((t) => t !== filePath);
      delete state.dirtyTabs[filePath];
      delete state.fileBuffers[filePath];

      if (state.activeTab === filePath) {
        if (state.openTabs.length > 0) {
          const nextIndex = Math.min(index, state.openTabs.length - 1);
          state.activeTab = state.openTabs[nextIndex];
        } else {
          state.activeTab = null;
        }
      }
    },
    setActiveTab: (state, action) => {
      const filePath = action.payload;
      state.activeTab = filePath;
      if (filePath && !state.openTabs.includes(filePath)) {
        state.openTabs.push(filePath);
      }
    },
    updateFileBuffer: (state, action) => {
      const { filePath, content } = action.payload;
      state.fileBuffers[filePath] = content;
      state.dirtyTabs[filePath] = true;
    },
    discardFileChanges: (state, action) => {
      const filePath = action.payload;
      delete state.dirtyTabs[filePath];
      delete state.fileBuffers[filePath];
    },
    clearSelectedFile: (state) => {
      state.selectedFile = null;
      state.isFileModalOpen = false;
    },
    clearFiles: (state) => {
      state.files = [];
      state.fileTree = [];
      state.selectedFile = null;
      state.selectedFileContent = null;
      state.isFileModalOpen = false;
      state.openTabs = [];
      state.activeTab = null;
      state.fileBuffers = {};
      state.dirtyTabs = {};
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // fetchFiles
      .addCase(fetchFiles.pending, (state) => {
        state.isLoadingFiles = true;
        state.error = null;
      })
      .addCase(fetchFiles.fulfilled, (state, action) => {
        state.isLoadingFiles = false;
        state.files = action.payload;
        state.fileTree = buildFileTree(action.payload);
        state.error = null;
      })
      .addCase(fetchFiles.rejected, (state, action) => {
        state.isLoadingFiles = false;
        state.error = action.payload || 'Failed to list files';
      })

      // fetchFileContent
      .addCase(fetchFileContent.pending, (state) => {
        state.isLoadingContent = true;
      })
      .addCase(fetchFileContent.fulfilled, (state, action) => {
        state.isLoadingContent = false;
        const { filePath, content } = action.payload;
        state.selectedFileContent = content;
        if (!state.openTabs.includes(filePath)) {
          state.openTabs.push(filePath);
        }
        state.fileBuffers[filePath] = content;
        state.dirtyTabs[filePath] = false;
      })
      .addCase(fetchFileContent.rejected, (state, action) => {
        state.isLoadingContent = false;
        const filePath = action.payload?.filePath;
        const errorMsg = `// Error loading file: ${action.payload?.error || 'Unable to read file'}`;
        state.selectedFileContent = errorMsg;
        if (filePath) {
          state.fileBuffers[filePath] = errorMsg;
        }
      })

      // saveFileContent
      .addCase(saveFileContent.pending, (state) => {
        state.isUpdating = true;
      })
      .addCase(saveFileContent.fulfilled, (state, action) => {
        state.isUpdating = false;
        const { filePath, content } = action.payload;
        state.selectedFileContent = content;
        state.fileBuffers[filePath] = content;
        state.dirtyTabs[filePath] = false;
      })
      .addCase(saveFileContent.rejected, (state, action) => {
        state.isUpdating = false;
        state.error = action.payload || 'Failed to save file';
      });
  }
});

export const {
  selectFile,
  openFileModal,
  closeFileModal,
  openTab,
  closeTab,
  setActiveTab,
  updateFileBuffer,
  discardFileChanges,
  clearSelectedFile,
  clearFiles
} = filesSlice.actions;

export default filesSlice.reducer;
