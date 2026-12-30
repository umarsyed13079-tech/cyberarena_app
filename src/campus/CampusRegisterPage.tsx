import { type FormEvent, useState } from 'react';
import { Building2, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import type { UserProfile } from '../types';
import { INSTITUTION_TYPES, isSafeHttpUrl } from './constants';
import { submitInstitutionApplication } from './campusService';
import type { CampusRouteView, InstitutionType } from './types';
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../utils/supabase';

interface CampusRegisterPageProps {
  user: UserProfile | null;
  onNavigate: (view: CampusRouteView) => void;
  onOpenLogin: () => void;
  onApplicationSubmitted: () => Promise<void>;
}

export function CampusRegisterPage({
  user,
  onNavigate,
  onOpenLogin,
  onApplicationSubmitted,
}: CampusRegisterPageProps) {
  const isRealAuth = Boolean(user && !user.isDemo);

  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('College');
  const [officialEmail, setOfficialEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [adminFullName, setAdminFullName] = useState(user?.name ?? '');
  const [adminEmail, setAdminEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    name: string;
    needsEmailConfirm: boolean;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured || !supabase) {
      setError(
        supabaseConfigError ??
          'Supabase is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY before submitting an institution application.',
      );
      return;
    }

    if (name.trim().length < 2) {
      setError('Please enter your official institution name.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(officialEmail.trim())) {
      setError('Please enter a valid official institution email.');
      return;
    }
    if (!country.trim() || !city.trim()) {
      setError('Country and city are required.');
      return;
    }
    if (website.trim() && !isSafeHttpUrl(website)) {
      setError('Website URL must start with https:// or http://.');
      return;
    }
    if (logoUrl.trim() && !isSafeHttpUrl(logoUrl)) {
      setError('Logo URL must start with https:// or http://.');
      return;
    }
    if (!adminFullName.trim()) {
      setError('Administrator full name is required.');
      return;
    }

    setSubmitting(true);
    try {
      // If not signed in with real Supabase Auth, create the administrator auth account first
      if (!isRealAuth) {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adminEmail.trim())) {
          setError('Please enter a valid administrator email.');
          setSubmitting(false);
          return;
        }
        if (password.length < 8) {
          setError('Administrator password must be at least 8 characters long.');
          setSubmitting(false);
          return;
        }

        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: adminEmail.trim().toLowerCase(),
          password,
          options: {
            data: {
              display_name: adminFullName.trim(),
              username: adminEmail.split('@')[0].replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 18),
              focus_track: 'web-security',
            },
          },
        });

        if (signUpErr) {
          setError(signUpErr.message);
          setSubmitting(false);
          return;
        }

        // If email confirmation is required, Supabase won't give a session token yet
        if (!signUpData.session) {
          setSubmittedInfo({
            name: name.trim(),
            needsEmailConfirm: true,
          });
          setSubmitting(false);
          return;
        }
      }

      const result = await submitInstitutionApplication({
        name,
        institutionType,
        officialEmail,
        contactNumber,
        country,
        city,
        address,
        website,
        logoUrl,
        description,
        adminFullName,
      });

      if (!result.ok) {
        setError(result.error ?? 'Could not submit institution application.');
        setSubmitting(false);
        return;
      }

      await onApplicationSubmitted();
      setSubmittedInfo({ name: name.trim(), needsEmailConfirm: false });
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedInfo) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-emerald-400/40 bg-[#0b1424] p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/12 text-emerald-300">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1
          className="mt-5 text-2xl sm:text-3xl font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {submittedInfo.needsEmailConfirm
            ? 'Confirm Your Administrator Email'
            : 'Application Submitted — Pending Verification'}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {submittedInfo.needsEmailConfirm
            ? `Your administrator account has been created. Please confirm your email address, sign in, and return to /campus/register to finish submitting "${submittedInfo.name}" for review.`
            : `"${submittedInfo.name}" is now queued for verification by a CyberArena super administrator. Management tools remain locked until approval is granted.`}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate(submittedInfo.needsEmailConfirm ? 'campus-landing' : 'campus-dashboard')}
            className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-[#040812] cursor-pointer"
          >
            {submittedInfo.needsEmailConfirm ? 'Back to Campus Home' : 'View Application Status'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="rounded-3xl border border-[#1c2e4d] bg-[#0b1424] p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
          <Building2 className="h-4 w-4" aria-hidden="true" />
          <span>Institution Onboarding</span>
        </div>
        <h1
          className="mt-2 text-2xl sm:text-3xl font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Register Your College or Training Institution
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Every application is assigned <strong className="text-amber-300">Pending Verification</strong>.
          Administrator management permissions are never automatically granted—a CyberArena super
          admin reviews and approves each institution manually.
        </p>

        {!isRealAuth && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/[0.06] px-4 py-3 text-xs text-slate-200">
            <span className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-cyan-300 shrink-0" aria-hidden="true" />
              Already have a CyberArena account? Sign in to link this application to it.
            </span>
            <button
              type="button"
              onClick={onOpenLogin}
              className="rounded-lg border border-cyan-400/50 bg-[#080e1b] px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:text-white cursor-pointer"
            >
              Sign In
            </button>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-6">
          {/* Institution Details */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-white border-b border-[#1c2e4d] pb-2 w-full">
              Institution Details
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inst-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Institution Name *
                </label>
                <input
                  id="inst-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. National Institute of Technology"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inst-type" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Institution Type *
                </label>
                <select
                  id="inst-type"
                  value={institutionType}
                  onChange={(e) => setInstitutionType(e.target.value as InstitutionType)}
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  {INSTITUTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="inst-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Official Email *
                </label>
                <input
                  id="inst-email"
                  type="email"
                  required
                  value={officialEmail}
                  onChange={(e) => setOfficialEmail(e.target.value)}
                  placeholder="cyberdept@university.edu"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inst-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Contact Number
                </label>
                <input
                  id="inst-phone"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="+1 (555) 123-4567"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inst-country" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Country *
                </label>
                <input
                  id="inst-country"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="United States"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inst-city" className="block text-xs font-medium text-slate-300 mb-1.5">
                  City *
                </label>
                <input
                  id="inst-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Austin"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="inst-address" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Address
                </label>
                <input
                  id="inst-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, Campus Building, Postal Code"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inst-website" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Website URL
                </label>
                <input
                  id="inst-website"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://www.university.edu"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inst-logo" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Institution Logo URL (https://)
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    id="inst-logo"
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://university.edu/logo.png"
                    className="flex-1 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                  {isSafeHttpUrl(logoUrl) && (
                    <img
                      src={logoUrl.trim()}
                      alt="Logo preview"
                      className="h-10 w-10 rounded-lg border border-[#1c2e4d] object-cover bg-[#080e1b] shrink-0"
                    />
                  )}
                </div>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="inst-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Institution Description
                </label>
                <textarea
                  id="inst-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe your cybersecurity program, cohorts, and goals."
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </fieldset>

          {/* Administrator Account */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-white border-b border-[#1c2e4d] pb-2 w-full">
              Primary Administrator Account
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Administrator Full Name *
                </label>
                <input
                  id="admin-name"
                  required
                  value={adminFullName}
                  onChange={(e) => setAdminFullName(e.target.value)}
                  placeholder="Dr. Sarah Chen"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Administrator Email *
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  disabled={isRealAuth}
                  value={isRealAuth ? (user?.email ?? '') : adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@university.edu"
                  className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white disabled:opacity-70 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              {!isRealAuth && (
                <div className="md:col-span-2">
                  <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Create Administrator Password (Supabase Auth) *
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Passwords are handled directly by Supabase Auth and never stored in database
                    tables.
                  </p>
                </div>
              )}
            </div>
          </fieldset>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              Starts as Pending Verification until reviewed
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="cyber-glow-btn-primary rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-6 py-3 text-sm font-semibold text-[#040812] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting Application…' : 'Submit for Verification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
