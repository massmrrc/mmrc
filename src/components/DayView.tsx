import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ChevronRight, Train, Users } from 'lucide-react';

interface Layout {
  id: string;
  name: string;
  description: string;
  display_order: number;
}

interface ScheduledVisit {
  id: string;
  user_id: string;
  layout_id: string;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  notes: string;
  profile?: {
    first_name: string | null;
    last_name: string | null;
    email: string;
  };
}

interface Track {
  id: string;
  layout_id: string;
  track_number: number;
}

interface CheckIn {
  id: string;
  track_id: string;
  layout_id: string;
}

interface LayoutStatus {
  total_tracks: number;
  occupied_tracks: number;
  available_tracks: number;
  is_fully_occupied: boolean;
}

interface DayViewProps {
  date: Date;
  onBack: () => void;
  onScheduleClick: (layout: Layout) => void;
}

export function DayView({ date, onBack, onScheduleClick }: DayViewProps) {
  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [scheduledVisits, setScheduledVisits] = useState<ScheduledVisit[]>([]);
  const [layoutStatuses, setLayoutStatuses] = useState<Map<string, LayoutStatus>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    const channel = supabase
      .channel('day-view-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'check_ins'
        },
        () => {
          loadLayoutStatuses();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'scheduled_visits'
        },
        () => {
          loadScheduledVisits();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [date]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadLayouts(), loadScheduledVisits(), loadLayoutStatuses()]);
    setLoading(false);
  };

  const loadLayouts = async () => {
    const { data } = await supabase
      .from('layouts')
      .select('*')
      .order('display_order');
    if (data) setLayouts(data);
  };

  const loadScheduledVisits = async () => {
    const dateStr = date.toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('scheduled_visits')
      .select(`
        *,
        profile:profiles(first_name, last_name, email)
      `)
      .eq('scheduled_date', dateStr)
      .order('start_time');
    if (error) {
      console.error('Error loading scheduled visits:', error);
    } else if (data) {
      setScheduledVisits(data as any);
    }
  };

  const loadLayoutStatuses = async () => {
    const { data: tracks } = await supabase
      .from('tracks')
      .select('id, layout_id, track_number');

    const { data: checkIns } = await supabase
      .from('check_ins')
      .select('id, track_id, layout_id')
      .is('checked_out_at', null);

    if (tracks && checkIns) {
      const statusMap = new Map<string, LayoutStatus>();

      const layoutGroups = tracks.reduce((acc, track) => {
        if (!acc[track.layout_id]) {
          acc[track.layout_id] = [];
        }
        acc[track.layout_id].push(track);
        return acc;
      }, {} as Record<string, Track[]>);

      Object.entries(layoutGroups).forEach(([layoutId, layoutTracks]) => {
        const occupiedTracks = checkIns.filter(ci => ci.layout_id === layoutId).length;
        const totalTracks = layoutTracks.length;
        const availableTracks = totalTracks - occupiedTracks;

        statusMap.set(layoutId, {
          total_tracks: totalTracks,
          occupied_tracks: occupiedTracks,
          available_tracks: availableTracks,
          is_fully_occupied: availableTracks === 0
        });
      });

      setLayoutStatuses(statusMap);
    }
  };

  const getVisitsForLayout = (layoutId: string) => {
    return scheduledVisits.filter(v => v.layout_id === layoutId);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-slate-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-slate-700 hover:text-blue-600 transition"
            >
              <ChevronRight className="w-5 h-5 rotate-180" />
              <span>Back</span>
            </button>
            <h1 className="text-xl font-bold text-slate-900">Day View</h1>
            <div className="w-20"></div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
          <h2 className="text-2xl font-bold mb-2">{formatDate(date)}</h2>
          <p className="text-blue-100">Select a layout to view the time schedule</p>
        </div>

        <div className="grid gap-4">
          {layouts.map(layout => {
            const visits = getVisitsForLayout(layout.id);
            const status = layoutStatuses.get(layout.id);

            return (
              <button
                key={layout.id}
                onClick={() => onScheduleClick(layout)}
                className={`bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-all border-2 text-left group ${
                  status?.is_fully_occupied
                    ? 'border-red-300 hover:border-red-500'
                    : 'border-transparent hover:border-blue-500'
                }`}
              >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 flex-1">
                  <div className={`p-3 rounded-lg ${
                    status?.is_fully_occupied ? 'bg-red-100' : 'bg-blue-100'
                  }`}>
                    <Train className={`w-6 h-6 ${
                      status?.is_fully_occupied ? 'text-red-600' : 'text-blue-600'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-lg font-semibold transition ${
                      status?.is_fully_occupied
                        ? 'text-slate-900 group-hover:text-red-600'
                        : 'text-slate-900 group-hover:text-blue-600'
                    }`}>
                      {layout.name}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">{layout.description}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-600">
                          {visits.length} {visits.length === 1 ? 'visit' : 'visits'} scheduled
                        </span>
                      </div>
                      {status && (
                        <div className="flex items-center gap-2">
                          <Train className="w-4 h-4 text-slate-500" />
                          <span className={`text-sm font-semibold ${
                            status.is_fully_occupied ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {status.available_tracks} of {status.total_tracks} tracks available
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 transition ${
                  status?.is_fully_occupied
                    ? 'text-slate-400 group-hover:text-red-600'
                    : 'text-slate-400 group-hover:text-blue-600'
                }`} />
              </div>
            </button>
          );
        })}
      </div>

        {layouts.length === 0 && (
          <div className="bg-white rounded-xl p-12 text-center">
            <Train className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">No layouts available</p>
          </div>
        )}
      </main>
    </div>
  );
}
