import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Edit2, Save, X, Plus, Trash2, Tablet, Package, Users } from 'lucide-react';
import { InventoryManagement } from './InventoryManagement';
import { Members } from './Members';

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

interface AdminPortalProps {
  onBack: () => void;
  onTabletPortal: (layout: Layout) => void;
}

type AdminTab = 'layouts' | 'inventory' | 'members';

export function AdminPortal({ onBack, onTabletPortal }: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('layouts');
  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [expandedLayoutId, setExpandedLayoutId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editTrackName, setEditTrackName] = useState('');
  const [addingTrackToLayout, setAddingTrackToLayout] = useState<string | null>(null);
  const [newTrackName, setNewTrackName] = useState('');
  const [addingLayout, setAddingLayout] = useState(false);
  const [newLayoutForm, setNewLayoutForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadLayouts();
    loadTracks();

    console.log('AdminPortal: Setting up realtime subscription for layouts and tracks');

    const channel = supabase
      .channel('admin-portal', {
        config: {
          broadcast: { self: true },
        },
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'layouts' },
        () => {
          console.log('AdminPortal: Layout change detected, reloading...');
          loadLayouts();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tracks' },
        () => {
          console.log('AdminPortal: Track change detected, reloading...');
          loadTracks();
        }
      )
      .subscribe((status, err) => {
        console.log('AdminPortal: Subscription status:', status);
        if (err) {
          console.error('AdminPortal: Subscription error:', err);
        }
        if (status === 'SUBSCRIBED') {
          console.log('AdminPortal: Successfully subscribed to changes');
        }
      });

    return () => {
      console.log('AdminPortal: Cleaning up subscription');
      supabase.removeChannel(channel);
    };
  }, []);

  const loadLayouts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('layouts')
      .select('*')
      .order('display_order');

    if (!error && data) {
      setLayouts(data);
    }
    setLoading(false);
  };

  const loadTracks = async () => {
    const { data, error } = await supabase
      .from('tracks')
      .select('*')
      .order('layout_id, track_number');

    if (!error && data) {
      setTracks(data);
    }
  };

  const startEditing = (layout: Layout) => {
    setEditingId(layout.id);
    setEditForm({
      name: layout.name,
      description: layout.description,
    });
    setError('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({ name: '', description: '' });
    setError('');
  };

  const saveLayout = async (layoutId: string) => {
    if (!editForm.name.trim()) {
      setError('Layout name is required');
      return;
    }

    setSaving(true);
    setError('');

    const { error } = await supabase
      .from('layouts')
      .update({
        name: editForm.name.trim(),
        description: editForm.description.trim(),
      })
      .eq('id', layoutId);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setEditingId(null);
    await loadLayouts();
  };

  const startEditingTrack = (track: Track) => {
    setEditingTrackId(track.id);
    setEditTrackName(track.track_name);
    setError('');
  };

  const cancelEditingTrack = () => {
    setEditingTrackId(null);
    setEditTrackName('');
    setError('');
  };

  const saveTrack = async (trackId: string) => {
    if (!editTrackName.trim()) {
      setError('Track name is required');
      return;
    }

    setSaving(true);
    setError('');

    const { error } = await supabase
      .from('tracks')
      .update({ track_name: editTrackName.trim() })
      .eq('id', trackId);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setEditingTrackId(null);
    await loadTracks();
  };

  const startAddingTrack = (layoutId: string) => {
    setAddingTrackToLayout(layoutId);
    setNewTrackName('');
    setError('');
  };

  const cancelAddingTrack = () => {
    setAddingTrackToLayout(null);
    setNewTrackName('');
    setError('');
  };

  const addTrack = async (layoutId: string) => {
    if (!newTrackName.trim()) {
      setError('Track name is required');
      return;
    }

    setSaving(true);
    setError('');

    const layoutTracks = tracks.filter(t => t.layout_id === layoutId);
    const maxTrackNumber = layoutTracks.length > 0
      ? Math.max(...layoutTracks.map(t => t.track_number))
      : 0;

    const { error } = await supabase
      .from('tracks')
      .insert({
        layout_id: layoutId,
        track_number: maxTrackNumber + 1,
        track_name: newTrackName.trim(),
      });

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setAddingTrackToLayout(null);
    await loadTracks();
  };

  const deleteTrack = async (trackId: string) => {
    if (!confirm('Are you sure you want to delete this track? This action cannot be undone.')) {
      return;
    }

    setSaving(true);
    setError('');

    const { error } = await supabase
      .from('tracks')
      .delete()
      .eq('id', trackId);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    await loadTracks();
  };

  const startAddingLayout = () => {
    setAddingLayout(true);
    setNewLayoutForm({ name: '', description: '' });
    setError('');
  };

  const cancelAddingLayout = () => {
    setAddingLayout(false);
    setNewLayoutForm({ name: '', description: '' });
    setError('');
  };

  const addLayout = async () => {
    if (!newLayoutForm.name.trim()) {
      setError('Layout name is required');
      return;
    }

    setSaving(true);
    setError('');

    const maxDisplayOrder = layouts.length > 0
      ? Math.max(...layouts.map(l => l.display_order))
      : 0;

    const { error } = await supabase
      .from('layouts')
      .insert({
        name: newLayoutForm.name.trim(),
        description: newLayoutForm.description.trim(),
        display_order: maxDisplayOrder + 1,
      });

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setAddingLayout(false);
    await loadLayouts();
  };

  const deleteLayout = async (layoutId: string) => {
    if (!confirm('Are you sure you want to delete this layout? All associated tracks will also be deleted. This action cannot be undone.')) {
      return;
    }

    setSaving(true);
    setError('');

    const { error } = await supabase
      .from('layouts')
      .delete()
      .eq('id', layoutId);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    await loadLayouts();
    await loadTracks();
  };

  const getLayoutTracks = (layoutId: string) => {
    return tracks.filter(t => t.layout_id === layoutId);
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
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-700 hover:text-blue-600 mb-3 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Portal</h1>
            <p className="text-slate-600 mt-1">Manage layouts, inventory, and members</p>
          </div>
        </div>
      </header>

      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-8">
            <button
              onClick={() => setActiveTab('layouts')}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition ${
                activeTab === 'layouts'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Tablet className="w-5 h-5" />
                Layouts & Tracks
              </div>
            </button>
            <button
              onClick={() => setActiveTab('inventory')}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition ${
                activeTab === 'inventory'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Inventory
              </div>
            </button>
            <button
              onClick={() => setActiveTab('members')}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition ${
                activeTab === 'members'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Members
              </div>
            </button>
          </nav>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'layouts' && (
          <>
            <div className="mb-6">
              <button
                onClick={startAddingLayout}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition shadow-sm"
              >
                <Plus className="w-5 h-5" />
                Add New Layout
              </button>
            </div>

        {addingLayout && (
          <div className="bg-white rounded-xl p-6 shadow-sm border-2 border-blue-200 mb-4">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Create New Layout</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Layout Name
                </label>
                <input
                  type="text"
                  value={newLayoutForm.name}
                  onChange={(e) =>
                    setNewLayoutForm({ ...newLayoutForm, name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="e.g., Upper Level, Lower Level, Main Building"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newLayoutForm.description}
                  onChange={(e) =>
                    setNewLayoutForm({ ...newLayoutForm, description: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                  placeholder="Enter a description for this layout"
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={addLayout}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Creating...' : 'Create Layout'}
                </button>
                <button
                  onClick={cancelAddingLayout}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {layouts.map((layout) => {
            const isEditing = editingId === layout.id;
            const isExpanded = expandedLayoutId === layout.id;
            const layoutTracks = getLayoutTracks(layout.id);
            const isAddingTrack = addingTrackToLayout === layout.id;

            return (
              <div
                key={layout.id}
                className="bg-white rounded-xl p-6 shadow-sm border border-slate-200"
              >
                {isEditing ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Layout Name
                      </label>
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) =>
                          setEditForm({ ...editForm, name: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        placeholder="Enter layout name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Description
                      </label>
                      <textarea
                        value={editForm.description}
                        onChange={(e) =>
                          setEditForm({ ...editForm, description: e.target.value })
                        }
                        rows={3}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                        placeholder="Enter layout description"
                      />
                    </div>

                    {error && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                        {error}
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        onClick={() => saveLayout(layout.id)}
                        disabled={saving}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" />
                        {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        onClick={cancelEditing}
                        disabled={saving}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition disabled:opacity-50"
                      >
                        <X className="w-4 h-4" />
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                          {layout.name}
                        </h3>
                        <p className="text-slate-600">{layout.description}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => onTabletPortal(layout)}
                          className="flex items-center gap-2 px-4 py-2 text-green-600 hover:bg-green-50 rounded-lg font-medium transition"
                        >
                          <Tablet className="w-4 h-4" />
                          Tablet Portal
                        </button>
                        <button
                          onClick={() => startEditing(layout)}
                          className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg font-medium transition"
                        >
                          <Edit2 className="w-4 h-4" />
                          Edit Layout
                        </button>
                        <button
                          onClick={() => deleteLayout(layout.id)}
                          className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg font-medium transition"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <button
                          onClick={() => setExpandedLayoutId(isExpanded ? null : layout.id)}
                          className="text-sm font-medium text-slate-700 hover:text-blue-600 transition"
                        >
                          {isExpanded ? '▼' : '▶'} Tracks ({layoutTracks.length})
                        </button>
                        {isExpanded && (
                          <button
                            onClick={() => startAddingTrack(layout.id)}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
                          >
                            <Plus className="w-4 h-4" />
                            Add Track
                          </button>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="space-y-2 ml-4">
                          {layoutTracks.map((track) => {
                            const isEditingTrack = editingTrackId === track.id;

                            return (
                              <div
                                key={track.id}
                                className="flex items-center gap-3 bg-slate-50 rounded-lg p-3"
                              >
                                <div className="flex-shrink-0 w-8 text-center text-sm font-medium text-slate-600">
                                  {track.track_number}
                                </div>
                                {isEditingTrack ? (
                                  <>
                                    <input
                                      type="text"
                                      value={editTrackName}
                                      onChange={(e) => setEditTrackName(e.target.value)}
                                      className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                                      placeholder="Enter track name"
                                    />
                                    <button
                                      onClick={() => saveTrack(track.id)}
                                      disabled={saving}
                                      className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50"
                                    >
                                      <Save className="w-3 h-3" />
                                      Save
                                    </button>
                                    <button
                                      onClick={cancelEditingTrack}
                                      disabled={saving}
                                      className="flex items-center gap-1 px-3 py-1.5 text-sm bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium transition disabled:opacity-50"
                                    >
                                      <X className="w-3 h-3" />
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <div className="flex-1 text-sm font-medium text-slate-900">
                                      {track.track_name}
                                    </div>
                                    <button
                                      onClick={() => startEditingTrack(track)}
                                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg font-medium transition"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => deleteTrack(track.id)}
                                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg font-medium transition"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            );
                          })}

                          {isAddingTrack && (
                            <div className="flex items-center gap-3 bg-blue-50 rounded-lg p-3 border-2 border-blue-200">
                              <div className="flex-shrink-0 w-8 text-center text-sm font-medium text-slate-600">
                                {layoutTracks.length + 1}
                              </div>
                              <input
                                type="text"
                                value={newTrackName}
                                onChange={(e) => setNewTrackName(e.target.value)}
                                className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                                placeholder="Enter new track name"
                                autoFocus
                              />
                              <button
                                onClick={() => addTrack(layout.id)}
                                disabled={saving}
                                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50"
                              >
                                <Save className="w-3 h-3" />
                                Add
                              </button>
                              <button
                                onClick={cancelAddingTrack}
                                disabled={saving}
                                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium transition disabled:opacity-50"
                              >
                                <X className="w-3 h-3" />
                                Cancel
                              </button>
                            </div>
                          )}

                          {error && (
                            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                              {error}
                            </div>
                          )}

                          {layoutTracks.length === 0 && !isAddingTrack && (
                            <div className="text-sm text-slate-500 text-center py-4">
                              No tracks yet. Click "Add Track" to create one.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
          </>
        )}

        {activeTab === 'inventory' && <InventoryManagement />}

        {activeTab === 'members' && <Members />}
      </main>
    </div>
  );
}
