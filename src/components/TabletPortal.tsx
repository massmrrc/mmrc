import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Train, CheckCircle, Circle, User, ArrowLeft, Lock, Unlock, Maximize } from 'lucide-react';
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

interface ClubMember {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
}

interface TabletPortalProps {
  layout: Layout;
  onBack: () => void;
}

export function TabletPortal({ layout, onBack }: TabletPortalProps) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);
  const [clubMembers, setClubMembers] = useState<ClubMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<ClubMember | null>(null);
  const [showMemberSelect, setShowMemberSelect] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [showExitPinModal, setShowExitPinModal] = useState(false);
  const [showUnlockPinModal, setShowUnlockPinModal] = useState(false);
  const [exitPin, setExitPin] = useState('');
  const [unlockPin, setUnlockPin] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    loadData();

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    const channel = supabase
      .channel(`tablet-${layout.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'check_ins',
          filter: `layout_id=eq.${layout.id}`
        },
        () => {
          loadCheckIns();
        }
      )
      .subscribe();

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      supabase.removeChannel(channel);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [layout.id]);

  const loadData = async () => {
    await Promise.all([loadTracks(), loadCheckIns()]);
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
      setCheckIns(data as CheckIn[]);
    }
  };

  const loadClubMembers = async () => {
    const { data, error } = await supabase
      .from('club_check_ins')
      .select(`
        user_id,
        profiles (
          id,
          first_name,
          last_name,
          email
        )
      `)
      .is('checked_out_at', null);

    if (!error && data) {
      const members = data.map(item => ({
        id: item.profiles.id,
        first_name: item.profiles.first_name,
        last_name: item.profiles.last_name,
        email: item.profiles.email
      }));
      setClubMembers(members);
    }
  };

  const handleTrackClick = async (track: Track) => {
    setSelectedTrack(track);
    setError('');

    const trackCheckIn = checkIns.find(c => c.track_id === track.id);

    if (trackCheckIn) {
      setSelectedMember({
        id: trackCheckIn.user_id,
        first_name: trackCheckIn.profiles.first_name,
        last_name: trackCheckIn.profiles.last_name,
        email: trackCheckIn.profiles.email
      });
      setPin('');
    } else {
      await loadClubMembers();
      setShowMemberSelect(true);
    }
  };

  const handleMemberSelect = (member: ClubMember) => {
    setSelectedMember(member);
    setShowMemberSelect(false);
    setPin('');
    setError('');
  };

  const formatMemberName = (member: ClubMember) => {
    if (!member.first_name || !member.last_name) {
      return member.email.split('@')[0];
    }
    const lastInitial = member.last_name[0];
    return `${member.first_name} ${lastInitial}.`;
  };

  const handlePinSubmit = async (submittedPin?: string) => {
    const pinToVerify = submittedPin || pin;
    if (pinToVerify.length !== 4) {
      setError('PIN must be 4 digits');
      return;
    }

    if (!selectedMember) {
      setError('No member selected');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email, pin')
        .eq('id', selectedMember.id)
        .maybeSingle();

      if (profileError || !profile) {
        setError('Member not found');
        setLoading(false);
        return;
      }

      if (profile.pin !== pinToVerify) {
        setError('Invalid PIN for this member');
        setLoading(false);
        return;
      }

      const trackCheckIn = checkIns.find(c => c.track_id === selectedTrack?.id);

      if (trackCheckIn) {
        if (trackCheckIn.user_id !== profile.id) {
          setError('This track is occupied by another member');
          setLoading(false);
          return;
        }

        const { error: checkOutError } = await supabase
          .from('check_ins')
          .update({ checked_out_at: new Date().toISOString() })
          .eq('id', trackCheckIn.id);

        if (checkOutError) {
          setError('Failed to check out');
          setLoading(false);
          return;
        }
      } else {
        const { error: checkInError } = await supabase
          .from('check_ins')
          .insert({
            user_id: profile.id,
            layout_id: layout.id,
            track_id: selectedTrack?.id,
            checked_in_at: new Date().toISOString()
          });

        if (checkInError) {
          setError('Failed to check in');
          setLoading(false);
          return;
        }
      }

      setSelectedTrack(null);
      setSelectedMember(null);
      setPin('');
      await loadCheckIns();
    } catch (err) {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handlePinInput = async (digit: string) => {
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);

      // Auto-submit when 4 digits are entered
      if (newPin.length === 4) {
        await handlePinSubmit(newPin);
      }
    }
  };

  const handlePinBackspace = () => {
    setPin(pin.slice(0, -1));
  };

  const getTrackUser = (trackId: string) => {
    return checkIns.find(c => c.track_id === trackId);
  };

  const handleExitClick = () => {
    if (isLocked) {
      setShowExitPinModal(true);
      setExitPin('');
      setError('');
    } else {
      onBack();
    }
  };

  const handleExitPinSubmit = async () => {
    if (exitPin.length !== 4) {
      setError('PIN must be 4 digits');
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, is_admin')
      .eq('pin', exitPin.trim())
      .eq('is_admin', true)
      .maybeSingle();

    if (profileError) {
      console.error('Profile error:', profileError);
      setError('Invalid PIN');
      return;
    }

    if (!profile) {
      setError('Invalid PIN');
      return;
    }

    setShowExitPinModal(false);
    setExitPin('');
    setError('');
    onBack();
  };

  const handleExitPinInput = (digit: string) => {
    if (exitPin.length < 4) {
      setExitPin(exitPin + digit);
    }
  };

  const handleExitPinBackspace = () => {
    setExitPin(exitPin.slice(0, -1));
  };

  const handleLockClick = () => {
    if (isLocked) {
      setShowUnlockPinModal(true);
      setUnlockPin('');
      setError('');
    } else {
      setIsLocked(true);
    }
  };

  const handleUnlockPinSubmit = async () => {
    if (unlockPin.length !== 4) {
      setError('PIN must be 4 digits');
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, is_admin')
      .eq('pin', unlockPin.trim())
      .eq('is_admin', true)
      .maybeSingle();

    if (profileError) {
      console.error('Profile error:', profileError);
      setError('Invalid PIN');
      return;
    }

    if (!profile) {
      setError('Invalid PIN');
      return;
    }

    setIsLocked(false);
    setShowUnlockPinModal(false);
    setUnlockPin('');
    setError('');
  };

  const handleUnlockPinInput = (digit: string) => {
    if (unlockPin.length < 4) {
      setUnlockPin(unlockPin + digit);
    }
  };

  const handleUnlockPinBackspace = () => {
    setUnlockPin(unlockPin.slice(0, -1));
  };

  const handleFullscreenToggle = async () => {
    try {
      if (!document.fullscreenElement) {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
          await elem.requestFullscreen();
        } else if ((elem as any).webkitRequestFullscreen) {
          await (elem as any).webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (err) {
      console.log('Fullscreen toggle failed:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-gradient-to-r from-blue-600 to-blue-700 text-white sticky top-0 z-10 shadow-lg">
        <div className="mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4 overflow-x-auto">
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="bg-white/20 p-3 rounded-2xl backdrop-blur">
                <Train className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">{layout.name}</h1>
                <p className="text-blue-100 mt-1 text-sm">Tablet Check-In Portal</p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                onClick={handleFullscreenToggle}
                className="flex items-center gap-2 px-6 py-3 bg-green-500 hover:bg-green-600 rounded-2xl transition backdrop-blur font-semibold text-base shadow-lg"
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              >
                <Maximize className="w-5 h-5" />
                <span className="whitespace-nowrap">{isFullscreen ? 'Exit' : 'Full'}</span>
              </button>
              <button
                onClick={handleLockClick}
                className={`flex items-center gap-2 px-6 py-3 rounded-2xl transition backdrop-blur font-semibold text-base ${
                  isLocked
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-white/20 hover:bg-white/30 text-white'
                }`}
              >
                {isLocked ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
                {isLocked ? 'Locked' : 'Unlocked'}
              </button>
              <button
                onClick={handleExitClick}
                className="flex items-center gap-2 px-6 py-3 bg-white/20 hover:bg-white/30 rounded-2xl transition backdrop-blur font-semibold text-base"
              >
                <ArrowLeft className="w-5 h-5" />
                Exit
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto px-8 py-6">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Select Your Track</h2>
          <p className="text-slate-600 text-xl">Tap a track to check in or check out</p>
        </div>

        <div className={`grid gap-6 max-w-7xl mx-auto ${tracks.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {tracks.map((track) => {
            const trackUser = getTrackUser(track.id);
            const isOccupied = !!trackUser;

            return (
              <button
                key={track.id}
                onClick={() => handleTrackClick(track)}
                className={`bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all border-4 active:scale-95 ${
                  isOccupied
                    ? 'border-red-300 hover:border-red-500'
                    : 'border-green-300 hover:border-green-500'
                }`}
              >
                <div className="flex flex-col items-center gap-4">
                  {isOccupied ? (
                    <CheckCircle className="w-20 h-20 text-red-500" />
                  ) : (
                    <Circle className="w-20 h-20 text-green-500" />
                  )}

                  <div className="text-center">
                    <h3 className="text-4xl font-bold text-slate-900">
                      Track {track.track_number}
                    </h3>
                    {track.track_name && (
                      <p className="text-lg text-slate-600 mt-2">{track.track_name}</p>
                    )}
                  </div>

                  {isOccupied ? (
                    <div className="flex flex-col items-center gap-3 mt-2">
                      <div className="flex items-center gap-2 text-slate-700">
                        <User className="w-7 h-7" />
                        <span className="font-semibold text-xl">
                          {formatNamePrivacy(trackUser.profiles.first_name, trackUser.profiles.last_name, trackUser.profiles.email)}
                        </span>
                      </div>
                      <div className="text-lg font-bold text-red-600 bg-red-50 px-5 py-2 rounded-full">
                        In Use
                      </div>
                    </div>
                  ) : (
                    <div className="text-2xl font-bold text-green-600 mt-2">
                      Available
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {showMemberSelect && selectedTrack && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-8 z-50">
          <div className="bg-white rounded-3xl p-10 max-w-5xl w-full shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="text-center mb-8">
              <h3 className="text-4xl font-bold text-slate-900 mb-3">
                Who are you?
              </h3>
              <p className="text-slate-600 text-xl">
                Select your name for Track {selectedTrack.track_number}
              </p>
            </div>

            {clubMembers.length === 0 ? (
              <div className="bg-yellow-50 border-3 border-yellow-200 rounded-2xl p-8 text-center">
                <p className="text-yellow-800 font-semibold text-xl">
                  No members are currently checked in at the club.
                </p>
                <p className="text-yellow-700 text-lg mt-3">
                  Please check in at the club first before using a track.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-4 mb-8">
                {clubMembers.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => handleMemberSelect(member)}
                    className="bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 border-3 border-blue-300 hover:border-blue-500 text-slate-900 font-semibold py-8 px-5 rounded-2xl transition-all shadow-md hover:shadow-xl active:scale-95"
                  >
                    <div className="flex items-center justify-center gap-4">
                      <User className="w-8 h-8 text-blue-600" />
                      <span className="text-2xl">{formatMemberName(member)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => {
                setShowMemberSelect(false);
                setSelectedTrack(null);
                setError('');
              }}
              className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-5 rounded-2xl transition text-xl"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {selectedTrack && selectedMember && !showMemberSelect && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-8 z-50">
          <div className="bg-white rounded-3xl p-10 max-w-lg w-full shadow-2xl">
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-4 mb-4">
                <div className="bg-blue-100 p-4 rounded-full">
                  <User className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-3xl font-bold text-slate-900">
                  {formatMemberName(selectedMember)}
                </h3>
              </div>
              <p className="text-slate-600 text-2xl mb-2">
                Track {selectedTrack.track_number}
              </p>
              <p className="text-slate-500 text-lg">
                {checkIns.find(c => c.track_id === selectedTrack.id)
                  ? 'Enter your PIN to check out'
                  : 'Enter your PIN to check in'}
              </p>
            </div>

            <div className="bg-slate-100 rounded-2xl p-8">
              <div className="flex justify-center gap-3 mb-6">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-16 h-20 bg-white rounded-xl flex items-center justify-center border-3 border-slate-300 shadow-sm"
                  >
                    <span className="text-4xl font-bold text-slate-900">
                      {pin[i] ? '•' : ''}
                    </span>
                  </div>
                ))}
              </div>

              {error && (
                <div className="bg-red-50 border-3 border-red-200 rounded-xl p-4 mb-6">
                  <p className="text-red-700 font-semibold text-center text-lg">{error}</p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <button
                    key={num}
                    onClick={() => handlePinInput(num.toString())}
                    className="bg-white hover:bg-blue-50 text-slate-900 text-3xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-blue-500 active:scale-95"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={handlePinBackspace}
                  className="bg-white hover:bg-red-50 text-slate-900 text-2xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-red-500 active:scale-95"
                >
                  ←
                </button>
                <button
                  onClick={() => handlePinInput('0')}
                  className="bg-white hover:bg-blue-50 text-slate-900 text-3xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-blue-500 active:scale-95"
                >
                  0
                </button>
                <button
                  onClick={async () => {
                    setSelectedMember(null);
                    setPin('');
                    setError('');
                    await loadClubMembers();
                    setShowMemberSelect(true);
                  }}
                  className="bg-white hover:bg-slate-100 text-slate-600 text-base font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 active:scale-95"
                >
                  Back
                </button>
              </div>

              <button
                onClick={() => handlePinSubmit()}
                disabled={pin.length !== 4 || loading}
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white text-2xl font-bold py-6 rounded-2xl transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg active:scale-95"
              >
                {loading ? 'Processing...' : checkIns.find(c => c.track_id === selectedTrack.id) ? 'Check Out' : 'Check In'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showExitPinModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-8 z-50">
          <div className="bg-white rounded-3xl p-10 max-w-lg w-full shadow-2xl">
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <div className="bg-red-100 p-5 rounded-full">
                  <Lock className="w-10 h-10 text-red-600" />
                </div>
              </div>
              <h3 className="text-3xl font-bold text-slate-900 mb-3">
                Admin PIN Required
              </h3>
              <p className="text-slate-600 text-xl">
                Enter admin PIN to exit the portal
              </p>
            </div>

            <div className="bg-slate-100 rounded-2xl p-8">
              <div className="flex justify-center gap-3 mb-6">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-16 h-20 bg-white rounded-xl flex items-center justify-center border-3 border-slate-300 shadow-sm"
                  >
                    <span className="text-4xl font-bold text-slate-900">
                      {exitPin[i] ? '•' : ''}
                    </span>
                  </div>
                ))}
              </div>

              {error && (
                <div className="bg-red-50 border-3 border-red-200 rounded-xl p-4 mb-6">
                  <p className="text-red-700 font-semibold text-center text-lg">{error}</p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleExitPinInput(num.toString())}
                    className="bg-white hover:bg-blue-50 text-slate-900 text-3xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-blue-500 active:scale-95"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={handleExitPinBackspace}
                  className="bg-white hover:bg-red-50 text-slate-900 text-2xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-red-500 active:scale-95"
                >
                  ←
                </button>
                <button
                  onClick={() => handleExitPinInput('0')}
                  className="bg-white hover:bg-blue-50 text-slate-900 text-3xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-blue-500 active:scale-95"
                >
                  0
                </button>
                <button
                  onClick={() => {
                    setShowExitPinModal(false);
                    setExitPin('');
                    setError('');
                  }}
                  className="bg-white hover:bg-slate-100 text-slate-600 text-base font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 active:scale-95"
                >
                  Cancel
                </button>
              </div>

              <button
                onClick={handleExitPinSubmit}
                disabled={exitPin.length !== 4}
                className="w-full mt-6 bg-red-600 hover:bg-red-700 text-white text-2xl font-bold py-6 rounded-2xl transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg active:scale-95"
              >
                Exit Portal
              </button>
            </div>
          </div>
        </div>
      )}

      {showUnlockPinModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-8 z-50">
          <div className="bg-white rounded-3xl p-10 max-w-lg w-full shadow-2xl">
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <div className="bg-blue-100 p-5 rounded-full">
                  <Unlock className="w-10 h-10 text-blue-600" />
                </div>
              </div>
              <h3 className="text-3xl font-bold text-slate-900 mb-3">
                Admin PIN Required
              </h3>
              <p className="text-slate-600 text-xl">
                Enter admin PIN to unlock the portal
              </p>
            </div>

            <div className="bg-slate-100 rounded-2xl p-8">
              <div className="flex justify-center gap-3 mb-6">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-16 h-20 bg-white rounded-xl flex items-center justify-center border-3 border-slate-300 shadow-sm"
                  >
                    <span className="text-4xl font-bold text-slate-900">
                      {unlockPin[i] ? '•' : ''}
                    </span>
                  </div>
                ))}
              </div>

              {error && (
                <div className="bg-red-50 border-3 border-red-200 rounded-xl p-4 mb-6">
                  <p className="text-red-700 font-semibold text-center text-lg">{error}</p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleUnlockPinInput(num.toString())}
                    className="bg-white hover:bg-blue-50 text-slate-900 text-3xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-blue-500 active:scale-95"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={handleUnlockPinBackspace}
                  className="bg-white hover:bg-red-50 text-slate-900 text-2xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-red-500 active:scale-95"
                >
                  ←
                </button>
                <button
                  onClick={() => handleUnlockPinInput('0')}
                  className="bg-white hover:bg-blue-50 text-slate-900 text-3xl font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 hover:border-blue-500 active:scale-95"
                >
                  0
                </button>
                <button
                  onClick={() => {
                    setShowUnlockPinModal(false);
                    setUnlockPin('');
                    setError('');
                  }}
                  className="bg-white hover:bg-slate-100 text-slate-600 text-base font-bold py-6 rounded-2xl shadow-md transition border-3 border-slate-200 active:scale-95"
                >
                  Cancel
                </button>
              </div>

              <button
                onClick={handleUnlockPinSubmit}
                disabled={unlockPin.length !== 4}
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white text-2xl font-bold py-6 rounded-2xl transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg active:scale-95"
              >
                Unlock Portal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
