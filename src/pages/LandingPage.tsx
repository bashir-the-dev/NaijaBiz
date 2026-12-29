import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Package,
  PlayCircle,
  Printer,
  ReceiptText,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatNaira } from '../utils/format';

export function LandingPage() {
  const { navigate, todaySalesTotal, todayExpensesTotal } = useStore();
  const [previewConfirmed, setPreviewConfirmed] = useState(false);
  const [previewEditing, setPreviewEditing] = useState(false);
  const [previewQty, setPreviewQty] = useState(5);
  const [previewLang, setPreviewLang] = useState<'pidgin' | 'english'>('pidgin');

  const previewUnitPrice = 12000;
  const previewTotal = previewQty * previewUnitPrice;
  const shownSales = previewConfirmed ? todaySalesTotal + previewTotal : todaySalesTotal;
  const shownNet = shownSales - todayExpensesTotal;
  const baseStock = 18;
  const remainingStock = previewConfirmed ? Math.max(0, baseStock - previewQty) : baseStock;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Top Site Navigation — 3-Zone Contract */}
      <header className="bg-surface/95 backdrop-blur-sm border-b border-outline-variant sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </span>
            <span className="text-[17px] font-bold tracking-tight text-on-surface">
              NaijaBiz AI
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="md:hidden text-xs font-semibold text-on-surface hover:text-primary px-2 py-2 whitespace-nowrap shrink-0 transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('onboarding')}
              className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-secondary px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Get Started Free
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative bg-hero-grid border-b border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 lg:px-8 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 flex flex-col gap-6">
                <p className="text-xs font-semibold text-primary tracking-wide">
                  Built for Nigerian Retail Shops &amp; Mini-Marts
                </p>

                <h1 className="text-[36px] sm:text-[44px] lg:text-[52px] font-bold tracking-tight leading-[1.08] text-on-surface text-balance">
                  Run Your Business. Just Talk to AI.
                </h1>

                <p className="text-base lg:text-[17px] leading-relaxed text-on-surface-variant max-w-xl">
                  Record daily sales, track Indomie and Peak Milk stock, log expenses, and send
                  Naira receipts simply by chatting in English or Nigerian Pidgin.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('dashboard')}
                    className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-secondary px-6 py-3 rounded-lg text-sm font-semibold whitespace-nowrap shadow-[0_2px_10px_rgba(8,116,67,0.22)] transition-all duration-150"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>Open Live Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('auth')}
                    className="inline-flex items-center justify-center gap-2 bg-surface text-on-surface border border-outline-variant hover:bg-surface-container px-5 py-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    <span>Get Started Free</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-outline-variant">
                  <div>
                    <p className="text-base sm:text-lg font-bold text-on-surface">EN + Pidgin</p>
                    <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                      Natural chat fluency
                    </p>
                  </div>
                  <div>
                    <p className="text-base sm:text-lg font-bold text-on-surface tabular-nums">
                      ₦ Naira Native
                    </p>
                    <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                      Receipts &amp; profit math
                    </p>
                  </div>
                  <div>
                    <p className="text-base sm:text-lg font-bold text-on-surface tabular-nums">
                      100% Verified
                    </p>
                    <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                      You confirm every entry
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Product Counter Preview */}
              <div className="lg:col-span-6">
                <div className="bg-surface border border-outline-variant rounded-2xl shadow-[0_14px_40px_-14px_rgba(19,32,26,0.14)] overflow-hidden">
                  <div className="bg-surface-container-low border-b border-outline-variant px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-md bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
                        <Store className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-xs font-semibold text-on-surface truncate">
                        Bashir Provision Store · Yaba Market
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-0.5 p-0.5 rounded-lg bg-surface-container shrink-0"
                      role="group"
                      aria-label="Preview chat language"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewLang('pidgin')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          previewLang === 'pidgin'
                            ? 'bg-surface text-on-primary-container shadow-sm'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        Pidgin
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewLang('english')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          previewLang === 'english'
                            ? 'bg-surface text-on-primary-container shadow-sm'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 flex flex-col gap-5">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3.5">
                        <p className="text-xs font-medium text-on-surface-variant">Sales Today</p>
                        <p className="text-base sm:text-lg font-bold text-on-surface tabular-nums mt-1">
                          {formatNaira(shownSales)}
                        </p>
                      </div>
                      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3.5">
                        <p className="text-xs font-medium text-on-surface-variant">Indomie Stock</p>
                        <p className="text-base sm:text-lg font-bold text-on-surface tabular-nums mt-1">
                          {remainingStock} cartons
                        </p>
                      </div>
                      <div className="bg-primary-container border border-primary/30 rounded-xl p-3.5">
                        <p className="text-xs font-medium text-on-primary-container">Net Position</p>
                        <p className="text-base sm:text-lg font-bold text-on-primary-container tabular-nums mt-1">
                          {formatNaira(shownNet)}
                        </p>
                      </div>
                    </div>

                    {/* Interactive Conversational Preview */}
                    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-3.5">
                      <div className="self-end bg-secondary text-on-secondary rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-xs shadow-sm">
                        <p className="text-sm leading-snug">
                          {previewLang === 'pidgin'
                            ? `“Abeg, I sell ${previewQty} cartons of Indomie at ₦12,000 each.”`
                            : `“I just sold ${previewQty} cartons of Indomie at ₦12,000 each.”`}
                        </p>
                      </div>

                      <div
                        className={`rounded-xl p-4 flex flex-col gap-3 transition-colors duration-150 ${
                          previewConfirmed
                            ? 'bg-surface border border-primary'
                            : 'bg-primary-container/90 border border-dashed border-primary'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-primary-container">
                            <ReceiptText className="w-3.5 h-3.5 text-primary" />
                            Prepared Sale Record
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              previewConfirmed
                                ? 'text-on-success-container'
                                : 'text-on-warning-container'
                            }`}
                          >
                            {previewConfirmed ? 'Confirmed' : 'Needs Confirmation'}
                          </span>
                        </div>

                        {previewEditing && !previewConfirmed ? (
                          <div className="flex items-center gap-3 bg-surface border border-outline-variant rounded-lg p-2.5">
                            <label className="text-xs text-on-surface-variant flex items-center gap-2">
                              Cartons:
                              <input
                                type="number"
                                min={1}
                                max={18}
                                value={previewQty}
                                onChange={(e) =>
                                  setPreviewQty(Math.max(1, Math.min(18, Number(e.target.value) || 1)))
                                }
                                className="w-16 rounded border border-outline-variant bg-surface px-2 py-1 text-xs tabular-nums text-on-surface"
                              />
                            </label>
                            <span className="text-xs text-on-surface tabular-nums font-semibold">
                              Total: {formatNaira(previewTotal)}
                            </span>
                          </div>
                        ) : (
                          <div className="bg-surface border border-outline-variant rounded-lg px-3.5 py-2.5 grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <span className="text-on-surface-variant block">Item</span>
                              <span className="font-semibold text-on-surface">
                                Indomie ({previewQty} ctns)
                              </span>
                            </div>
                            <div>
                              <span className="text-on-surface-variant block">Unit Price</span>
                              <span className="font-semibold text-on-surface tabular-nums">
                                ₦12,000
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-on-surface-variant block">Total</span>
                              <span className="font-bold text-primary tabular-nums">
                                {formatNaira(previewTotal)}
                              </span>
                            </div>
                          </div>
                        )}

                        {previewConfirmed ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-success-container">
                              <Check className="w-3.5 h-3.5" />
                              Saved to ledger &amp; stock updated ({baseStock} → {remainingStock})
                            </span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setPreviewConfirmed(false)}
                                className="text-xs font-medium text-on-surface-variant hover:text-on-surface"
                              >
                                Reset
                              </button>
                              <button
                                type="button"
                                onClick={() => navigate('ai-assistant')}
                                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                              >
                                Try real AI chat →
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewEditing(false);
                                setPreviewConfirmed(true);
                              }}
                              className="bg-primary text-on-primary hover:bg-secondary px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              Confirm Transaction
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewEditing((v) => !v)}
                              className="bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
                            >
                              {previewEditing ? 'Done Editing' : 'Edit Details'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights — Asymmetric Bento Grid */}
        <section id="features" className="bg-surface border-b border-outline-variant py-16">
          <div className="max-w-7xl mx-auto px-4 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl lg:text-[32px] font-bold tracking-tight text-on-surface mb-2.5">
                Everything your shop needs, driven by conversation
              </h2>
              <p className="text-sm lg:text-base text-on-surface-variant">
                Built for busy counters in Lagos, Abuja, Kano, and Port Harcourt where speed and
                trust matter.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Wide Marquee Card */}
              <article className="lg:col-span-7 bg-background border border-outline-variant rounded-2xl p-6 flex flex-col justify-between gap-5">
                <div className="flex flex-col gap-2.5">
                  <span className="w-10 h-10 rounded-lg bg-primary-container text-primary inline-flex items-center justify-center">
                    <Bot className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-bold text-on-surface">
                    English &amp; Nigerian Pidgin Fluency
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant max-w-xl">
                    Type, speak, or snap a paper receipt. NaijaBiz AI parses cartons, crates,
                    packs, bank transfers, and Naira unit math automatically.
                  </p>
                </div>

                <div className="bg-surface border border-outline-variant rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div>
                    <p className="text-[11px] font-semibold text-on-surface-variant mb-1">
                      What you tell the assistant
                    </p>
                    <p className="text-xs font-medium text-on-surface bg-surface-container-low rounded-lg px-3 py-2 border border-outline-variant">
                      &ldquo;I buy fuel ₦8,500 and sell 2 bags Mama Gold rice via transfer.&rdquo;
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5 text-xs">
                    <p className="text-[11px] font-semibold text-primary">
                      Structured Ledger Fields
                    </p>
                    <div className="flex justify-between font-mono text-[11px] border-b border-outline-variant pb-1">
                      <span className="text-on-surface-variant">Product</span>
                      <span className="font-semibold text-on-surface">Mama Gold 50kg (2 bags)</span>
                    </div>
                    <div className="flex justify-between font-mono text-[11px]">
                      <span className="text-on-surface-variant">Payment</span>
                      <span className="font-semibold text-primary">Bank Transfer</span>
                    </div>
                  </div>
                </div>
              </article>

              {/* Control Card */}
              <article className="lg:col-span-5 bg-background border border-outline-variant rounded-2xl p-6 flex flex-col justify-between gap-5">
                <div className="flex flex-col gap-2.5">
                  <span className="w-10 h-10 rounded-lg bg-primary-container text-primary inline-flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-bold text-on-surface">
                    Human-in-the-Loop Ledger Control
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    AI prepares the numbers cleanly, but never alters your books silently. Every
                    record awaits your one-tap confirmation.
                  </p>
                </div>

                <ul className="flex flex-col gap-2.5 text-xs text-on-surface bg-surface border border-outline-variant rounded-xl p-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>Edit quantity, unit price, or payment method inline</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>Low-stock warnings before confirming out-of-stock sales</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>Discard any draft with zero impact on your ledger</span>
                  </li>
                </ul>
              </article>

              {/* Inventory Card */}
              <article className="lg:col-span-6 bg-background border border-outline-variant rounded-2xl p-6 flex flex-col justify-between gap-5">
                <div className="flex flex-col gap-2.5">
                  <span className="w-10 h-10 rounded-lg bg-primary-container text-primary inline-flex items-center justify-center">
                    <Package className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-bold text-on-surface">
                    Live Stock &amp; Margin Alerts
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    Stock counts deduct automatically on confirmed sales and flag fast-moving items
                    before your shelves run empty.
                  </p>
                </div>

                <div className="bg-surface border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
                  {[
                    { name: 'Indomie Chicken (70g)', qty: '18 cartons', pct: 72, tone: 'bg-primary' },
                    { name: 'Peak Milk Evaporated', qty: '5 packs · Low', pct: 24, tone: 'bg-warning' },
                  ].map((row) => (
                    <div key={row.name} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-on-surface">{row.name}</span>
                        <span className="font-mono text-on-surface-variant tabular-nums">
                          {row.qty}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                        <div className={`h-full rounded-full ${row.tone}`} style={{ width: `${row.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              {/* Receipt Card */}
              <article className="lg:col-span-6 bg-background border border-outline-variant rounded-2xl p-6 flex flex-col justify-between gap-5">
                <div className="flex flex-col gap-2.5">
                  <span className="w-10 h-10 rounded-lg bg-primary-container text-primary inline-flex items-center justify-center">
                    <Printer className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-bold text-on-surface">
                    Instant Printable Naira Receipts
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    Turn any confirmed AI sale or customer order into a thermal print slip or
                    WhatsApp-ready Naira receipt in one click.
                  </p>
                </div>

                <div className="bg-surface border border-dashed border-outline rounded-xl p-4 font-mono text-xs flex flex-col gap-1.5">
                  <div className="flex justify-between text-on-surface-variant">
                    <span>RCPT #INV-2026-084</span>
                    <span>29 Dec 2026</span>
                  </div>
                  <div className="flex justify-between text-on-surface font-medium">
                    <span>3x Indomie Chicken</span>
                    <span className="tabular-nums">₦36,000</span>
                  </div>
                  <div className="flex justify-between text-primary font-bold border-t border-dashed border-outline-variant pt-1.5 mt-0.5">
                    <span>TOTAL PAID</span>
                    <span className="tabular-nums">₦36,000</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 lg:px-8 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl lg:text-[32px] font-bold tracking-tight text-on-surface mb-2">
              How NaijaBiz AI works
            </h2>
            <p className="text-sm lg:text-base text-on-surface-variant">
              Three simple steps from conversation to confirmed financial records.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <div className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col gap-3">
              <span className="font-mono text-xs font-semibold text-primary">01. Chat</span>
              <h3 className="text-base font-bold text-on-surface">Tell AI what happened</h3>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                &ldquo;I just paid ₦15,000 for transport&rdquo; or &ldquo;Add 20 cartons of Indomie
                to stock.&rdquo;
              </p>
            </div>
            <div className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col gap-3">
              <span className="font-mono text-xs font-semibold text-primary">02. Review</span>
              <h3 className="text-base font-bold text-on-surface">
                Check the structured preview
              </h3>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                AI extracts product, quantity, Naira unit price, and total into a clear draft card.
              </p>
            </div>
            <div className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col gap-3">
              <span className="font-mono text-xs font-semibold text-primary">03. Confirm</span>
              <h3 className="text-base font-bold text-on-surface">Tap once to save</h3>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                Your ledger, stock count, and daily profit position update immediately—under your
                control.
              </p>
            </div>
          </div>
        </section>

        {/* Pricing Preview */}
        <section id="pricing" className="bg-surface border-y border-outline-variant py-16">
          <div className="max-w-7xl mx-auto px-4 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl lg:text-[32px] font-bold tracking-tight text-on-surface mb-2">
                Transparent Naira pricing
              </h2>
              <p className="text-sm lg:text-base text-on-surface-variant">
                Start free for your provision store, upgrade as your branches grow.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              <div className="bg-background border border-outline-variant rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div>
                  <h3 className="text-base font-bold text-on-surface">Starter</h3>
                  <p className="text-xs text-on-surface-variant mt-1">
                    For new provision stalls
                  </p>
                  <p className="text-3xl font-bold text-on-surface tabular-nums mt-4">
                    ₦0 <span className="text-sm font-normal text-on-surface-variant">/month</span>
                  </p>
                  <ul className="mt-5 flex flex-col gap-2.5 text-sm text-on-surface-variant">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      Up to 100 products
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      50 AI assistant entries / month
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      Digital Naira receipts
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('onboarding', { plan: 'starter' })}
                  className="inline-flex items-center justify-center bg-surface border border-outline-variant text-on-surface hover:bg-surface-container px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
                >
                  Start Free
                </button>
              </div>

              <div className="bg-surface border-2 border-primary rounded-2xl p-6 flex flex-col justify-between gap-6 shadow-[0_8px_28px_-10px_rgba(8,116,67,0.2)]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-on-surface">Growth</h3>
                    <span className="text-xs font-semibold text-primary">Recommended</span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1">
                    For growing retail shops &amp; counters
                  </p>
                  <p className="text-3xl font-bold text-on-surface tabular-nums mt-4">
                    ₦5,000{' '}
                    <span className="text-sm font-normal text-on-surface-variant">/month</span>
                  </p>
                  <ul className="mt-5 flex flex-col gap-2.5 text-sm text-on-surface-variant">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      Unlimited products &amp; sales
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      Unlimited English &amp; Pidgin AI
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      Low-stock alerts &amp; analytics
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('onboarding', { plan: 'growth' })}
                  className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-secondary px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
                >
                  Choose Growth
                </button>
              </div>

              <div className="bg-background border border-outline-variant rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div>
                  <h3 className="text-base font-bold text-on-surface">Mini-Mart Pro</h3>
                  <p className="text-xs text-on-surface-variant mt-1">
                    For multi-branch operations
                  </p>
                  <p className="text-3xl font-bold text-on-surface tabular-nums mt-4">
                    ₦12,000{' '}
                    <span className="text-sm font-normal text-on-surface-variant">/month</span>
                  </p>
                  <ul className="mt-5 flex flex-col gap-2.5 text-sm text-on-surface-variant">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      Multi-branch &amp; staff accounts
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      Customer credit &amp; order tracking
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      Priority WhatsApp support
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('onboarding', { plan: 'pro' })}
                  className="inline-flex items-center justify-center bg-surface border border-outline-variant text-on-surface hover:bg-surface-container px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
                >
                  Choose Pro
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-4xl mx-auto px-4 lg:px-8 py-16">
          <h2 className="text-2xl lg:text-[28px] font-bold tracking-tight text-on-surface mb-8 text-center">
            Frequently asked questions
          </h2>
          <div className="flex flex-col gap-3">
            <details className="bg-surface border border-outline-variant rounded-xl p-5" open>
              <summary className="text-[15px] font-semibold text-on-surface cursor-pointer">
                Does NaijaBiz AI save transactions automatically without asking me?
              </summary>
              <p className="text-sm leading-relaxed text-on-surface-variant mt-2.5">
                No. Every sale, expense, or stock update prepared by the AI is shown as a draft card
                first. Nothing enters your business records until you tap Confirm Transaction.
              </p>
            </details>
            <details className="bg-surface border border-outline-variant rounded-xl p-5">
              <summary className="text-[15px] font-semibold text-on-surface cursor-pointer">
                Can I really type in Nigerian Pidgin?
              </summary>
              <p className="text-sm leading-relaxed text-on-surface-variant mt-2.5">
                Yes. You can switch between English and Pidgin at any time, or mix both in the same
                sentence.
              </p>
            </details>
            <details className="bg-surface border border-outline-variant rounded-xl p-5">
              <summary className="text-[15px] font-semibold text-on-surface cursor-pointer">
                Can I print or share receipts for bank transfer and cash sales?
              </summary>
              <p className="text-sm leading-relaxed text-on-surface-variant mt-2.5">
                Yes. Every confirmed sale generates a clean Naira receipt preview ready to print or
                copy for WhatsApp.
              </p>
            </details>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-secondary text-on-secondary py-10">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-base font-bold">NaijaBiz AI</p>
            <p className="text-xs opacity-80 mt-0.5">
              Your business. Your assistant. Your control.
            </p>
          </div>
          <p className="text-xs opacity-80">© 2026 NaijaBiz AI · Built for Nigerian SMEs</p>
        </div>
      </footer>
    </div>
  );
}
