import { useState, useEffect } from 'react';
import {
  ArrowRight,
  Code2,
  Columns,
  Eye,
  FolderTree,
  Terminal as TerminalIcon,
  Cpu,
  Box,
  Layers,
  ShieldCheck,
  CheckCircle2,
  FileCode,
  FileJson,
  ChevronRight,
} from 'lucide-react';
import OrvynLogo from './OrvynLogo';
import UserProfileMenu from './UserProfileMenu';
import { useAuth } from '../context/useAuth';
import { navigate } from '../utils/router';

const PREVIEW_FILES = {
  'src/App.jsx': {
    label: 'App.jsx',
    icon: FileCode,
    iconColor: 'text-blue-400',
    lines: [
      'import { useState } from "react";',
      '',
      'export default function MetricsPanel() {',
      '  const [env, setEnv] = useState("sandbox");',
      '',
      '  return (',
      '    <section className="p-5 bg-[#0d0e12] border border-[#242733] rounded-lg">',
      '      <div className="flex items-center justify-between">',
      '        <span className="text-xs font-mono text-[#2dd4bf]">ORVYN_POD_READY</span>',
      '        <span className="text-[11px] text-[#94a3b8]">{env}</span>',
      '      </div>',
      '      <h2 className="mt-2 text-base font-semibold text-[#f8fafc]">',
      '        Full-Stack Preview Active',
      '      </h2>',
      '    </section>',
      '  );',
      '}',
    ],
  },
  'src/index.css': {
    label: 'index.css',
    icon: FileCode,
    iconColor: 'text-amber-400',
    lines: [
      '@import "tailwindcss";',
      '',
      ':root {',
      '  --bg-base: #0a0b0e;',
      '  --bg-surface: #121318;',
      '  --border-color: #242733;',
      '  --accent-mint: #2dd4bf;',
      '}',
      '',
      'body {',
      '  background-color: var(--bg-base);',
      '  font-family: "Plus Jakarta Sans", sans-serif;',
      '}',
    ],
  },
  'package.json': {
    label: 'package.json',
    icon: FileJson,
    iconColor: 'text-emerald-400',
    lines: [
      '{',
      '  "name": "orvyn-workspace-app",',
      '  "private": true,',
      '  "scripts": {',
      '    "dev": "vite",',
      '    "build": "vite build"',
      '  },',
      '  "dependencies": {',
      '    "react": "^19.2.8",',
      '    "tailwindcss": "^4.3.3"',
      '  }',
      '}',
    ],
  },
};

const CAPABILITIES = [
  {
    tag: 'SANDBOX_POD',
    title: 'Isolated Cloud Sandboxes',
    description:
      'Every project boots inside its own dedicated Kubernetes pod with isolated filesystem, preview subdomain, and container runtime.',
    icon: Box,
  },
  {
    tag: 'AGENT_STREAM',
    title: 'Agentic Code Editing',
    description:
      'Stream multi-step file reads, edits, and dependency updates from an autonomous coding agent directly into your project tree.',
    icon: Cpu,
  },
  {
    tag: 'SPLIT_PREVIEW',
    title: 'Instant Split Preview',
    description:
      'Edit JSX and CSS alongside a resizable live preview frame with desktop, tablet, and mobile viewport toggles.',
    icon: Columns,
  },
  {
    tag: 'PTY_TERMINAL',
    title: 'Integrated Shell Terminal',
    description:
      'Interact with a real WebSocket-backed shell inside your sandbox container for builds, installs, and runtime logs.',
    icon: TerminalIcon,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    label: 'Authenticate',
    detail: 'Sign in with Google OAuth secured by HTTP-only JWT cookies.',
  },
  {
    step: '02',
    label: 'Provision',
    detail: 'Launch a project to spin up an isolated sandbox pod and routing key.',
  },
  {
    step: '03',
    label: 'Iterate',
    detail: 'Prompt the AI agent, edit source files, and inspect live changes.',
  },
  {
    step: '04',
    label: 'Verify',
    detail: 'Test responsive viewports and inspect container logs in real time.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [previewLayout, setPreviewLayout] = useState('split'); // 'editor' | 'split' | 'preview'
  const [activeFile, setActiveFile] = useState('src/App.jsx');
  const [revealState, setRevealState] = useState({
    file: 'src/App.jsx',
    count: PREVIEW_FILES['src/App.jsx'].lines.length,
  });
  const [previewEnv, setPreviewEnv] = useState('sandbox');

  const currentFile = PREVIEW_FILES[activeFile] || PREVIEW_FILES['src/App.jsx'];
  const visibleLines =
    revealState.file === activeFile ? revealState.count : currentFile.lines.length;

  // Subtle progressive code reveal when switching files in the preview
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const total = currentFile.lines.length;
    if (prefersReducedMotion) {
      return;
    }

    const timer = setInterval(() => {
      setRevealState((prev) => {
        if (prev.file !== activeFile) return { file: activeFile, count: Math.min(4, total) };
        if (prev.count >= total) {
          clearInterval(timer);
          return prev;
        }
        return { file: activeFile, count: prev.count + 2 };
      });
    }, 35);

    return () => clearInterval(timer);
  }, [activeFile, currentFile.lines.length]);

  const handleSelectPreviewFile = (path) => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = PREVIEW_FILES[path]?.lines.length || 0;
    setActiveFile(path);
    setRevealState({
      file: path,
      count: prefersReducedMotion ? total : Math.min(4, total),
    });
  };

  const handlePrimaryAction = () => {
    navigate(isAuthenticated ? '/workspace' : '/login');
  };

  return (
    <div className="h-full w-full overflow-y-auto overflow-x-hidden touch-scroll bg-[#0a0b0e] text-[#f8fafc] selection:bg-[#2dd4bf]/20 selection:text-[#2dd4bf]">
      {/* Sticky Minimal Navigation */}
      <header className="sticky top-0 z-40 h-15 border-b border-[#1c1e28] bg-[#0a0b0e]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="cursor-pointer hover:opacity-90 transition-opacity"
          >
            <OrvynLogo size="md" />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#94a3b8]">
            <a href="#workspace-preview" className="hover:text-[#f8fafc] transition-colors">
              Workspace
            </a>
            <a href="#capabilities" className="hover:text-[#f8fafc] transition-colors">
              Capabilities
            </a>
            <a href="#architecture" className="hover:text-[#f8fafc] transition-colors">
              Workflow
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/workspace')}
                  className="h-9 px-3.5 rounded-lg bg-[#2dd4bf] hover:bg-[#5eead4] text-[#0a0b0e] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <UserProfileMenu />
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#121318] border border-transparent hover:border-[#242733] transition-colors cursor-pointer"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="h-9 px-4 rounded-lg bg-[#2dd4bf] hover:bg-[#5eead4] text-[#0a0b0e] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Editorial Hero Section */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-16 sm:pt-22 pb-12 sm:pb-16">
          <div className="max-w-3xl space-y-6 animate-orvyn-enter">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#121318] border border-[#242733] text-[11px] font-mono text-[#94a3b8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2dd4bf]" />
              <span>ORVYN AI</span>
              <span className="text-[#475569]">/</span>
              <span className="text-[#2dd4bf]">Your Smart AI Workspace</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[#f8fafc]">
              Your ideas. Your workspace.
              <br />
              <span className="text-[#94a3b8]">One intelligent environment.</span>
            </h1>

            <p className="text-sm sm:text-base text-[#94a3b8] max-w-2xl leading-relaxed">
              Create projects, edit files alongside an autonomous coding agent, run shell commands, and inspect live previews—all inside isolated cloud sandboxes engineered for speed and clarity.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3 animate-orvyn-enter-delay-1">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="h-10 px-5 rounded-lg bg-[#2dd4bf] hover:bg-[#5eead4] text-[#0a0b0e] text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{isAuthenticated ? 'Enter Workspace' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#architecture"
                className="h-10 px-5 rounded-lg bg-[#121318] hover:bg-[#1a1c24] text-[#f8fafc] border border-[#242733] text-sm font-medium transition-colors inline-flex items-center gap-2"
              >
                <span>Explore Workflow</span>
                <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
              </a>
            </div>
          </div>
        </section>

        {/* Authentic Interactive Orvyn IDE Preview */}
        <section
          id="workspace-preview"
          className="max-w-6xl mx-auto px-5 sm:px-8 pb-20 animate-orvyn-enter-delay-2"
        >
          <div className="rounded-xl bg-[#121318] border border-[#242733] overflow-hidden shadow-2xl shadow-black/50">
            {/* IDE Top Chrome Bar (mirrors Header.jsx) */}
            <div className="h-11 px-3 sm:px-4 border-b border-[#242733] bg-[#121318] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <OrvynLogo size="sm" showWordmark={false} />
                <span className="text-xs font-bold tracking-[0.14em] text-[#f8fafc] hidden sm:inline">
                  ORVYN
                </span>
                <span className="text-[#475569] text-xs hidden sm:inline">/</span>
                <span className="text-xs font-medium text-[#f8fafc] truncate">
                  analytics-workspace
                </span>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Running
                </span>
              </div>

              {/* Interactive Layout Switcher */}
              <div className="flex items-center p-0.5 rounded-lg bg-[#1a1c24] border border-[#242733]">
                <button
                  type="button"
                  onClick={() => setPreviewLayout('editor')}
                  className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    previewLayout === 'editor'
                      ? 'bg-[#121318] text-[#f8fafc]'
                      : 'text-[#64748b] hover:text-[#94a3b8]'
                  }`}
                >
                  <Code2 className="w-3 h-3" />
                  <span>Editor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLayout('split')}
                  className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    previewLayout === 'split'
                      ? 'bg-[#121318] text-[#f8fafc]'
                      : 'text-[#64748b] hover:text-[#94a3b8]'
                  }`}
                >
                  <Columns className="w-3 h-3" />
                  <span>Split</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLayout('preview')}
                  className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    previewLayout === 'preview'
                      ? 'bg-[#121318] text-[#f8fafc]'
                      : 'text-[#64748b] hover:text-[#94a3b8]'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>Preview</span>
                </button>
              </div>

              <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-[#64748b]">
                <span className="px-2 py-0.5 rounded bg-[#161820] border border-[#242733] text-[#2dd4bf]">
                  AI Assistant
                </span>
              </div>
            </div>

            {/* IDE Body */}
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[370px]">
              {/* Left File Explorer */}
              <div className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-[#242733] bg-[#121318] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748b] mb-3 px-1">
                  <FolderTree className="w-3.5 h-3.5" />
                  <span>Explorer</span>
                </div>
                <div className="space-y-1">
                  {Object.entries(PREVIEW_FILES).map(([path, meta]) => {
                    const Icon = meta.icon;
                    const isActive = activeFile === path;
                    return (
                      <button
                        key={path}
                        type="button"
                        onClick={() => handleSelectPreviewFile(path)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs font-mono transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#1a1c24] text-[#f8fafc] border border-[#242733]'
                            : 'text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#161820] border border-transparent'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${meta.iconColor}`} />
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Center Code Editor / Live Preview */}
              <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-[#242733] bg-[#0a0b0e] flex flex-col">
                <div className="h-9 px-3 border-b border-[#1c1e28] bg-[#121318] flex items-center justify-between">
                  <span className="text-[11px] font-mono text-[#94a3b8]">
                    {activeFile}
                  </span>
                  <span className="text-[10px] font-mono text-[#64748b]">
                    UTF-8 &bull; Synced
                  </span>
                </div>

                <div
                  className={`flex-1 grid ${
                    previewLayout === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {/* Code Pane */}
                  {previewLayout !== 'preview' && (
                    <div
                      className={`p-4 font-mono text-[12px] leading-6 overflow-x-auto bg-[#0d0e12] ${
                        previewLayout === 'split' ? 'border-b md:border-b-0 md:border-r border-[#242733]' : ''
                      }`}
                    >
                      {currentFile.lines.slice(0, visibleLines).map((line, idx) => (
                        <div key={`${activeFile}-${idx}`} className="flex gap-4">
                          <span className="w-5 text-right select-none text-[#475569]">
                            {idx + 1}
                          </span>
                          <span className="text-[#e2e8f0] whitespace-pre">{line || ' '}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Interactive Preview Pane */}
                  {previewLayout !== 'editor' && (
                    <div className="p-4 bg-[#0a0b0e] flex flex-col justify-between">
                      <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-[#121318] border border-[#242733] text-[11px] font-mono text-[#94a3b8] mb-4">
                        <span className="truncate">https://sandbox.preview.orvynai.dpdns.org</span>
                        <span className="text-[#2dd4bf] shrink-0 ml-2">200 OK</span>
                      </div>

                      <div className="my-auto p-5 rounded-lg bg-[#121318] border border-[#242733] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono text-[#2dd4bf]">
                            ORVYN_POD_READY
                          </span>
                          <span className="text-[11px] font-mono text-[#94a3b8]">
                            {previewEnv}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#f8fafc]">
                          Full-Stack Preview Active
                        </p>
                        <p className="text-xs text-[#94a3b8]">
                          Live hot-module updates connected to your isolated container.
                        </p>
                        <div className="pt-1 flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewEnv((prev) =>
                                prev === 'sandbox' ? 'production' : 'sandbox'
                              )
                            }
                            className="px-2.5 py-1 rounded bg-[#1a1c24] hover:bg-[#242733] border border-[#242733] text-[11px] font-mono text-[#f8fafc] transition-colors cursor-pointer"
                          >
                            Toggle state ({previewEnv})
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 text-[10px] font-mono text-[#64748b] flex items-center justify-between">
                        <span>HMR connected</span>
                        <span>48ms</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right AI Assistant Side Panel */}
              <div className="lg:col-span-3 bg-[#121318] p-3.5 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#94a3b8] pb-2 border-b border-[#1c1e28]">
                    <span>AI Assistant</span>
                    <span className="font-mono text-[10px] text-[#2dd4bf]">READY</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#1a1c24] border border-[#242733] text-xs text-[#f8fafc]">
                    Add a live pod status indicator to MetricsPanel.
                  </div>

                  <div className="space-y-2 text-[11px] text-[#94a3b8]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2dd4bf] shrink-0" />
                      <span className="font-mono truncate">Read src/App.jsx</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2dd4bf] shrink-0" />
                      <span className="font-mono truncate">Updated src/App.jsx</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2dd4bf] shrink-0" />
                      <span className="font-mono truncate">Preview synced</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 px-2.5 py-2 rounded-lg bg-[#0a0b0e] border border-[#242733] text-[11px] font-mono text-[#64748b] flex items-center justify-between">
                  <span>Describe your next change...</span>
                  <span className="text-[#2dd4bf]">↵</span>
                </div>
              </div>
            </div>

            {/* Bottom Terminal Drawer */}
            <div className="border-t border-[#242733] bg-[#07080b] px-4 py-2.5 font-mono text-[11px] text-[#94a3b8] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="text-[#2dd4bf] font-semibold">TERMINAL</span>
                <span>VITE v8.3.0 ready in 142 ms</span>
                <span className="hidden sm:inline text-[#64748b]">|</span>
                <span className="hidden sm:inline text-[#e2e8f0]">
                  Local: http://localhost:5173/
                </span>
              </div>
              <span className="text-emerald-400">connected</span>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section id="capabilities" className="border-t border-[#1c1e28] bg-[#0a0b0e]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-18">
            <div className="max-w-2xl mb-10 space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#2dd4bf]">
                Capabilities
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#f8fafc]">
                Engineered for full-stack iteration.
              </h2>
              <p className="text-sm text-[#94a3b8]">
                Everything required to move from prompt to running container without switching tools.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.tag}
                    className="p-6 rounded-xl bg-[#121318] border border-[#242733] hover:border-[#334155] transition-colors flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-[#1a1c24] border border-[#242733] flex items-center justify-center text-[#2dd4bf]">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0a0b0e] border border-[#242733] text-[#94a3b8]">
                        {item.tag}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-base font-semibold text-[#f8fafc]">{item.title}</h3>
                      <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Architecture & Execution Flow */}
        <section id="architecture" className="border-t border-[#1c1e28] bg-[#0d0e12]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-18">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#2dd4bf]">
                  Workspace Lifecycle
                </span>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#f8fafc]">
                  From authentication to live container in seconds.
                </h2>
              </div>

              <div className="inline-flex items-center gap-2 text-xs text-[#94a3b8] font-mono">
                <ShieldCheck className="w-4 h-4 text-[#2dd4bf]" />
                <span>HTTP-only JWT &bull; Kubernetes Pods</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="p-5 rounded-xl bg-[#121318] border border-[#242733] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#2dd4bf]">{item.step}</span>
                    <Layers className="w-3.5 h-3.5 text-[#475569]" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#f8fafc]">{item.label}</h3>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA Band */}
        <section className="border-t border-[#1c1e28] bg-[#0a0b0e]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#f8fafc]">
                Ready to open your Orvyn workspace?
              </h2>
              <p className="text-xs sm:text-sm text-[#94a3b8]">
                Sign in with Google to launch a sandboxed project and start coding with AI.
              </p>
            </div>

            <button
              type="button"
              onClick={handlePrimaryAction}
              className="h-10 px-5 rounded-lg bg-[#2dd4bf] hover:bg-[#5eead4] text-[#0a0b0e] text-sm font-semibold transition-colors inline-flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <span>{isAuthenticated ? 'Go to Workspace' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#1c1e28] bg-[#0a0b0e]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748b]">
          <div className="flex items-center gap-3">
            <OrvynLogo size="sm" />
            <span>&bull; Your Smart AI Workspace</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/workspace' : '/login')}
              className="hover:text-[#f8fafc] transition-colors cursor-pointer"
            >
              {isAuthenticated ? 'Workspace' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="hover:text-[#f8fafc] transition-colors cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
