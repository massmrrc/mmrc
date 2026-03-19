import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ArrowLeft, User, CheckCircle, Circle, LogOut, Calendar as CalendarIcon, Maximize, Minimize } from 'lucide-react';
import { formatNamePrivacy } from '../lib/utils';

interface Layout {
  id: string;
  name: string;
  description: string;
}

interface Track {
  id: string;
  track_number: number;
  track_name: string;
}

interface CheckIn {
  id: string;
  user_id: string;
  track_id: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    email: string;
  };
}

interface LayoutViewProps {
  layout: Layout;
  onBack: () => void;
  onDateClick: () => void;
}

export function LayoutView({ layout, onBack, onDateClick }: LayoutViewProps) {
  const { user, signOut } = useAuth();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [myCheckIns, setMyCheckIns] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    loadData();

    let pollInterval: NodeJS.Timeout;

    const channel = supabase
      .channel(`layout-checkins-${layout.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'check_ins',
          filter: `layout_id=eq.${layout.id}`
        },
        async () => {
          await loadCheckIns();
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          if (pollInterval) {
            clearInterval(pollInterval);
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          if (!pollInterval) {
            pollInterval = setInterval(() => {
              loadCheckIns();
            }, 1000);
          }
        }
      });

    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
      supabase.removeChannel(channel);
    };
  }, [layout.id, user]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadTracks(), loadCheckIns()]);
    setLoading(false);
  };

  const loadTracks = async () => {
    const { data, error } = await supabase
      .from('tracks')
      .select('*')
      .eq('layout_id', layout.id)
      .order('track_number');

    if (!error && data) {
      setTracks(data);
    }
  };

  const loadCheckIns = async () => {
    const { data, error } = await supabase
      .from('check_ins')
      .select(`
        *,
        profiles (
          first_name,
          last_name,
          email
        )
      `)
      .eq('layout_id', layout.id)
      .is('checked_out_at', null);

    if (!error && data) {
      const typedData = data as CheckIn[];
      setCheckIns(typedData);
      const userCheckIns = typedData.filter(c => c.user_id === user?.id);
      setMyCheckIns(userCheckIns);
    }
  };

  const handleCheckIn = async (trackId: string) => {
    if (!user) {
      setError('User not authenticated');
      return;
    }

    setActionLoading(trackId);
    setError('');

    try {
      // Verify the track is still available
      const { data: existingCheckIn } = await supabase
        .from('check_ins')
        .select('id')
        .eq('track_id', trackId)
        .is('checked_out_at', null)
        .maybeSingle();

      if (existingCheckIn) {
        setError('This track was just taken by someone else. Please select another track.');
        await loadCheckIns();
        return;
      }

      // Attempt to check in to the new track
      const { error: checkinError } = await supabase
        .from('check_ins')
        .insert({
          user_id: user.id,
          layout_id: layout.id,
          track_id: trackId,
        });

      if (checkinError) {
        console.error('Check-in error:', checkinError);

        // Check if it's a unique constraint violation
        if (checkinError.code === '23505') {
          setError('This track was just taken by someone else. Please select another track.');
          await loadCheckIns();
          return;
        }

        throw new Error(`Failed to check in: ${checkinError.message}`);
      }

      await loadCheckIns();
    } catch (error: any) {
      console.error('Error in handleCheckIn:', error);
      setError(error.message || 'Failed to check in. Please try again.');
      await loadCheckIns();
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckOut = async (checkInId: string) => {
    setActionLoading(`checkout-${checkInId}`);
    setError('');

    try {
      const { error } = await supabase
        .from('check_ins')
        .update({ checked_out_at: new Date().toISOString() })
        .eq('id', checkInId);

      if (error) {
        console.error('Checkout error:', error);
        throw new Error(`Failed to check out: ${error.message}`);
      }

      await loadCheckIns();
    } catch (error: any) {
      console.error('Error in handleCheckOut:', error);
      setError(error.message || 'Failed to check out. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('Error toggling fullscreen:', error);
    }
  };

  const getTrackUser = (trackId: string) => {
    return checkIns.find(c => c.track_id === trackId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-start justify-between mb-3">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-slate-700 hover:text-blue-600 transition"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Layouts</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={toggleFullscreen}
                className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
              </button>
              <button
                onClick={onDateClick}
                className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <CalendarIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Calendar</span>
              </button>
              <button
                onClick={async () => {
                  await signOut();
                }}
                className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{layout.name}</h1>
            <p className="text-slate-600 mt-1">{layout.description}</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-6">
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Track Availability</h2>
          <p className="text-slate-600">
            {myCheckIns.length > 0
              ? 'You can check into multiple tracks. Select any available track to add it.'
              : 'Select an available track to check in'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tracks.map((track) => {
            const trackUser = getTrackUser(track.id);
            const isOccupied = !!trackUser;
            const isMyTrack = trackUser?.user_id === user?.id;
            const myCheckIn = myCheckIns.find(c => c.track_id === track.id);

            return (
              <div
                key={track.id}
                className={`bg-white rounded-xl p-5 shadow-sm border-2 transition-all ${
                  isMyTrack
                    ? 'border-green-500'
                    : isOccupied
                    ? 'border-red-300'
                    : 'border-slate-200 hover:border-blue-500'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 text-lg">
                      Track {track.track_number}
                    </h3>
                    {track.track_name && (
                      <p className="text-sm text-slate-600">{track.track_name}</p>
                    )}
                  </div>
                  {isOccupied ? (
                    <CheckCircle className={`w-5 h-5 ${isMyTrack ? 'text-green-600' : 'text-red-500'}`} />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300" />
                  )}
                </div>

                {isOccupied ? (
                  <div className="mb-3">
                    <div className="flex items-center gap-2 text-sm mb-1">
                      <User className={`w-4 h-4 ${isMyTrack ? 'text-green-600' : 'text-slate-500'}`} />
                      <span className={isMyTrack ? 'text-green-700 font-medium' : 'text-slate-600'}>
                        {isMyTrack
                          ? 'You'
                          : formatNamePrivacy(trackUser.profiles.first_name, trackUser.profiles.last_name, trackUser.profiles.email)}
                      </span>
                    </div>
                    {!isMyTrack && (
                      <div className="text-xs font-semibold text-red-600">In Use</div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-green-600 font-medium mb-3">Available</div>
                )}

                {!isOccupied && (
                  <button
                    onClick={() => handleCheckIn(track.id)}
                    disabled={actionLoading === track.id}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition disabled:opacity-50"
                  >
                    {actionLoading === track.id ? 'Checking in...' : 'Check In'}
                  </button>
                )}

                {isOccupied && !isMyTrack && (
                  <div className="w-full bg-red-50 border-2 border-red-200 text-red-700 py-2 px-4 rounded-lg text-center font-semibold">
                    Unavailable
                  </div>
                )}

                {isMyTrack && myCheckIn && (
                  <button
                    onClick={() => handleCheckOut(myCheckIn.id)}
                    disabled={actionLoading === `checkout-${myCheckIn.id}`}
                    className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition disabled:opacity-50"
                  >
                    {actionLoading === `checkout-${myCheckIn.id}` ? 'Checking out...' : 'Check Out'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {tracks.length === 0 && (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm">
            <p className="text-slate-600">No tracks available for this layout</p>
          </div>
        )}
      </main>
    </div>
  );
}
