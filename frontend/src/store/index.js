import { configureStore } from '@reduxjs/toolkit';
import workspaceReducer from './slices/workspaceSlice';
import chatReducer from './slices/chatSlice';
import filesReducer from './slices/filesSlice';
import terminalReducer from './slices/terminalSlice';
import previewReducer from './slices/previewSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    workspace: workspaceReducer,
    chat: chatReducer,
    files: filesReducer,
    terminal: terminalReducer,
    preview: previewReducer,
    ui: uiReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Warn if non-serializable values are accidentally dispatched
        warnAfter: 128
      }
    })
});

export default store;
