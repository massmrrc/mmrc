import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface Profile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  home_address: string | null;
  pin: string | null;
  is_admin: boolean;
}

interface SignUpData {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  homeAddress?: string;
  pin: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, data: SignUpData) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('🔐 AuthContext: Initializing...');
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('🔐 AuthContext: Got initial session -', { hasSession: !!session, userId: session?.user?.id });
      setUser(session?.user ?? null);
      if (session?.user) {
        console.log('🔐 AuthContext: Loading profile for user:', session.user.id);
        loadProfile(session.user.id);
      } else {
        console.log('🔐 AuthContext: No session, setting loading to false');
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      (async () => {
        console.log('🔐 AuthContext: Auth state changed -', { event, userId: session?.user?.id });
        const newUser = session?.user ?? null;
        // Only update if user actually changed to prevent unnecessary re-renders
        setUser(prevUser => {
          if (prevUser?.id === newUser?.id) {
            console.log('🔐 AuthContext: Same user, not updating');
            return prevUser; // Same user, don't update
          }
          console.log('🔐 AuthContext: User changed, updating');
          return newUser;
        });

        if (session?.user) {
          console.log('🔐 AuthContext: Loading profile after auth change');
          await loadProfile(session.user.id);
        } else {
          console.log('🔐 AuthContext: No user, clearing profile');
          setProfile(null);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    console.log('🔐 AuthContext: loadProfile() called for user:', userId);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data) {
      console.log('🔐 AuthContext: Profile loaded successfully -', { isAdmin: data.is_admin });
      setProfile(data as Profile);
    } else {
      console.error('🔐 AuthContext: Failed to load profile:', error);
    }
    console.log('🔐 AuthContext: Setting loading to false');
    setLoading(false);
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, data: SignUpData) => {
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;

      if (authData.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: authData.user.id,
            email: email,
            first_name: data.firstName,
            last_name: data.lastName,
            phone_number: data.phoneNumber || null,
            home_address: data.homeAddress || null,
            pin: data.pin,
          });

        if (profileError) throw profileError;
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    try {
      console.log('Signing out...');
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Sign out error:', error);
      }
      console.log('Sign out successful');
    } catch (error) {
      console.error('Sign out failed:', error);
    } finally {
      setUser(null);
      setProfile(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
