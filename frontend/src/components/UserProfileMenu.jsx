import { useState, useRef, useEffect } from 'react';
import { LogOut, ChevronDown, Loader2, Home } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { navigate } from '../utils/router';

function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function UserProfileMenu({ compact = false }) {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  if (!user) return null;

  const initials = getInitials(user.name, user.email);
  const showAvatarImg = Boolean(user.avatar) && failedAvatarUrl !== user.avatar;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg bg-surface-elevated hover:bg-surface-subtle border border-subtle text-xs transition-colors cursor-pointer"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={user.email}
      >
        {showAvatarImg ? (
          <img
            src={user.avatar}
            alt={user.name || 'User avatar'}
            referrerPolicy="no-referrer"
            onError={() => setFailedAvatarUrl(user.avatar)}
            className="w-6 h-6 rounded-md object-cover shrink-0 border border-subtle"
          />
        ) : (
          <div className="w-6 h-6 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-[10px] font-bold shrink-0">
            {initials}
          </div>
        )}

        {!compact && (
          <span className="hidden md:inline font-medium text-text-primary max-w-[120px] truncate">
            {user.name}
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-text-muted transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 rounded-xl bg-surface-panel border border-subtle shadow-2xl shadow-black/40 py-1.5 z-50"
        >
          {/* User Identity Header */}
          <div className="px-3.5 py-2.5 border-b border-subtle flex items-center gap-2.5">
            {showAvatarImg ? (
              <img
                src={user.avatar}
                alt={user.name || 'User avatar'}
                referrerPolicy="no-referrer"
                onError={() => setFailedAvatarUrl(user.avatar)}
                className="w-8 h-8 rounded-lg object-cover shrink-0 border border-subtle"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-xs font-bold shrink-0">
                {initials}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-text-primary truncate">
                {user.name}
              </p>
              <p className="text-[11px] text-text-muted truncate">
                {user.email}
              </p>
            </div>
          </div>

          <div className="py-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                navigate('/');
              }}
              className="w-full px-3.5 py-2 text-left text-xs text-text-secondary hover:text-text-primary hover:bg-surface-elevated flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-text-muted" />
              <span>Orvyn Home</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="w-full px-3.5 py-2 text-left text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isLoggingOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
              <span>{isLoggingOut ? 'Signing out...' : 'Log out'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
