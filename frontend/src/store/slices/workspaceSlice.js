import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { createProject, startSandbox, getRecentProjects } from '../../services/api';
import { saveWorkspace, clearSavedWorkspace, getSavedWorkspace } from '../../utils/storage';

const saved = getSavedWorkspace();

const initialState = {
  projectId: saved?.projectId || null,
  projectName: saved?.projectName || 'New Project',
  sandboxId: saved?.sandboxId || null,
  previewUrl: saved?.previewUrl || null,
  agentUrl: saved?.agentUrl || null,
  status: saved?.sandboxId ? 'ready' : 'idle', // 'idle' | 'creating' | 'starting' | 'ready' | 'error'
  currentStep: '',
  error: null,
  recentProjects: [],
  isLoadingProjects: false,
  projectsError: null,
  selectedProjectId: null,
  viewMode: saved?.sandboxId ? 'ide' : 'launcher' // 'launcher' | 'ide'
};

/**
 * Thunk to load recent projects from GET /api/sandbox/projects
 */
export const fetchRecentProjects = createAsyncThunk(
  'workspace/fetchRecentProjects',
  async (_, { rejectWithValue }) => {
    try {
      const data = await getRecentProjects();
      return data.projects || [];
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch projects');
    }
  }
);

/**
 * Thunk: Validates title, creates project via POST /api/sandbox/project,
 * then immediately provisions sandbox via POST /api/sandbox/start using returned _id.
 */
export const createAndStartProject = createAsyncThunk(
  'workspace/createAndStartProject',
  async ({ title }, { dispatch, rejectWithValue }) => {
    try {
      const trimmedTitle = typeof title === 'string' ? title.trim() : '';
      if (!trimmedTitle) {
        throw new Error('Project name cannot be empty');
      }

      // Step 1: Create Project
      dispatch(setCurrentStep('Creating project...'));
      const projectRes = await createProject(trimmedTitle);
      const project = projectRes.project;
      const projectId = project._id;

      // Step 2: Start Sandbox
      dispatch(setCurrentStep('Provisioning sandbox environment...'));
      const sandboxRes = await startSandbox(projectId);

      const workspaceData = {
        projectId,
        projectName: project.title,
        sandboxId: sandboxRes.sandboxId,
        previewUrl: sandboxRes.previewUrl,
        agentUrl: sandboxRes.agentUrl
      };

      saveWorkspace(workspaceData);

      // Refresh recent projects in background
      dispatch(fetchRecentProjects());

      return workspaceData;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to create and start project');
    }
  }
);

/**
 * Thunk: Starts sandbox for an already existing project
 */
export const startExistingProject = createAsyncThunk(
  'workspace/startExistingProject',
  async ({ projectId, projectName }, { dispatch, rejectWithValue }) => {
    try {
      if (!projectId) {
        throw new Error('Project ID is required');
      }

      dispatch(setCurrentStep('Starting sandbox environment...'));
      const sandboxRes = await startSandbox(projectId);

      const workspaceData = {
        projectId,
        projectName: projectName || 'Project',
        sandboxId: sandboxRes.sandboxId,
        previewUrl: sandboxRes.previewUrl,
        agentUrl: sandboxRes.agentUrl
      };

      saveWorkspace(workspaceData);
      return workspaceData;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to start sandbox');
    }
  }
);

export const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setViewMode: (state, action) => {
      state.viewMode = action.payload;
    },
    setSelectedProjectId: (state, action) => {
      state.selectedProjectId = action.payload;
    },
    setCurrentStep: (state, action) => {
      state.currentStep = action.payload;
    },
    setWorkspace: (state, action) => {
      const { projectId, projectName, sandboxId, previewUrl, agentUrl } = action.payload;
      if (projectId) state.projectId = projectId;
      if (projectName) state.projectName = projectName;
      state.sandboxId = sandboxId;
      state.previewUrl = previewUrl;
      state.agentUrl = agentUrl;
      state.status = 'ready';
      state.error = null;
      state.viewMode = 'ide';
      saveWorkspace({
        projectId: state.projectId,
        projectName: state.projectName,
        sandboxId,
        previewUrl,
        agentUrl
      });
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
    clearWorkspaceError: (state) => {
      state.error = null;
      if (state.status === 'error') {
        state.status = 'idle';
      }
    },
    resetWorkspace: (state) => {
      state.sandboxId = null;
      state.previewUrl = null;
      state.agentUrl = null;
      state.status = 'idle';
      state.error = null;
      state.currentStep = '';
      state.viewMode = 'launcher';
      clearSavedWorkspace();
    }
  },
  extraReducers: (builder) => {
    builder
      // fetchRecentProjects
      .addCase(fetchRecentProjects.pending, (state) => {
        state.isLoadingProjects = true;
        state.projectsError = null;
      })
      .addCase(fetchRecentProjects.fulfilled, (state, action) => {
        state.isLoadingProjects = false;
        state.recentProjects = action.payload;
        state.projectsError = null;
      })
      .addCase(fetchRecentProjects.rejected, (state, action) => {
        state.isLoadingProjects = false;
        state.projectsError = action.payload || 'Failed to load projects';
      })

      // createAndStartProject
      .addCase(createAndStartProject.pending, (state) => {
        state.status = 'creating';
        state.error = null;
      })
      .addCase(createAndStartProject.fulfilled, (state, action) => {
        state.status = 'ready';
        state.currentStep = '';
        state.projectId = action.payload.projectId;
        state.projectName = action.payload.projectName;
        state.sandboxId = action.payload.sandboxId;
        state.previewUrl = action.payload.previewUrl;
        state.agentUrl = action.payload.agentUrl;
        state.error = null;
        state.viewMode = 'ide';
      })
      .addCase(createAndStartProject.rejected, (state, action) => {
        state.status = 'error';
        state.currentStep = '';
        state.error = action.payload || 'Failed to create and start project';
      })

      // startExistingProject
      .addCase(startExistingProject.pending, (state, action) => {
        state.status = 'starting';
        state.error = null;
        state.selectedProjectId = action.meta.arg.projectId;
        if (action.meta.arg.projectName) {
          state.projectName = action.meta.arg.projectName;
        }
      })
      .addCase(startExistingProject.fulfilled, (state, action) => {
        state.status = 'ready';
        state.currentStep = '';
        state.projectId = action.payload.projectId;
        state.projectName = action.payload.projectName;
        state.sandboxId = action.payload.sandboxId;
        state.previewUrl = action.payload.previewUrl;
        state.agentUrl = action.payload.agentUrl;
        state.error = null;
        state.viewMode = 'ide';
      })
      .addCase(startExistingProject.rejected, (state, action) => {
        state.status = 'error';
        state.currentStep = '';
        state.error = action.payload || 'Failed to start sandbox';
      });
  }
});

export const {
  setViewMode,
  setSelectedProjectId,
  setCurrentStep,
  setWorkspace,
  setProjectName,
  setWorkspaceStatus,
  setWorkspaceError,
  clearWorkspaceError,
  resetWorkspace
} = workspaceSlice.actions;

export default workspaceSlice.reducer;
