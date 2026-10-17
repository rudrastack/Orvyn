import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { listProjectFiles, readProjectFile, updateProjectFiles } from '../../services/api';
import { buildFileTree } from '../../utils/fileTree';

const initialState = {
  files: [],
  fileTree: [],
  selectedFile: null,
  selectedFileContent: null,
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
      state.selectedFile = action.payload;
    },
    clearSelectedFile: (state) => {
      state.selectedFile = null;
      state.selectedFileContent = null;
    },
    clearFiles: (state) => {
      state.files = [];
      state.fileTree = [];
      state.selectedFile = null;
      state.selectedFileContent = null;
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
        state.selectedFile = action.payload.filePath;
        state.selectedFileContent = action.payload.content;
      })
      .addCase(fetchFileContent.rejected, (state, action) => {
        state.isLoadingContent = false;
        state.selectedFileContent = `// Error loading file: ${action.payload?.error || 'Unable to read file'}`;
      })
      // saveFileContent
      .addCase(saveFileContent.pending, (state) => {
        state.isUpdating = true;
      })
      .addCase(saveFileContent.fulfilled, (state, action) => {
        state.isUpdating = false;
        state.selectedFileContent = action.payload.content;
      })
      .addCase(saveFileContent.rejected, (state, action) => {
        state.isUpdating = false;
        state.error = action.payload || 'Failed to save file';
      });
  }
});

export const { selectFile, clearSelectedFile, clearFiles } = filesSlice.actions;

export default filesSlice.reducer;
