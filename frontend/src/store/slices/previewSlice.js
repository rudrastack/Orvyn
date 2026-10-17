import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  viewportMode: 'desktop', // 'desktop' | 'tablet' | 'mobile'
  refreshKey: 0,
  isLoading: false
};

export const previewSlice = createSlice({
  name: 'preview',
  initialState,
  reducers: {
    setViewportMode: (state, action) => {
      state.viewportMode = action.payload;
    },
    triggerRefresh: (state) => {
      state.refreshKey += 1;
      state.isLoading = true;
    },
    setPreviewLoading: (state, action) => {
      state.isLoading = action.payload;
    }
  }
});

export const { setViewportMode, triggerRefresh, setPreviewLoading } = previewSlice.actions;

export default previewSlice.reducer;
