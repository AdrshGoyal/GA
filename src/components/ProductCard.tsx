import React from 'react';
import { MessageSquare, Eye, Send, Tag } from 'lucide-react';
import { Product, ProductAvailability } from '../types';
import { useSettings } from '../context/SettingsContext';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product, focusOffer?: boolean) => void;
  onOpenEnquiry: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onViewDetails,
  onOpenEnquiry
}) => {
  const { generateWhatsAppUrl, categories } = useSettings();

  const categoryObj = categories.find(c => c.id === product.categoryId);
  const categoryName = product.categoryName || categoryObj?.name || 'Wholesale Commodity';

  const getAvailabilityBadge = (status: ProductAvailability) => {
    switch (status) {
      case 'IN_STOCK':
        return (
          <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
            IN STOCK
          </span>
        );
      case 'LOW_STOCK':
        return (
          <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
            FEW LEFT
          </span>
        );
      case 'BULK_ORDER_ONLY':
        return (
          <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
            BULK ORDER
          </span>
        );
      case 'OUT_OF_STOCK':
        return (
          <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
            OUT OF STOCK
          </span>
        );
      default:
        return null;
    }
  };

  const whatsappUrl = generateWhatsAppUrl(product.name, product.packSize);

  return (
    <div
      id={`product-card-${product.id}`}
      className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow flex flex-col justify-between"
    >
      {/* Product Image Container (High Density) */}
      <div
        onClick={() => onViewDetails(product)}
        className="h-40 bg-slate-200 relative overflow-hidden cursor-pointer group"
      >
        <img
          src={product.image || 'https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=600&q=80'}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=600&q=80';
          }}
        />

        {/* Featured Badge */}
        {product.isFeatured && (
          <span className="absolute top-2 left-2 bg-indigo-700 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-xs">
            FEATURED
          </span>
        )}

        {/* Availability Badge */}
        <div className="absolute top-2 right-2">
          {getAvailabilityBadge(product.availability)}
        </div>

        {/* Pack Size Overlay */}
        <div className="absolute bottom-2 left-2 bg-slate-900/90 text-slate-100 text-[10px] font-bold px-2 py-0.5 rounded backdrop-blur-xs">
          Pack: {product.packSize}
        </div>

        {/* Clickable Per-Item OFFER Tag (Admin-Controlled) */}
        {product.offerEnabled && (
          <button
            id={`product-offer-tag-${product.id}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(product, true);
            }}
            className="absolute bottom-2 right-2 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold px-2.5 py-1 rounded shadow-sm flex items-center gap-1 uppercase tracking-wider cursor-pointer transition-colors"
            title="Click to view product details and active offer"
          >
            <Tag className="w-3 h-3" />
            <span className="max-w-[95px] truncate">{product.offerTitle?.trim() || 'OFFER'}</span>
          </button>
        )}
      </div>

      {/* Product Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category Eyebrow */}
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wide truncate">
              {categoryName}
            </p>
            <span className="text-[10px] font-semibold text-slate-400">
              {product.brand ? `Brand: ${product.brand}` : ''}
            </span>
          </div>

          {/* Title */}
          <h3
            onClick={() => onViewDetails(product)}
            className="font-bold text-slate-900 leading-tight mb-1 text-sm sm:text-base hover:text-indigo-700 cursor-pointer transition-colors line-clamp-2"
          >
            {product.name}
          </h3>

          {/* Description */}
          <p className="text-xs text-slate-500 mb-2 line-clamp-2 leading-relaxed">
            {product.description || `Wholesale supply for ${categoryName.toLowerCase()}. Direct warehouse dispatch.`}
          </p>

          {/* Minimum Order */}
          {product.minQuantity && (
            <p className="text-[11px] text-slate-600 font-medium mb-3 bg-slate-50 px-2 py-1 rounded border border-slate-100">
              Min. Order: <span className="font-bold text-slate-900">{product.minQuantity}</span>
            </p>
          )}
        </div>

        {/* High Density Button Actions */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          {product.whatsappEnabled !== false && (
            <a
              id={`whatsapp-btn-${product.id}`}
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-green-600 hover:bg-green-700 active:bg-green-800 text-white text-[10px] sm:text-xs font-bold py-2 px-3 rounded flex items-center justify-center gap-1.5 uppercase tracking-wider transition-colors shadow-xs"
            >
              <MessageSquare className="w-3.5 h-3.5 fill-current" />
              <span>WhatsApp Enquiry</span>
            </a>
          )}

          <div className="flex gap-2">
            <button
              id={`view-details-${product.id}`}
              onClick={() => onViewDetails(product)}
              className="flex-1 bg-slate-900 text-white text-[10px] sm:text-xs font-bold py-2 rounded hover:bg-slate-800 uppercase tracking-wider transition-colors flex items-center justify-center gap-1"
            >
              <Eye className="w-3 h-3" />
              <span>Details</span>
            </button>

            <button
              id={`enquire-form-${product.id}`}
              onClick={() => onOpenEnquiry(product)}
              className="flex-1 bg-indigo-700 text-white text-[10px] sm:text-xs font-bold py-2 rounded hover:bg-indigo-800 uppercase tracking-wider transition-colors flex items-center justify-center gap-1 shadow-xs"
            >
              <Send className="w-3 h-3" />
              <span>Quote</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
