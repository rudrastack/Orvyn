import { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  addUserMessage, 
  addAssistantMessage, 
  addProgressEvent, 
  setAssistantCompleted, 
  setAiStatus, 
  setAiError 
} from '../store/slices/chatSlice';
import { 
  setWorkspace, 
  setWorkspaceStatus
} from '../store/slices/workspaceSlice';
import { fetchFiles } from '../store/slices/filesSlice';
import { createSandbox, invokeAgentStream, formatAiErrorMessage } from '../services/api';
import { connectTerminalSocket, isTerminalConnected } from '../services/socket';
import { 
  appendTerminalOutput, 
  setTerminalStatus, 
  setTerminalError 
} from '../store/slices/terminalSlice';
import { 
  Send, 
  Square, 
  Sparkles, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  Layout, 
  Palette, 
  ShoppingBag,
  X,
  RefreshCw
} from 'lucide-react';
import { setAiPanelOpen, setActiveMobileTab } from '../store/slices/uiSlice';

const SUGGESTIONS = [
  { label: 'Build a modern portfolio', icon: Layout, prompt: 'Build a modern responsive portfolio website with project gallery, skills showcase, and contact section.' },
  { label: 'Create a SaaS dashboard', icon: Layers, prompt: 'Create a clean SaaS analytics dashboard with metrics cards, dynamic charts, and user activity table.' },
  { label: 'Build an ecommerce store', icon: ShoppingBag, prompt: 'Build a modern responsive ecommerce landing page with a product grid, cart drawer, and category filters.' },
  { label: 'Improve current design', icon: Palette, prompt: 'Refactor the current application layout with a premium dark theme, crisp typography, and micro-interactions.' },
];

export default function ChatPanel() {
  const dispatch = useDispatch();
  const messages = useSelector((state) => state.chat.messages);
  const aiStatus = useSelector((state) => state.chat.aiStatus);
  const currentProgress = useSelector((state) => state.chat.currentProgress);
  const sandboxId = useSelector((state) => state.workspace.sandboxId);
  const projectId = useSelector((state) => state.workspace.projectId);
  const agentUrl = useSelector((state) => state.workspace.agentUrl);

  const [input, setInput] = useState('');
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
  
  const scrollContainerRef = useRef(null);
  const abortControllerRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll handler
  useEffect(() => {
    if (isAutoScrollEnabled && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, currentProgress, isAutoScrollEnabled]);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 60;
    setIsAutoScrollEnabled(isNearBottom);
  };

  const handleStopStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      dispatch(setAiStatus('idle'));
    }
  };

  const setupSandboxSocket = useCallback((id) => {
    if (!isTerminalConnected()) {
      dispatch(setTerminalStatus('connecting'));
    }
    connectTerminalSocket({
      sandboxId: id,
      onConnected: (payload) => {
        dispatch(setTerminalStatus('connected'));
        dispatch(appendTerminalOutput(`[Terminal]: ${payload.message || 'Connected to sandbox agent'}\r\n`));
      },
      onOutput: (output) => {
        dispatch(appendTerminalOutput(output));
      },
      onDisconnect: () => {
        dispatch(setTerminalStatus('disconnected'));
      },
      onError: (err) => {
        dispatch(setTerminalError(err));
      }
    });
  }, [dispatch]);

  const handleSubmit = useCallback(async (e, overridePrompt) => {
    if (e && e.preventDefault) e.preventDefault();
    const promptText = (typeof overridePrompt === 'string' ? overridePrompt : input).trim();
    if (!promptText || aiStatus === 'streaming' || aiStatus === 'starting-sandbox') return;

    // Clear input if using input state
    if (!overridePrompt) {
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }

    // 1. Add user message to Redux
    dispatch(addUserMessage({ content: promptText }));

    // 2. Prepare assistant placeholder message
    const assistantMsgId = 'msg-' + Date.now();
    dispatch(addAssistantMessage({ id: assistantMsgId, content: '', userPrompt: promptText }));

    let activeSandboxId = sandboxId;
    let activeAgentUrl = agentUrl;

    try {
      // 3. If no active sandbox, start a new one
      if (!activeSandboxId) {
        dispatch(setAiStatus('starting-sandbox'));
        dispatch(setWorkspaceStatus('starting'));
        dispatch(
          addProgressEvent({
            messageId: assistantMsgId,
            event: 'Starting sandbox environment...'
          })
        );

        const sandboxData = await createSandbox(projectId);
        activeSandboxId = sandboxData.sandboxId;
        activeAgentUrl = sandboxData.agentUrl;

        dispatch(setWorkspace(sandboxData));

        // Connect terminal socket
        setupSandboxSocket(activeSandboxId);

        // Fetch initial files
        if (activeAgentUrl) {
          dispatch(fetchFiles(activeAgentUrl));
        }
      }

      // 4. Stream AI agent invocation
      dispatch(setAiStatus('streaming'));
      abortControllerRef.current = new AbortController();

      await invokeAgentStream(
        promptText,
        activeSandboxId,
        {
          onProgress: (event) => {
            dispatch(addProgressEvent({ messageId: assistantMsgId, event }));
          },
          onComplete: (result) => {
            dispatch(
              setAssistantCompleted({
                messageId: assistantMsgId,
                finalContent: result.message || 'Agent execution completed.'
              })
            );
            // Refresh project files after AI completes changes
            if (activeAgentUrl) {
              dispatch(fetchFiles(activeAgentUrl));
            }
          },
          onError: (err) => {
            dispatch(
              setAiError({
                messageId: assistantMsgId,
                error: formatAiErrorMessage(err.message || 'AI agent execution failed'),
                userPrompt: promptText
              })
            );
          }
        },
        abortControllerRef.current.signal
      );
    } catch (err) {
      // AI errors should NOT mark the workspace sandbox as broken
      dispatch(
        setAiError({
          messageId: assistantMsgId,
          error: formatAiErrorMessage(err.message || 'Failed to start sandbox or invoke AI agent'),
          userPrompt: promptText
        })
      );
    } finally {
      abortControllerRef.current = null;
    }
  }, [input, aiStatus, sandboxId, agentUrl, projectId, dispatch, setupSandboxSocket]);

  const handleRetry = (promptToRetry) => {
    if (!promptToRetry) return;
    handleSubmit(null, promptToRetry);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleTextareaChange = (e) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
  };

  const isWorking = aiStatus === 'streaming' || aiStatus === 'starting-sandbox';

  return (
    <div className="w-full h-full min-h-0 min-w-0 flex flex-col bg-surface-panel select-none">
      {/* Panel Header */}
      <div className="h-10 px-3 border-b border-subtle flex items-center justify-between text-xs font-semibold text-text-primary shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-accent-primary" />
          <span>AI Assistant</span>
        </div>
        <button
          type="button"
          onClick={() => {
            dispatch(setAiPanelOpen(false));
            dispatch(setActiveMobileTab('editor'));
          }}
          className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 p-1 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary transition-colors cursor-pointer flex items-center justify-center"
          title="Close AI Assistant"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto touch-scroll p-3 sm:p-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[70%] text-center px-2 py-8">
            <div className="w-10 h-10 rounded-xl bg-surface-elevated border border-subtle flex items-center justify-center mb-4 text-accent-primary">
              <Sparkles className="w-5 h-5 stroke-1.5" />
            </div>

            <h2 className="text-base font-semibold text-text-primary tracking-tight">
              What would you like to build?
            </h2>

            <p className="text-xs text-text-secondary mt-1.5 max-w-[280px] leading-relaxed">
              Describe your application in detail. Orvyn will initialize a dynamic sandbox, write code, and live-preview the result.
            </p>

            <div className="w-full mt-6 grid grid-cols-1 gap-2 text-left">
              {SUGGESTIONS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      setInput(item.prompt);
                      if (textareaRef.current) {
                        textareaRef.current.focus();
                      }
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg border border-subtle bg-surface-elevated hover:bg-surface-subtle transition-all text-xs group text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-accent-primary shrink-0 opacity-80 group-hover:opacity-100" />
                    <span className="truncate font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} text-xs leading-relaxed`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 ${
                    isUser
                      ? 'bg-accent text-white font-medium rounded-tr-xs'
                      : 'bg-surface-elevated border border-subtle text-text-primary rounded-tl-xs'
                  }`}
                >
                  <p className="whitespace-pre-wrap select-text">{msg.content || (msg.status === 'streaming' ? 'Processing...' : '')}</p>

                  {/* Streaming progress events */}
                  {!isUser && msg.progressEvents && msg.progressEvents.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-subtle/60 space-y-1.5">
                      {msg.progressEvents.map((event, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-1.5 text-[11px] text-text-secondary"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                          <span className="truncate">{event}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Active working indicator */}
                  {!isUser && msg.status === 'streaming' && (
                    <div className="flex items-center gap-1.5 mt-2 text-[11px] text-accent-primary">
                      <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                      <span className="italic truncate">
                        {currentProgress || 'Executing agent operations...'}
                      </span>
                    </div>
                  )}

                  {/* Error state with Retry CTA */}
                  {!isUser && msg.status === 'error' && (
                    <div className="mt-2.5 p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-200 space-y-2 select-none animate-in fade-in">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-xs text-red-300">
                            AI Service Notification
                          </p>
                          <p className="text-[11px] text-red-200/90 leading-relaxed mt-0.5 break-words">
                            {msg.error || 'The AI service encountered an issue processing your request.'}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 flex items-center gap-2 border-t border-red-500/20">
                        <button
                          type="button"
                          onClick={() => handleRetry(msg.userPrompt)}
                          disabled={isWorking}
                          className="px-2.5 py-1 text-xs font-semibold rounded-md bg-red-900/60 hover:bg-red-800 text-white border border-red-400/40 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Retry Request</span>
                        </button>
                        {msg.userPrompt && (
                          <button
                            type="button"
                            onClick={() => {
                              setInput(msg.userPrompt);
                              if (textareaRef.current) textareaRef.current.focus();
                            }}
                            className="px-2 py-1 text-xs rounded-md bg-surface-panel hover:bg-surface-elevated text-text-secondary hover:text-text-primary border border-subtle transition-colors cursor-pointer"
                          >
                            Edit Prompt
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <span className="text-[10px] text-text-muted mt-1 px-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Message Composer */}
      <div className="p-2.5 sm:p-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-subtle bg-surface-panel shrink-0">
        <form onSubmit={handleSubmit} className="relative">
          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            disabled={isWorking}
            placeholder={
              isWorking
                ? 'AI is working on your workspace...'
                : 'Describe an app or ask to edit files... (Enter to send, Shift+Enter for new line)'
            }
            className="w-full text-[13px] md:text-xs bg-surface-elevated border border-subtle rounded-xl p-3 pr-14 text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-all resize-none max-h-40 disabled:opacity-60"
          />

          <div className="absolute right-2 bottom-2.5 flex items-center gap-1">
            {isWorking ? (
              <button
                type="button"
                onClick={handleStopStream}
                className="p-2 md:p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors border border-red-500/20 cursor-pointer"
                title="Stop streaming"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="p-2 md:p-1.5 rounded-lg bg-accent text-white hover:opacity-90 transition-opacity disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shadow-xs"
                title="Send instruction"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
