import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import type { DeliveryAddress, PaymentMethod } from '../types';

export function CheckoutPage({ navigate }: { navigate: (path: string) => void }) {
  const {
    firebaseUser,
    profile,
    getIdToken,
    loginWithGoogle,
    resendVerificationEmail,
    refreshSession,
  } = useAuth();
  const {
    cart,
    cartSubtotal,
    estimatedDeliveryFee,
    estimatedTotal,
    settings,
    clearCart,
  } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<DeliveryAddress[]>([]);
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Dehradun');
  const [stateName, setStateName] = useState('Uttarakhand');
  const [pinCode, setPinCode] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [preferredDeliveryDate, setPreferredDeliveryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Stable idempotency key per cart item/quantity snapshot to block accidental double-submit
  const itemSig = cart.map((i) => `${i.product.id}:${i.quantity}`).join('|');
  const idempotencyKey = useMemo(() => {
    const safeSig = itemSig || 'empty';
    return `ovb-${Date.now()}-${btoa(unescape(encodeURIComponent(safeSig))).slice(0, 16)}`;
  }, [itemSig]);

  useEffect(() => {
    if (!firebaseUser) return;
    setRecipientName((prev) => prev || profile?.name || firebaseUser.displayName || '');
    setPhone((prev) => prev || profile?.phone || '');

    const unsub = onSnapshot(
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
          if (def.instructions) setDeliveryInstructions(def.instructions);
        }
      },
      (err) => console.warn('Checkout addresses read:', err.message)
    );
    return () => unsub();
  }, [firebaseUser, profile]);

  if (!firebaseUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#111C16]">
          Sign in to Complete Checkout
        </h1>
        <p className="text-sm text-[#4F6056]">
          Customer orders are linked to your verified account so you can track deliveries and order history securely.
        </p>
        <div className="space-y-3 pt-1">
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
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="flex-1 px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Sign In with Email
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="flex-1 px-5 py-2.5 bg-white border border-[#DCE5DF] text-[#111C16] text-sm font-medium rounded-lg cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#111C16]">Your Basket is Empty</h1>
        <p className="text-sm text-[#4F6056]">Add fresh vegetables or a weekly box before checking out.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
        >
          Go to Shop
        </button>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const token = await getIdToken();
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
          deliveryAddress: {
            recipientName,
            phone,
            street,
            city,
            state: stateName,
            pinCode,
          },
          deliveryInstructions,
          preferredDeliveryDate,
          paymentMethod,
          idempotencyKey,
        }),
      });
      const data = (await res.json()) as { orderId?: string; error?: string };
      if (!res.ok || !data.orderId) {
        throw new Error(data.error || 'Could not place order.');
      }
      clearCart();
      navigate(`/order-confirmation/${data.orderId}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#111C16]">Checkout</h1>
        <p className="text-sm text-[#4F6056] mt-1">
          All item prices, stock availability, and delivery totals are verified on our server before saving your order.
        </p>
      </div>

      {!firebaseUser.emailVerified && (
        <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#9A3412]">
            Please verify your email address ({firebaseUser.email}) before placing an order.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await resendVerificationEmail();
                setInfoMsg('Verification email sent. Check your inbox.');
              }}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-[#FED7AA] text-[#9A3412] rounded-lg cursor-pointer"
            >
              Resend Email
            </button>
            <button
              type="button"
              onClick={async () => {
                await refreshSession();
              }}
              className="px-3 py-1.5 text-xs font-medium bg-[#9A3412] text-white rounded-lg cursor-pointer"
            >
              Refresh Status
            </button>
          </div>
        </div>
      )}

      {infoMsg && (
        <p className="text-xs text-[#14472B] bg-[#EEF5F0] px-4 py-2.5 rounded-lg">{infoMsg}</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handlePlaceOrder}
          className="lg:col-span-7 bg-white border border-[#E2E8E3] rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <h2 className="font-display text-xl font-semibold text-[#111C16]">Delivery Details</h2>

          {savedAddresses.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Use Saved Address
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
                    setDeliveryInstructions(addr.instructions || '');
                  }
                }}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg bg-white"
              >
                <option value="">Choose a saved address...</option>
                {savedAddresses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} — {a.street}, {a.city} ({a.pinCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Full Name *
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
                minLength={7}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Delivery Address (House/Flat, Street, Locality) *
              </label>
              <input
                type="text"
                required
                minLength={3}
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
              <label className="block text-xs font-medium text-[#4F6056] mb-1">State *</label>
              <input
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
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
                Preferred Delivery Date
              </label>
              <input
                type="date"
                value={preferredDeliveryDate}
                onChange={(e) => setPreferredDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Delivery Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
                placeholder="Landmark, gate instructions, morning preference..."
                className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#EEF2EF] space-y-3">
            <h3 className="text-sm font-semibold text-[#111C16]">Payment Method</h3>
            <p className="text-xs text-[#5B6D62]">
              Online payment gateway integration is pending. Choose an offline or manual settlement option below.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-3.5 rounded-xl border text-sm cursor-pointer flex items-start gap-2.5 ${
                  paymentMethod === 'COD'
                    ? 'border-[#1B5E3A] bg-[#EEF5F0]'
                    : 'border-[#DCE5DF] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-0.5"
                />
                <div>
                  <span className="font-medium text-[#111C16] block">Cash on Delivery</span>
                  <span className="text-xs text-[#4F6056]">Pay in cash when your box arrives</span>
                </div>
              </label>

              <label
                className={`p-3.5 rounded-xl border text-sm cursor-pointer flex items-start gap-2.5 ${
                  paymentMethod === 'MANUAL_UPI'
                    ? 'border-[#1B5E3A] bg-[#EEF5F0]'
                    : 'border-[#DCE5DF] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'MANUAL_UPI'}
                  onChange={() => setPaymentMethod('MANUAL_UPI')}
                  className="mt-0.5"
                />
                <div>
                  <span className="font-medium text-[#111C16] block">Manual UPI on Delivery</span>
                  <span className="text-xs text-[#4F6056]">Scan/confirm manually upon delivery</span>
                </div>
              </label>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2.5 rounded-lg">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={submitting || !firebaseUser.emailVerified}
            className="w-full py-3 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Verifying & Placing Order...' : `Place Order (₹${estimatedTotal.toFixed(2)})`}
          </button>
        </form>

        {/* Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E2E8E3] rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-xl font-semibold text-[#111C16]">Order Summary</h2>
          <div className="divide-y divide-[#EEF2EF]">
            {cart.map(({ product, quantity }) => (
              <div key={product.id} className="py-3 flex justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-[#111C16]">{product.name}</p>
                  <p className="text-xs text-[#5B6D62]">
                    {quantity} × ₹{product.price} ({product.unit})
                  </p>
                </div>
                <span className="font-mono font-medium text-[#111C16]">
                  ₹{(product.price * quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#E2E8E3] space-y-2 text-sm">
            <div className="flex justify-between text-[#4F6056]">
              <span>Subtotal</span>
              <span className="font-mono text-[#111C16]">₹{cartSubtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#4F6056]">
              <span>Delivery Fee</span>
              <span className="font-mono text-[#111C16]">
                {estimatedDeliveryFee === 0 ? 'Free' : `₹${estimatedDeliveryFee.toFixed(2)}`}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#111C16] pt-2 border-t border-[#EEF2EF]">
              <span>Total Payable</span>
              <span className="font-mono">₹{estimatedTotal.toFixed(2)}</span>
            </div>
          </div>

          <p className="text-xs text-[#5B6D62]">
            Minimum order: ₹{settings.minOrderAmount || 0}. Service areas:{' '}
            {settings.deliveryAreas || 'Dehradun, Uttarakhand'}.
          </p>
        </aside>
      </div>
    </div>
  );
}
