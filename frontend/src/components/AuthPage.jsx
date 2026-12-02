import { useState } from 'react';
import { ArrowLeft, AlertCircle, Loader2, ShieldCheck, Terminal } from 'lucide-react';
import OrvynLogo from './OrvynLogo';
import { useAuth } from '../context/useAuth';
import { navigate } from '../utils/router';

function GoogleLogo({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function AuthPage({ mode = 'login', search = '' }) {
  const { loginWithGoogle, error: sessionError } = useAuth();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const isRegister = mode === 'register';
  const params = new URLSearchParams(search);
  const oauthError = params.get('error');

  const handleGoogleContinue = () => {
    setIsRedirecting(true);
    loginWithGoogle();
  };

  return (
    <div className="h-full w-full overflow-y-auto overflow-x-hidden touch-scroll bg-[#0a0b0e] text-[#f8fafc] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="h-14 px-5 sm:px-8 border-b border-[#1c1e28] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="cursor-pointer hover:opacity-90 transition-opacity"
        >
          <OrvynLogo size="md" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94a3b8] hover:text-[#f8fafc] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to home</span>
        </button>
      </header>

      {/* Main Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[410px]">
          <div className="rounded-xl bg-[#121318] border border-[#242733] shadow-2xl shadow-black/50 p-7 sm:p-8">
            <div className="space-y-2 mb-7">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#161820] border border-[#242733] text-[11px] font-mono text-[#2dd4bf] mb-1">
                <Terminal className="w-3 h-3" />
                <span>{isRegister ? 'workspace.init' : 'workspace.auth'}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#f8fafc]">
                {isRegister ? 'Create your Orvyn account' : 'Welcome back'}
              </h1>
              <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
                {isRegister
                  ? 'Start building in an isolated cloud IDE with AI orchestration and live preview.'
                  : 'Sign in to access your cloud sandboxes, projects, and AI coding workspace.'}
              </p>
            </div>

            {(oauthError || sessionError) && (
              <div className="mb-5 p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-200 flex items-start gap-2.5 text-xs">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>
                  {oauthError
                    ? 'Google authentication did not complete. Please try again.'
                    : sessionError}
                </span>
              </div>
            )}

            {/* Primary Google OAuth Action */}
            <button
              type="button"
              onClick={handleGoogleContinue}
              disabled={isRedirecting}
              className="w-full h-11 px-4 rounded-lg bg-[#f8fafc] hover:bg-[#e2e8f0] text-[#0f172a] font-medium text-sm transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isRedirecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#0f172a]" />
                  <span>Redirecting to Google...</span>
                </>
              ) : (
                <>
                  <GoogleLogo className="w-4 h-4 shrink-0" />
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {/* Honest Auth Scope Notice */}
            <div className="mt-6 pt-5 border-t border-[#1c1e28] space-y-3">
              <div className="flex items-start gap-2.5 text-[11px] text-[#94a3b8] leading-relaxed">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2dd4bf] shrink-0 mt-0.5" />
                <span>
                  {isRegister
                    ? 'Your Orvyn account is provisioned automatically on first Google sign-in and secured with an HTTP-only session cookie.'
                    : 'Authentication uses Google OAuth 2.0 with HTTP-only JWT session cookies. Email & password sign-in is not yet enabled.'}
                </span>
              </div>
            </div>
          </div>

          {/* Switch between Login and Registration */}
          <p className="mt-5 text-center text-xs text-[#94a3b8]">
            {isRegister ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-[#2dd4bf] hover:text-[#5eead4] font-medium transition-colors cursor-pointer"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to Orvyn?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="text-[#2dd4bf] hover:text-[#5eead4] font-medium transition-colors cursor-pointer"
                >
                  Create an account
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
