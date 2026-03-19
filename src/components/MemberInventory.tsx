import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Package, CheckCircle, XCircle, ArrowLeft, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface InventoryItem {
  id: string;
  unique_code: string;
  name: string;
  description: string;
  photo_url: string;
  is_available: boolean;
  created_at: string;
}

interface MyCheckout {
  id: string;
  item_id: string;
  checked_out_at: string;
  returned_at: string | null;
  notes: string | null;
  inventory_items: {
    name: string;
    unique_code: string;
    description: string;
    photo_url: string;
  };
}

interface MemberInventoryProps {
  onBack: () => void;
}

export function MemberInventory({ onBack }: MemberInventoryProps) {
  const { user } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [myCheckouts, setMyCheckouts] = useState<MyCheckout[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'browse' | 'my-checkouts'>('browse');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);

  useEffect(() => {
    loadInventory();
    loadMyCheckouts();

    const channel = supabase
      .channel('member-inventory')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory_items' },
        () => loadInventory()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory_checkouts' },
        () => loadMyCheckouts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadInventory = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('inventory_items')
      .select('*')
      .order('name');

    if (error) {
      console.error('Error loading inventory:', error);
    } else {
      setItems(data || []);
    }
    setLoading(false);
  };

  const loadMyCheckouts = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('inventory_checkouts')
      .select(`
        *,
        inventory_items (
          name,
          unique_code,
          description,
          photo_url
        )
      `)
      .eq('user_id', user.id)
      .order('checked_out_at', { ascending: false });

    if (error) {
      console.error('Error loading my checkouts:', error);
    } else {
      setMyCheckouts(data || []);
    }
  };

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.unique_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeCheckouts = myCheckouts.filter(c => !c.returned_at);
  const pastCheckouts = myCheckouts.filter(c => c.returned_at);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <Package className="w-16 h-16 text-blue-600 mx-auto mb-4 animate-pulse" />
          <p className="text-slate-600 text-lg">Loading inventory...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-6 h-6 text-slate-600" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
                  <Package className="w-8 h-8 text-blue-600" />
                  Inventory
                </h1>
                <p className="text-slate-600 mt-1">Browse available equipment</p>
              </div>
            </div>
          </div>

          <div className="flex gap-2 mb-6 border-b border-slate-200">
            <button
              onClick={() => setActiveTab('browse')}
              className={`px-6 py-3 font-semibold transition-colors ${
                activeTab === 'browse'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Browse All Items
            </button>
            <button
              onClick={() => setActiveTab('my-checkouts')}
              className={`px-6 py-3 font-semibold transition-colors ${
                activeTab === 'my-checkouts'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              My Checkouts {activeCheckouts.length > 0 && `(${activeCheckouts.length})`}
            </button>
          </div>

          {activeTab === 'browse' && (
            <>
              <div className="mb-6">
                <input
                  type="text"
                  placeholder="Search by name, code, or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
                />
              </div>

              {filteredItems.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 text-lg">No items found</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedItem(item)}
                      className="bg-white border-2 border-slate-200 rounded-xl overflow-hidden hover:shadow-lg hover:border-blue-300 transition-all cursor-pointer"
                    >
                      <div className="h-48 bg-slate-100 flex items-center justify-center overflow-hidden">
                        {item.photo_url ? (
                          <img
                            src={item.photo_url}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="w-20 h-20 text-slate-300" />
                        )}
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="font-bold text-lg text-slate-800">{item.name}</h3>
                            <p className="text-sm text-slate-500 font-mono">{item.unique_code}</p>
                          </div>
                          <div>
                            {item.is_available ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                                <CheckCircle className="w-4 h-4" />
                                Available
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-semibold">
                                <XCircle className="w-4 h-4" />
                                Checked Out
                              </span>
                            )}
                          </div>
                        </div>
                        {item.description && (
                          <p className="text-slate-600 text-sm mt-2 line-clamp-3">{item.description}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'my-checkouts' && (
            <div className="space-y-6">
              {activeCheckouts.length > 0 && (
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-4">Currently Checked Out</h2>
                  <div className="space-y-4">
                    {activeCheckouts.map((checkout) => (
                      <div
                        key={checkout.id}
                        className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 flex gap-6"
                      >
                        <div className="w-32 h-32 bg-white rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {checkout.inventory_items.photo_url ? (
                            <img
                              src={checkout.inventory_items.photo_url}
                              alt={checkout.inventory_items.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-16 h-16 text-slate-300" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-lg text-slate-800">{checkout.inventory_items.name}</h3>
                          <p className="text-sm text-slate-600 font-mono mb-2">{checkout.inventory_items.unique_code}</p>
                          {checkout.inventory_items.description && (
                            <p className="text-slate-600 text-sm mb-3">{checkout.inventory_items.description}</p>
                          )}
                          <div className="flex items-center gap-4 text-sm text-slate-600">
                            <span>Checked out: {new Date(checkout.checked_out_at).toLocaleDateString()}</span>
                            {checkout.notes && <span className="italic">"{checkout.notes}"</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pastCheckouts.length > 0 && (
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-4">Past Checkouts</h2>
                  <div className="space-y-4">
                    {pastCheckouts.map((checkout) => (
                      <div
                        key={checkout.id}
                        className="bg-slate-50 border-2 border-slate-200 rounded-xl p-6 flex gap-6"
                      >
                        <div className="w-24 h-24 bg-white rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {checkout.inventory_items.photo_url ? (
                            <img
                              src={checkout.inventory_items.photo_url}
                              alt={checkout.inventory_items.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-12 h-12 text-slate-300" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-800">{checkout.inventory_items.name}</h3>
                          <p className="text-sm text-slate-600 font-mono mb-2">{checkout.inventory_items.unique_code}</p>
                          <div className="flex items-center gap-4 text-sm text-slate-600">
                            <span>Checked out: {new Date(checkout.checked_out_at).toLocaleDateString()}</span>
                            <span>Returned: {checkout.returned_at ? new Date(checkout.returned_at).toLocaleDateString() : 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeCheckouts.length === 0 && pastCheckouts.length === 0 && (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 text-lg">You haven't checked out any items yet</p>
                  <button
                    onClick={() => setActiveTab('browse')}
                    className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Browse Inventory
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {selectedItem && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">Item Details</h2>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6 text-slate-600" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-6">
                <div className="w-full h-80 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden">
                  {selectedItem.photo_url ? (
                    <img
                      src={selectedItem.photo_url}
                      alt={selectedItem.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Package className="w-32 h-32 text-slate-300" />
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-2xl font-bold text-slate-800">{selectedItem.name}</h3>
                  <div className="flex items-center gap-3 mt-2">
                    <p className="text-lg text-slate-600 font-mono bg-slate-100 px-3 py-1 rounded">
                      {selectedItem.unique_code}
                    </p>
                    {selectedItem.is_available ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                        <CheckCircle className="w-4 h-4" />
                        Available
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-semibold">
                        <XCircle className="w-4 h-4" />
                        Checked Out
                      </span>
                    )}
                  </div>
                </div>

                {selectedItem.description && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">Description</h4>
                    <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
                      {selectedItem.description}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
