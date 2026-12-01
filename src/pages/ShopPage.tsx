import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { ProductCard } from '../components/ProductCard';
import type { Product } from '../types';

export function ShopPage({ navigate }: { navigate: (path: string) => void }) {
  const { categories, products, dataLoading, addToCart } = useStore();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [seasonalOnly, setSeasonalOnly] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'all' && p.categoryId !== activeCategory) return false;
      if (seasonalOnly && !p.isSeasonal) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.categoryName} ${p.sourcingInfo || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, activeCategory, seasonalOnly, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111C16]">
          Vegetable Catalogue
        </h1>
        <p className="text-sm sm:text-base text-[#4F6056]">
          Fresh, seasonal vegetables and curated boxes. Sample entries remain marked unavailable until the store administrator confirms current stock.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E2E8E3]">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFF3F0] rounded-lg">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-white text-[#111C16] shadow-xs'
                : 'text-[#4F6056] hover:text-[#111C16]'
            }`}
          >
            All Categories
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-white text-[#111C16] shadow-xs'
                  : 'text-[#4F6056] hover:text-[#111C16]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4F6056] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={seasonalOnly}
              onChange={(e) => setSeasonalOnly(e.target.checked)}
              className="rounded border-[#DCE5DF] text-[#1B5E3A] focus:ring-[#1B5E3A]"
            />
            Seasonal only
          </label>
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#5B6D62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vegetables..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DCE5DF] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
            />
          </div>
        </div>
      </div>

      {dataLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-96 bg-white border border-[#E2E8E3] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8E3] rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-medium text-[#111C16]">No matching produce items found</p>
          <p className="text-sm text-[#4F6056]">
            Try clearing your search or selecting a different category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setActiveCategory('all');
              setSeasonalOnly(false);
            }}
            className="px-4 py-2 text-sm font-medium text-[#1B5E3A] bg-[#EEF5F0] rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onInspect={(p) =>
                p.isWeeklyBox ? navigate('/weekly-box') : setSelected(p)
              }
            />
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl max-w-lg w-full overflow-hidden">
            {selected.imageUrl && (
              <div className="aspect-[16/9] bg-[#F3F6F4]">
                <img
                  src={selected.imageUrl}
                  alt={selected.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#5B6D62]">
                    {selected.categoryName} · {selected.isSeasonal ? 'Seasonal' : 'Standard'}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#111C16]">
                    {selected.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-1.5 text-[#5B6D62] hover:text-[#111C16] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#4F6056] leading-relaxed">{selected.description}</p>
              {selected.seasonalNote && (
                <p className="text-xs text-[#4F6056]">Seasonality: {selected.seasonalNote}</p>
              )}
              {selected.sourcingInfo && (
                <p className="text-xs text-[#4F6056]">Sourcing: {selected.sourcingInfo}</p>
              )}
              <div className="pt-4 border-t border-[#EEF2EF] flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-xl font-semibold text-[#111C16]">
                    ₹{selected.price}
                  </span>
                  <span className="text-xs text-[#5B6D62] ml-1.5">/ {selected.unit}</span>
                </div>
                <button
                  type="button"
                  disabled={!selected.isAvailable}
                  onClick={() => {
                    addToCart(selected, 1);
                    setSelected(null);
                  }}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#1B5E3A] rounded-lg hover:bg-[#154A2E] disabled:bg-[#DCE5DF] disabled:text-[#5B6D62] cursor-pointer"
                >
                  {selected.isAvailable ? 'Add to Cart' : 'Unavailable'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
