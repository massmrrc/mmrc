import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Clock, User, Plus, X, ChevronRight } from 'lucide-react';

interface Layout {
  id: string;
  name: string;
  description: string;
}

interface Profile {
  first_name: string | null;
  last_name: string | null;
  email: string;
}

interface ScheduledVisit {
  id: string;
  user_id: string;
  layout_id: string;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  notes: string;
  profile?: Profile;
}

interface TimeScheduleProps {
  layout: Layout;
  selectedDate: Date;
  onBack: () => void;
}

export function TimeSchedule({ layout, selectedDate, onBack }: TimeScheduleProps) {
  const { user } = useAuth();
  const [scheduledVisits, setScheduledVisits] = useState<ScheduledVisit[]>([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    start_time: '09:00',
    end_time: '17:00',
    notes: ''
  });

  useEffect(() => {
    loadScheduledVisits();
  }, [layout.id, selectedDate]);

  const loadScheduledVisits = async () => {
    setLoading(true);
    const dateStr = selectedDate.toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('scheduled_visits')
      .select(`
        *,
        profile:profiles(first_name, last_name, email)
      `)
      .eq('layout_id', layout.id)
      .eq('scheduled_date', dateStr)
      .order('start_time');

    if (error) {
      console.error('Error loading scheduled visits:', error);
    } else if (data) {
      setScheduledVisits(data as any);
    }
    setLoading(false);
  };

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const { error } = await supabase
      .from('scheduled_visits')
      .insert({
        user_id: user.id,
        layout_id: layout.id,
        scheduled_date: selectedDate.toISOString().split('T')[0],
        start_time: formData.start_time,
        end_time: formData.end_time,
        notes: formData.notes
      });

    if (!error) {
      setShowScheduleModal(false);
      setFormData({
        start_time: '09:00',
        end_time: '17:00',
        notes: ''
      });
      loadScheduledVisits();
    }
  };

  const handleDeleteVisit = async (visitId: string) => {
    const { error } = await supabase
      .from('scheduled_visits')
      .delete()
      .eq('id', visitId);

    if (!error) {
      loadScheduledVisits();
    }
  };

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 7; hour <= 22; hour++) {
      slots.push({
        hour,
        label: formatHour(hour)
      });
    }
    return slots;
  };

  const formatHour = (hour: number) => {
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:00 ${ampm}`;
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getVisitsForHour = (hour: number) => {
    return scheduledVisits.filter(visit => {
      const startHour = parseInt(visit.start_time.split(':')[0]);
      const endHour = parseInt(visit.end_time.split(':')[0]);
      return hour >= startHour && hour < endHour;
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const timeSlots = generateTimeSlots();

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
            <h1 className="text-xl font-bold text-slate-900">Time Schedule</h1>
            <div className="w-20"></div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
          <h2 className="text-2xl font-bold mb-1">{layout.name}</h2>
          <p className="text-blue-100 mb-3">{formatDate(selectedDate)}</p>
          <p className="text-sm text-blue-100">{layout.description}</p>
        </div>

      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-slate-900">Time Schedule</h3>
        <button
          onClick={() => setShowScheduleModal(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          <Plus className="w-4 h-4" />
          Schedule Visit
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="divide-y divide-slate-200">
          {timeSlots.map(slot => {
            const visits = getVisitsForHour(slot.hour);

            return (
              <div
                key={slot.hour}
                className="flex hover:bg-slate-50 transition-colors"
              >
                <div className="w-32 flex-shrink-0 bg-slate-50 p-4 border-r border-slate-200">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Clock className="w-4 h-4" />
                    <span className="font-medium text-sm">{slot.label}</span>
                  </div>
                </div>
                <div className="flex-1 p-4">
                  {visits.length === 0 ? (
                    <p className="text-sm text-slate-400 italic">No visits scheduled</p>
                  ) : (
                    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${visits.length}, minmax(0, 1fr))` }}>
                      {visits.map(visit => (
                        <div
                          key={visit.id}
                          className="bg-blue-50 border border-blue-200 rounded-lg p-3"
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <User className="w-4 h-4 text-blue-600 flex-shrink-0" />
                                <span className="font-medium text-slate-900 text-sm truncate">
                                  {(visit.profile?.first_name && visit.profile?.last_name ? `${visit.profile.first_name} ${visit.profile.last_name}` : visit.profile?.email)}
                                </span>
                              </div>
                              {visit.user_id === user?.id && (
                                <button
                                  onClick={() => handleDeleteVisit(visit.id)}
                                  className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-colors flex-shrink-0"
                                  title="Cancel visit"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <div className="text-xs text-slate-600">
                              {formatTime(visit.start_time)} - {formatTime(visit.end_time)}
                            </div>
                            {visit.notes && (
                              <div className="text-xs text-slate-500 line-clamp-2">
                                {visit.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

        {showScheduleModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-slate-900">Schedule Your Visit</h3>
                  <button
                    onClick={() => setShowScheduleModal(false)}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleScheduleVisit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Layout
                    </label>
                    <input
                      type="text"
                      value={layout.name}
                      disabled
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Date
                    </label>
                    <input
                      type="text"
                      value={formatDate(selectedDate)}
                      disabled
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={formData.start_time}
                        onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={formData.end_time}
                        onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={3}
                      placeholder="Any additional notes about your visit..."
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                      Schedule Visit
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowScheduleModal(false)}
                      className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
