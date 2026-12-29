import React, { useState } from 'react';
import { ArrowRight, Bot, CheckCircle2, Plus, Store, Hand } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { LanguageMode } from '../types';
import { formatNaira, generateId } from '../utils/format';

export function OnboardingPage() {
  const { data, updateProfile, addProduct, navigate, showToast } = useStore();
  const [step, setStep] = useState(1);

  const [businessName, setBusinessName] = useState(data.profile.businessName);
  const [businessType, setBusinessType] = useState(data.profile.businessType);
  const [phone, setPhone] = useState(data.profile.phone);
  const [address, setAddress] = useState(data.profile.address);
  const [language, setLanguage] = useState<LanguageMode>(data.profile.language);
  const [threshold, setThreshold] = useState(data.profile.lowStockThreshold);

  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newQty, setNewQty] = useState('12');
  const [stepError, setStepError] = useState('');

  const firstName = data.profile.ownerName.split(' ')[0] || 'Bashir';
  const starterProducts = data.products.slice(0, 5);

  const handleSaveBusinessInfo = () => {
    if (!businessName.trim()) {
      setStepError('Please enter your business name to continue.');
      return;
    }
    setStepError('');
    updateProfile({
      businessName: businessName.trim(),
      businessType,
      phone: phone.trim() || data.profile.phone,
      address: address.trim() || data.profile.address,
    });
    setStep(3);
  };

  const handleSavePreferences = () => {
    setStepError('');
    updateProfile({ language });
    setStep(4);
  };

  const handleAddStarterProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const sellingPrice = Number(newPrice);
    const quantity = Number(newQty) || 0;
    if (!newName.trim() || sellingPrice <= 0) {
      setStepError('Enter a product name and a selling price above ₦0.');
      return;
    }
    setStepError('');
    addProduct({
      name: newName.trim(),
      sku: generateId('SKU', 3),
      category: 'Pantry',
      unit: 'units',
      costPrice: Math.round(sellingPrice * 0.85),
      sellingPrice,
      quantity,
    });
    setNewName('');
    setNewPrice('');
    setNewQty('12');
  };

  const handleFinishSetup = () => {
    updateProfile({ lowStockThreshold: Math.max(1, threshold), onboardingComplete: true });
    showToast(`${businessName} setup completed!`);
    setStep(5);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Header */}
      <header className="bg-surface border-b border-outline-variant">
        <div className="max-w-4xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2.5"
          >
            <span className="w-8 h-8 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center">
              <Store className="w-4 h-4" />
            </span>
            <span className="text-[15px] font-bold text-on-surface">NaijaBiz AI Setup</span>
          </button>
          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
              Step {step} of 5
            </span>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
            >
              Skip to Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8 lg:py-12 flex flex-col gap-6">
        {/* Step Progress Bar */}
        <div className="grid grid-cols-5 gap-2" aria-label="Onboarding progress">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-colors ${
                i <= step ? 'bg-primary' : 'bg-surface-container-high'
              }`}
            />
          ))}
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <div className="w-12 h-12 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center">
              <Hand className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-bold text-on-surface">
                Welcome to NaijaBiz AI, {firstName}
              </h1>
              <p className="text-base text-on-surface-variant mt-2">
                Let&rsquo;s set up your shop in 2 minutes so your AI assistant can start recording
                sales, tracking inventory, and generating Naira receipts for you.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4">
                <p className="text-sm font-semibold text-on-surface">1. Store Profile</p>
                <p className="text-xs text-on-surface-variant mt-1">Name, type, and location</p>
              </div>
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4">
                <p className="text-sm font-semibold text-on-surface">2. Language &amp; ₦</p>
                <p className="text-xs text-on-surface-variant mt-1">English or Nigerian Pidgin</p>
              </div>
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4">
                <p className="text-sm font-semibold text-on-surface">3. Starter Stock</p>
                <p className="text-xs text-on-surface-variant mt-1">Add your fast-moving items</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 bg-primary text-on-primary hover:bg-secondary px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors"
              >
                <span>Start Business Setup</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <div>
              <h2 className="text-xl font-bold text-on-surface">Tell us about your business</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                This appears on your customer receipts and invoices.
              </p>
            </div>
            {stepError && (
              <div className="rounded-lg bg-error-container text-on-error-container px-4 py-2.5 text-xs font-medium">
                {stepError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-on-surface">Business name</span>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Business type</span>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option>Provision Store / Mini-Mart</option>
                  <option>Supermarket</option>
                  <option>Wholesale Distributor</option>
                  <option>Pharmacy / Cosmetics</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Business phone number</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-on-surface">Business location</span>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSaveBusinessInfo}
                className="bg-primary text-on-primary hover:bg-secondary px-6 py-2 rounded-lg text-sm font-semibold"
              >
                Save &amp; Continue
              </button>
            </div>
          </section>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <div>
              <h2 className="text-xl font-bold text-on-surface">
                Currency &amp; AI language preferences
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Choose how your assistant communicates with you.
              </p>
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-on-surface">Default Currency</p>
                <p className="text-xs text-on-surface-variant">
                  All sales, expenses, and receipts use Nigerian Naira
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container text-sm font-semibold">
                Nigerian Naira (₦)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setLanguage('EN + Pidgin')}
                className={`text-left rounded-xl p-4 flex flex-col gap-2 transition-colors ${
                  language === 'EN + Pidgin'
                    ? 'border-2 border-primary bg-primary-container'
                    : 'border border-outline-variant bg-surface hover:bg-surface-container-low'
                }`}
              >
                <span className="text-sm font-semibold text-on-surface">
                  English + Nigerian Pidgin
                </span>
                <p className="text-xs text-on-surface-variant">
                  &ldquo;Abeg, I sell 5 cartons of Indomie at ₦12,000&rdquo;
                </p>
              </button>
              <button
                type="button"
                onClick={() => setLanguage('English')}
                className={`text-left rounded-xl p-4 flex flex-col gap-2 transition-colors ${
                  language === 'English'
                    ? 'border-2 border-primary bg-primary-container'
                    : 'border border-outline-variant bg-surface hover:bg-surface-container-low'
                }`}
              >
                <span className="text-sm font-semibold text-on-surface">
                  Standard English Only
                </span>
                <p className="text-xs text-on-surface-variant">
                  &ldquo;Record sale of 5 cartons of Indomie at ₦12,000&rdquo;
                </p>
              </button>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSavePreferences}
                className="bg-primary text-on-primary hover:bg-secondary px-6 py-2 rounded-lg text-sm font-semibold"
              >
                Save Preferences
              </button>
            </div>
          </section>
        )}

        {/* Step 4 */}
        {step === 4 && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <div>
              <h2 className="text-xl font-bold text-on-surface">
                Add initial products &amp; stock alerts
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Start with common provision store items or add more anytime via AI chat.
              </p>
            </div>
            {stepError && (
              <div className="rounded-lg bg-error-container text-on-error-container px-4 py-2.5 text-xs font-medium">
                {stepError}
              </div>
            )}

            <div className="border border-outline-variant rounded-xl divide-y divide-outline-variant">
              {starterProducts.map((p) => (
                <div key={p.id} className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-on-surface">{p.name}</p>
                    <p className="text-xs text-on-surface-variant tabular-nums">
                      Selling: {formatNaira(p.sellingPrice)} · Stock: {p.quantity} {p.unit}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-on-success-container">Ready</span>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddStarterProduct}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-surface-container-low p-3.5 rounded-xl border border-outline-variant"
            >
              <input
                type="text"
                placeholder="Add another item (e.g. Maggi Cubes)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="sm:col-span-5 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Price (₦)"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="sm:col-span-3 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                placeholder="Qty"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs tabular-nums"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-secondary text-on-secondary px-3 py-2 text-xs font-semibold hover:bg-primary"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            <label className="flex items-center justify-between gap-4 bg-surface-container-low border border-outline-variant rounded-xl p-4">
              <div>
                <span className="text-sm font-semibold text-on-surface block">
                  Low-stock alert threshold
                </span>
                <span className="text-xs text-on-surface-variant">
                  Notify me when any item drops below {threshold} units
                </span>
              </div>
              <input
                type="number"
                min={1}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(Math.max(1, Number(e.target.value) || 10))}
                className="w-20 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-sm text-right tabular-nums"
              />
            </label>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleFinishSetup}
                className="bg-primary text-on-primary hover:bg-secondary px-6 py-2 rounded-lg text-sm font-semibold"
              >
                Complete Setup
              </button>
            </div>
          </section>
        )}

        {/* Step 5 */}
        {step === 5 && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-8 sm:p-10 shadow-sm flex flex-col items-center text-center gap-6">
            <div className="w-14 h-14 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="max-w-lg">
              <h2 className="text-2xl font-bold text-on-surface">{businessName} is ready!</h2>
              <p className="text-base text-on-surface-variant mt-2">
                Meet your NaijaBiz AI assistant. Just type or speak in English or Pidgin to record
                your first sale or check your stock.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('ai-assistant')}
                className="inline-flex items-center gap-2 bg-primary text-on-primary hover:bg-secondary px-6 py-3 rounded-lg text-sm font-semibold transition-colors"
              >
                <Bot className="w-4 h-4" />
                <span>Talk to AI Assistant</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="inline-flex items-center gap-2 bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-6 py-3 rounded-lg text-sm font-semibold transition-colors"
              >
                <span>Go to Main Dashboard</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
