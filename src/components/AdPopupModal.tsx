import React, { useState, useEffect, useRef } from 'react';
import { X, Tag } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

interface AdPopupModalProps {
  previewConfig?: {
    isOpen: boolean;
    imageUrl: string;
    altText?: string;
    headerText?: string;
    headerSubtext?: string;
    onClose: () => void;
  };
}

export const AdPopupModal: React.FC<AdPopupModalProps> = ({ previewConfig }) => {
  const { settings, loading } = useSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const hasShownOnLoadRef = useRef(false);

  const isPreviewMode = Boolean(previewConfig);
  const adConfig = settings?.catalogueExportConfig?.adPopup;
  const activeImageUrl = isPreviewMode ? previewConfig?.imageUrl || '' : adConfig?.imageUrl || '';
  const activeAlt = isPreviewMode
    ? previewConfig?.altText || 'Promotional Offer'
    : adConfig?.altText || `${settings.businessName || 'Goyal Agencies'} Promotional Advertisement`;
  const activeHeaderText = (
    isPreviewMode ? previewConfig?.headerText ?? '' : adConfig?.headerText ?? ''
  ).trim();
  const activeHeaderSubtext = (
    isPreviewMode ? previewConfig?.headerSubtext ?? '' : adConfig?.headerSubtext ?? ''
  ).trim();
  const hasHeaderBanner = Boolean(activeHeaderText || activeHeaderSubtext);

  useEffect(() => {
    if (isPreviewMode) {
      setImageError(false);
      return;
    }

    if (loading) return;
    if (!adConfig?.enabled || !adConfig.imageUrl?.trim()) {
      setIsOpen(false);
      return;
    }

    if (!hasShownOnLoadRef.current) {
      hasShownOnLoadRef.current = true;
      setImageError(false);
      setIsOpen(true);
    }
  }, [isPreviewMode, loading, adConfig?.enabled, adConfig?.imageUrl]);

  const visible = isPreviewMode ? Boolean(previewConfig?.isOpen) : isOpen;

  const handleClose = () => {
    if (isPreviewMode) {
      previewConfig?.onClose();
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, isPreviewMode]);

  if (!visible || !activeImageUrl.trim()) return null;

  return (
    <div
      id="ad-popup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={activeHeaderText || activeAlt}
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-8 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150"
    >
      {/* Responsive centered container covering >50% of viewport across mobile, tablet, laptop, and PC */}
      <div
        id="ad-popup-container"
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col w-[92vw] sm:w-[82vw] md:w-[72vw] lg:w-[62vw] xl:w-[58vw] max-w-5xl min-h-[54vh] max-h-[88vh] rounded-2xl bg-stone-950 shadow-2xl border border-amber-500/40 overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* High-contrast accessible Cross (X) Close Button */}
        <button
          id="ad-popup-close-btn"
          type="button"
          onClick={handleClose}
          aria-label="Close advertisement popup"
          className="absolute top-3 right-3 z-20 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-stone-900/95 hover:bg-rose-600 text-amber-100 hover:text-white border border-amber-400/40 shadow-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Classic Editorial Text Section Directly Above Popup Image */}
        {hasHeaderBanner && (
          <div
            id="ad-popup-header"
            className="relative px-14 sm:px-16 py-4 sm:py-5 bg-gradient-to-b from-stone-900 via-stone-950 to-stone-950 border-b border-amber-500/30 text-center shrink-0"
          >
            <div className="flex items-center justify-center gap-2.5 mb-2" aria-hidden="true">
              <span className="w-8 sm:w-14 h-px bg-gradient-to-r from-transparent to-amber-400/80" />
              <span className="w-1.5 h-1.5 rotate-45 bg-amber-400" />
              <span className="w-8 sm:w-14 h-px bg-gradient-to-l from-transparent to-amber-400/80" />
            </div>

            {activeHeaderText && (
              <h2
                style={{ fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif" }}
                className="text-lg sm:text-2xl md:text-[28px] font-bold tracking-wide leading-snug text-amber-100 drop-shadow-xs"
              >
                {activeHeaderText}
              </h2>
            )}

            {activeHeaderSubtext && (
              <p className="mt-1.5 text-[11px] sm:text-xs md:text-sm font-semibold tracking-wider uppercase text-amber-300/90">
                {activeHeaderSubtext}
              </p>
            )}
          </div>
        )}

        {/* Uploaded Ad Image with resilient fallback */}
        <div className="flex-1 w-full flex items-center justify-center bg-stone-950 p-2 sm:p-3 overflow-hidden">
          {!imageError ? (
            <img
              src={activeImageUrl}
              alt={activeAlt}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className={`w-full h-full object-contain rounded-xl select-none ${
                hasHeaderBanner
                  ? 'max-h-[66vh] min-h-[40vh]'
                  : 'max-h-[82vh] min-h-[50vh]'
              }`}
            />
          ) : (
            <div className="w-full min-h-[42vh] flex flex-col items-center justify-center text-center p-6 space-y-3 text-slate-300">
              <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-amber-400">
                <Tag className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-white">{settings.businessName}</p>
              <p className="text-xs text-slate-400 max-w-sm">
                Advertisement banner image could not be loaded. Check the image URL or upload a new image from the Admin Panel.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
