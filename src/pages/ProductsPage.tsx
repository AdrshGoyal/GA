import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Package,
  X,
  MessageSquare,
  RefreshCw,
  Info,
  ShieldCheck,
  Download
} from 'lucide-react';
import { Product } from '../types';
import { api } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { ProductCard } from '../components/ProductCard';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { EnquiryModal } from '../components/EnquiryModal';

interface ProductsPageProps {
  initialCategoryId?: string;
  initialSearch?: string;
  onOpenDownloadCatalogue?: (categoryId?: string) => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  initialCategoryId,
  initialSearch,
  onOpenDownloadCatalogue
}) => {
  const { categories, settings, generateWhatsAppUrl } = useSettings();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [searchQuery, setSearchQuery] = useState(initialSearch || '');
  const [selectedCategory, setSelectedCategory] = useState(initialCategoryId || 'ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('featured');

  // Modals
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [highlightOffer, setHighlightOffer] = useState(false);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [enquiryProduct, setEnquiryProduct] = useState<Product | null>(null);

  useEffect(() => {
    setSelectedCategory(initialCategoryId || 'ALL');
  }, [initialCategoryId]);

  useEffect(() => {
    setSearchQuery(initialSearch || '');
  }, [initialSearch]);

  useEffect(() => {
    let isCurrentRequest = true;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const data = await api.getProducts({
          category: selectedCategory,
          search: searchQuery,
          availability: availabilityFilter,
          sort: sortBy
        });
        if (isCurrentRequest) {
          setProducts(data);
        }
      } catch (err) {
        if (isCurrentRequest) {
          console.error('Failed to load products:', err);
        }
      } finally {
        if (isCurrentRequest) {
          setLoading(false);
        }
      }
    }, 200);
    return () => {
      isCurrentRequest = false;
      clearTimeout(timer);
    };
  }, [selectedCategory, searchQuery, availabilityFilter, sortBy]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setAvailabilityFilter('ALL');
    setSortBy('featured');
  };

  const handleOpenEnquiry = (prod?: Product) => {
    setEnquiryProduct(prod || null);
    setEnquiryModalOpen(true);
  };

  const isFiltered = searchQuery !== '' || selectedCategory !== 'ALL' || availabilityFilter !== 'ALL';

  return (
    <div className="bg-slate-100 min-h-screen pb-16 text-slate-800">
      {/* High Density Header */}
      <div className="bg-slate-900 text-white py-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="max-w-3xl space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-indigo-400 uppercase tracking-widest bg-slate-800 px-2 py-0.5 rounded">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{settings.businessName} &bull; Gohad, Bhind</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Wholesale Product Catalogue
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm">
                Browse bulk products, standard pack sizes.
              </p>
            </div>

            {/* Direct Catalogue Download Buttons */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenDownloadCatalogue && (
                <button
                  id="products-download-pdf-btn"
                  onClick={() => onOpenDownloadCatalogue(selectedCategory !== 'ALL' ? selectedCategory : undefined)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                  title="Save Wholesale Catalogue as PDF"
                >
                  <Download className="w-4 h-4" />
                  <span>Save Catalogue</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Catalogue Controls & Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4">
        <div className="bg-white rounded-xl p-4 shadow-xs border border-slate-200 space-y-3">
          {/* Search & Sort Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Box */}
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                id="search-product-input"
                placeholder="Search Products & Brands..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400 outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Dropdown */}
            <div className="md:col-span-3">
              <select
                id="category-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-300 rounded-md focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400 outline-none"
              >
                <option value="ALL">All Categories ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Selector */}
            <div className="md:col-span-3">
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-300 rounded-md focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400 outline-none"
              >
                <option value="featured">Featured & Newest First</option>
                <option value="name-asc">Product Name (A &rarr; Z)</option>
                <option value="name-desc">Product Name (Z &rarr; A)</option>
                <option value="oldest">Standard Order</option>
              </select>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 scrollbar-none text-xs">
            <span className="text-slate-400 font-bold uppercase tracking-wider shrink-0 mr-1 text-[10px] flex items-center gap-1">
              <Filter className="w-3 h-3" />
              Filter:
            </span>

            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1 rounded text-xs font-bold transition-colors shrink-0 ${
                selectedCategory === 'ALL'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Items
            </button>

            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-colors shrink-0 ${
                    isSelected
                      ? 'bg-indigo-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Active Filter Bar & Results Count */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-900">{products.length}</span> wholesale products
            </div>

            {isFiltered && (
              <button
                onClick={handleClearFilters}
                className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Products Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="bg-white rounded-xl border border-slate-200 h-64 animate-pulse p-4" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onViewDetails={(p, focusOffer) => {
                  setSelectedProduct(p);
                  setHighlightOffer(Boolean(focusOffer));
                }}
                onOpenEnquiry={(p) => handleOpenEnquiry(p)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-10 text-center border border-slate-200 shadow-xs max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
              <Package className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No Products Found</h3>
            <p className="text-xs text-slate-500">
              No products match your current search or category filter.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
              <button
                onClick={handleClearFilters}
                className="px-3 py-1.5 bg-slate-900 text-white rounded text-xs font-semibold"
              >
                Clear Search
              </button>
              <a
                href={generateWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-green-600 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5 fill-current" />
                <span>Ask on WhatsApp</span>
              </a>
            </div>
          </div>
        )}

        {/* Wholesale Terms Notice (High Density) */}
        <div className="mt-8 bg-slate-900 text-slate-300 border border-slate-800 rounded-xl p-4 flex items-start gap-3 text-xs">
          <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-white">Wholesale Trade Terms & Notice</p>
            <p className="text-slate-400 mt-0.5 leading-relaxed">
              All quotes provided on WhatsApp/call are based on standard wholesale pack quantities. B2B GST tax invoices are provided with all dispatches.
            </p>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ProductDetailModal
        product={selectedProduct}
        highlightOffer={highlightOffer}
        onClose={() => {
          setSelectedProduct(null);
          setHighlightOffer(false);
        }}
        onOpenEnquiry={(p) => handleOpenEnquiry(p)}
      />

      <EnquiryModal
        isOpen={enquiryModalOpen}
        onClose={() => {
          setEnquiryModalOpen(false);
          setEnquiryProduct(null);
        }}
        selectedProduct={enquiryProduct}
      />
    </div>
  );
};
