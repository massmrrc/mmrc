import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Package, Plus, Edit2, Save, X, Trash2, CheckCircle, XCircle, Search, User, Upload, Image as ImageIcon } from 'lucide-react';
import { uploadInventoryImage, deleteInventoryImage, validateImageFile } from '../lib/imageUpload';

interface InventoryItem {
  id: string;
  unique_code: string;
  name: string;
  description: string;
  photo_url: string;
  is_available: boolean;
  created_at: string;
}

interface CheckoutRecord {
  id: string;
  item_id: string;
  user_id: string;
  checked_out_at: string;
  returned_at: string | null;
  notes: string | null;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    email: string;
  };
  inventory_items: {
    name: string;
    unique_code: string;
  };
}

interface ClubMember {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  pin: string | null;
}

export function InventoryManagement() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [checkouts, setCheckouts] = useState<CheckoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingItem, setAddingItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [newItem, setNewItem] = useState({ unique_code: '', name: '', description: '', photo_url: '' });
  const [editItem, setEditItem] = useState({ unique_code: '', name: '', description: '', photo_url: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newItemImageFile, setNewItemImageFile] = useState<File | null>(null);
  const [editItemImageFile, setEditItemImageFile] = useState<File | null>(null);

  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [selectedCheckout, setSelectedCheckout] = useState<CheckoutRecord | null>(null);
  const [clubMembers, setClubMembers] = useState<ClubMember[]>([]);
  const [checkedInMembers, setCheckedInMembers] = useState<ClubMember[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMember, setSelectedMember] = useState<ClubMember | null>(null);
  const [memberPin, setMemberPin] = useState('');
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [itemCodeInput, setItemCodeInput] = useState('');
  const [quickSearchCode, setQuickSearchCode] = useState('');
  const [quickSearchResult, setQuickSearchResult] = useState<InventoryItem | null>(null);
  const [itemFilterText, setItemFilterText] = useState('');
  const [quickReturnSearchCode, setQuickReturnSearchCode] = useState('');

  useEffect(() => {
    loadData();
    loadClubMembers();
    loadCheckedInMembers();

    const channel = supabase
      .channel('inventory-management')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory_items' },
        () => loadItems()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory_checkouts' },
        () => loadCheckouts()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'club_check_ins' },
        () => loadCheckedInMembers()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadItems(), loadCheckouts()]);
    setLoading(false);
  };

  const loadItems = async () => {
    const { data, error } = await supabase
      .from('inventory_items')
      .select('*')
      .order('name');

    if (!error && data) {
      setItems(data);
    }
  };

  const loadCheckouts = async () => {
    const { data, error } = await supabase
      .from('inventory_checkouts')
      .select(`
        *,
        profiles!inventory_checkouts_user_id_fkey (first_name, last_name, email),
        inventory_items!inventory_checkouts_item_id_fkey (name, unique_code)
      `)
      .order('checked_out_at', { ascending: false });

    if (error) {
      console.error('Error loading checkouts:', error);
      return;
    }

    if (data) {
      setCheckouts(data as any);
    }
  };

  const loadClubMembers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, email, pin')
      .order('first_name');

    if (!error && data) {
      setClubMembers(data);
    }
  };

  const loadCheckedInMembers = async () => {
    const { data, error } = await supabase
      .from('club_check_ins')
      .select(`
        user_id,
        profiles:user_id (id, first_name, last_name, email, pin)
      `)
      .is('checked_out_at', null);

    if (!error && data) {
      const members = data
        .map(ci => ci.profiles)
        .filter((profile): profile is ClubMember => profile !== null);
      setCheckedInMembers(members);
    }
  };

  const handleAddItem = async () => {
    if (!newItem.unique_code.trim() || !newItem.name.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setSaving(true);
    setError('');

    let photoUrl = '';

    if (newItemImageFile) {
      setUploadingImage(true);
      const uploadedUrl = await uploadInventoryImage(newItemImageFile);
      setUploadingImage(false);

      if (!uploadedUrl) {
        setError('Failed to upload image');
        setSaving(false);
        return;
      }
      photoUrl = uploadedUrl;
    }

    const { error } = await supabase
      .from('inventory_items')
      .insert([{
        unique_code: newItem.unique_code.trim(),
        name: newItem.name.trim(),
        description: newItem.description.trim(),
        photo_url: photoUrl
      }]);

    setSaving(false);

    if (error) {
      if (error.code === '23505') {
        setError('This unique code already exists');
      } else {
        setError('Failed to add item');
      }
      return;
    }

    setNewItem({ unique_code: '', name: '', description: '', photo_url: '' });
    setNewItemImageFile(null);
    setAddingItem(false);
    await loadItems();
  };

  const startEditItem = (item: InventoryItem) => {
    setEditingItemId(item.id);
    setEditItem({
      unique_code: item.unique_code,
      name: item.name,
      description: item.description || '',
      photo_url: item.photo_url || ''
    });
    setEditItemImageFile(null);
  };

  const handleUpdateItem = async (itemId: string) => {
    if (!editItem.unique_code.trim() || !editItem.name.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setSaving(true);
    setError('');

    let photoUrl = editItem.photo_url;

    if (editItemImageFile) {
      setUploadingImage(true);

      if (editItem.photo_url) {
        await deleteInventoryImage(editItem.photo_url);
      }

      const uploadedUrl = await uploadInventoryImage(editItemImageFile);
      setUploadingImage(false);

      if (!uploadedUrl) {
        setError('Failed to upload image');
        setSaving(false);
        return;
      }
      photoUrl = uploadedUrl;
    }

    const { error } = await supabase
      .from('inventory_items')
      .update({
        unique_code: editItem.unique_code.trim(),
        name: editItem.name.trim(),
        description: editItem.description.trim(),
        photo_url: photoUrl
      })
      .eq('id', itemId);

    setSaving(false);

    if (error) {
      if (error.code === '23505') {
        setError('This unique code already exists');
      } else {
        setError('Failed to update item');
      }
      return;
    }

    setEditingItemId(null);
    setEditItemImageFile(null);
    await loadItems();
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this item? This will also delete all checkout history.')) {
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('inventory_items')
      .delete()
      .eq('id', itemId);

    setSaving(false);

    if (error) {
      setError('Failed to delete item');
    } else {
      await loadItems(); // Refresh the list immediately
    }
  };

  const openCheckoutModal = (item: InventoryItem) => {
    setSelectedItem(item);
    setItemCodeInput(item.unique_code);
    setCheckoutNotes('');
    setSearchTerm('');
    setError('');

    if (checkedInMembers.length === 1) {
      setSelectedMember(checkedInMembers[0]);
      setMemberPin('');
    } else {
      setSelectedMember(null);
      setMemberPin('');
    }

    setShowCheckoutModal(true);
  };

  const handleCheckout = async () => {
    if (!selectedMember) {
      setError('Please select a member');
      return;
    }

    if (!memberPin) {
      setError('Please enter member PIN');
      return;
    }

    const { data: profile, error: pinError } = await supabase
      .from('profiles')
      .select('pin')
      .eq('id', selectedMember.id)
      .maybeSingle();

    if (pinError || !profile || profile.pin !== memberPin) {
      setError('Invalid PIN');
      return;
    }

    setSaving(true);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();

    const { error: checkoutError } = await supabase
      .from('inventory_checkouts')
      .insert([{
        item_id: selectedItem!.id,
        user_id: selectedMember.id,
        checked_out_by_admin: user!.id,
        notes: checkoutNotes.trim() || null
      }]);

    if (checkoutError) {
      console.error('Checkout error:', checkoutError);
      setSaving(false);
      setError('Failed to check out item: ' + checkoutError.message);
      return;
    }

    await Promise.all([loadItems(), loadCheckouts()]);

    setSaving(false);
    setShowCheckoutModal(false);
    setSelectedItem(null);
    setSelectedMember(null);
    setMemberPin('');
    setCheckoutNotes('');
    setItemCodeInput('');
  };

  const openReturnModal = (checkout: CheckoutRecord) => {
    setSelectedCheckout(checkout);
    setItemCodeInput('');
    setError('');
    setShowReturnModal(true);
  };

  const handleReturn = async () => {
    if (!itemCodeInput.trim()) {
      setError('Please enter the item unique code');
      return;
    }

    if (itemCodeInput.trim() !== selectedCheckout?.inventory_items.unique_code) {
      setError('Item code does not match. Please scan or enter the correct code.');
      return;
    }

    setSaving(true);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();

    const { error: returnError } = await supabase
      .from('inventory_checkouts')
      .update({
        returned_at: new Date().toISOString(),
        returned_by_admin: user!.id
      })
      .eq('id', selectedCheckout!.id);

    if (returnError) {
      console.error('Return error:', returnError);
      setSaving(false);
      setError('Failed to return item: ' + returnError.message);
      return;
    }

    await Promise.all([loadItems(), loadCheckouts()]);

    setSaving(false);
    setShowReturnModal(false);
    setSelectedCheckout(null);
    setItemCodeInput('');
  };

  const filteredMembers = checkedInMembers.filter(member => {
    const searchLower = searchTerm.toLowerCase();
    const firstName = member.first_name || '';
    const lastName = member.last_name || '';
    const email = member.email || '';
    return firstName.toLowerCase().includes(searchLower) ||
           lastName.toLowerCase().includes(searchLower) ||
           email.toLowerCase().includes(searchLower);
  });

  const handleQuickSearch = async () => {
    if (!quickSearchCode.trim()) {
      setQuickSearchResult(null);
      return;
    }

    const searchLower = quickSearchCode.toLowerCase().trim();
    const item = items.find(i =>
      i.unique_code.toLowerCase() === searchLower ||
      i.name.toLowerCase().includes(searchLower)
    );
    setQuickSearchResult(item || null);
  };

  const quickSearchItems = quickSearchCode.trim()
    ? items.filter(i => {
        const searchLower = quickSearchCode.toLowerCase().trim();
        return (
          i.unique_code.toLowerCase().includes(searchLower) ||
          i.name.toLowerCase().includes(searchLower)
        );
      }).slice(0, 5)
    : [];

  const quickReturnItems = quickReturnSearchCode.trim()
    ? checkouts.filter(c => {
        if (c.returned_at) return false;
        const searchLower = quickReturnSearchCode.toLowerCase().trim();
        return (
          c.inventory_items.unique_code.toLowerCase().includes(searchLower) ||
          c.inventory_items.name.toLowerCase().includes(searchLower)
        );
      }).slice(0, 5)
    : [];

  const activeCheckouts = checkouts.filter(c => !c.returned_at);
  const recentReturns = checkouts.filter(c => c.returned_at).slice(0, 10);

  const filteredItems = items.filter(item => {
    if (!itemFilterText.trim()) return true;
    const searchLower = itemFilterText.toLowerCase().trim();
    return (
      item.unique_code.toLowerCase().includes(searchLower) ||
      item.name.toLowerCase().includes(searchLower)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-slate-600">Loading inventory...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Quick Checkout</h3>
            <div className="relative">
              <input
                type="text"
                value={quickSearchCode}
                onChange={(e) => setQuickSearchCode(e.target.value)}
                placeholder="Start typing to search items..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>

            {quickSearchItems.length > 0 && (
              <div className="mt-3 space-y-2">
                {quickSearchItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between hover:border-blue-300 transition"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-sm text-slate-600">Code: {item.unique_code}</div>
                      <div className="flex items-center gap-1 mt-1">
                        {item.is_available ? (
                          <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Available
                          </span>
                        ) : (
                          <span className="text-xs text-red-600 font-medium flex items-center gap-1">
                            <XCircle className="w-3 h-3" />
                            Checked Out
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (item.is_available) {
                          openCheckoutModal(item);
                          setQuickSearchCode('');
                        }
                      }}
                      disabled={!item.is_available}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
                    >
                      Check Out
                    </button>
                  </div>
                ))}
              </div>
            )}

            {quickSearchCode.trim() && quickSearchItems.length === 0 && (
              <div className="mt-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200 text-sm text-yellow-800">
                No items match "{quickSearchCode}"
              </div>
            )}
          </div>

          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 mt-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Quick Check-In</h3>
            <div className="relative">
              <input
                type="text"
                value={quickReturnSearchCode}
                onChange={(e) => setQuickReturnSearchCode(e.target.value)}
                placeholder="Start typing to search checked out items..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              />
            </div>

            {quickReturnItems.length > 0 && (
              <div className="mt-3 space-y-2">
                {quickReturnItems.map((checkout) => (
                  <div
                    key={checkout.id}
                    className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between hover:border-green-300 transition"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{checkout.inventory_items.name}</div>
                      <div className="text-sm text-slate-600">Code: {checkout.inventory_items.unique_code}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <User className="w-3 h-3 text-slate-500" />
                        <span className="text-xs text-slate-600">
                          {checkout.profiles.first_name && checkout.profiles.last_name
                            ? `${checkout.profiles.first_name} ${checkout.profiles.last_name}`
                            : checkout.profiles.email.split('@')[0]}
                        </span>
                        <span className="text-xs text-slate-400">
                          • {new Date(checkout.checked_out_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        openReturnModal(checkout);
                        setQuickReturnSearchCode('');
                      }}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition"
                    >
                      Return
                    </button>
                  </div>
                ))}
              </div>
            )}

            {quickReturnSearchCode.trim() && quickReturnItems.length === 0 && (
              <div className="mt-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200 text-sm text-yellow-800">
                No checked out items match "{quickReturnSearchCode}"
              </div>
            )}
          </div>

          <div className="flex items-center justify-between mt-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Inventory Items</h2>
              <p className="text-sm text-slate-600 mt-1">Manage train sets and equipment</p>
            </div>
            <button
              onClick={() => {
                setAddingItem(true);
                setError('');
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
            >
              <Plus className="w-5 h-5" />
              Add Item
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {addingItem && (
            <div className="mb-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
              <h3 className="font-semibold text-slate-900 mb-3">Add New Item</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Unique Code
                  </label>
                  <input
                    type="text"
                    value={newItem.unique_code}
                    onChange={(e) => setNewItem({ ...newItem, unique_code: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="e.g., TS-001"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Item Name
                  </label>
                  <input
                    type="text"
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="e.g., Lionel Steam Engine Set"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={newItem.description}
                    onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Detailed description of the item..."
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Photo
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer transition">
                      <Upload className="w-4 h-4" />
                      <span>Choose Image</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const validation = validateImageFile(file);
                            if (!validation.valid) {
                              setError(validation.error || 'Invalid file');
                              return;
                            }
                            setNewItemImageFile(file);
                            setError('');
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    {newItemImageFile && (
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <ImageIcon className="w-4 h-4" />
                        <span>{newItemImageFile.name}</span>
                        <button
                          onClick={() => setNewItemImageFile(null)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  {uploadingImage && (
                    <p className="text-sm text-blue-600 mt-2">Uploading image...</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleAddItem}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg font-medium transition"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Item'}
                  </button>
                  <button
                    onClick={() => {
                      setAddingItem(false);
                      setNewItem({ unique_code: '', name: '', description: '', photo_url: '' });
                      setNewItemImageFile(null);
                      setError('');
                    }}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mb-4">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={itemFilterText}
                onChange={(e) => setItemFilterText(e.target.value)}
                placeholder="Filter items by code or name..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
              {itemFilterText && (
                <button
                  onClick={() => setItemFilterText('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {filteredItems.length === 0 && items.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Package className="w-12 h-12 mx-auto mb-3 text-slate-400" />
                <p>No inventory items yet</p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Search className="w-12 h-12 mx-auto mb-3 text-slate-400" />
                <p>No items match "{itemFilterText}"</p>
              </div>
            ) : (
              filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200"
                >
                  {editingItemId === item.id ? (
                    <div className="flex-1 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={editItem.unique_code}
                          onChange={(e) => setEditItem({ ...editItem, unique_code: e.target.value })}
                          className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                          placeholder="Unique Code"
                        />
                        <input
                          type="text"
                          value={editItem.name}
                          onChange={(e) => setEditItem({ ...editItem, name: e.target.value })}
                          className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                          placeholder="Item Name"
                        />
                      </div>
                      <textarea
                        value={editItem.description}
                        onChange={(e) => setEditItem({ ...editItem, description: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        placeholder="Description"
                        rows={2}
                      />
                      <div>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm rounded-lg cursor-pointer transition">
                            <Upload className="w-3 h-3" />
                            <span>Change Photo</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const validation = validateImageFile(file);
                                  if (!validation.valid) {
                                    setError(validation.error || 'Invalid file');
                                    return;
                                  }
                                  setEditItemImageFile(file);
                                  setError('');
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                          {editItemImageFile ? (
                            <div className="flex items-center gap-2 text-xs text-slate-600">
                              <ImageIcon className="w-3 h-3" />
                              <span>{editItemImageFile.name}</span>
                              <button
                                onClick={() => setEditItemImageFile(null)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : editItem.photo_url ? (
                            <span className="text-xs text-slate-500">Current photo will be kept</span>
                          ) : (
                            <span className="text-xs text-slate-500">No photo</span>
                          )}
                        </div>
                        {uploadingImage && (
                          <p className="text-xs text-blue-600 mt-1">Uploading image...</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateItem(item.id)}
                          disabled={saving}
                          className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm rounded-lg transition"
                        >
                          <Save className="w-4 h-4" />
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setEditingItemId(null);
                            setError('');
                          }}
                          className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm rounded-lg transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                            item.is_available
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {item.is_available ? (
                              <>
                                <CheckCircle className="w-3.5 h-3.5" />
                                Available
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" />
                                Checked Out
                              </>
                            )}
                          </span>
                          <div>
                            <div className="font-semibold text-slate-900">{item.name}</div>
                            <div className="text-sm text-slate-600">Code: {item.unique_code}</div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.is_available && (
                          <button
                            onClick={() => openCheckoutModal(item)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg font-medium transition"
                          >
                            Check Out
                          </button>
                        )}
                        <button
                          onClick={() => startEditItem(item)}
                          className="p-2 hover:bg-slate-200 text-slate-600 rounded-lg transition"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item.id)}
                          className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-200 bg-red-50">
            <h3 className="text-lg font-bold text-slate-900">Currently Checked Out</h3>
            <p className="text-sm text-slate-600 mt-1">{activeCheckouts.length} items out</p>
          </div>
          <div className="p-6">
            {activeCheckouts.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-sm">
                No items currently checked out
              </div>
            ) : (
              <div className="space-y-3">
                {activeCheckouts.map((checkout) => (
                  <div
                    key={checkout.id}
                    className="p-3 bg-red-50 rounded-lg border border-red-200"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="font-medium text-slate-900">
                          {checkout.inventory_items.name}
                        </div>
                        <div className="text-sm text-slate-600">
                          Code: {checkout.inventory_items.unique_code}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-700 mb-2">
                      <User className="w-4 h-4" />
                      <span>{(checkout.profiles.first_name && checkout.profiles.last_name ? `${checkout.profiles.first_name} ${checkout.profiles.last_name}` : checkout.profiles.email)}</span>
                    </div>
                    <div className="text-xs text-slate-500 mb-3">
                      Checked out {new Date(checkout.checked_out_at).toLocaleDateString()} at{' '}
                      {new Date(checkout.checked_out_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    {checkout.notes && (
                      <div className="text-xs text-slate-600 mb-3 italic">
                        Note: {checkout.notes}
                      </div>
                    )}
                    <button
                      onClick={() => openReturnModal(checkout)}
                      className="w-full px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg font-medium transition"
                    >
                      Process Return
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-200 bg-green-50">
            <h3 className="text-lg font-bold text-slate-900">Recent Returns</h3>
            <p className="text-sm text-slate-600 mt-1">Last 10 returns</p>
          </div>
          <div className="p-6">
            {recentReturns.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-sm">
                No recent returns
              </div>
            ) : (
              <div className="space-y-3">
                {recentReturns.map((checkout) => (
                  <div
                    key={checkout.id}
                    className="p-3 bg-slate-50 rounded-lg border border-slate-200"
                  >
                    <div className="font-medium text-slate-900 mb-1">
                      {checkout.inventory_items.name}
                    </div>
                    <div className="text-sm text-slate-600 mb-2">
                      Code: {checkout.inventory_items.unique_code}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-700 mb-1">
                      <User className="w-4 h-4" />
                      <span>{(checkout.profiles.first_name && checkout.profiles.last_name ? `${checkout.profiles.first_name} ${checkout.profiles.last_name}` : checkout.profiles.email)}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Returned {new Date(checkout.returned_at!).toLocaleDateString()} at{' '}
                      {new Date(checkout.returned_at!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showCheckoutModal && selectedItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-900">Check Out Item</h3>
              <p className="text-sm text-slate-600 mt-1">{selectedItem.name}</p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleCheckout();
            }}>
              <div className="p-6 space-y-4">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                    {error}
                  </div>
                )}

                {checkedInMembers.length === 0 ? (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="text-sm font-medium text-yellow-900 mb-1">
                      No Members Currently Checked In
                    </div>
                    <div className="text-xs text-yellow-700">
                      Members must be checked into the club before they can check out inventory items.
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="text-sm font-medium text-green-900 mb-1">
                      Currently Checked In ({checkedInMembers.length})
                    </div>
                    <div className="text-xs text-green-700">
                      {checkedInMembers.map(m => m.full_name || m.email).join(', ')}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Select Member
                  </label>
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search by name or email"
                      className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    />
                  </div>

                  {selectedMember ? (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-slate-900">
                            {(selectedMember.first_name && selectedMember.last_name ? `${selectedMember.first_name} ${selectedMember.last_name}` : selectedMember.email)}
                          </div>
                          <div className="text-sm text-slate-600">{selectedMember.email}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMember(null);
                            setMemberPin('');
                          }}
                          className="p-1 hover:bg-blue-100 rounded"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-slate-300 rounded-lg max-h-48 overflow-y-auto">
                      {filteredMembers.length === 0 ? (
                        <div className="p-4 text-center text-slate-500 text-sm">
                          No members found
                        </div>
                      ) : (
                        filteredMembers.map((member) => (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() => setSelectedMember(member)}
                            className="w-full p-3 text-left hover:bg-slate-50 border-b border-slate-200 last:border-0"
                          >
                            <div className="font-medium text-slate-900">
                              {(member.first_name && member.last_name ? `${member.first_name} ${member.last_name}` : member.email)}
                            </div>
                            <div className="text-sm text-slate-600">{member.email}</div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {selectedMember && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Member PIN
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        pattern="[0-9]*"
                        value={memberPin}
                        onChange={(e) => setMemberPin(e.target.value.replace(/\D/g, ''))}
                        maxLength={4}
                        placeholder="Enter 4-digit PIN"
                        style={{ WebkitTextSecurity: 'disc' }}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Notes (optional)
                      </label>
                      <textarea
                        value={checkoutNotes}
                        onChange={(e) => setCheckoutNotes(e.target.value)}
                        rows={2}
                        placeholder="Any notes about this checkout..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="p-6 border-t border-slate-200 flex gap-3">
                <button
                  type="submit"
                  disabled={saving || !selectedMember || !memberPin}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg font-medium transition"
                >
                  {saving ? 'Processing...' : 'Check Out'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCheckoutModal(false);
                    setSelectedItem(null);
                    setSelectedMember(null);
                    setMemberPin('');
                    setCheckoutNotes('');
                    setItemCodeInput('');
                    setError('');
                  }}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showReturnModal && selectedCheckout && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-900">Process Return</h3>
              <p className="text-sm text-slate-600 mt-1">
                {selectedCheckout.inventory_items.name}
              </p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleReturn();
            }}>
              <div className="p-6 space-y-4">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                    {error}
                  </div>
                )}

                <div className="p-3 bg-slate-50 rounded-lg">
                  <div className="text-sm text-slate-600 mb-1">Checked out by</div>
                  <div className="font-medium text-slate-900">
                    {(selectedCheckout.profiles.first_name && selectedCheckout.profiles.last_name ? `${selectedCheckout.profiles.first_name} ${selectedCheckout.profiles.last_name}` : selectedCheckout.profiles.email)}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    {new Date(selectedCheckout.checked_out_at).toLocaleString()}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Scan or Enter Item Code to Confirm
                  </label>
                  <input
                    type="text"
                    value={itemCodeInput}
                    onChange={(e) => setItemCodeInput(e.target.value)}
                    placeholder={`Enter: ${selectedCheckout.inventory_items.unique_code}`}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    autoFocus
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Expected code: {selectedCheckout.inventory_items.unique_code}
                  </p>
                </div>
              </div>

              <div className="p-6 border-t border-slate-200 flex gap-3">
                <button
                  type="submit"
                  disabled={saving || !itemCodeInput}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white rounded-lg font-medium transition"
                >
                  {saving ? 'Processing...' : 'Process Return'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowReturnModal(false);
                    setSelectedCheckout(null);
                    setItemCodeInput('');
                    setError('');
                  }}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
