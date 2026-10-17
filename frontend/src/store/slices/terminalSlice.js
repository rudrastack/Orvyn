import { createSlice } from '@reduxjs/toolkit';

const MAX_TERMINAL_LINES = 500;

const initialState = {
  status: 'disconnected', // 'disconnected' | 'connecting' | 'connected' | 'error'
  logs: ['Orvyn sandbox terminal ready.'],
  isOpen: false,
  error: null
};

export const terminalSlice = createSlice({
  name: 'terminal',
  initialState,
  reducers: {
    setTerminalStatus: (state, action) => {
      state.status = action.payload;
      if (action.payload === 'connected') {
        state.error = null;
      }
    },
    appendTerminalOutput: (state, action) => {
      const text = action.payload;
      if (!text) return;

      const lines = text.split('\n');
      for (const line of lines) {
        state.logs.push(line);
      }

      // Bound logs to prevent memory leaks
      if (state.logs.length > MAX_TERMINAL_LINES) {
        state.logs = state.logs.slice(state.logs.length - MAX_TERMINAL_LINES);
      }
    },
    setTerminalError: (state, action) => {
      state.status = 'error';
      state.error = action.payload;
      state.logs.push(`[Error]: ${action.payload}`);
    },
    clearTerminalLogs: (state) => {
      state.logs = [];
    },
    setTerminalOpen: (state, action) => {
      state.isOpen = action.payload;
    },
    toggleTerminal: (state) => {
      state.isOpen = !state.isOpen;
    }
  }
});

export const {
  setTerminalStatus,
  appendTerminalOutput,
  setTerminalError,
  clearTerminalLogs,
  setTerminalOpen,
  toggleTerminal
} = terminalSlice.actions;

export default terminalSlice.reducer;
