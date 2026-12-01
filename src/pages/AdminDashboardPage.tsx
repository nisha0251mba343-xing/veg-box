import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  BarChart3,
  Download,
  Inbox,
  LayoutDashboard,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { DEFAULT_FINANCIAL_SETTINGS, IMAGE_ASSETS } from '../lib/defaults';
import { AdminFinancialsTab } from '../components/admin/AdminFinancialsTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import type {
  ContactMessage,
  Expense,
  FinancialSettings,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
  UserProfile,
} from '../types';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'subscriptions'
  | 'customers'
  | 'messages'
  | 'financials'
  | 'settings'
  | 'backup';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = ['Pending', 'Paid', 'Refunded'];
const SUB_STATUSES: SubscriptionStatus[] = [
  'Active',
  'Paused',
  'Pause Requested',
  'Cancellation Requested',
  'Cancelled',
];

export function AdminDashboardPage({ navigate }: { navigate: (path: string) => void }) {
  const { firebaseUser, isAdmin, loading: authLoading, getIdToken, loginWithGoogle } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const { settings, products, categories, plans, isSeeded } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [financialSettings, setFinancialSettings] = useState<FinancialSettings>(
    DEFAULT_FINANCIAL_SETTINGS
  );

  const [seeding, setSeeding] = useState(false);
  const [adminBanner, setAdminBanner] = useState('');
  const [adminError, setAdminError] = useState('');

  // Orders filter & pagination
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [orderPage, setOrderPage] = useState(1);

  // Customers search & detail
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<UserProfile | null>(null);

  // Product editor modal/form
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    description: '',
    categoryId: categories[0]?.id || 'cat-vegetable-boxes',
    price: 499,
    unit: '1 Box',
    imageUrl: IMAGE_ASSETS.weeklyBox,
    isAvailable: true,
    isSeasonal: true,
    seasonalNote: '',
    sourcingInfo: '',
    isWeeklyBox: false,
    boxContents: '',
    isDemoSample: false,
  });

  // New Category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Subscription Plan editor
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);

  useEffect(() => {
    if (!isAdmin || !firebaseUser?.emailVerified) return;

    const u1 = onSnapshot(
      collection(db, 'users'),
      (snap) => setCustomers(snap.docs.map((d) => d.data() as UserProfile)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );
    const u2 = onSnapshot(
      collection(db, 'orders'),
      (snap) => setOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );
    const u3 = onSnapshot(
      collection(db, 'subscriptions'),
      (snap) =>
        setSubscriptions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subscription, 'id'>) }))
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'subscriptions')
    );
    const u4 = onSnapshot(
      collection(db, 'contactMessages'),
      (snap) =>
        setMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }))
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, 'contactMessages')
    );
    const u5 = onSnapshot(
      collection(db, 'expenses'),
      (snap) =>
        setExpenses(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'expenses')
    );
    const u6 = onSnapshot(
      doc(db, 'businessSettings', 'financial'),
      (snap) => {
        if (snap.exists()) setFinancialSettings(snap.data() as FinancialSettings);
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'businessSettings/financial')
    );

    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
    };
  }, [isAdmin, firebaseUser]);

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setAdminError('');
    setAdminBanner('');
    try {
      const token = await getIdToken();
      const res = await fetch('/api/admin/seed-defaults', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { seededCount?: number; error?: string };
      if (!res.ok) throw new Error(data.error || 'Seeding failed.');
      setAdminBanner(
        `Database initialized (${data.seededCount} records created). You can now edit prices, mark products available, and customize settings.`
      );
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Seed failed.');
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = async (type: string) => {
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/export/${type}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        throw new Error(j.error || 'Export failed.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `organic-veg-box-${type}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'CSV export failed.');
    }
  };

  // KPI metrics
  const kpis = useMemo(() => {
    const valid = orders.filter((o) => o.status !== 'Cancelled');
    const totalSales = valid.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const activeSubs = subscriptions.filter((s) => s.status === 'Active').length;
    const availableProducts = products.filter((p) => p.isAvailable).length;
    return {
      totalCustomers: customers.filter((c) => c.role !== 'admin').length,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      activeSubs,
      totalSales,
      availableProducts,
    };
  }, [orders, subscriptions, customers, products]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
      if (q) {
        const hay = `${o.orderCode} ${o.customerName} ${o.customerEmail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const pageSize = 15;
  const pagedOrders = filteredOrders.slice((orderPage - 1) * pageSize, orderPage * pageSize);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.email} ${c.phone || ''}`.toLowerCase().includes(q);
    });
  }, [customers, customerSearch]);

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-[#4F6056]">
        Verifying administrator credentials...
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#111C16]">
          Admin Access Restricted
        </h1>
        <p className="text-sm text-[#4F6056] leading-relaxed">
          Only the verified store owner account can access the Organic Veg Box Admin Dashboard. Ordinary customer accounts do not have permission to view or modify business records.
        </p>
        <div className="space-y-3">
          <GoogleSignInButton
            loading={googleLoading}
            onClick={async () => {
              setAdminError('');
              setGoogleLoading(true);
              try {
                const res = await loginWithGoogle();
                if (!res.isAdmin) {
                  navigate('/admin-setup');
                }
              } catch (err) {
                setAdminError(formatAuthError(err));
              } finally {
                setGoogleLoading(false);
              }
            }}
            label="Sign In with Google as Owner"
          />
          {adminError && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg text-left">
              {adminError}
            </p>
          )}
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/admin-setup')}
              className="flex-1 px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Owner Portal & Activation
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 px-5 py-2.5 bg-white border border-[#DCE5DF] text-sm font-medium rounded-lg cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    setAdminBanner('');
    const cat = categories.find((c) => c.id === prodForm.categoryId);
    const payload = {
      name: prodForm.name.trim(),
      description: prodForm.description.trim(),
      categoryId: prodForm.categoryId,
      categoryName: cat?.name || 'Seasonal Vegetables',
      price: Number(prodForm.price),
      unit: prodForm.unit.trim(),
      imageUrl: prodForm.imageUrl.trim(),
      isAvailable: prodForm.isAvailable,
      isSeasonal: prodForm.isSeasonal,
      seasonalNote: prodForm.seasonalNote.trim(),
      sourcingInfo: prodForm.sourcingInfo.trim(),
      isWeeklyBox: prodForm.isWeeklyBox,
      boxContents: prodForm.boxContents.trim(),
      isDemoSample: prodForm.isDemoSample,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingProductId) {
        await updateDoc(doc(db, 'products', editingProductId), payload);
        setAdminBanner(`Updated "${payload.name}" in Firestore.`);
      } else {
        await addDoc(collection(db, 'products'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setAdminBanner(`Added "${payload.name}" to Firestore.`);
      }
      setEditingProductId(null);
      setProdForm({
        name: '',
        description: '',
        categoryId: categories[0]?.id || 'cat-vegetable-boxes',
        price: 100,
        unit: '1 kg',
        imageUrl: IMAGE_ASSETS.seasonalHarvest,
        isAvailable: true,
        isSeasonal: true,
        seasonalNote: '',
        sourcingInfo: '',
        isWeeklyBox: false,
        boxContents: '',
        isDemoSample: false,
      });
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to save product.');
    }
  };

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdForm({
      name: p.name,
      description: p.description,
      categoryId: p.categoryId,
      price: p.price,
      unit: p.unit,
      imageUrl: p.imageUrl || '',
      isAvailable: p.isAvailable,
      isSeasonal: p.isSeasonal,
      seasonalNote: p.seasonalNote || '',
      sourcingInfo: p.sourcingInfo || '',
      isWeeklyBox: p.isWeeklyBox,
      boxContents: p.boxContents || '',
      isDemoSample: p.isDemoSample,
    });
  };

  const navItems: Array<{ key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
    { key: 'products', label: `Products (${products.length})`, icon: Package },
    { key: 'subscriptions', label: `Subscriptions (${subscriptions.length})`, icon: RefreshCw },
    { key: 'customers', label: `Customers (${kpis.totalCustomers})`, icon: Users },
    { key: 'messages', label: `Messages (${messages.filter((m) => m.status === 'Open').length})`, icon: Inbox },
    { key: 'financials', label: 'Financials & Unit Economics', icon: BarChart3 },
    { key: 'settings', label: 'Business Settings', icon: Settings },
    { key: 'backup', label: 'CSV Exports & Backup', icon: Download },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0 space-y-2">
          <div className="bg-white border border-[#E2E8E3] rounded-xl p-4 mb-4">
            <p className="text-xs font-medium text-[#1B5E3A]">Owner Admin Console</p>
            <p className="text-sm font-semibold text-[#111C16] truncate mt-0.5">
              {firebaseUser.email}
            </p>
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap text-left transition-colors cursor-pointer ${
                    tab === item.key
                      ? 'bg-[#1B5E3A] text-white'
                      : 'text-[#4F6056] hover:bg-white hover:text-[#111C16]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 space-y-6">
          {!isSeeded && (
            <div className="bg-[#EEF5F0] border border-[#BFE0C9] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-[#14472B]">
                  Initialize Editable Storefront Data in Firestore
                </h2>
                <p className="text-xs text-[#1B5E3A]">
                  Create initial categories, sample produce entries, Weekly Veg Box (₹499 estimate), Monthly plan placeholder, and unit economics defaults in Firestore.
                </p>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedDefaults()}
                className="px-4 py-2.5 bg-[#1B5E3A] text-white text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                {seeding ? 'Initializing...' : 'Initialize Firestore Data'}
              </button>
            </div>
          )}

          {adminBanner && (
            <p className="text-xs text-[#14472B] bg-[#EEF5F0] border border-[#BFE0C9] px-4 py-2.5 rounded-lg">
              {adminBanner}
            </p>
          )}
          {adminError && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 rounded-lg">
              {adminError}
            </p>
          )}

          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C16]">
                  Store Overview
                </h1>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedDefaults()}
                  className="px-3.5 py-2 bg-white border border-[#DCE5DF] text-xs font-medium rounded-lg hover:bg-[#F3F6F4] cursor-pointer"
                >
                  Sync Default Records
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E8E3] rounded-xl p-5">
                  <p className="text-xs text-[#5B6D62]">Registered Customers</p>
                  <p className="font-mono text-2xl font-semibold text-[#111C16] mt-1">
                    {kpis.totalCustomers}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E8E3] rounded-xl p-5">
                  <p className="text-xs text-[#5B6D62]">Total Orders / Pending</p>
                  <p className="font-mono text-2xl font-semibold text-[#111C16] mt-1">
                    {kpis.totalOrders} / {kpis.pendingOrders}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E8E3] rounded-xl p-5">
                  <p className="text-xs text-[#5B6D62]">Delivered / Active Subs</p>
                  <p className="font-mono text-2xl font-semibold text-[#111C16] mt-1">
                    {kpis.completedOrders} / {kpis.activeSubs}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E8E3] rounded-xl p-5">
                  <p className="text-xs text-[#5B6D62]">Total Sales (Non-Cancelled)</p>
                  <p className="font-mono text-2xl font-semibold text-[#1B5E3A] mt-1">
                    ₹{kpis.totalSales.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-base text-[#111C16]">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-medium text-[#1B5E3A] hover:underline cursor-pointer"
                    >
                      Manage All →
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="text-sm text-[#5B6D62]">No orders placed yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-xs text-[#5B6D62] border-b border-[#EEF2EF]">
                            <th className="py-2">Order ID</th>
                            <th className="py-2">Customer</th>
                            <th className="py-2">Status</th>
                            <th className="py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF2EF]">
                          {orders.slice(0, 8).map((o) => (
                            <tr key={o.id}>
                              <td className="py-2.5 font-mono text-xs">{o.orderCode}</td>
                              <td className="py-2.5">{o.customerName}</td>
                              <td className="py-2.5 text-xs font-medium text-[#1B5E3A]">{o.status}</td>
                              <td className="py-2.5 text-right font-mono">₹{o.totalAmount.toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
                  <h2 className="font-semibold text-base text-[#111C16]">Catalogue Readiness</h2>
                  <p className="text-sm text-[#4F6056]">
                    <span className="font-mono font-semibold text-[#111C16]">
                      {kpis.availableProducts}
                    </span>{' '}
                    of {products.length} products currently marked available for purchase.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('products')}
                    className="w-full py-2 bg-[#EEF5F0] text-[#1B5E3A] text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Manage Product Stock & Prices
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-semibold text-[#111C16]">
                  Order Management
                </h1>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => {
                      setOrderSearch(e.target.value);
                      setOrderPage(1);
                    }}
                    placeholder="Search Order ID or customer..."
                    className="px-3 py-2 text-sm bg-white border border-[#DCE5DF] rounded-lg"
                  />
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => {
                      setOrderStatusFilter(e.target.value);
                      setOrderPage(1);
                    }}
                    className="px-3 py-2 text-sm bg-white border border-[#DCE5DF] rounded-lg"
                  >
                    <option value="ALL">All Statuses</option>
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                {pagedOrders.length === 0 ? (
                  <div className="bg-white border border-[#E2E8E3] rounded-xl p-8 text-center text-sm text-[#5B6D62]">
                    No orders match your filter.
                  </div>
                ) : (
                  pagedOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white border border-[#E2E8E3] rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="font-mono text-sm font-semibold text-[#111C16]">
                            {order.orderCode}
                          </p>
                          <p className="text-sm text-[#4F6056]">
                            {order.customerName} ({order.customerEmail}) · {order.customerPhone}
                          </p>
                          <p className="text-xs text-[#5B6D62]">
                            {order.deliveryAddress.street}, {order.deliveryAddress.city} —{' '}
                            {order.deliveryAddress.pinCode}
                            {order.preferredDeliveryDate
                              ? ` · Preferred: ${order.preferredDeliveryDate}`
                              : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-lg font-semibold text-[#111C16]">
                            ₹{order.totalAmount.toFixed(2)}
                          </p>
                          <p className="text-xs text-[#5B6D62]">{order.paymentMethod}</p>
                        </div>
                      </div>

                      <div className="text-xs text-[#4F6056] border-t border-[#EEF2EF] pt-3 space-y-1">
                        {order.items.map((i) => (
                          <div key={i.productId} className="flex justify-between">
                            <span>
                              {i.name} × {i.quantity}
                            </span>
                            <span className="font-mono">₹{i.lineTotal.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#EEF2EF]">
                        <label className="text-xs font-medium text-[#4F6056] flex items-center gap-2">
                          Order Status:
                          <select
                            value={order.status}
                            onChange={async (e) => {
                              await updateDoc(doc(db, 'orders', order.id), {
                                status: e.target.value,
                                updatedAt: serverTimestamp(),
                              });
                            }}
                            className="px-2.5 py-1.5 border border-[#DCE5DF] rounded-lg bg-white text-xs text-[#111C16]"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="text-xs font-medium text-[#4F6056] flex items-center gap-2">
                          Payment:
                          <select
                            value={order.paymentStatus}
                            onChange={async (e) => {
                              await updateDoc(doc(db, 'orders', order.id), {
                                paymentStatus: e.target.value,
                                updatedAt: serverTimestamp(),
                              });
                            }}
                            className="px-2.5 py-1.5 border border-[#DCE5DF] rounded-lg bg-white text-xs text-[#111C16]"
                          >
                            {PAYMENT_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {filteredOrders.length > pageSize && (
                <div className="flex items-center justify-between text-xs text-[#4F6056]">
                  <span>
                    Page {orderPage} of {Math.ceil(filteredOrders.length / pageSize)}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={orderPage === 1}
                      onClick={() => setOrderPage((p) => p - 1)}
                      className="px-3 py-1.5 border border-[#DCE5DF] rounded-lg bg-white disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={orderPage * pageSize >= filteredOrders.length}
                      onClick={() => setOrderPage((p) => p + 1)}
                      className="px-3 py-1.5 border border-[#DCE5DF] rounded-lg bg-white disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-8">
              <h1 className="font-display text-2xl font-semibold text-[#111C16]">
                Product & Category Management
              </h1>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Product Form */}
                <form
                  onSubmit={handleSaveProduct}
                  className="lg:col-span-5 bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-base text-[#111C16]">
                      {editingProductId ? 'Edit Product' : 'Add New Product'}
                    </h2>
                    {editingProductId && (
                      <button
                        type="button"
                        onClick={() => setEditingProductId(null)}
                        className="text-xs text-[#4F6056] underline cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#4F6056] mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={prodForm.name}
                      onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#4F6056] mb-1">
                        Category *
                      </label>
                      <select
                        value={prodForm.categoryId}
                        onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                        className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg bg-white"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4F6056] mb-1">
                        Price (₹) *
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        step="0.01"
                        value={prodForm.price}
                        onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#4F6056] mb-1">
                      Unit / Weight *
                    </label>
                    <input
                      type="text"
                      required
                      value={prodForm.unit}
                      onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                      placeholder="e.g., 500g, 1 bunch, 1 Box"
                      className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#4F6056] mb-1">
                      Product Image (Preset or HTTPS URL)
                    </label>
                    <select
                      value={prodForm.imageUrl}
                      onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg bg-white mb-2"
                    >
                      <option value={IMAGE_ASSETS.weeklyBox}>Weekly Veg Box Photo</option>
                      <option value={IMAGE_ASSETS.leafyGreens}>Leafy Greens Photo</option>
                      <option value={IMAGE_ASSETS.dailyEssentials}>Daily Essentials Photo</option>
                      <option value={IMAGE_ASSETS.seasonalHarvest}>Seasonal Harvest Photo</option>
                    </select>
                    <input
                      type="text"
                      value={prodForm.imageUrl}
                      onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                      placeholder="Or paste image URL"
                      className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#4F6056] mb-1">
                      Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={prodForm.description}
                      onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#4F6056] mb-1">
                      Sourcing Info
                    </label>
                    <input
                      type="text"
                      value={prodForm.sourcingInfo}
                      onChange={(e) => setProdForm({ ...prodForm, sourcingInfo: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#4F6056] mb-1">
                      Box Contents (for Weekly Box)
                    </label>
                    <textarea
                      rows={2}
                      value={prodForm.boxContents}
                      onChange={(e) => setProdForm({ ...prodForm, boxContents: e.target.value })}
                      className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={prodForm.isAvailable}
                        onChange={(e) => setProdForm({ ...prodForm, isAvailable: e.target.checked })}
                      />
                      Available in Stock
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={prodForm.isSeasonal}
                        onChange={(e) => setProdForm({ ...prodForm, isSeasonal: e.target.checked })}
                      />
                      Seasonal Produce
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={prodForm.isWeeklyBox}
                        onChange={(e) => setProdForm({ ...prodForm, isWeeklyBox: e.target.checked })}
                      />
                      Weekly Box Product
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={prodForm.isDemoSample}
                        onChange={(e) => setProdForm({ ...prodForm, isDemoSample: e.target.checked })}
                      />
                      Mark as Demo Sample
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#1B5E3A] text-white font-medium rounded-lg cursor-pointer"
                  >
                    {editingProductId ? 'Update Product' : 'Add Product'}
                  </button>
                </form>

                {/* Products List + Category Adder */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
                    <h2 className="font-semibold text-base text-[#111C16]">Catalogue Items</h2>
                    <div className="divide-y divide-[#EEF2EF]">
                      {products.map((p) => (
                        <div
                          key={p.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-medium text-sm text-[#111C16]">
                              {p.name}{' '}
                              <span className="font-mono text-xs text-[#5B6D62]">
                                (₹{p.price} / {p.unit})
                              </span>
                            </p>
                            <p className="text-xs text-[#5B6D62]">
                              {p.categoryName} · {p.isAvailable ? 'In Stock' : 'Unavailable'}
                              {p.isDemoSample ? ' · Sample' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await updateDoc(doc(db, 'products', p.id), {
                                  isAvailable: !p.isAvailable,
                                  updatedAt: serverTimestamp(),
                                });
                              }}
                              className="px-2.5 py-1 text-xs border border-[#DCE5DF] rounded-md bg-white cursor-pointer"
                            >
                              {p.isAvailable ? 'Mark Unavailable' : 'Confirm Stock'}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditProduct(p)}
                              className="px-2.5 py-1 text-xs bg-[#EEF5F0] text-[#1B5E3A] rounded-md cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteDoc(doc(db, 'products', p.id));
                              }}
                              aria-label="Delete product"
                              className="p-1.5 text-[#78887F] hover:text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Category Manager */}
                  <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
                    <h3 className="font-semibold text-sm text-[#111C16]">Add Category</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!catName.trim()) return;
                        const slug = catName
                          .trim()
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, '');
                        await addDoc(collection(db, 'categories'), {
                          name: catName.trim(),
                          slug: slug || 'category',
                          description: catDesc.trim(),
                          sortOrder: categories.length + 1,
                          isActive: true,
                          createdAt: serverTimestamp(),
                          updatedAt: serverTimestamp(),
                        });
                        setCatName('');
                        setCatDesc('');
                      }}
                      className="flex flex-wrap gap-2"
                    >
                      <input
                        type="text"
                        required
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        placeholder="Category name"
                        className="flex-1 min-w-[150px] px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                      />
                      <input
                        type="text"
                        value={catDesc}
                        onChange={(e) => setCatDesc(e.target.value)}
                        placeholder="Short description"
                        className="flex-1 min-w-[180px] px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
                      >
                        Add
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'subscriptions' && (
            <div className="space-y-8">
              <h1 className="font-display text-2xl font-semibold text-[#111C16]">
                Subscriptions & Plan Configuration
              </h1>

              {/* Plans Config */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {plans.map((plan) => (
                  <div key={plan.id} className="bg-white border border-[#E2E8E3] rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold text-[#111C16]">{plan.name}</h2>
                      <button
                        type="button"
                        onClick={() => setEditingPlan(plan)}
                        className="text-xs font-medium text-[#1B5E3A] underline cursor-pointer"
                      >
                        Configure Plan
                      </button>
                    </div>
                    <p className="text-xs text-[#4F6056]">
                      Cadence: {plan.cadence} · Price:{' '}
                      {plan.priceConfigured ? `₹${plan.price}` : 'Not configured yet'} ·{' '}
                      {plan.isActive ? 'Active' : 'Inactive'}
                    </p>
                    <p className="text-xs text-[#5B6D62]">{plan.description}</p>
                  </div>
                ))}
              </div>

              {editingPlan && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await updateDoc(doc(db, 'subscriptionPlans', editingPlan.id), {
                      name: editingPlan.name,
                      price: Number(editingPlan.price),
                      priceConfigured: editingPlan.priceConfigured,
                      deliveryFrequency: editingPlan.deliveryFrequency,
                      description: editingPlan.description,
                      terms: editingPlan.terms || '',
                      isActive: editingPlan.isActive,
                      updatedAt: serverTimestamp(),
                    });
                    setEditingPlan(null);
                    setAdminBanner('Subscription plan updated.');
                  }}
                  className="bg-white border border-[#DCE5DF] rounded-xl p-6 space-y-4 max-w-2xl text-sm"
                >
                  <h3 className="font-semibold text-[#111C16]">Edit {editingPlan.name}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#4F6056] mb-1">Plan Name</label>
                      <input
                        type="text"
                        required
                        value={editingPlan.name}
                        onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                        className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#4F6056] mb-1">Price (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={editingPlan.price}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, price: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-[#4F6056] mb-1">Delivery Frequency</label>
                      <input
                        type="text"
                        value={editingPlan.deliveryFrequency}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, deliveryFrequency: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-[#4F6056] mb-1">Terms</label>
                      <textarea
                        rows={2}
                        value={editingPlan.terms || ''}
                        onChange={(e) => setEditingPlan({ ...editingPlan, terms: e.target.value })}
                        className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="flex gap-6 text-xs">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editingPlan.priceConfigured}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, priceConfigured: e.target.checked })
                        }
                      />
                      Price Configured (Enable Customer Enrollment)
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editingPlan.isActive}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, isActive: e.target.checked })
                        }
                      />
                      Plan Active
                    </label>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#1B5E3A] text-white rounded-lg cursor-pointer"
                    >
                      Save Plan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPlan(null)}
                      className="px-4 py-2 border border-[#DCE5DF] rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Customer Subscriptions */}
              <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
                <h2 className="font-semibold text-base text-[#111C16]">Customer Subscriptions</h2>
                {subscriptions.length === 0 ? (
                  <p className="text-sm text-[#5B6D62]">No customer subscriptions yet.</p>
                ) : (
                  <div className="divide-y divide-[#EEF2EF]">
                    {subscriptions.map((sub) => (
                      <div key={sub.id} className="py-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#111C16]">
                            {sub.customerName} ({sub.customerEmail})
                          </p>
                          <p className="text-xs text-[#5B6D62]">
                            {sub.planName} · ₹{sub.price} · Next: {sub.nextDeliveryDate}
                          </p>
                          {sub.requestNote && (
                            <p className="text-xs text-[#9A3412] mt-1">Note: {sub.requestNote}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="date"
                            value={sub.nextDeliveryDate}
                            onChange={async (e) => {
                              await updateDoc(doc(db, 'subscriptions', sub.id), {
                                nextDeliveryDate: e.target.value,
                                updatedAt: serverTimestamp(),
                              });
                            }}
                            className="px-2 py-1 text-xs border border-[#DCE5DF] rounded-lg"
                          />
                          <select
                            value={sub.status}
                            onChange={async (e) => {
                              await updateDoc(doc(db, 'subscriptions', sub.id), {
                                status: e.target.value,
                                updatedAt: serverTimestamp(),
                              });
                            }}
                            className="px-2.5 py-1 text-xs border border-[#DCE5DF] rounded-lg bg-white"
                          >
                            {SUB_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-semibold text-[#111C16]">
                  Customer Directory
                </h1>
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customers by name or email..."
                  className="px-3.5 py-2 text-sm bg-white border border-[#DCE5DF] rounded-lg sm:w-72"
                />
              </div>

              <div className="bg-white border border-[#E2E8E3] rounded-xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-[#5B6D62] border-b border-[#EEF2EF]">
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Email</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2EF]">
                    {filteredCustomers.map((c) => (
                      <tr key={c.uid}>
                        <td className="px-5 py-3 font-medium text-[#111C16]">{c.name}</td>
                        <td className="px-5 py-3 text-[#4F6056]">{c.email}</td>
                        <td className="px-5 py-3 capitalize">{c.role}</td>
                        <td className="px-5 py-3">
                          <span className={c.isActive ? 'text-[#1B5E3A]' : 'text-[#B91C1C]'}>
                            {c.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right space-x-3">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(c)}
                            className="text-xs font-medium text-[#1B5E3A] hover:underline cursor-pointer"
                          >
                            Details
                          </button>
                          {c.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await updateDoc(doc(db, 'users', c.uid), {
                                  isActive: !c.isActive,
                                  updatedAt: serverTimestamp(),
                                });
                              }}
                              className="text-xs font-medium text-[#4F6056] hover:underline cursor-pointer"
                            >
                              {c.isActive ? 'Deactivate' : 'Reactivate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedCustomer && (
                <div className="bg-white border border-[#DCE5DF] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-semibold text-base text-[#111C16]">
                        {selectedCustomer.name}
                      </h2>
                      <p className="text-xs text-[#5B6D62]">
                        {selectedCustomer.email} · {selectedCustomer.phone || 'No phone saved'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(null)}
                      className="text-xs text-[#4F6056] underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="font-semibold text-[#111C16] mb-1">Order History</p>
                      {orders
                        .filter((o) => o.userId === selectedCustomer.uid)
                        .map((o) => (
                          <p key={o.id} className="text-[#4F6056]">
                            {o.orderCode} — ₹{o.totalAmount.toFixed(2)} ({o.status})
                          </p>
                        ))}
                    </div>
                    <div>
                      <p className="font-semibold text-[#111C16] mb-1">Subscriptions</p>
                      {subscriptions
                        .filter((s) => s.userId === selectedCustomer.uid)
                        .map((s) => (
                          <p key={s.id} className="text-[#4F6056]">
                            {s.planName} — {s.status}
                          </p>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'messages' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-semibold text-[#111C16]">
                Customer Enquiries
              </h1>
              {messages.length === 0 ? (
                <div className="bg-white border border-[#E2E8E3] rounded-xl p-8 text-center text-sm text-[#5B6D62]">
                  No contact messages submitted yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((m) => (
                    <div key={m.id} className="bg-white border border-[#E2E8E3] rounded-xl p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm text-[#111C16]">{m.name}</p>
                          <p className="text-xs text-[#5B6D62]">
                            {m.email}
                            {m.phone ? ` · ${m.phone}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateDoc(doc(db, 'contactMessages', m.id), {
                              status: m.status === 'Open' ? 'Resolved' : 'Open',
                              updatedAt: serverTimestamp(),
                            });
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                            m.status === 'Resolved'
                              ? 'bg-[#EEF5F0] text-[#1B5E3A]'
                              : 'bg-[#FFF7ED] text-[#9A3412]'
                          }`}
                        >
                          {m.status} (Click to toggle)
                        </button>
                      </div>
                      <p className="text-sm text-[#4F6056] leading-relaxed">{m.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'financials' && (
            <AdminFinancialsTab
              orders={orders}
              expenses={expenses}
              financialSettings={financialSettings}
              customerCount={kpis.totalCustomers}
            />
          )}

          {tab === 'settings' && <AdminSettingsTab settings={settings} />}

          {tab === 'backup' && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#111C16]">
                  CSV Exports & Database Backup
                </h1>
                <p className="text-sm text-[#4F6056]">
                  Download verified CSV reports generated directly from Cloud Firestore records.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(
                  [
                    { key: 'customers', label: 'Export Customers CSV' },
                    { key: 'orders', label: 'Export Orders CSV' },
                    { key: 'products', label: 'Export Products CSV' },
                    { key: 'subscriptions', label: 'Export Subscriptions CSV' },
                    { key: 'financial', label: 'Export Financial Report CSV' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => void handleExportCsv(item.key)}
                    className="bg-white border border-[#DCE5DF] rounded-xl p-5 text-left hover:bg-[#F3F6F4] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-sm font-medium text-[#111C16]">{item.label}</span>
                    <Download className="w-4 h-4 text-[#1B5E3A] shrink-0" />
                  </button>
                ))}
              </div>

              <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3 text-sm text-[#4F6056]">
                <h2 className="font-semibold text-base text-[#111C16]">
                  Important Note on Firestore Backups
                </h2>
                <p>
                  CSV exports are reporting snapshots and do <strong>not</strong> constitute a full point-in-time Firestore database backup (they do not preserve nested map structures, document references, or security rules).
                </p>
                <p>
                  To perform a full Cloud Firestore backup, use the Google Cloud Console Firestore Import/Export tool or schedule automated Firestore backups to a Google Cloud Storage bucket via{' '}
                  <code className="font-mono text-xs bg-[#F3F6F4] px-1.5 py-0.5 rounded">
                    gcloud firestore exports gs://&lt;your-backup-bucket&gt;
                  </code>.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
