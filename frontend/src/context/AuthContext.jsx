import { useState, useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { fetchCurrentUser, logoutUser } from '../services/api';
import { resetWorkspace } from '../store/slices/workspaceSlice';
import { disconnectTerminalSocket } from '../services/socket';
import { navigate } from '../utils/router';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'authenticated' | 'unauthenticated'
  const [error, setError] = useState(null);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetchCurrentUser();
      setError(null);
      if (res.authenticated && res.user) {
        setUser(res.user);
        setStatus('authenticated');
        return res.user;
      }
      setUser(null);
      setStatus('unauthenticated');
      return null;
    } catch (err) {
      setUser(null);
      setStatus('unauthenticated');
      setError(err.message || 'Unable to verify authentication session');
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((res) => {
        if (!active) return;
        setError(null);
        if (res.authenticated && res.user) {
          setUser(res.user);
          setStatus('authenticated');
        } else {
          setUser(null);
          setStatus('unauthenticated');
        }
      })
      .catch((err) => {
        if (!active) return;
        setUser(null);
        setStatus('unauthenticated');
        setError(err.message || 'Unable to verify authentication session');
      });

    return () => {
      active = false;
    };
  }, []);

  const loginWithGoogle = useCallback(() => {
    window.location.href = '/api/auth/google';
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.error('Logout request failed:', err);
    } finally {
      disconnectTerminalSocket();
      dispatch(resetWorkspace());
      setUser(null);
      setStatus('unauthenticated');
      navigate('/', { replace: true });
    }
  }, [dispatch]);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        isLoading: status === 'loading',
        isAuthenticated: status === 'authenticated',
        error,
        refreshAuth,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
