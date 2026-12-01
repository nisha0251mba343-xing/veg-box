import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { CheckCircle2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { Order } from '../types';

export function OrderConfirmationPage({
  orderId,
  navigate,
}: {
  orderId: string;
  navigate: (path: string) => void;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const snap = await getDoc(doc(db, 'orders', orderId)).catch((err) =>
          handleFirestoreError(err, OperationType.GET, `orders/${orderId}`)
        );
        if (!mounted) return;
        if (!snap.exists()) {
          setErrorMsg('Order record not found.');
        } else {
          setOrder({ id: snap.id, ...(snap.data() as Omit<Order, 'id'>) });
        }
      } catch (err) {
        if (mounted) setErrorMsg(err instanceof Error ? err.message : 'Unable to load order.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-[#4F6056]">
        Loading order confirmation...
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#111C16]">
          Order Confirmation Unavailable
        </h1>
        <p className="text-sm text-[#4F6056]">{errorMsg || 'Unable to display order.'}</p>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
        >
          Go to My Orders
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="bg-white border border-[#E2E8E3] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="w-8 h-8 text-[#1B5E3A] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#1B5E3A]">Order Saved in Firestore</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C16]">
              Thank you, {order.customerName}
            </h1>
            <p className="text-sm text-[#4F6056]">
              Order ID:{' '}
              <span className="font-mono font-semibold text-[#111C16]">{order.orderCode}</span> ·
              Status: <span className="font-semibold text-[#1B5E3A]">{order.status}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#EEF2EF] text-sm">
          <div>
            <p className="text-xs text-[#5B6D62]">Delivery Address</p>
            <p className="font-medium text-[#111C16] mt-1">{order.deliveryAddress.recipientName}</p>
            <p className="text-[#4F6056]">
              {order.deliveryAddress.street}, {order.deliveryAddress.city},{' '}
              {order.deliveryAddress.state} — {order.deliveryAddress.pinCode}
            </p>
            <p className="text-[#4F6056]">Phone: {order.deliveryAddress.phone}</p>
          </div>
          <div>
            <p className="text-xs text-[#5B6D62]">Payment & Delivery</p>
            <p className="text-[#111C16] mt-1">
              Method: {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Manual UPI on Delivery'}
            </p>
            <p className="text-[#4F6056]">Payment Status: {order.paymentStatus}</p>
            {order.preferredDeliveryDate && (
              <p className="text-[#4F6056]">Preferred Date: {order.preferredDeliveryDate}</p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#EEF2EF] space-y-2">
          <h2 className="text-sm font-semibold text-[#111C16]">Items Ordered</h2>
          <div className="divide-y divide-[#EEF2EF]">
            {order.items.map((item) => (
              <div key={item.productId} className="py-2.5 flex justify-between text-sm">
                <span>
                  {item.name} × <span className="font-mono">{item.quantity}</span>
                </span>
                <span className="font-mono font-medium">₹{item.lineTotal.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-[#E2E8E3] space-y-1 text-sm">
            <div className="flex justify-between text-[#4F6056]">
              <span>Subtotal</span>
              <span className="font-mono">₹{order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#4F6056]">
              <span>Delivery Fee</span>
              <span className="font-mono">₹{order.deliveryFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base text-[#111C16]">
              <span>Total</span>
              <span className="font-mono">₹{order.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            View in My Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-5 py-2.5 bg-white border border-[#DCE5DF] text-[#111C16] text-sm font-medium rounded-lg cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}
