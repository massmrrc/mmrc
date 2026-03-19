import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { User, Lock, ArrowLeft, Save } from 'lucide-react';

interface ProfileProps {
  onBack: () => void;
}

export function Profile({ onBack }: ProfileProps) {
  const { user, profile } = useAuth();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [currentPin, setCurrentPin] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPin();
  }, []);

  const loadPin = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('pin')
      .eq('id', user?.id)
      .maybeSingle();

    if (!error && data) {
      setCurrentPin(data.pin || null);
    }
  };

  const handleSavePin = async () => {
    setError('');
    setSuccess('');

    if (pin.length !== 4) {
      setError('PIN must be exactly 4 digits');
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      setError('PIN must contain only numbers');
      return;
    }

    if (pin !== confirmPin) {
      setError('PINs do not match');
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ pin })
        .eq('id', user?.id);

      if (updateError) {
        setError('Failed to save PIN');
      } else {
        setSuccess('PIN saved successfully!');
        setCurrentPin(pin);
        setPin('');
        setConfirmPin('');
      }
    } catch (err) {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-700 hover:text-blue-600 mb-3 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <User className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
              <p className="text-slate-600">Manage your account settings</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Account Information</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-slate-600">Name</label>
              <p className="text-lg text-slate-900">
                {profile?.first_name && profile?.last_name
                  ? `${profile.first_name} ${profile.last_name}`
                  : 'Not set'}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600">Email</label>
              <p className="text-lg text-slate-900">{user?.email}</p>
            </div>
            {profile?.phone_number && (
              <div>
                <label className="text-sm font-medium text-slate-600">Phone</label>
                <p className="text-lg text-slate-900">{profile.phone_number}</p>
              </div>
            )}
            {profile?.home_address && (
              <div>
                <label className="text-sm font-medium text-slate-600">Address</label>
                <p className="text-lg text-slate-900">{profile.home_address}</p>
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-slate-600">Role</label>
              <p className="text-lg text-slate-900">{profile?.is_admin ? 'Admin' : 'Member'}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <Lock className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">Tablet Check-In PIN</h2>
              <p className="text-sm text-slate-600">
                Set a 4-digit PIN for quick check-in at layout tablets
              </p>
            </div>
          </div>

          {currentPin && (
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4 mb-6">
              <p className="text-green-700 font-medium">
                Your PIN is currently set. You can change it below.
              </p>
            </div>
          )}

          {!currentPin && (
            <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-4 mb-6">
              <p className="text-amber-700 font-medium">
                You need to set a PIN to use the tablet check-in system at each layout.
              </p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                New PIN (4 digits)
              </label>
              <input
                type="password"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 4-digit PIN"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition text-lg tracking-widest"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Confirm PIN
              </label>
              <input
                type="password"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Re-enter PIN"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition text-lg tracking-widest"
              />
            </div>

            {error && (
              <div className="bg-red-50 border-2 border-red-200 rounded-lg p-3">
                <p className="text-red-700 font-medium">{error}</p>
              </div>
            )}

            {success && (
              <div className="bg-green-50 border-2 border-green-200 rounded-lg p-3">
                <p className="text-green-700 font-medium">{success}</p>
              </div>
            )}

            <button
              onClick={handleSavePin}
              disabled={loading || !pin || !confirmPin}
              className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5" />
              {loading ? 'Saving...' : currentPin ? 'Update PIN' : 'Set PIN'}
            </button>
          </div>

          <div className="mt-6 bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">How to use your PIN:</h3>
            <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
              <li>Check in at the club using the "Check In to Club" button on the main dashboard</li>
              <li>Go to any layout with a dedicated tablet</li>
              <li>Tap the track you want to use on the tablet</li>
              <li>Enter your 4-digit PIN to confirm your identity</li>
              <li>You'll be checked in to that track automatically</li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}
