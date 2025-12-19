import { auth, LoginCredentials, RegisterData, User } from "@/services/auth";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState, useRef } from "react";
import { AppState, Platform } from "react-native";

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    error: string | null;
    isRefreshing: boolean;
    login: (credentials: LoginCredentials) => Promise<{ user: User; tokens: any }>;
    register: (data: RegisterData) => Promise<{ user: User; tokens: any }>;
    logout: () => Promise<void>;
    refreshAuth: () => Promise<void>;
    clearError: () => void;
    updateProfile: (data: UpdateProfileData) => Promise<void>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

interface UpdateProfileData {
  name?: string;
  email?: string;
  profileImage?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Optionnel : Configuration
const AUTH_CONFIG = {
    // Temps avant rafraîchissement automatique du token (en ms)
    tokenRefreshThreshold: 5 * 60 * 1000, // 5 minutes
    // Délai maximum d'attente pour le refresh
    maxRefreshWaitTime: 10000,
    // Logs détaillés en développement
    debug: __DEV__,
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Références pour éviter les boucles infinies
    const isMounted = useRef(true);
    const refreshTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Logger utilitaire
    const log = useCallback((message: string, data?: any) => {
        if (AUTH_CONFIG.debug) {
            console.log(`[AuthContext] ${message}`, data || '');
        }
    }, []);

    // Nettoyage des timeouts
    const clearRefreshTimeout = useCallback(() => {
        if (refreshTimeout.current) {
            clearTimeout(refreshTimeout.current);
            refreshTimeout.current = null;
        }
    }, []);

    // Utility function to decode JWT
    const decodeJWT = (token: string) => {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map((c) => {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload);
        } catch (err) {
            return null;
        }
    };

    // Planifier le prochain rafraîchissement automatique
    const scheduleAutoRefresh = useCallback(async () => {
        clearRefreshTimeout();
        
        try {
            const tokens = await auth.getTokens();
            
            if (!tokens?.accessToken) return;

            const decoded = decodeJWT(tokens.accessToken);
            if (!decoded?.exp) return;

            const expiresAt = decoded.exp * 1000; // Convertir en ms
            const now = Date.now();
            const timeUntilExpiry = expiresAt - now;
            
            // Rafraîchir avant l'expiration (avec un seuil de sécurité)
            const refreshTime = Math.max(
                0,
                timeUntilExpiry - AUTH_CONFIG.tokenRefreshThreshold
            );

            log(`Auto-refresh scheduled in ${Math.round(refreshTime / 1000)}s`);

            if (refreshTime > 0) {
                refreshTimeout.current = setTimeout(() => {
                    if (isMounted.current) {
                        log('Auto-refresh triggered');
                        refreshAuth();
                    }
                }, refreshTime);
            }
        } catch (err) {
            log('Error scheduling auto-refresh', err);
        }
    }, [log, clearRefreshTimeout]);

    // Vérification de l'état d'authentification
    const checkAuth = useCallback(async (forceRefresh = false) => {
        if (!isMounted.current) return;

        try {
            if (forceRefresh) {
                setIsRefreshing(true);
            }
            
            const startTime = Date.now();
            const state = await auth.getAuthState();
            const elapsed = Date.now() - startTime;
            
            log(`Auth check completed in ${elapsed}ms`, {
                authenticated: state.isAuthenticated,
                hasUser: !!state.user,
                hasTokens: !!state.tokens
            });

            if (isMounted.current) {
                setUser(state.user);
                setIsAuthenticated(state.isAuthenticated);
                setError(null);
                
                if (state.isAuthenticated) {
                    await scheduleAutoRefresh();
                }
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Auth check failed';
            log('Auth check error', errorMessage);
            
            if (isMounted.current) {
                setError(errorMessage);
                setIsAuthenticated(false);
                setUser(null);
            }
        } finally {
            if (isMounted.current) {
                if (forceRefresh) {
                    setIsRefreshing(false);
                }
                setIsLoading(false);
            }
        }
    }, [log, scheduleAutoRefresh]);

    // Initial check on mount
    useEffect(() => {
        isMounted.current = true;
        log('AuthProvider mounted');
        
        const initAuth = async () => {
            await checkAuth();
        };
        
        initAuth();
        
        return () => {
            isMounted.current = false;
            clearRefreshTimeout();
            log('AuthProvider unmounted');
        };
    }, [checkAuth, clearRefreshTimeout, log]);

    // Écouter les changements d'état de l'app (pour iOS/Android)
    useEffect(() => {
        const handleAppStateChange = (nextAppState: string) => {
            if (nextAppState === 'active' && isMounted.current) {
                log('App became active, checking auth');
                refreshAuth();
            }
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);
        
        return () => {
            subscription.remove();
        };
    }, [log]);

    // Login
    const login = useCallback(async (credentials: LoginCredentials) => {
        if (!isMounted.current) {
            throw new Error('Auth context unmounted');
        }

        try {
            setIsLoading(true);
            setError(null);
            
            log('Login attempt', { email: credentials.email });
            const startTime = Date.now();
            
            const result = await auth.login(credentials);
            const elapsed = Date.now() - startTime;
            
            log(`Login successful in ${elapsed}ms`, {
                userId: result.user.id,
                email: result.user.email
            });

            // Attendre un court instant pour garantir la persistance
            await new Promise(resolve => setTimeout(resolve, 50));
            
            // Vérifier l'état après login
            await checkAuth(true);
            
            return result;
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Login failed';
            log('Login error', { error: message, email: credentials.email });
            
            if (isMounted.current) {
                setError(message);
                setIsAuthenticated(false);
                setUser(null);
            }
            
            throw err;
        } finally {
            if (isMounted.current) {
                setIsLoading(false);
            }
        }
    }, [log, checkAuth]);

    // Register
    const register = useCallback(async (data: RegisterData) => {
        if (!isMounted.current) {
            throw new Error('Auth context unmounted');
        }

        try {
            setIsLoading(true);
            setError(null);
            
            log('Register attempt', { email: data.email, name: data.name });
            const startTime = Date.now();
            
            const result = await auth.register(data);
            const elapsed = Date.now() - startTime;
            
            log(`Register successful in ${elapsed}ms`, {
                userId: result.user.id,
                email: result.user.email
            });

            // Petite attente pour la persistance
            await new Promise(resolve => setTimeout(resolve, 50));
            
            // Vérifier l'état après inscription
            await checkAuth(true);
            
            return result;
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Registration failed';
            log('Register error', { error: message, email: data.email });
            
            if (isMounted.current) {
                setError(message);
                setIsAuthenticated(false);
                setUser(null);
            }
            
            throw err;
        } finally {
            if (isMounted.current) {
                setIsLoading(false);
            }
        }
    }, [log, checkAuth]);

    // Logout
    const logout = useCallback(async () => {
        if (!isMounted.current) return;

        try {
            setIsLoading(true);
            setError(null);
            clearRefreshTimeout();
            
            log('Logout initiated');
            
            await auth.logout();
            
            if (isMounted.current) {
                setUser(null);
                setIsAuthenticated(false);
                log('Logout successful');
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Logout failed';
            log('Logout error', message);
            
            if (isMounted.current) {
                setError(message);
                // Forcer la déconnexion même en cas d'erreur
                setUser(null);
                setIsAuthenticated(false);
                await auth.clearTokens();
                await auth.clearUser();
            }
        } finally {
            if (isMounted.current) {
                setIsLoading(false);
            }
        }
    }, [log, clearRefreshTimeout]);

const updateProfile = useCallback(async (data: UpdateProfileData) => {
    try {
        const response = await auth.fetch('/profile', {
            method: 'PUT',
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error('Échec de la mise à jour du profil');
        }

        const updatedUser = await response.json();
        if (isMounted.current) {
            setUser(updatedUser);
        }
    } catch (error) {
        log('Error updating profile:', error);
        throw error;
    }
}, [log]);

const updatePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    try {
        const response = await auth.fetch('/change-password', {
            method: 'POST',
            body: JSON.stringify({ currentPassword, newPassword })
        });

        if (!response.ok) {
            throw new Error('Échec du changement de mot de passe');
        }
    } catch (error) {
        log('Error updating password:', error);
        throw error;
    }
}, [log]);


    // Refresh auth
    const refreshAuth = useCallback(async () => {
        if (!isMounted.current || isRefreshing) return;

        try {
            setIsRefreshing(true);
            log('Manual refresh triggered');
            await checkAuth(true);
        } catch (err) {
            log('Refresh auth error', err);
        } finally {
            if (isMounted.current) {
                setIsRefreshing(false);
            }
        }
    }, [isRefreshing, checkAuth, log]);

    // Clear error
    const clearError = useCallback(() => {
        if (isMounted.current) {
            setError(null);
        }
    }, []);

    // Fournir un objet stable pour éviter les re-renders inutiles
    const contextValue = {
        user,
        isLoading,
        isAuthenticated,
        error,
        isRefreshing,
        login,
        register,
        logout,
        refreshAuth,
        clearError,
        updateProfile,
        updatePassword,
    };

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

// Hook utilitaire pour surveiller les changements d'authentification
export const useAuthChange = (callback: (authState: { user: User | null; isAuthenticated: boolean }) => void) => {
    const { user, isAuthenticated } = useAuth();
    
    useEffect(() => {
        callback({ user, isAuthenticated });
    }, [user, isAuthenticated, callback]);
};