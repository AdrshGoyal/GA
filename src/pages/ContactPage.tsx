import React, { useState } from 'react';
import {
  Phone,
  MessageSquare,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { isValidMobileNumber } from '../utils/validation';

export const ContactPage: React.FC = () => {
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

  const cleanPhoneTel = (settings.phone || '+919826254321').replace(/\s+/g, '');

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
      setCustomerName('');
      setBusinessName('');
      setMobileNumber('');
      setCityArea('');
      setProductInterest('');
      setRequiredQuantity('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit enquiry. Please call or WhatsApp us.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-100 min-h-screen pb-16 text-slate-800">
      {/* High Density Header */}
      <div className="bg-slate-900 text-white py-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-indigo-400 uppercase tracking-widest bg-slate-800 px-2 py-0.5 rounded">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Wholesale Supply Desk &bull; Gohad, Bhind</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Contact Goyal Agencies
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm">
              We welcome trade enquiries from kirana retailers, catering services, and bulk food distributors across Madhya Pradesh and Uttar Pradesh border districts.
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Details & Form */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Direct Contact Channels */}
          <div className="lg:col-span-5 space-y-4">
            {/* Quick Channels Card */}
            <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 space-y-4">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5 uppercase tracking-wider text-xs">
                Direct Contact Channels
              </h2>

              {/* WhatsApp Item */}
              <a
                href={generateWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-3 rounded-lg bg-green-50/80 hover:bg-green-100 border border-green-200 transition-colors group"
              >
                <div className="p-2.5 bg-green-600 text-white rounded-md shrink-0 group-hover:scale-105 transition-transform">
                  <MessageSquare className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-green-800 uppercase tracking-wider">
                    Instant WhatsApp Support
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">
                    {settings.whatsapp}
                  </div>
                  <p className="text-[11px] text-green-700 mt-0.5">
                    Chat for instant Products Details.
                  </p>
                </div>
              </a>

              {/* Phone Item */}
              <a
                href={`tel:${cleanPhoneTel}`}
                className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors group"
              >
                <div className="p-2.5 bg-indigo-700 text-white rounded-md shrink-0 group-hover:scale-105 transition-transform">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider">
                    Wholesale Calling Desk
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">
                    {settings.phone}
                  </div>
                  {settings.altPhone && (
                    <div className="text-[11px] text-slate-500 font-semibold">
                      Alt: {settings.altPhone}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Direct line to dispatch & rate manager.
                  </p>
                </div>
              </a>

              {/* Email Item */}
              <a
                href={`mailto:${settings.email}`}
                className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
              >
                <div className="p-2.5 bg-slate-800 text-white rounded-md shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Email 
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5 break-all">
                    {settings.email}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Send tenders, Distributor proposals.
                  </p>
                </div>
              </a>

              {/* Address & Hours */}
              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 block">Shop & Office:</span>
                    <span>{settings.address}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 block">Trading Hours:</span>
                    <span>{settings.businessHours}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 block">GST Compliance:</span>
                    <span className="font-mono">GSTIN: {settings.gstin}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Map Preview Card */}
            <div className="bg-white rounded-xl p-4 shadow-xs border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-xs text-slate-900 flex items-center gap-1.5 uppercase">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  Gohad Office/Shop Location
                </h3>
                <a
                  href={settings.googleMapsUrl || 'https://maps.app.goo.gl/ebCLQpfv6BbqhUe79'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="rounded-lg overflow-hidden bg-slate-100 border border-slate-200 h-44 relative">
                <iframe
                  title="Goyal Agencies Gohad Location"
                  src="https://maps.google.com/maps?q=Goyal%20Agencies%20Office%2C%20Gohad%2C%20Bhind%2C%20Madhya%20Pradesh&ll=26.4236095,78.4363802&z=18&output=embed"
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Wholesale Enquiry Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-4">
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                  Direct B2B Enquiry
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                  Request Wholesale Rate Quotation
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Fill in your store or commodity details. Our Gohad wholesale desk will contact you with bulk rates and delivery schedules.
                </p>
              </div>

              {success ? (
                <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center space-y-2">
                  <div className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-green-950">
                    Enquiry Submitted Successfully!
                  </h3>
                  <p className="text-xs text-green-800 max-w-md mx-auto">
                    Thank you for reaching out to <span className="font-bold">{settings.businessName}</span>. Your wholesale enquiry has been recorded and assigned to our supply team.
                  </p>
                  <div className="pt-2">
                    <button
                      onClick={() => setSuccess(false)}
                      className="px-3 py-1.5 bg-green-700 hover:bg-green-800 text-white rounded text-xs font-bold transition-colors"
                    >
                      Submit Another Requirement
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  {error && (
                    <div className="p-2.5 bg-red-50 border border-red-200 rounded text-red-700 text-xs font-semibold">
                      {error}
                    </div>
                  )}

                  {/* Name & Shop */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Your Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Mukesh Goyal"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Shop / Firm / Company Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Shri Ram Kirana Store"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                      />
                    </div>
                  </div>

                  {/* Mobile & Town */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Mobile Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 98260XXXXX"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        City / Town / Commercial Area
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Malanpur / Gohad / Mehgaon"
                        value={cityArea}
                        onChange={(e) => setCityArea(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                      />
                    </div>
                  </div>

                  {/* Product & Quantity */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Product / Commodity Required
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Cigarettes(-Name-), Sargam(Soap & detergent), etc."
                        value={productInterest}
                        onChange={(e) => setProductInterest(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Expected Bulk Quantity
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 50 Bags / Bulk Load"
                        value={requiredQuantity}
                        onChange={(e) => setRequiredQuantity(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                      />
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Additional Details / Delivery Requirements
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Specify if you require transport delivery, specific brand, or urgent dispatch..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none resize-none"
                    />
                  </div>

                  {/* Submit CTA */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs sm:text-sm rounded shadow-xs flex items-center justify-center gap-2 transition-colors uppercase tracking-wider disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{loading ? 'Submitting Wholesale Enquiry...' : 'Submit Wholesale Quotation Request'}</span>
                    </button>
                  </div>

                  <div className="text-center pt-1">
                    <p className="text-[11px] text-slate-500">
                      Need urgent rates? Contact our desk on WhatsApp:{' '}
                      <a
                        href={generateWhatsAppUrl()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-green-700 hover:underline"
                      >
                        {settings.whatsapp}
                      </a>
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
