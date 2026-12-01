import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import type { DeliveryAddress, Subscription, SubscriptionPlan } from '../types';

export function SubscriptionsPage({ navigate }: { navigate: (path: string) => void }) {
  const { firebaseUser, profile, getIdToken, loginWithGoogle } = useAuth();
  const { plans, settings } = useStore();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [mySubscriptions, setMySubscriptions] = useState<Subscription[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<DeliveryAddress[]>([]);

  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Dehradun');
  const [stateName, setStateName] = useState('Uttarakhand');
  const [pinCode, setPinCode] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!firebaseUser) {
      setMySubscriptions([]);
      setSavedAddresses([]);
      return;
    }
    setRecipientName((prev) => prev || profile?.name || firebaseUser.displayName || '');
    setPhone((prev) => prev || profile?.phone || '');

    const unsubSubs = onSnapshot(
      query(collection(db, 'subscriptions'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        setMySubscriptions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subscription, 'id'>) }))
        );
      },
      (err) => console.warn('Subscriptions read error:', err.message)
    );

    const unsubAddr = onSnapshot(
      query(collection(db, 'deliveryAddresses'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DeliveryAddress, 'id'>),
        }));
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setRecipientName(def.recipientName);
          setPhone(def.phone);
          setStreet(def.street);
          setCity(def.city);
          setStateName(def.state);
          setPinCode(def.pinCode);
        }
      },
      (err) => console.warn('Addresses read error:', err.message)
    );

    return () => {
      unsubSubs();
      unsubAddr();
    };
  }, [firebaseUser, profile]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !firebaseUser) return;
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const token = await getIdToken();
      const res = await fetch('/api/subscriptions/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planId: selectedPlan.id,
          startDate,
          deliveryAddress: {
            recipientName,
            phone,
            street,
            city,
            state: stateName,
            pinCode,
          },
        }),
      });
      const data = (await res.json()) as { subscriptionId?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not activate subscription.');
      }
      setSuccessMsg(`Subscription activated (${selectedPlan.name}). Manage it anytime in your Dashboard.`);
      setSelectedPlan(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Subscription failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="max-w-2xl space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111C16]">
          Vegetable Box Subscriptions
        </h1>
        <p className="text-sm sm:text-base text-[#4F6056]">
          Choose a weekly schedule or check administrator-configured monthly options. Payments are settled per delivery via COD or manual confirmation — no automatic recurring card charges are billed.
        </p>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {plans.map((plan) => {
          const isConfigured = plan.priceConfigured && plan.price > 0;
          return (
            <div
              key={plan.id}
              className="bg-white border border-[#E2E8E3] rounded-2xl p-8 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#5B6D62]">
                  <span className="capitalize">{plan.cadence} Cadence</span>
                  <span>{plan.isActive ? 'Plan Active' : 'Paused by Admin'}</span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#111C16]">
                  {plan.name}
                </h2>
                <div className="pt-1">
                  {isConfigured ? (
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-semibold text-[#111C16]">
                        ₹{plan.price}
                      </span>
                      <span className="text-sm text-[#5B6D62]">
                        / {plan.cadence === 'weekly' ? 'week (proposed estimate)' : 'month'}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm font-medium text-[#9A3412] bg-[#FFF7ED] border border-[#FED7AA] px-3.5 py-2.5 rounded-lg">
                      Price & exact terms not yet configured by administrator.
                    </p>
                  )}
                </div>
                <p className="text-sm text-[#4F6056] leading-relaxed">{plan.description}</p>
                <div className="text-xs text-[#5B6D62] space-y-1.5 pt-2 border-t border-[#EEF2EF]">
                  <p>Frequency: {plan.deliveryFrequency}</p>
                  {plan.terms && <p>Terms: {plan.terms}</p>}
                  <p>Delivery areas: {settings.deliveryAreas || 'Dehradun, Uttarakhand'}</p>
                </div>
              </div>

              <div>
                {!firebaseUser ? (
                  <div className="space-y-2">
                    <GoogleSignInButton
                      loading={googleLoading}
                      onClick={async () => {
                        setErrorMsg('');
                        setGoogleLoading(true);
                        try {
                          await loginWithGoogle();
                          if (plan.isActive && isConfigured) {
                            setSelectedPlan(plan);
                          }
                        } catch (err) {
                          setErrorMsg(formatAuthError(err));
                        } finally {
                          setGoogleLoading(false);
                        }
                      }}
                      label="Continue with Google to Subscribe"
                    />
                    <button
                      type="button"
                      onClick={() => navigate('/login')}
                      className="w-full py-1.5 text-xs font-medium text-[#1B5E3A] hover:underline cursor-pointer"
                    >
                      Or sign in with email
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!plan.isActive || !isConfigured}
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setSelectedPlan(plan);
                    }}
                    className="w-full px-5 py-3 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] disabled:bg-[#DCE5DF] disabled:text-[#5B6D62] disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isConfigured && plan.isActive
                      ? `Start ${plan.cadence === 'weekly' ? 'Weekly' : 'Monthly'} Subscription`
                      : 'Awaiting Admin Configuration'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!selectedPlan && errorMsg && (
        <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 rounded-xl">
          {errorMsg}
        </p>
      )}

      {successMsg && (
        <div className="bg-[#EEF5F0] border border-[#BFE0C9] text-[#14472B] px-5 py-4 rounded-xl text-sm flex items-center justify-between gap-4">
          <span>{successMsg}</span>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="font-semibold underline whitespace-nowrap cursor-pointer"
          >
            View in Dashboard
          </button>
        </div>
      )}

      {/* Active Subscription Enrollment Form */}
      {selectedPlan && (
        <form
          onSubmit={handleSubscribe}
          className="bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8 max-w-2xl space-y-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#111C16]">
                Confirm {selectedPlan.name}
              </h3>
              <p className="text-xs text-[#5B6D62]">
                ₹{selectedPlan.price} · {selectedPlan.deliveryFrequency}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPlan(null)}
              className="text-sm text-[#4F6056] hover:text-[#111C16] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {!firebaseUser?.emailVerified && (
            <p className="text-xs text-[#9A3412] bg-[#FFF7ED] border border-[#FED7AA] px-3 py-2 rounded-lg">
              Please verify your email address in your Dashboard before starting a subscription.
            </p>
          )}

          {savedAddresses.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#4F6056]">
                Load Saved Address
              </label>
              <select
                onChange={(e) => {
                  const addr = savedAddresses.find((a) => a.id === e.target.value);
                  if (addr) {
                    setRecipientName(addr.recipientName);
                    setPhone(addr.phone);
                    setStreet(addr.street);
                    setCity(addr.city);
                    setStateName(addr.state);
                    setPinCode(addr.pinCode);
                  }
                }}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg bg-white"
              >
                <option value="">Select saved address...</option>
                {savedAddresses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} — {a.street}, {a.city}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Recipient Name *
              </label>
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Street Address *
              </label>
              <input
                type="text"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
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
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Preferred Start Date *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={submitting || !firebaseUser?.emailVerified}
            className="px-6 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Activating...' : 'Confirm Subscription'}
          </button>
        </form>
      )}

      {/* Existing Subscriptions Preview */}
      {firebaseUser && mySubscriptions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#111C16]">
              Your Current Subscriptions
            </h2>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="text-sm font-medium text-[#1B5E3A] hover:underline cursor-pointer"
            >
              Manage in Dashboard →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mySubscriptions.map((sub) => (
              <div key={sub.id} className="bg-white border border-[#E2E8E3] rounded-xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#111C16]">{sub.planName}</span>
                  <span className="text-xs font-medium text-[#1B5E3A]">{sub.status}</span>
                </div>
                <p className="text-xs text-[#4F6056]">
                  ₹{sub.price} · {sub.deliveryFrequency} · Next delivery: {sub.nextDeliveryDate}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
