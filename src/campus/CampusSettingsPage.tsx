import { type FormEvent, useState } from 'react';
import { Building2, KeyRound, Layers } from 'lucide-react';
import { STATUS_BADGE_STYLES, isSafeHttpUrl } from './constants';
import { updateInstitutionProfile } from './campusService';
import type { CampusMembership } from './types';

interface CampusSettingsPageProps {
  membership: CampusMembership | null;
  onProfileSaved: () => Promise<void>;
  onRedeemInvite: (code: string) => Promise<{ ok: boolean; message: string }>;
}

export function CampusSettingsPage({
  membership,
  onProfileSaved,
  onRedeemInvite,
}: CampusSettingsPageProps) {
  const isAdmin =
    membership?.role === 'college_admin' &&
    membership.institution.verificationStatus === 'approved';

  const [name, setName] = useState(membership?.institution.name ?? '');
  const [officialEmail, setOfficialEmail] = useState(membership?.institution.officialEmail ?? '');
  const [contactNumber, setContactNumber] = useState(membership?.institution.contactNumber ?? '');
  const [country, setCountry] = useState(membership?.institution.country ?? '');
  const [city, setCity] = useState(membership?.institution.city ?? '');
  const [address, setAddress] = useState(membership?.institution.address ?? '');
  const [website, setWebsite] = useState(membership?.institution.website ?? '');
  const [logoUrl, setLogoUrl] = useState(membership?.institution.logoUrl ?? '');
  const [description, setDescription] = useState(membership?.institution.description ?? '');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const [inviteCode, setInviteCode] = useState('');
  const [inviteMsg, setInviteMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!membership || !isAdmin) return;
    setMsg(null);
    if (website.trim() && !isSafeHttpUrl(website)) {
      setMsg({ ok: false, text: 'Website URL must start with https:// or http://.' });
      return;
    }
    if (logoUrl.trim() && !isSafeHttpUrl(logoUrl)) {
      setMsg({ ok: false, text: 'Logo URL must start with https:// or http://.' });
      return;
    }
    setSaving(true);
    const res = await updateInstitutionProfile(membership.institutionId, {
      name,
      officialEmail,
      contactNumber,
      country,
      city,
      address,
      website,
      logoUrl,
      description,
    });
    setSaving(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error ?? 'Could not save settings.' });
      return;
    }
    await onProfileSaved();
    setMsg({ ok: true, text: 'Institution profile updated.' });
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          Campus Settings
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-400">
          Manage your institutional profile, review plan limits, or join another campus via invite code.
        </p>
      </div>

      {/* Plan Limits Card */}
      {membership && (
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              <Layers className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <span>Plan Capacity: {membership.plan.name}</span>
            </h2>
            <span className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${STATUS_BADGE_STYLES[membership.institution.verificationStatus].className}`}>
              {STATUS_BADGE_STYLES[membership.institution.verificationStatus].label}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
            <div className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3">
              <span className="text-slate-400">Student limit</span>
              <p className="mt-0.5 text-lg font-bold text-white">{membership.plan.maxStudents.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3">
              <span className="text-slate-400">Teacher limit</span>
              <p className="mt-0.5 text-lg font-bold text-white">{membership.plan.maxTeachers.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3">
              <span className="text-slate-400">Class limit</span>
              <p className="mt-0.5 text-lg font-bold text-white">{membership.plan.maxClasses.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] p-3">
              <span className="text-slate-400">Analytics tier</span>
              <p className="mt-0.5 text-lg font-bold text-cyan-300 capitalize">{membership.plan.analyticsTier}</p>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Institutional billing is not active yet. Plan upgrades are managed manually by CyberArena administrators.
          </p>
        </section>
      )}

      {/* Institution Profile Edit (Approved College Admin only) */}
      {isAdmin && (
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white mb-4" style={{ fontFamily: 'var(--font-display)' }}>
            <Building2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <span>Institution Profile</span>
          </h2>
          <form onSubmit={(e) => void handleSave(e)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Institution name" className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <input value={officialEmail} onChange={(e) => setOfficialEmail(e.target.value)} placeholder="Official email" className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <input value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} placeholder="Contact number" className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="Website URL" className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full address" className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="Logo URL (https://)" className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white" />
            <div className="md:col-span-2 flex items-center justify-between gap-3">
              {msg && <p role="status" className={`text-xs ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{msg.text}</p>}
              <button
                type="submit"
                disabled={saving}
                className="ml-auto rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2 text-xs font-semibold text-[#040812] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Join another institution */}
      <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          <KeyRound className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          <span>Redeem Invitation Code</span>
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <input
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            placeholder="STU-ABCD-1234"
            className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-cyan-100 uppercase"
            style={{ fontFamily: 'var(--font-mono)' }}
          />
          <button
            type="button"
            onClick={async () => {
              const res = await onRedeemInvite(inviteCode);
              setInviteMsg({ ok: res.ok, text: res.message });
              if (res.ok) setInviteCode('');
            }}
            className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-[#040812] cursor-pointer"
          >
            Join
          </button>
        </div>
        {inviteMsg && (
          <p role="status" className={`text-xs ${inviteMsg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
            {inviteMsg.text}
          </p>
        )}
      </section>
    </div>
  );
}
