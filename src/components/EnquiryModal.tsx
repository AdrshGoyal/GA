import React, { useState, useEffect } from 'react';
import { X, Send, CheckCircle2, MessageSquare, Phone, Building2, User, MapPin, Package } from 'lucide-react';
import { Product } from '../types';
import { api } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { isValidMobileNumber } from '../utils/validation';

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedProduct?: Product | null;
}

export const EnquiryModal: React.FC<EnquiryModalProps> = ({
  isOpen,
  onClose,
  selectedProduct
}) => {
  const { settings, generateWhatsAppUrl } = useSettings();

  const [customerName, setCustomerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [cityArea, setCityArea] = useState('');
  const [productInterest, setProductInterest] = useState('');
  const [requiredQuantity, setRequiredQuantity] = useState('');
  const [message, setMessage] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (selectedProduct) {
      setProductInterest(`${selectedProduct.name} (${selectedProduct.packSize})`);
    } else {
      setProductInterest('');
    }
    setError(null);
    setSuccess(false);
  }, [selectedProduct, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError('Please enter your name');
      return;
    }
    if (!isValidMobileNumber(mobileNumber)) {
      setError('Please enter a valid mobile number');
      return;
    }

    try {
      setLoading(true);
      await api.submitEnquiry({
        customerName: customerName.trim(),
        businessName: businessName.trim(),
        mobileNumber: mobileNumber.trim(),
        cityArea: cityArea.trim(),
        productInterest: productInterest.trim() || 'General Wholesale Enquiry',
        requiredQuantity: requiredQuantity.trim(),
        message: message.trim()
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to submit enquiry. Please call or WhatsApp us.');
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setCustomerName('');
    setBusinessName('');
    setMobileNumber('');
    setCityArea('');
    setProductInterest('');
    setRequiredQuantity('');
    setMessage('');
    setSuccess(false);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="relative bg-white rounded-xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider">Wholesale Rate Enquiry</h3>
            <p className="text-[11px] text-slate-400">
              {settings.businessName} &bull; Gohad Wholesale Desk
            </p>
          </div>
          <button
            onClick={resetAndClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5">
          {success ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-slate-900">Enquiry Received Successfully!</h4>
              <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                Thank you for contacting <span className="font-bold text-slate-900">{settings.businessName}</span>. Our desk will contact you at <span className="font-bold text-slate-900">{mobileNumber}</span> with rate quotes.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                <a
                  href={generateWhatsAppUrl(productInterest, requiredQuantity)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3.5 py-2 rounded shadow-xs uppercase tracking-wider"
                >
                  <MessageSquare className="w-3.5 h-3.5 fill-current" />
                  <span>WhatsApp Now</span>
                </a>

                <button
                  onClick={resetAndClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded uppercase tracking-wider"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              {error && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded text-red-700 text-xs font-semibold">
                  {error}
                </div>
              )}

              {/* Customer Name & Business Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Your Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Goyal"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Shop / Firm Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="e.g. Goyal Kirana Store"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Mobile Number & City / Area */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 98260XXXXX"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    City / Town / Area
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="e.g. Gohad / Mehgaon / Bhind"
                      value={cityArea}
                      onChange={(e) => setCityArea(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Product Interest & Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Commodity Required
                  </label>
                  <div className="relative">
                    <Package className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="e.g. Sugar M-30 / Chana Dal"
                      value={productInterest}
                      onChange={(e) => setProductInterest(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Bulk Quantity
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 20 Bags / 10 Tins"
                    value={requiredQuantity}
                    onChange={(e) => setRequiredQuantity(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                  />
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Enquiry Message / Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Delivery location, timeline, brand preferences..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none resize-none"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded shadow-xs flex items-center justify-center gap-1.5 transition-colors uppercase tracking-wider disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{loading ? 'SUBMITTING...' : 'SUBMIT WHOLESALE ENQUIRY'}</span>
                </button>
              </div>

              <div className="text-center pt-0.5">
                <p className="text-[10px] text-slate-500">
                  Instant quote via WhatsApp:{' '}
                  <a
                    href={generateWhatsAppUrl(productInterest, requiredQuantity)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-green-700 font-bold hover:underline"
                  >
                    Click to message desk
                  </a>
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
