import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ChevronLeft, ChevronRight, Clock, Users, X } from 'lucide-react';

interface Layout {
  id: string;
  name: string;
  description: string;
}

interface Profile {
  id: string;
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
  layout?: Layout;
}

interface CalendarProps {
  onDateClick?: (date: Date) => void;
}

export default function Calendar({ onDateClick }: CalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [scheduledVisits, setScheduledVisits] = useState<ScheduledVisit[]>([]);
  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const [formData, setFormData] = useState({
    layout_id: '',
    start_time: '09:00',
    end_time: '17:00',
    notes: ''
  });

  useEffect(() => {
    loadCurrentUser();
    loadLayouts();
    loadScheduledVisits();
  }, [currentDate]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);
  };

  const loadLayouts = async () => {
    const { data } = await supabase
      .from('layouts')
      .select('*')
      .order('display_order');
    if (data) setLayouts(data);
  };

  const loadScheduledVisits = async () => {
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

    const { data } = await supabase
      .from('scheduled_visits')
      .select(`
        *,
        profile:profiles!scheduled_visits_user_id_fkey(id, first_name, last_name, email),
        layout:layouts(id, name, description)
      `)
      .gte('scheduled_date', startOfMonth.toISOString().split('T')[0])
      .lte('scheduled_date', endOfMonth.toISOString().split('T')[0])
      .order('scheduled_date')
      .order('start_time');

    if (data) {
      setScheduledVisits(data as any);
    }
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const getVisitsForDate = (date: Date | null) => {
    if (!date) return [];
    const dateStr = date.toISOString().split('T')[0];
    return scheduledVisits.filter(v => v.scheduled_date === dateStr);
  };

  const handlePreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const handleDateClick = (date: Date | null) => {
    if (date) {
      if (onDateClick) {
        onDateClick(date);
      } else {
        setSelectedDate(date);
        setShowScheduleModal(true);
        setFormData({
          layout_id: layouts[0]?.id || '',
          start_time: '09:00',
          end_time: '17:00',
          notes: ''
        });
      }
    }
  };

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !currentUser) return;

    const { error } = await supabase
      .from('scheduled_visits')
      .insert({
        user_id: currentUser.id,
        layout_id: formData.layout_id,
        scheduled_date: selectedDate.toISOString().split('T')[0],
        start_time: formData.start_time,
        end_time: formData.end_time,
        notes: formData.notes
      });

    if (!error) {
      setShowScheduleModal(false);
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

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const days = getDaysInMonth();

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Club Visit Calendar</h2>
          <div className="flex items-center gap-4">
            <button
              onClick={handlePreviousMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-lg font-semibold min-w-[200px] text-center">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {dayNames.map(day => (
            <div key={day} className="text-center font-semibold text-gray-700 py-2">
              {day}
            </div>
          ))}
          {days.map((day, index) => {
            const visits = getVisitsForDate(day);
            const isToday = day && day.toDateString() === new Date().toDateString();

            return (
              <div
                key={index}
                onClick={() => handleDateClick(day)}
                className={`min-h-[100px] border rounded-lg p-2 transition-all ${
                  day
                    ? 'cursor-pointer hover:border-blue-400 hover:shadow-md bg-white'
                    : 'bg-gray-50'
                } ${isToday ? 'border-blue-500 border-2' : 'border-gray-200'}`}
              >
                {day && (
                  <>
                    <div className={`text-sm font-semibold mb-1 ${
                      isToday ? 'text-blue-600' : 'text-gray-700'
                    }`}>
                      {day.getDate()}
                    </div>
                    {visits.length > 0 && (
                      <div className="space-y-1">
                        {visits.slice(0, 2).map(visit => (
                          <div
                            key={visit.id}
                            className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded truncate"
                            title={`${(visit.profile?.first_name && visit.profile?.last_name ? `${visit.profile.first_name} ${visit.profile.last_name}` : visit.profile?.email)} - ${formatTime(visit.start_time)}`}
                          >
                            <div className="font-medium truncate">
                              {(visit.profile?.first_name && visit.profile?.last_name ? `${visit.profile.first_name} ${visit.profile.last_name}` : visit.profile?.email)?.split('@')[0]}
                            </div>
                            <div className="text-blue-600">
                              {formatTime(visit.start_time)}
                            </div>
                          </div>
                        ))}
                        {visits.length > 2 && (
                          <div className="text-xs text-gray-500 px-2">
                            +{visits.length - 2} more
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {showScheduleModal && selectedDate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-900">
                  {selectedDate.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </h3>
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Scheduled Visits for This Day
                  </h4>
                  {getVisitsForDate(selectedDate).length === 0 ? (
                    <p className="text-blue-700">No visits scheduled yet. Be the first!</p>
                  ) : (
                    <div className="space-y-2">
                      {getVisitsForDate(selectedDate).map(visit => (
                        <div key={visit.id} className="bg-white rounded-lg p-3 shadow-sm">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">
                                {(visit.profile?.first_name && visit.profile?.last_name ? `${visit.profile.first_name} ${visit.profile.last_name}` : visit.profile?.email)}
                              </div>
                              <div className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                                <Clock className="w-4 h-4" />
                                {formatTime(visit.start_time)} - {formatTime(visit.end_time)}
                              </div>
                              <div className="text-sm text-gray-600 mt-1">
                                Layout: {visit.layout?.name}
                              </div>
                              {visit.notes && (
                                <div className="text-sm text-gray-500 mt-1">
                                  Note: {visit.notes}
                                </div>
                              )}
                            </div>
                            {visit.user_id === currentUser?.id && (
                              <button
                                onClick={() => handleDeleteVisit(visit.id)}
                                className="text-red-600 hover:text-red-700 text-sm font-medium"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <form onSubmit={handleScheduleVisit} className="space-y-4">
                  <h4 className="font-semibold text-gray-900">Schedule Your Visit</h4>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Layout
                    </label>
                    <select
                      value={formData.layout_id}
                      onChange={(e) => setFormData({ ...formData, layout_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select a layout</option>
                      {layouts.map(layout => (
                        <option key={layout.id} value={layout.id}>
                          {layout.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={formData.start_time}
                        onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={formData.end_time}
                        onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
