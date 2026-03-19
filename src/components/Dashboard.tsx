import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Train, Users, LogOut, ChevronRight, Settings, LogIn, MapPin, Calendar as CalendarIcon, User, Maximize, Minimize, Package, Layout as LayoutIcon } from 'lucide-react';
import { LayoutView } from './LayoutView';
import { AdminPortal } from './AdminPortal';
import Calendar from './Calendar';
import { DayView } from './DayView';
import { TimeSchedule } from './TimeSchedule';
import { CompactCalendar } from './CompactCalendar';
import { Profile } from './Profile';
import { TabletPortal } from './TabletPortal';
import { MemberInventory } from './MemberInventory';
import { formatNamePrivacy } from '../lib/utils';

interface Layout {
  id: string;
  name: string;
  description: string;
  display_order: number;
}

interface Track {
  id: string;
  layout_id: string;
  track_number: number;
  track_name: string;
}

interface CheckIn {
  id: string;
  user_id: string;
  layout_id: string;
  track_id: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    email: string;
  };
}

interface ClubCheckIn {
  id: string;
  user_id: string;
  checked_in_at: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    email: string;
  };
}

interface InventoryItem {
  id: string;
  unique_code: string;
  name: string;
  is_available: boolean;
}

interface InventoryCheckout {
  id: string;
  item_id: string;
  returned_at: string | null;
}

export function Dashboard() {
  const { user, profile, signOut, loading: authLoading } = useAuth();
  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [activeCheckIns, setActiveCheckIns] = useState<CheckIn[]>([]);
  const [clubCheckIns, setClubCheckIns] = useState<ClubCheckIn[]>([]);
  const [myClubCheckIn, setMyClubCheckIn] = useState<ClubCheckIn | null>(null);
  const [selectedLayout, setSelectedLayout] = useState<Layout | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [tabletLayout, setTabletLayout] = useState<Layout | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [scheduleLayout, setScheduleLayout] = useState<Layout | null>(null);
  const [calendarView, setCalendarView] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [inventoryCheckouts, setInventoryCheckouts] = useState<InventoryCheckout[]>([]);
  const [totalMembers, setTotalMembers] = useState(0);

  // Load layouts
  const loadLayouts = useCallback(async () => {
    const { data, error } = await supabase
      .from('layouts')
      .select('*')
      .order('display_order');

    if (!error && data) {
      setLayouts(prev => {
        if (JSON.stringify(prev) !== JSON.stringify(data)) {
          return data;
        }
        return prev;
      });
    }
  }, []);

  // Load tracks
  const loadTracks = useCallback(async () => {
    const { data, error } = await supabase
      .from('tracks')
      .select('*')
      .order('layout_id, track_number');

    if (!error && data) {
      setTracks(prev => {
        if (JSON.stringify(prev) !== JSON.stringify(data)) {
          return data;
        }
        return prev;
      });
    }
  }, []);

  // Load check-ins
  const loadCheckIns = useCallback(async () => {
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
      .is('checked_out_at', null);

    if (!error && data) {
      setActiveCheckIns(prev => {
        if (JSON.stringify(prev) !== JSON.stringify(data)) {
          return data as CheckIn[];
        }
        return prev;
      });
    }
  }, []);

  // Load club check-ins
  const loadClubCheckIns = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('club_check_ins')
      .select(`
        *,
        profiles (
          first_name,
          last_name,
          email
        )
      `)
      .is('checked_out_at', null);

    if (!error && data) {
      const typedData = data as ClubCheckIn[];
      setClubCheckIns(prev => {
        if (JSON.stringify(prev) !== JSON.stringify(typedData)) {
          return typedData;
        }
        return prev;
      });
      const myCheckIn = typedData.find(c => c.user_id === user.id);
      setMyClubCheckIn(prev => {
        if (JSON.stringify(prev) !== JSON.stringify(myCheckIn || null)) {
          return myCheckIn || null;
        }
        return prev;
      });
    }
  }, [user]);

  // Load inventory
  const loadInventory = useCallback(async () => {
    const { data: items } = await supabase
      .from('inventory_items')
      .select('*')
      .order('name');

    const { data: checkouts } = await supabase
      .from('inventory_checkouts')
      .select('*')
      .is('returned_at', null);

    if (items) {
      setInventoryItems(prev => {
        if (JSON.stringify(prev) !== JSON.stringify(items)) {
          return items;
        }
        return prev;
      });
    }
    if (checkouts) {
      setInventoryCheckouts(prev => {
        if (JSON.stringify(prev) !== JSON.stringify(checkouts)) {
          return checkouts;
        }
        return prev;
      });
    }
  }, []);

  // Load total members
  const loadTotalMembers = useCallback(async () => {
    const { count } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (count !== null) {
      setTotalMembers(prev => prev !== count ? count : prev);
    }
  }, []);

  // Load all data
  const loadAllData = useCallback(async (showLoadingState = true) => {
    if (showLoadingState) {
      setLoading(true);
    }
    await Promise.all([
      loadLayouts(),
      loadTracks(),
      loadCheckIns(),
      loadClubCheckIns(),
      loadInventory(),
      loadTotalMembers()
    ]);
    if (showLoadingState) {
      setLoading(false);
    }
  }, [loadLayouts, loadTracks, loadCheckIns, loadClubCheckIns, loadInventory, loadTotalMembers]);

  // Load data when returning to main dashboard
  useEffect(() => {
    if (!user || authLoading) return;

    // Only load when on main dashboard
    if (selectedLayout || showAdmin || showCalendar || showProfile || showInventory || tabletLayout || selectedDate || scheduleLayout || calendarView) {
      return;
    }

    console.log('Loading all dashboard data');
    loadAllData();
  }, [user, authLoading, selectedLayout, showAdmin, showCalendar, showProfile, showInventory, tabletLayout, selectedDate, scheduleLayout, calendarView, loadAllData]);

  // Set up realtime subscriptions with aggressive polling fallback
  useEffect(() => {
    if (!user) return;

    console.log('[DASHBOARD] Setting up realtime subscriptions');
    let pollInterval: NodeJS.Timeout;
    let realtimeWorking = false;

    // Define inline handlers to avoid dependency issues
    const handleLayoutsChange = async (payload: any) => {
      console.log('[REALTIME] Layouts changed:', payload);
      realtimeWorking = true;
      const { data, error } = await supabase
        .from('layouts')
        .select('*')
        .order('display_order');
      if (!error && data) {
        setLayouts(data);
      }
    };

    const handleTracksChange = async (payload: any) => {
      console.log('[REALTIME] Tracks changed:', payload);
      realtimeWorking = true;
      const { data, error } = await supabase
        .from('tracks')
        .select('*')
        .order('layout_id, track_number');
      if (!error && data) {
        setTracks(data);
      }
    };

    const handleCheckInsChange = async (payload: any) => {
      console.log('[REALTIME] Check-ins changed:', payload);
      realtimeWorking = true;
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
        .is('checked_out_at', null);
      if (!error && data) {
        setActiveCheckIns(data as any);
      }
    };

    const handleClubCheckInsChange = async (payload: any) => {
      console.log('[REALTIME] Club check-ins changed:', payload);
      realtimeWorking = true;
      const { data, error } = await supabase
        .from('club_check_ins')
        .select(`
          *,
          profiles (
            first_name,
            last_name,
            email
          )
        `)
        .is('checked_out_at', null)
        .order('checked_in_at', { ascending: false });
      if (!error && data) {
        setClubCheckIns(data as any);
        const myCheckIn = data.find((ci: any) => ci.user_id === user.id);
        setMyClubCheckIn(myCheckIn || null);
      }
    };

    const handleInventoryChange = async (payload: any) => {
      console.log('[REALTIME] Inventory changed:', payload);
      realtimeWorking = true;
      const [itemsResult, checkoutsResult] = await Promise.all([
        supabase.from('inventory_items').select('*').order('name'),
        supabase.from('inventory_checkouts').select('*').is('returned_at', null)
      ]);
      if (!itemsResult.error && itemsResult.data) {
        setInventoryItems(itemsResult.data);
      }
      if (!checkoutsResult.error && checkoutsResult.data) {
        setInventoryCheckouts(checkoutsResult.data);
      }
    };

    const handleProfilesChange = async (payload: any) => {
      console.log('[REALTIME] Profiles changed:', payload);
      realtimeWorking = true;
      const { count } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });
      if (count !== null) {
        setTotalMembers(count);
      }
    };

    // Start aggressive polling immediately (every 2 seconds)
    console.log('[POLLING] Starting aggressive polling (2s interval)');
    pollInterval = setInterval(() => {
      console.log('[POLLING] Fetching latest data...');
      loadAllData(false);
    }, 2000);

    // Set up realtime channel as backup
    const channel = supabase
      .channel('dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'layouts' }, handleLayoutsChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tracks' }, handleTracksChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'check_ins' }, handleCheckInsChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'club_check_ins' }, handleClubCheckInsChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_items' }, handleInventoryChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_checkouts' }, handleInventoryChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, handleProfilesChange)
      .subscribe(async (status) => {
        console.log('[REALTIME] Channel status:', status);
        if (status === 'SUBSCRIBED') {
          console.log('[REALTIME] ✓ Connected successfully');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          console.log('[REALTIME] ✗ Connection failed, polling will continue');
        }
      });

    return () => {
      console.log('[DASHBOARD] Cleaning up subscriptions and polling');
      if (pollInterval) {
        clearInterval(pollInterval);
      }
      supabase.removeChannel(channel);
    };
  }, [user, loadAllData]);

  // Fullscreen handling
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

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

  const handleClubCheckIn = async () => {
    if (!user || checkingIn) return;

    setCheckingIn(true);
    try {
      const { error } = await supabase
        .from('club_check_ins')
        .insert({ user_id: user.id });

      if (error) throw error;
      await loadAllData(false);
    } catch (error) {
      console.error('Check-in error:', error);
    } finally {
      setCheckingIn(false);
    }
  };

  const handleClubCheckOut = async () => {
    if (!myClubCheckIn || checkingIn) return;

    setCheckingIn(true);
    try {
      const { error } = await supabase
        .from('club_check_ins')
        .update({ checked_out_at: new Date().toISOString() })
        .eq('id', myClubCheckIn.id);

      if (error) throw error;
      await loadAllData(false);
    } catch (error) {
      console.error('Checkout error:', error);
    } finally {
      setCheckingIn(false);
    }
  };

  // Calculate stats
  const layoutsInUse = new Set(activeCheckIns.map(c => c.layout_id)).size;
  const tracksInUse = activeCheckIns.length;
  const tracksAvailable = tracks.length - tracksInUse;
  const inventoryInUse = inventoryCheckouts.length;
  const inventoryAvailable = inventoryItems.filter(item => {
    const isCheckedOut = inventoryCheckouts.some(co => co.item_id === item.id);
    return !isCheckedOut;
  }).length;
  const activityRate = tracks.length > 0 ? Math.round((tracksInUse / tracks.length) * 100) : 0;

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Loading...</div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Please sign in</div>
      </div>
    );
  }

  if (tabletLayout) {
    return (
      <TabletPortal
        layout={tabletLayout}
        onBack={() => setTabletLayout(null)}
      />
    );
  }

  if (scheduleLayout && selectedDate) {
    return (
      <TimeSchedule
        layout={scheduleLayout}
        selectedDate={selectedDate}
        onBack={() => setScheduleLayout(null)}
      />
    );
  }

  if (selectedDate) {
    return (
      <DayView
        date={selectedDate}
        onBack={() => setSelectedDate(null)}
        onScheduleClick={(layout) => setScheduleLayout(layout)}
      />
    );
  }

  if (calendarView) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCalendarView(false)}
                className="flex items-center gap-2 text-slate-700 hover:text-blue-600 transition"
              >
                <ChevronRight className="w-5 h-5 rotate-180" />
                <span>Back</span>
              </button>
              <h1 className="text-xl font-bold text-slate-900">Calendar</h1>
              <div className="w-20"></div>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Calendar onDateClick={(date) => setSelectedDate(date)} />
        </main>
      </div>
    );
  }

  if (showCalendar) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setShowCalendar(false)}
                className="flex items-center gap-2 text-slate-700 hover:text-blue-600 transition"
              >
                <ChevronRight className="w-5 h-5 rotate-180" />
                <span>Back</span>
              </button>
              <h1 className="text-xl font-bold text-slate-900">Compact Calendar</h1>
              <div className="w-20"></div>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <CompactCalendar />
        </main>
      </div>
    );
  }

  if (showProfile) {
    return <Profile onBack={() => setShowProfile(false)} />;
  }

  if (showInventory) {
    return <MemberInventory onBack={() => setShowInventory(false)} />;
  }

  if (showAdmin) {
    return (
      <AdminPortal
        onBack={() => setShowAdmin(false)}
        onTabletPortal={(layout) => {
          setTabletLayout(layout);
        }}
      />
    );
  }

  if (selectedLayout) {
    return (
      <LayoutView
        layout={selectedLayout}
        onBack={() => setSelectedLayout(null)}
        onDateClick={() => {
          setCalendarView(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Train className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Mass Model Railroad Club
                </h1>
                <p className="text-sm text-slate-600">Layout Management</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={toggleFullscreen}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full'}</span>
              </button>
              <button
                onClick={() => setCalendarView(true)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <CalendarIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Calendar</span>
              </button>
              <button
                onClick={() => setShowInventory(true)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <Package className="w-4 h-4" />
                <span className="hidden sm:inline">Inventory</span>
              </button>
              <button
                onClick={() => setShowProfile(true)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Profile</span>
              </button>
              {profile.is_admin && (
                <button
                  onClick={() => setShowAdmin(true)}
                  className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  <Settings className="w-4 h-4" />
                  <span className="hidden sm:inline">Admin</span>
                </button>
              )}
              <button
                onClick={signOut}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl shadow-xl p-8 mb-8 text-white">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-blue-100 text-sm mb-1">Welcome</p>
              <h2 className="text-3xl font-bold">
                {profile.first_name || 'Member'}
              </h2>
            </div>

            <div className="flex items-center justify-center gap-3 flex-1">
              <Users className="w-6 h-6" />
              <h3 className="text-2xl font-bold">Club Activity</h3>
            </div>

            <div className="flex items-center gap-4">
              <div className={`px-6 py-2.5 rounded-lg font-semibold text-sm shadow-lg text-white flex items-center justify-center min-w-[120px] ${myClubCheckIn ? 'bg-green-500' : 'bg-gray-500'}`}>
                {myClubCheckIn ? 'At Club' : 'Away'}
              </div>
              <button
                onClick={myClubCheckIn ? handleClubCheckOut : handleClubCheckIn}
                disabled={checkingIn}
                className="bg-red-500 hover:bg-red-600 text-white px-6 py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg min-w-[120px]"
              >
                {myClubCheckIn ? <LogOut className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                {checkingIn ? 'Processing...' : myClubCheckIn ? 'Check Out' : 'Check In'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Users className="w-4 h-4" />
                <span>Total Members</span>
              </div>
              <div className="text-4xl font-bold">{totalMembers}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Users className="w-4 h-4" />
                <span>Members at Club</span>
              </div>
              <div className="text-4xl font-bold">{clubCheckIns.length}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Package className="w-4 h-4" />
                <span>Total Inventory</span>
              </div>
              <div className="text-4xl font-bold">{inventoryItems.length}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Package className="w-4 h-4" />
                <span>Inventory in Use</span>
              </div>
              <div className="text-4xl font-bold">{inventoryInUse}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Package className="w-4 h-4" />
                <span>Inventory Available</span>
              </div>
              <div className="text-4xl font-bold">{inventoryAvailable}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-4">
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <LayoutIcon className="w-4 h-4" />
                <span>Total Layouts</span>
              </div>
              <div className="text-4xl font-bold">{layouts.length}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <LayoutIcon className="w-4 h-4" />
                <span>Layouts in Use</span>
              </div>
              <div className="text-4xl font-bold">{layoutsInUse}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <LayoutIcon className="w-4 h-4" />
                <span>Layouts Available</span>
              </div>
              <div className="text-4xl font-bold">{layouts.length - layoutsInUse}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Train className="w-4 h-4" />
                <span>Total Tracks</span>
              </div>
              <div className="text-4xl font-bold">{tracks.length}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Train className="w-4 h-4" />
                <span>Tracks in Use</span>
              </div>
              <div className="text-4xl font-bold">{tracksInUse}</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Train className="w-4 h-4" />
                <span>Tracks Available</span>
              </div>
              <div className="text-4xl font-bold">{tracksAvailable}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Package className="w-4 h-4" />
                <span>Inventory Available</span>
              </div>
              <div className="text-4xl font-bold">{inventoryAvailable}</div>
              <div className="text-xs text-blue-200 mt-1">{inventoryItems.length} total items</div>
            </div>
            <div className="bg-blue-500/40 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-blue-100 mb-2">
                <Train className="w-4 h-4" />
                <span>Activity Rate</span>
              </div>
              <div className="text-4xl font-bold">{activityRate}%</div>
              <div className="text-xs text-blue-200 mt-1">track utilization</div>
            </div>
          </div>

          {clubCheckIns.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5" />
                <h3 className="text-lg font-semibold">Members Currently at Club</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                {clubCheckIns.map((checkIn) => (
                  <div
                    key={checkIn.id}
                    className="bg-blue-500/40 backdrop-blur-sm rounded-lg p-3"
                  >
                    <div className="font-medium text-sm">
                      {formatNamePrivacy(checkIn.profiles.first_name, checkIn.profiles.last_name)}
                    </div>
                    <div className="text-xs text-blue-200 mt-1">
                      {new Date(checkIn.checked_in_at).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">All Layouts</h2>
          <p className="text-slate-600">Select a layout to view track availability and check in</p>
        </div>

        {layouts.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm">
            <Train className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">No layouts available</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {layouts.map((layout) => {
              const layoutTracks = tracks.filter(t => t.layout_id === layout.id);
              const layoutCheckIns = activeCheckIns.filter(c => c.layout_id === layout.id);
              const availableTracks = layoutTracks.length - layoutCheckIns.length;

              return (
                <button
                  key={layout.id}
                  onClick={() => setSelectedLayout(layout)}
                  className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md border-2 border-slate-200 hover:border-blue-500 transition text-left"
                >
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{layout.name}</h3>
                  <p className="text-slate-600 mb-4 text-sm">{layout.description}</p>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <Train className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-700">{layoutTracks.length} tracks</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className={`font-semibold ${availableTracks > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {availableTracks} available
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
