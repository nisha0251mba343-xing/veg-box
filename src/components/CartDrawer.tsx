import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';

export function CartDrawer({ navigate }: { navigate: (path: string) => void }) {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    estimatedDeliveryFee,
    estimatedTotal,
    settings,
  } = useStore();

  if (!cartOpen) return null;

  const minOrder = settings.minOrderAmount || 0;
  const belowMin = cartSubtotal > 0 && cartSubtotal < minOrder;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 transition-opacity"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-white h-full flex flex-col border-l border-[#DCE5DF] z-10">
        <div className="px-6 py-4 border-b border-[#E2E8E3] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1B5E3A]" />
            <h2 className="font-display text-lg font-semibold text-[#111C16]">Your Basket</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close basket"
            className="p-2 text-[#4F6056] hover:text-[#111C16] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <p className="text-sm text-[#4F6056]">Your vegetable basket is empty.</p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] transition-colors cursor-pointer"
              >
                Browse Fresh Produce
              </button>
            </div>
          ) : (
            cart.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="flex gap-4 pb-4 border-b border-[#EEF2EF] items-start"
              >
                <div className="w-16 h-16 rounded-lg bg-[#F3F6F4] overflow-hidden shrink-0 border border-[#E2E8E3]">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#111C16] truncate">{product.name}</p>
                  <p className="text-xs text-[#4F6056] mt-0.5">
                    ₹{product.price} / {product.unit}
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#DCE5DF] rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 text-[#4F6056] hover:text-[#111C16] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-mono text-[#111C16]">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 text-[#4F6056] hover:text-[#111C16] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-medium text-[#111C16]">
                        ₹{(product.price * quantity).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        aria-label="Remove item"
                        className="text-[#78887F] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 bg-[#FAFBF9] border-t border-[#E2E8E3] space-y-3">
            <div className="flex justify-between text-sm text-[#4F6056]">
              <span>Subtotal</span>
              <span className="font-mono text-[#111C16]">₹{cartSubtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-[#4F6056]">
              <span>Delivery Fee</span>
              <span className="font-mono text-[#111C16]">
                {estimatedDeliveryFee === 0 ? 'Free' : `₹${estimatedDeliveryFee.toFixed(2)}`}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#111C16] pt-2 border-t border-[#E2E8E3]">
              <span>Estimated Total</span>
              <span className="font-mono">₹{estimatedTotal.toFixed(2)}</span>
            </div>
            {belowMin && (
              <p className="text-xs text-[#B45309] bg-[#FEF3C7] px-3 py-2 rounded-lg">
                Minimum order amount is ₹{minOrder}. Add ₹{(minOrder - cartSubtotal).toFixed(0)} more to proceed.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="px-4 py-2.5 text-sm font-medium text-[#111C16] bg-white border border-[#DCE5DF] rounded-lg hover:bg-[#F3F6F4] cursor-pointer"
              >
                Continue Shopping
              </button>
              <button
                type="button"
                disabled={belowMin}
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="px-4 py-2.5 text-sm font-medium text-white bg-[#1B5E3A] rounded-lg hover:bg-[#154A2E] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
