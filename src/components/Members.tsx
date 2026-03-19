import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Search, Users, X, Edit2, Save, LogIn } from 'lucide-react';
import { AddressAutocomplete } from './AddressAutocomplete';

interface Member {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  home_address: string | null;
  pin: string | null;
  created_at: string;
}

interface ClubCheckIn {
  id: string;
  user_id: string;
  checked_in_at: string;
}

export function Members() {
  const [members, setMembers] = useState<Member[]>([]);
  const [clubCheckIns, setClubCheckIns] = useState<ClubCheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    home_address: '',
    pin: ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadMembers();
    loadClubCheckIns();

    const channel = supabase
      .channel('members-management')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => loadMembers()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'club_check_ins' },
        () => loadClubCheckIns()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadMembers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setMembers(data);
    }
    setLoading(false);
  };

  const loadClubCheckIns = async () => {
    const { data, error } = await supabase
      .from('club_check_ins')
      .select('id, user_id, checked_in_at')
      .is('checked_out_at', null);

    if (!error && data) {
      setClubCheckIns(data);
    }
  };

  const isCheckedIn = (userId: string) => {
    return clubCheckIns.some(checkIn => checkIn.user_id === userId);
  };

  const filteredMembers = members.filter(member => {
    if (!searchText.trim()) return true;
    const searchLower = searchText.toLowerCase().trim();
    const firstName = member.first_name || '';
    const lastName = member.last_name || '';
    const email = member.email || '';
    const phone = member.phone_number || '';
    return (
      firstName.toLowerCase().includes(searchLower) ||
      lastName.toLowerCase().includes(searchLower) ||
      email.toLowerCase().includes(searchLower) ||
      phone.includes(searchLower)
    );
  });

  const startEditing = (member: Member) => {
    setEditingId(member.id);
    setEditForm({
      first_name: member.first_name || '',
      last_name: member.last_name || '',
      phone_number: member.phone_number || '',
      home_address: member.home_address || '',
      pin: member.pin || '',
    });
    setError('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({
      first_name: '',
      last_name: '',
      phone_number: '',
      home_address: '',
      pin: ''
    });
    setError('');
  };

  const saveMember = async (memberId: string) => {
    setSaving(true);
    setError('');

    if (!editForm.first_name.trim() || !editForm.last_name.trim()) {
      setError('First and last name are required');
      setSaving(false);
      return;
    }

    const updateData: {
      first_name: string;
      last_name: string;
      phone_number: string | null;
      home_address: string | null;
      pin?: string;
    } = {
      first_name: editForm.first_name.trim(),
      last_name: editForm.last_name.trim(),
      phone_number: editForm.phone_number.trim() || null,
      home_address: editForm.home_address.trim() || null,
    };

    if (editForm.pin.trim()) {
      if (editForm.pin.length !== 4 || !/^\d{4}$/.test(editForm.pin)) {
        setError('PIN must be exactly 4 digits');
        setSaving(false);
        return;
      }
      updateData.pin = editForm.pin.trim();
    }

    const { error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', memberId);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setEditingId(null);
    await loadMembers();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-slate-600">Loading members...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Club Members</h2>
              <p className="text-sm text-slate-600 mt-1">
                Total: {members.length} member{members.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search members by name or email..."
              className="w-full pl-10 pr-10 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
            {searchText && (
              <button
                onClick={() => setSearchText('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="p-6">
          {filteredMembers.length === 0 && members.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Users className="w-12 h-12 mx-auto mb-3 text-slate-400" />
              <p>No members yet</p>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Search className="w-12 h-12 mx-auto mb-3 text-slate-400" />
              <p>No members match "{searchText}"</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMembers.map((member) => {
                const isEditing = editingId === member.id;

                return (
                  <div
                    key={member.id}
                    className={`p-4 rounded-lg border transition ${
                      isEditing
                        ? 'bg-blue-50 border-blue-300 border-2'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {isEditing ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                              First Name
                            </label>
                            <input
                              type="text"
                              value={editForm.first_name}
                              onChange={(e) =>
                                setEditForm({ ...editForm, first_name: e.target.value })
                              }
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                              placeholder="First name"
                              autoFocus
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                              Last Name
                            </label>
                            <input
                              type="text"
                              value={editForm.last_name}
                              onChange={(e) =>
                                setEditForm({ ...editForm, last_name: e.target.value })
                              }
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                              placeholder="Last name"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            Email (Read-only)
                          </label>
                          <input
                            type="text"
                            value={member.email}
                            disabled
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 text-slate-600 cursor-not-allowed"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            value={editForm.phone_number}
                            onChange={(e) =>
                              setEditForm({ ...editForm, phone_number: e.target.value })
                            }
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                            placeholder="(555) 123-4567"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            Home Address
                          </label>
                          <AddressAutocomplete
                            value={editForm.home_address}
                            onChange={(value) =>
                              setEditForm({ ...editForm, home_address: value })
                            }
                            placeholder="Start typing an address..."
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            PIN (4 digits)
                          </label>
                          <input
                            type="text"
                            value={editForm.pin}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                              setEditForm({ ...editForm, pin: value });
                            }}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                            placeholder="Enter 4-digit PIN"
                            maxLength={4}
                          />
                          <p className="text-xs text-slate-500 mt-1">
                            Leave empty to keep existing PIN
                          </p>
                        </div>

                        <div className="text-xs text-slate-500">
                          Member since: {new Date(member.created_at).toLocaleDateString()}
                        </div>

                        {error && (
                          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                            {error}
                          </div>
                        )}

                        <div className="flex gap-3 pt-2">
                          <button
                            onClick={() => saveMember(member.id)}
                            disabled={saving}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50"
                          >
                            <Save className="w-4 h-4" />
                            {saving ? 'Saving...' : 'Save Changes'}
                          </button>
                          <button
                            onClick={cancelEditing}
                            disabled={saving}
                            className="flex items-center gap-2 px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium transition disabled:opacity-50"
                          >
                            <X className="w-4 h-4" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <div className="font-semibold text-slate-900">
                              {member.first_name && member.last_name
                                ? `${member.first_name} ${member.last_name}`
                                : 'No name set'}
                            </div>
                            {isCheckedIn(member.id) && (
                              <span className="flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                                <LogIn className="w-3 h-3" />
                                At Club
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-slate-600 mt-1">{member.email}</div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2">
                            {member.phone_number && (
                              <div className="text-xs text-slate-500">
                                Phone: {member.phone_number}
                              </div>
                            )}
                            <div className="text-xs text-slate-500">
                              PIN: {member.pin ? '****' : 'Not set'}
                            </div>
                            {member.home_address && (
                              <div className="text-xs text-slate-500 col-span-2">
                                Address: {member.home_address}
                              </div>
                            )}
                            <div className="text-xs text-slate-500 col-span-2">
                              Joined: {new Date(member.created_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => startEditing(member)}
                          className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-100 rounded-lg font-medium transition ml-4"
                        >
                          <Edit2 className="w-4 h-4" />
                          Edit
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
