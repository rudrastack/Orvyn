import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { createSandbox } from '../../services/api';
import { saveWorkspace, clearSavedWorkspace, getSavedWorkspace } from '../../utils/storage';

const saved = getSavedWorkspace();

const initialState = {
  sandboxId: saved?.sandboxId || null,
  previewUrl: saved?.previewUrl || null,
  agentUrl: saved?.agentUrl || null,
  status: saved ? 'ready' : 'idle', // 'idle' | 'starting' | 'ready' | 'error'
  error: null,
  projectName: 'New Project'
};

export const startSandbox = createAsyncThunk(
  'workspace/startSandbox',
  async (_, { rejectWithValue }) => {
    try {
      const data = await createSandbox();
      saveWorkspace(data);
      return data;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to start sandbox');
    }
  }
);

export const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setWorkspace: (state, action) => {
      const { sandboxId, previewUrl, agentUrl, projectName } = action.payload;
      state.sandboxId = sandboxId;
      state.previewUrl = previewUrl;
      state.agentUrl = agentUrl;
      state.status = 'ready';
      state.error = null;
      if (projectName) state.projectName = projectName;
      saveWorkspace({ sandboxId, previewUrl, agentUrl });
    },
    setProjectName: (state, action) => {
      state.projectName = action.payload;
    },
    setWorkspaceStatus: (state, action) => {
      state.status = action.payload;
    },
    setWorkspaceError: (state, action) => {
      state.error = action.payload;
      state.status = 'error';
    },
    resetWorkspace: (state) => {
      state.sandboxId = null;
      state.previewUrl = null;
      state.agentUrl = null;
      state.status = 'idle';
      state.error = null;
      state.projectName = 'New Project';
      clearSavedWorkspace();
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(startSandbox.pending, (state) => {
        state.status = 'starting';
        state.error = null;
      })
      .addCase(startSandbox.fulfilled, (state, action) => {
        state.status = 'ready';
        state.sandboxId = action.payload.sandboxId;
        state.previewUrl = action.payload.previewUrl;
        state.agentUrl = action.payload.agentUrl;
        state.error = null;
      })
      .addCase(startSandbox.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.payload || 'Failed to start sandbox';
      });
  }
});

export const {
  setWorkspace,
  setProjectName,
  setWorkspaceStatus,
  setWorkspaceError,
  resetWorkspace
} = workspaceSlice.actions;

export default workspaceSlice.reducer;
