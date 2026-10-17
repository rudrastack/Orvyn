import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  messages: [],
  aiStatus: 'idle', // 'idle' | 'starting-sandbox' | 'streaming' | 'completed' | 'error'
  currentProgress: null,
  error: null
};

export const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addUserMessage: (state, action) => {
      state.messages.push({
        id: 'msg-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        role: 'user',
        content: action.payload.content,
        timestamp: Date.now(),
        status: 'sent'
      });
      state.error = null;
    },
    addAssistantMessage: (state, action) => {
      state.messages.push({
        id: action.payload.id || ('msg-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7)),
        role: 'assistant',
        content: action.payload.content || '',
        progressEvents: action.payload.progressEvents || [],
        timestamp: Date.now(),
        status: action.payload.status || 'streaming'
      });
    },
    addProgressEvent: (state, action) => {
      const { messageId, event } = action.payload;
      state.currentProgress = event;
      
      const target = state.messages.find((m) => m.id === messageId);
      if (target) {
        if (!target.progressEvents) target.progressEvents = [];
        if (!target.progressEvents.includes(event)) {
          target.progressEvents.push(event);
        }
      }
    },
    setAssistantCompleted: (state, action) => {
      const { messageId, finalContent } = action.payload;
      state.aiStatus = 'completed';
      state.currentProgress = null;
      const target = state.messages.find((m) => m.id === messageId);
      if (target) {
        target.status = 'completed';
        if (finalContent) {
          target.content = finalContent;
        }
      }
    },
    setAiStatus: (state, action) => {
      state.aiStatus = action.payload;
      if (action.payload === 'idle' || action.payload === 'completed') {
        state.currentProgress = null;
      }
    },
    setAiError: (state, action) => {
      const { messageId, error } = action.payload;
      state.aiStatus = 'error';
      state.error = error;
      state.currentProgress = null;

      if (messageId) {
        const target = state.messages.find((m) => m.id === messageId);
        if (target) {
          target.status = 'error';
          target.error = error;
        }
      }
    },
    clearChat: (state) => {
      state.messages = [];
      state.aiStatus = 'idle';
      state.currentProgress = null;
      state.error = null;
    }
  }
});

export const {
  addUserMessage,
  addAssistantMessage,
  addProgressEvent,
  setAssistantCompleted,
  setAiStatus,
  setAiError,
  clearChat
} = chatSlice.actions;

export default chatSlice.reducer;
