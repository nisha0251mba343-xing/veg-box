import React, { useState } from 'react';
import { Leaf } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import type { Product } from '../types';

export function ProductCard({
  product,
  onInspect,
}: {
  product: Product;
  onInspect?: (product: Product) => void;
}) {
  const { addToCart } = useStore();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="bg-white border border-[#E2E8E3] rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5">
      <div className="aspect-[4/3] bg-[#F3F6F4] relative overflow-hidden">
        {product.imageUrl && !imgFailed ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F3F6F4] to-[#E6EFE9]">
            <Leaf className="w-8 h-8 text-[#1B5E3A] mb-2" />
            <span className="text-xs font-medium text-[#4F6056]">{product.name}</span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center flex-wrap gap-1.5 text-xs text-[#5B6D62]">
            <span>{product.categoryName}</span>
            {product.isSeasonal && (
              <>
                <span aria-hidden="true">·</span>
                <span>Seasonal</span>
              </>
            )}
            {product.isDemoSample && (
              <>
                <span aria-hidden="true">·</span>
                <span>Editable Sample</span>
              </>
            )}
          </div>

          <h3 className="text-base font-semibold text-[#111C16] leading-snug">
            {product.name}
          </h3>

          <p className="text-sm text-[#4F6056] line-clamp-2 leading-relaxed">
            {product.description}
          </p>

          {product.sourcingInfo && (
            <p className="text-xs text-[#5B6D62] leading-relaxed">
              Source: {product.sourcingInfo}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#EEF2EF] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-mono text-lg font-semibold text-[#111C16]">
                ₹{product.price}
              </span>
              <span className="text-xs text-[#5B6D62] ml-1.5">/ {product.unit}</span>
            </div>
            <span
              className={`text-xs font-medium ${
                product.isAvailable ? 'text-[#1B5E3A]' : 'text-[#9A3412]'
              }`}
            >
              {product.isAvailable ? 'Available' : 'Unconfirmed / Out of Stock'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!product.isAvailable}
              onClick={() => addToCart(product, 1)}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3A] rounded-lg hover:bg-[#154A2E] disabled:bg-[#DCE5DF] disabled:text-[#5B6D62] disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              {product.isAvailable ? 'Add to Cart' : 'Awaiting Stock'}
            </button>
            {onInspect && (
              <button
                type="button"
                onClick={() => onInspect(product)}
                className="px-3.5 py-2 text-sm font-medium text-[#111C16] bg-[#F3F6F4] rounded-lg hover:bg-[#E6ECE8] transition-colors whitespace-nowrap cursor-pointer"
              >
                Details
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
