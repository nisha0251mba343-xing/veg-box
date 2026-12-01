import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LogOut, MapPin, Package, RefreshCw, Settings, User } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import type { DeliveryAddress, Order, Subscription } from '../types';

type TabKey = 'orders' | 'subscriptions' | 'addresses' | 'settings';

export function CustomerDashboardPage({ navigate }: { navigate: (path: string) => void }) {
  const {
    firebaseUser,
    profile,
    isAdmin,
    loginWithGoogle,
    logout,
    resendVerificationEmail,
    refreshSession,
    sendResetPassword,
  } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);

  const [tab, setTab] = useState<TabKey>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);

  // Profile edit
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // New Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('Dehradun');
  const [addrState, setAddrState] = useState('Uttarakhand');
  const [addrPin, setAddrPin] = useState('');
  const [addrInstructions, setAddrInstructions] = useState('');

  useEffect(() => {
    if (!firebaseUser) return;
    setNameInput(profile?.name || firebaseUser.displayName || '');
    setPhoneInput(profile?.phone || '');
    setAddrRecipient(profile?.name || firebaseUser.displayName || '');
    setAddrPhone(profile?.phone || '');

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
        setOrders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubSubs = onSnapshot(
      query(collection(db, 'subscriptions'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        setSubscriptions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subscription, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'subscriptions')
    );

    const unsubAddr = onSnapshot(
      query(collection(db, 'deliveryAddresses'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        setAddresses(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DeliveryAddress, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'deliveryAddresses')
    );

    return () => {
      unsubOrders();
      unsubSubs();
      unsubAddr();
    };
  }, [firebaseUser, profile]);

  if (!firebaseUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-5">
        <h1 className="font-display text-2xl font-semibold text-[#111C16]">Customer Dashboard</h1>
        <p className="text-sm text-[#4F6056]">
          Sign in to view your orders, subscriptions, and saved addresses.
        </p>
        <div className="space-y-3">
          <GoogleSignInButton
            loading={googleLoading}
            onClick={async () => {
              setErrorMsg('');
              setGoogleLoading(true);
              try {
                await loginWithGoogle();
              } catch (err) {
                setErrorMsg(formatAuthError(err));
              } finally {
                setGoogleLoading(false);
              }
            }}
            label="Continue with Google"
          />
          {errorMsg && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg text-left">
              {errorMsg}
            </p>
          )}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full px-6 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] cursor-pointer"
          >
            Sign In with Email
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        name: nameInput.trim().slice(0, 120),
        phone: phoneInput.trim().slice(0, 24),
        updatedAt: serverTimestamp(),
      });
      await refreshSession();
      setStatusMsg('Profile updated in Firestore.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update profile.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    try {
      await addDoc(collection(db, 'deliveryAddresses'), {
        userId: firebaseUser.uid,
        label: addrLabel.trim(),
        recipientName: addrRecipient.trim(),
        phone: addrPhone.trim(),
        street: addrStreet.trim(),
        city: addrCity.trim(),
        state: addrState.trim(),
        pinCode: addrPin.trim(),
        instructions: addrInstructions.trim(),
        isDefault: addresses.length === 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAddrStreet('');
      setAddrPin('');
      setAddrInstructions('');
      setStatusMsg('Delivery address saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save address.');
    }
  };

  const handleCancelPendingOrder = async (order: Order) => {
    if (order.status !== 'Pending') return;
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      setStatusMsg(`Order ${order.orderCode} cancelled.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not cancel order.');
    }
  };

  const handleSubRequest = async (sub: Subscription, status: 'Pause Requested' | 'Cancellation Requested') => {
    try {
      await updateDoc(doc(db, 'subscriptions', sub.id), {
        status,
        requestNote: `Requested by customer on ${new Date().toISOString().slice(0, 10)}`,
        updatedAt: serverTimestamp(),
      });
      setStatusMsg(`Submitted ${status} for ${sub.planName}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Request failed.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8E3]">
        <div>
          <p className="text-xs font-medium text-[#1B5E3A]">Customer Account</p>
          <h1 className="font-display text-3xl font-semibold text-[#111C16]">
            Welcome, {profile?.name || firebaseUser.displayName || 'Customer'}
          </h1>
          <p className="text-sm text-[#4F6056]">{firebaseUser.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 bg-[#111C16] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-[#DCE5DF] text-sm font-medium text-[#111C16] rounded-lg hover:bg-[#F3F6F4] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {!firebaseUser.emailVerified && (
        <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#9A3412]">
            Your email address is not verified yet. Verify your email to place orders or start subscriptions.
          </p>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await resendVerificationEmail();
                setStatusMsg('Verification email sent. Check your inbox.');
              }}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-[#FED7AA] text-[#9A3412] rounded-lg cursor-pointer"
            >
              Resend Verification
            </button>
            <button
              type="button"
              onClick={() => void refreshSession()}
              className="px-3 py-1.5 text-xs font-medium bg-[#9A3412] text-white rounded-lg cursor-pointer"
            >
              I Verified — Refresh
            </button>
          </div>
        </div>
      )}

      {statusMsg && (
        <p className="text-xs text-[#14472B] bg-[#EEF5F0] px-4 py-2.5 rounded-lg">{statusMsg}</p>
      )}
      {errorMsg && (
        <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-4 py-2.5 rounded-lg">{errorMsg}</p>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 p-1 bg-[#EFF3F0] rounded-xl w-fit">
        {(
          [
            { key: 'orders', label: `My Orders (${orders.length})`, icon: Package },
            { key: 'subscriptions', label: `Subscriptions (${subscriptions.length})`, icon: RefreshCw },
            { key: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
            { key: 'settings', label: 'Profile & Security', icon: Settings },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                tab === t.key ? 'bg-white text-[#111C16] shadow-xs' : 'text-[#4F6056]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E2E8E3] rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-[#4F6056]">You have not placed any orders yet.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                Browse Vegetables
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#111C16]">
                      {order.orderCode}
                    </p>
                    <p className="text-xs text-[#5B6D62]">
                      {order.deliveryAddress.street}, {order.deliveryAddress.city} ·{' '}
                      {order.paymentMethod} ({order.paymentStatus})
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-semibold text-[#1B5E3A]">{order.status}</span>
                    <span className="font-mono text-base font-semibold text-[#111C16]">
                      ₹{order.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="border-t border-[#EEF2EF] pt-3 space-y-1 text-sm text-[#4F6056]">
                  {order.items.map((item) => (
                    <div key={item.productId} className="flex justify-between">
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-mono">₹{item.lineTotal.toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/order-confirmation/${order.id}`)}
                    className="text-xs font-medium text-[#1B5E3A] hover:underline cursor-pointer"
                  >
                    View Full Receipt
                  </button>
                  {order.status === 'Pending' && firebaseUser.emailVerified && (
                    <button
                      type="button"
                      onClick={() => void handleCancelPendingOrder(order)}
                      className="text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                    >
                      Cancel Pending Order
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'subscriptions' && (
        <div className="space-y-4">
          {subscriptions.length === 0 ? (
            <div className="bg-white border border-[#E2E8E3] rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-[#4F6056]">No active or past subscriptions found.</p>
              <button
                type="button"
                onClick={() => navigate('/subscriptions')}
                className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                Explore Subscription Plans
              </button>
            </div>
          ) : (
            subscriptions.map((sub) => (
              <div key={sub.id} className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-[#111C16]">{sub.planName}</h3>
                    <p className="text-xs text-[#5B6D62]">
                      ₹{sub.price} · {sub.deliveryFrequency} · Started: {sub.startDate}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1B5E3A]">{sub.status}</span>
                </div>
                <p className="text-xs text-[#4F6056]">
                  Next scheduled delivery: <span className="font-mono">{sub.nextDeliveryDate}</span> ·{' '}
                  {sub.deliveryAddress.street}, {sub.deliveryAddress.city}
                </p>
                {sub.status !== 'Cancelled' && firebaseUser.emailVerified && (
                  <div className="flex flex-wrap gap-3 pt-2 border-t border-[#EEF2EF]">
                    <button
                      type="button"
                      onClick={() => void handleSubRequest(sub, 'Pause Requested')}
                      className="text-xs font-medium text-[#111C16] underline cursor-pointer"
                    >
                      Request Pause
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSubRequest(sub, 'Cancellation Requested')}
                      className="text-xs font-medium text-[#B91C1C] underline cursor-pointer"
                    >
                      Request Cancellation
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#111C16]">Saved Addresses</h2>
            {addresses.length === 0 ? (
              <p className="text-sm text-[#4F6056]">No saved delivery addresses yet.</p>
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="bg-white border border-[#E2E8E3] rounded-xl p-5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#111C16]">{addr.label}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteDoc(doc(db, 'deliveryAddresses', addr.id));
                      }}
                      className="text-xs text-[#B91C1C] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="text-sm text-[#4F6056]">
                    {addr.recipientName} · {addr.phone}
                  </p>
                  <p className="text-xs text-[#5B6D62]">
                    {addr.street}, {addr.city}, {addr.state} — {addr.pinCode}
                  </p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-6 bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-[#111C16]">Add Delivery Address</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">Label *</label>
                <input
                  type="text"
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Home / Office"
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">Recipient Name *</label>
                <input
                  type="text"
                  required
                  value={addrRecipient}
                  onChange={(e) => setAddrRecipient(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">PIN Code *</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  maxLength={10}
                  value={addrPin}
                  onChange={(e) => setAddrPin(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#4F6056] mb-1">Street Address *</label>
                <input
                  type="text"
                  required
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-[#1B5E3A]" />
              <h2 className="font-display text-lg font-semibold text-[#111C16]">Profile Information</h2>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">Phone Number</label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Save Profile
            </button>
          </form>

          <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#111C16]">Account Security</h2>
            <p className="text-sm text-[#4F6056]">
              Send a Firebase password reset email to{' '}
              <span className="font-mono text-[#111C16]">{firebaseUser.email}</span>.
            </p>
            <button
              type="button"
              onClick={async () => {
                if (!firebaseUser.email) return;
                await sendResetPassword(firebaseUser.email);
                setStatusMsg(`Password reset email sent to ${firebaseUser.email}.`);
              }}
              className="px-5 py-2.5 bg-white border border-[#DCE5DF] text-sm font-medium text-[#111C16] rounded-lg hover:bg-[#F3F6F4] cursor-pointer"
            >
              Send Password Reset Email
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
