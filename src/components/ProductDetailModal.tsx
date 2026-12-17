import React, { useEffect, useRef } from 'react';
import { X, MessageSquare, Phone, Send, CheckCircle2, AlertCircle, Clock, Package, ShieldCheck, Truck, Tag } from 'lucide-react';
import { Product } from '../types';
import { useSettings } from '../context/SettingsContext';

interface ProductDetailModalProps {
  product: Product | null;
  highlightOffer?: boolean;
  onClose: () => void;
  onOpenEnquiry: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  highlightOffer = false,
  onClose,
  onOpenEnquiry
}) => {
  const { settings, categories, generateWhatsAppUrl } = useSettings();
  const offerSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (product?.offerEnabled && highlightOffer && offerSectionRef.current) {
      const timer = setTimeout(() => {
        offerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [product, highlightOffer]);

  if (!product) return null;

  const categoryObj = categories.find(c => c.id === product.categoryId);
  const categoryName = product.categoryName || categoryObj?.name || 'Wholesale Commodity';
  const whatsappQueryName = product.offerEnabled
    ? `${product.name} [${product.offerTitle?.trim() || 'Active Offer'}]`
    : product.name;
  const whatsappUrl = generateWhatsAppUrl(whatsappQueryName, product.packSize);
  const cleanPhoneTel = (settings.phone || '+919826254321').replace(/\s+/g, '');

  const getAvailabilityBadge = () => {
    switch (product.availability) {
      case 'IN_STOCK':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200 uppercase">
            <CheckCircle2 className="w-3 h-3" />
            In Stock
          </span>
        );
      case 'LOW_STOCK':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 uppercase">
            <AlertCircle className="w-3 h-3" />
            Few Remaining
          </span>
        );
      case 'BULK_ORDER_ONLY':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 uppercase">
            <Clock className="w-3 h-3" />
            Bulk Order Only
          </span>
        );
      case 'OUT_OF_STOCK':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 uppercase">
            Out of Stock
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="relative bg-white rounded-xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-2.5 right-2.5 z-10 p-1.5 bg-white/90 hover:bg-slate-100 rounded-md text-slate-700 hover:text-slate-900 border border-slate-200 transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2">
          {/* Image Showcase */}
          <div className="relative bg-slate-100 h-56 sm:h-auto min-h-[240px] overflow-hidden">
            <img
              src={product.image || 'https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=800&q=80'}
              alt={product.name}
              className="w-full h-full object-cover object-center"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=800&q=80';
              }}
            />
            {product.isFeatured && (
              <span className="absolute top-2.5 left-2.5 bg-indigo-700 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-xs">
                FEATURED
              </span>
            )}
          </div>

          {/* Details Column */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div>
              {/* Category & Status */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded uppercase">
                  {categoryName}
                </span>
                {getAvailabilityBadge()}
              </div>

              {/* Title & Brand */}
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                {product.name}
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                Brand: <span className="text-slate-800">{product.brand || 'Wholesale Standard'}</span>
              </p>

              {/* Pack Size & Min Qty */}
              <div className="mt-3 bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium flex items-center gap-1 text-[11px]">
                    <Package className="w-3.5 h-3.5 text-indigo-600" />
                    Standard Pack:
                  </span>
                  <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 text-xs">
                    {product.packSize}
                  </span>
                </div>

                {product.minQuantity && (
                  <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-200">
                    <span className="text-slate-500 font-medium flex items-center gap-1 text-[11px]">
                      <Truck className="w-3.5 h-3.5 text-green-600" />
                      Min. Order Quantity:
                    </span>
                    <span className="font-bold text-slate-900 text-xs">
                      {product.minQuantity}
                    </span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="mt-3">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">
                  Product Details &amp; Grade
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {product.description || 'Premium wholesale quality commodity sourced from reliable mills and certified suppliers. Available for bulk dispatch across Gohad, Bhind & Gwalior region.'}
                </p>
              </div>

              {/* Active Offer Section */}
              {product.offerEnabled && (
                <div
                  id="product-detail-offer-section"
                  ref={offerSectionRef}
                  className={`mt-3 rounded-lg p-3 border transition-all ${
                    highlightOffer
                      ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-400/70'
                      : 'bg-amber-50 border-amber-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-rose-800 text-xs font-bold uppercase tracking-wide">
                    <Tag className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{product.offerTitle?.trim() || 'Active Wholesale Offer'}</span>
                  </div>
                  <p className="text-xs text-slate-800 mt-1 leading-relaxed whitespace-pre-line">
                    {product.offerDetails?.trim() ||
                      'Special wholesale scheme currently active on this product. Contact our sales desk to claim this offer on bulk booking.'}
                  </p>
                </div>
              )}

              {/* Tags */}
              {product.tags && product.tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {product.tags.map((tag, idx) => (
                    <span key={idx} className="text-[9px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Wholesale Actions (High Density) */}
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <a
                id="modal-whatsapp-enquiry"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors uppercase tracking-wider"
              >
                <MessageSquare className="w-4 h-4 fill-current" />
                <span>WhatsApp Rate Enquiry</span>
              </a>

              <div className="grid grid-cols-2 gap-2">
                <a
                  id="modal-call-btn"
                  href={`tel:${cleanPhoneTel}`}
                  className="w-full py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-bold text-xs flex items-center justify-center gap-1 transition-colors uppercase tracking-wider"
                >
                  <Phone className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Call {settings.phone}</span>
                </a>

                <button
                  id="modal-open-form-btn"
                  onClick={() => {
                    onClose();
                    onOpenEnquiry(product);
                  }}
                  className="w-full py-2 px-2.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded font-bold text-xs flex items-center justify-center gap-1 transition-colors shadow-xs uppercase tracking-wider"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Quote Form</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400 pt-0.5">
                <ShieldCheck className="w-3 h-3 text-green-600" />
                <span>Direct B2B wholesale rates &bull; GST tax invoices</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
