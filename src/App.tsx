import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { DebugUploader } from './components/DebugUploader';
import { useEffect, useState } from 'react';

function AppContent() {
  const { user, loading } = useAuth();
  const [hasUser, setHasUser] = useState(false);

  // Track if we've ever had a user to keep Dashboard mounted
  useEffect(() => {
    console.log('🏠 App: User state changed -', { userId: user?.id, loading, hasUser });
    if (user) {
      console.log('🏠 App: Setting hasUser to true');
      setHasUser(true);
    } else {
      console.log('🏠 App: Setting hasUser to false');
      setHasUser(false);
    }
  }, [user]);

  if (loading) {
    console.log('🏠 App: Showing auth loading screen');
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Loading...</div>
      </div>
    );
  }

  console.log('🏠 App: Rendering views -', { user: !!user, hasUser, showAuth: !user, showDashboard: !!user && hasUser });

  // Render both Auth and Dashboard, but hide one based on user state
  return (
    <>
      <div style={{ display: user ? 'none' : 'block' }}>
        <Auth />
      </div>
      <div style={{ display: user ? 'block' : 'none' }}>
        {hasUser && <Dashboard />}
      </div>
      <DebugUploader />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
