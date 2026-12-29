import React, { useEffect, useState } from 'react';
import { Check, LogOut, RotateCcw } from 'lucide-react';
import { Modal } from '../components/Modal';
import { INPUT_CLASS, PageHeader, StatusLabel } from '../components/ui';
import { PLAN_DETAILS } from '../data/seed';
import { useStore } from '../context/StoreContext';
import type { LanguageMode, PlanId } from '../types';

export function SettingsPage() {
  const { data, updateProfile, showToast, signOut, resetDemoData } = useStore();

  const [businessName, setBusinessName] = useState(data.profile.businessName);
  const [ownerName, setOwnerName] = useState(data.profile.ownerName);
  const [phone, setPhone] = useState(data.profile.phone);
  const [address, setAddress] = useState(data.profile.address);

  useEffect(() => {
    setBusinessName(data.profile.businessName);
    setOwnerName(data.profile.ownerName);
    setPhone(data.profile.phone);
    setAddress(data.profile.address);
  }, [data.profile.businessName, data.profile.ownerName, data.profile.phone, data.profile.address]);

  const [planOpen, setPlanOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const activePlan = PLAN_DETAILS[data.profile.plan];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      businessName: businessName.trim() || data.profile.businessName,
      ownerName: ownerName.trim() || data.profile.ownerName,
      phone: phone.trim() || data.profile.phone,
      address: address.trim() || data.profile.address,
    });
    showToast('Business profile saved');
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'warning');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'warning');
      return;
    }
    setPasswordOpen(false);
    setNewPassword('');
    setConfirmPassword('');
    showToast('Password updated');
  };

  return (
    <main className="p-4 lg:p-6 max-w-4xl w-full mx-auto flex flex-col gap-6">
      <PageHeader
        title="Settings"
        subtitle="Manage your store profile, AI language, Naira preferences, security, and subscription."
      />

      {/* Business & Personal Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col gap-4"
      >
        <h3 className="text-[15px] font-semibold text-on-surface">
          Business &amp; Personal Profile
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Business Name</span>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className={`${INPUT_CLASS} py-2.5`}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Owner Full Name</span>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className={`${INPUT_CLASS} py-2.5`}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Phone Number</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={`${INPUT_CLASS} py-2.5`}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Shop Address</span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={`${INPUT_CLASS} py-2.5`}
            />
          </label>
        </div>
        <button
          type="submit"
          className="bg-primary text-on-primary hover:bg-secondary px-5 py-2.5 rounded-lg text-sm font-semibold self-start transition-colors"
        >
          Save Profile
        </button>
      </form>

      {/* Language, Currency & Notifications */}
      <section className="bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col gap-4">
        <h3 className="text-[15px] font-semibold text-on-surface">
          Language, Currency &amp; Notifications
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">AI Assistant Language</span>
            <select
              value={data.profile.language}
              onChange={(e) => {
                const lang = e.target.value as LanguageMode;
                updateProfile({ language: lang });
                showToast(`AI language updated to ${lang}`);
              }}
              className={`${INPUT_CLASS} py-2.5`}
            >
              <option value="EN + Pidgin">English &amp; Nigerian Pidgin</option>
              <option value="English">English Only</option>
              <option value="Pidgin">Nigerian Pidgin Only</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Default Currency</span>
            <select
              disabled
              value="NGN"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface"
            >
              <option value="NGN">Nigerian Naira (₦)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Low-Stock Threshold</span>
            <input
              type="number"
              min={1}
              max={100}
              value={data.profile.lowStockThreshold}
              onChange={(e) =>
                updateProfile({ lowStockThreshold: Math.max(1, Number(e.target.value) || 10) })
              }
              className={`${INPUT_CLASS} py-2.5 tabular-nums`}
            />
          </label>
        </div>

        <label className="flex items-center justify-between gap-4 border-t border-outline-variant pt-4 cursor-pointer">
          <div>
            <span className="text-sm font-medium text-on-surface block">Low-stock alerts</span>
            <span className="text-xs text-on-surface-variant">
              Receive instant alerts when items fall below {data.profile.lowStockThreshold} units
            </span>
          </div>
          <input
            type="checkbox"
            checked={data.profile.lowStockAlerts}
            onChange={(e) => updateProfile({ lowStockAlerts: e.target.checked })}
            className="rounded text-primary focus:ring-primary h-5 w-5 accent-primary"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <span className="text-sm font-medium text-on-surface block">
              Daily end-of-day sales summary
            </span>
            <span className="text-xs text-on-surface-variant">
              Send closing Naira summary at 8:00 PM WAT
            </span>
          </div>
          <input
            type="checkbox"
            checked={data.profile.dailySummaryAlerts}
            onChange={(e) => updateProfile({ dailySummaryAlerts: e.target.checked })}
            className="rounded text-primary focus:ring-primary h-5 w-5 accent-primary"
          />
        </label>
      </section>

      {/* Subscription & Security */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-on-surface">Subscription</h3>
              <StatusLabel tone="success" label="Active" />
            </div>
            <p className="text-xl font-bold text-on-surface mt-2 tabular-nums">
              {activePlan.name} · {activePlan.label}
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              Next billing date: 15 Jan 2027
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPlanOpen(true)}
            className="bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2 rounded-lg text-sm font-semibold self-start transition-colors"
          >
            Manage Plan
          </button>
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-on-surface">Security</h3>
            <p className="text-xs text-on-surface-variant mt-2 leading-relaxed">
              Two-factor SMS verification is{' '}
              {data.profile.twoFactorEnabled ? 'active' : 'paused'} on {data.profile.phone}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPasswordOpen(true)}
            className="bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2 rounded-lg text-sm font-semibold self-start transition-colors"
          >
            Change Password
          </button>
        </div>
      </section>

      {/* Utility Actions */}
      <section className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant">
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restore default Bashir Provision Store records
        </button>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-2 text-xs font-semibold text-on-error-container hover:underline"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </section>

      {/* Plan Switcher Modal */}
      <Modal
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title="Manage Subscription Plan"
        subtitle="Switch plans anytime. All records stay intact."
        maxWidthClass="max-w-xl"
      >
        <div className="flex flex-col gap-3">
          {(['starter', 'growth', 'pro'] as PlanId[]).map((pid) => {
            const p = PLAN_DETAILS[pid];
            const selected = data.profile.plan === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  updateProfile({ plan: pid });
                  setPlanOpen(false);
                  showToast(`Switched to ${p.name}`);
                }}
                className={`text-left rounded-xl p-4 flex items-center justify-between gap-4 transition-colors ${
                  selected
                    ? 'border-2 border-primary bg-primary-container'
                    : 'border border-outline-variant bg-surface hover:bg-surface-container-low'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-on-surface">{p.name}</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">{p.audience}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-on-surface tabular-nums">{p.label}</span>
                  {selected && <Check className="w-4 h-4 text-primary" />}
                </div>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Change Password"
        subtitle="Use at least 8 characters."
      >
        <form onSubmit={handlePasswordChange} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">New password</span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Confirm new password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPasswordOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-secondary text-sm font-semibold"
            >
              Update Password
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
