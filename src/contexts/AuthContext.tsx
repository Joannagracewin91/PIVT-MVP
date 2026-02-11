import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase, isDemoMode } from '@/lib/supabase';

// Demo user for when Supabase is not configured
const DEMO_USER: User = {
  id: 'demo-user-id',
  email: 'demo@pivt.app',
  app_metadata: {},
  user_metadata: {
    full_name: 'Demo User',
    avatar_url: null,
  },
  aud: 'authenticated',
  created_at: new Date().toISOString(),
};

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string, metadata?: { full_name?: string }) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  signInWithOAuth: (provider: 'google' | 'github' | 'azure') => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
  updateProfile: (data: { full_name?: string; avatar_url?: string }) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If in demo mode, set demo user immediately
    if (isDemoMode) {
      setUser(DEMO_USER);
      setLoading(false);
      return;
    }

    // Get initial session
    supabase?.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase?.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);

        // Handle specific auth events
        if (event === 'SIGNED_IN') {
          // Sync user profile to database
          if (session?.user) {
            await syncUserProfile(session.user);
          }
        }
      }
    ) ?? { data: { subscription: { unsubscribe: () => {} } } };

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Sync user profile to profiles table
  const syncUserProfile = async (user: User) => {
    if (!supabase) return;

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        email: user.email!,
        full_name: user.user_metadata?.full_name || null,
        avatar_url: user.user_metadata?.avatar_url || null,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'id',
      });

    if (error) {
      console.error('Error syncing user profile:', error);
    }
  };

  const signIn = async (email: string, password: string) => {
    if (isDemoMode) {
      setUser(DEMO_USER);
      return { error: null };
    }

    const { error } = await supabase!.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (
    email: string,
    password: string,
    metadata?: { full_name?: string }
  ) => {
    if (isDemoMode) {
      setUser(DEMO_USER);
      return { error: null };
    }

    const { error } = await supabase!.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    });
    return { error };
  };

  const signOut = async () => {
    if (isDemoMode) {
      setUser(null);
      return;
    }

    await supabase!.auth.signOut();
  };

  const signInWithOAuth = async (provider: 'google' | 'github' | 'azure') => {
    if (isDemoMode) {
      setUser(DEMO_USER);
      return;
    }

    await supabase!.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  const resetPassword = async (email: string) => {
    if (isDemoMode) {
      return { error: null };
    }

    const { error } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    return { error };
  };

  const updateProfile = async (data: { full_name?: string; avatar_url?: string }) => {
    if (isDemoMode) {
      setUser({
        ...DEMO_USER,
        user_metadata: {
          ...DEMO_USER.user_metadata,
          ...data,
        },
      });
      return { error: null };
    }

    try {
      // Update auth metadata
      const { error: authError } = await supabase!.auth.updateUser({
        data,
      });

      if (authError) throw authError;

      // Update profiles table
      const { error: profileError } = await supabase!
        .from('profiles')
        .update({
          full_name: data.full_name,
          avatar_url: data.avatar_url,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user!.id);

      if (profileError) throw profileError;

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const value = {
    user,
    session,
    loading,
    isDemoMode,
    signIn,
    signUp,
    signOut,
    signInWithOAuth,
    resetPassword,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Higher-order component for protected routes
export function withAuth<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  options?: { redirectTo?: string }
) {
  return function WithAuthComponent(props: P) {
    const { user, loading } = useAuth();

    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-900">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-slate-400">Loading...</p>
          </div>
        </div>
      );
    }

    if (!user) {
      // Redirect to login
      window.location.href = options?.redirectTo || '/login';
      return null;
    }

    return <WrappedComponent {...props} />;
  };
}
