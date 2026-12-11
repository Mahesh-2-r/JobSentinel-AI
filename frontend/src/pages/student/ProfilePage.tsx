import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Save, ShieldCheck, User } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TextField } from '@/components/forms/FormFields';
import { useAuth } from '@/context/AuthContext';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { USE_MOCK } from '@/services/api';
import {
  changeMyPasswordViaApi,
  fetchMyProfileViaApi,
  mapBackendUser,
  updateMyProfileViaApi,
} from '@/services/platform.service';

export function ProfilePage() {
  const { session, refreshSessionProfile } = useAuth();
  const { stats, savedIds, reports } = useAnalysisContext();
  const userId = session.userId || 'usr-job-seeker-01';

  const [fullName, setFullName] = useState(session.fullName || 'Aarav Mehta');
  const [institution, setInstitution] = useState('Job Seeker Demo Workspace');
  const [headline, setHeadline] = useState('Undergraduate Job Seeker');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [joinedAt, setJoinedAt] = useState('Oct 14, 2026');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (USE_MOCK) return;
    let active = true;
    fetchMyProfileViaApi(userId)
      .then((dto) => {
        if (!active) return;
        setFullName(dto.full_name);
        setInstitution(dto.institution || '');
        setHeadline(dto.headline || '');
        setPhone(dto.phone || '');
        setBio(dto.bio || '');
        const d = new Date(dto.joined_at);
        if (!Number.isNaN(d.getTime())) {
          setJoinedAt(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
        }
      })
      .catch(() => {
        // Keep session defaults if backend unreachable
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      if (!USE_MOCK) {
        const dto = await updateMyProfileViaApi({
          user_id: userId,
          full_name: fullName.trim(),
          institution: institution.trim() || undefined,
          headline: headline.trim() || undefined,
          phone: phone.trim() || undefined,
          bio: bio.trim() || undefined,
        });
        refreshSessionProfile(mapBackendUser(dto));
      } else {
        refreshSessionProfile({
          id: userId,
          fullName: fullName.trim(),
          email: session.email || 'jobseeker@jobsentinel.demo',
          role: session.role || 'job_seeker',
          status: 'active',
          institution: institution.trim() || undefined,
          joinedAt: new Date().toISOString(),
          scansCount: stats.total,
        });
      }
      toast.success('Profile details updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      toast.error('Enter your current password and a new password (min 6 characters).');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      if (!USE_MOCK) {
        await changeMyPasswordViaApi({
          user_id: userId,
          current_password: currentPassword,
          new_password: newPassword,
        });
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Account password updated cleanly.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <DashboardLayout
      title="My Profile"
      subtitle="Manage your personal details, academic institution, and account security"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Profile Form + Password Form */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="p-6 space-y-5">
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Personal Information
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Changes sync directly with your JobSentinel AI session and backend account.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  id="profile-fullname"
                  label="Full Name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                />
                <TextField
                  id="profile-email"
                  label="Email Address"
                  value={session.email || 'jobseeker@jobsentinel.demo'}
                  disabled
                  hint="Primary login email is fixed."
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  id="profile-institution"
                  label="University / Institution"
                  optional
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g. National Institute of Technology"
                />
                <TextField
                  id="profile-headline"
                  label="Target Role / Headline"
                  optional
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Final-Year CS Student"
                />
              </div>

              <TextField
                id="profile-phone"
                label="Phone Number"
                optional
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXX00"
              />

              <div className="space-y-1.5">
                <label htmlFor="profile-bio" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Career Focus Notes <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share internship domains or roles you are actively verifying..."
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
                />
              </div>

              <Button type="submit" variant="primary" disabled={savingProfile}>
                <Save className="w-4 h-4" />
                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </form>
          </Card>

          {/* Security: Password Change */}
          <Card className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--navy)]/10 text-[var(--text-primary)] dark:bg-white/10">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    Password &amp; Security
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Update your password securely via salted PBKDF2 verification.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowPasswords((p) => !p)}
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showPasswords ? 'Hide' : 'Show'}
              </Button>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <TextField
                id="pw-current"
                label="Current Password"
                type={showPasswords ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  id="pw-new"
                  label="New Password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                />
                <TextField
                  id="pw-confirm"
                  label="Confirm New Password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>

              <Button type="submit" variant="secondary" disabled={changingPassword}>
                <CheckCircle2 className="w-4 h-4" />
                {changingPassword ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </Card>
        </div>

        {/* Right: Account Summary */}
        <aside className="lg:col-span-4 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="primary">Active Account</Badge>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">{userId}</span>
            </div>

            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">{fullName}</h3>
              <p className="text-xs text-[var(--text-muted)]">{session.email}</p>
            </div>

            <dl className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-muted)]">Member Since</dt>
                <dd className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {joinedAt}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-muted)]">Jobs Scanned</dt>
                <dd className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {stats.total}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-muted)]">Saved Opportunities</dt>
                <dd className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {savedIds.length}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-muted)]">Scam Reports Filed</dt>
                <dd className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {reports.length}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-6 bg-[var(--navy)] text-white border-white/15 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#66D1B6]">
              <ShieldCheck className="w-4 h-4" />
              <span>Privacy Reminder</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Never include bank details, passwords, or government ID numbers inside job scans or profile notes.
            </p>
          </Card>
        </aside>
      </div>
    </DashboardLayout>
  );
}
