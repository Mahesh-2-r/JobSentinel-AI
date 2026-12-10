import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, KeyRound, LogOut, Monitor, Moon, Palette, Shield, Sun, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsContents, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { FormInput } from '@/components/common/FormControls';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { USER_ROLES } from '@/domain/opportunity';
import { useApp } from '@/app/providers/AppProvider';

export function SettingsPage() {
  const {
    user,
    verifiedRole,
    settings,
    auth,
    stats,
    recruiterListings,
    updateUserProfile,
    changePassword,
    updateSettings,
    signOutDemo,
    themePreference,
    resolvedTheme,
    setThemePreference,
  } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const [institution, setInstitution] = useState(user.institution);
  const [companyName, setCompanyName] = useState(user.companyName || '');
  const [companyWebsite, setCompanyWebsite] = useState(user.companyWebsite || '');
  const [profileError, setProfileError] = useState('');

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  useEffect(() => {
    setFullName(user.fullName || '');
    setEmail(user.email || '');
    setRole(user.role || '');
    setInstitution(user.institution || '');
    setCompanyName(user.companyName || '');
    setCompanyWebsite(user.companyWebsite || '');
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    if (!fullName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const msg = 'Enter a valid full name and email address.';
      setProfileError(msg);
      toast.error(msg);
      return;
    }
    try {
      await updateUserProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        role: role.trim(),
        institution: institution.trim(),
        ...(verifiedRole === USER_ROLES.RECRUITER
          ? { companyName: companyName.trim(), companyWebsite: companyWebsite.trim() }
          : {}),
      });
    } catch (err) {
      setProfileError(err.message || 'Unable to update profile.');
      toast.error(err.message || 'Unable to update profile.');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!currentPw || newPw.length < 8) {
      const msg = 'Enter your current password and a new password of at least 8 characters.';
      setPwError(msg);
      toast.error(msg);
      return;
    }
    if (newPw !== confirmPw) {
      const msg = 'New password and confirmation do not match.';
      setPwError(msg);
      toast.error(msg);
      return;
    }
    try {
      await changePassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch (err) {
      setPwError(err.message || 'Password update failed.');
      toast.error(err.message || 'Password update failed.');
    }
  };

  const handleToggle = (key) => {
    updateSettings({ [key]: !settings[key] });
  };

  const handleLogout = () => {
    signOutDemo();
    navigate('/login');
  };

  return (
    <DashboardLayout
      title="Profile & Account Settings"
      subtitle="Manage your account identity, password, notification preferences, and session"
    >
      <div className="max-w-4xl">
        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="bg-card border border-border p-1 h-auto flex-wrap w-full sm:w-fit rounded-md">
            <TabsTrigger value="profile" className="text-xs px-3 py-2 text-muted-foreground data-[state=active]:text-[var(--brand-primary)]">
              <User className="w-3.5 h-3.5" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="security" className="text-xs px-3 py-2 text-muted-foreground data-[state=active]:text-[var(--brand-primary)]">
              <KeyRound className="w-3.5 h-3.5" />
              Password
            </TabsTrigger>
            <TabsTrigger value="notifications" className="text-xs px-3 py-2 text-muted-foreground data-[state=active]:text-[var(--brand-primary)]">
              <Bell className="w-3.5 h-3.5" />
              Preferences
            </TabsTrigger>
            <TabsTrigger value="appearance" className="text-xs px-3 py-2 text-muted-foreground data-[state=active]:text-[var(--brand-primary)]">
              <Palette className="w-3.5 h-3.5" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="account" className="text-xs px-3 py-2 text-muted-foreground data-[state=active]:text-[var(--brand-primary)]">
              <Shield className="w-3.5 h-3.5" />
              Account
            </TabsTrigger>
          </TabsList>

          <TabsContents>
            <TabsContent value="profile">
              <div className="border border-border rounded-lg bg-card p-6 space-y-5">
                <div className="pb-4 border-b border-border">
                  <h2 className="text-base font-semibold text-foreground">Account Information</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Update your name, email, status, and organization tied to your account
                  </p>
                </div>

                {profileError && (
                  <Alert className="bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]">
                    <AlertCircle className="w-4 h-4 text-[var(--risk-high)]" />
                    <AlertDescription className="text-xs text-foreground">{profileError}</AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                      id="set-name"
                      label="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                    <FormInput
                      id="set-email"
                      label="Email Address"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <FormInput
                      id="set-role"
                      label="Job Title / Status"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    />
                    <FormInput
                      id="set-inst"
                      label="University / Organization"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                    />
                    {verifiedRole === USER_ROLES.RECRUITER && (
                      <>
                        <FormInput
                          id="set-company"
                          label="Company Name"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                        />
                        <FormInput
                          id="set-website"
                          label="Company Website"
                          optional
                          placeholder="https://company.com"
                          value={companyWebsite}
                          onChange={(e) => setCompanyWebsite(e.target.value)}
                        />
                      </>
                    )}
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
                    >
                      Save Profile
                    </Button>
                  </div>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="security">
              <div className="border border-border rounded-lg bg-card p-6 space-y-5">
                <div className="pb-4 border-b border-border">
                  <h2 className="text-base font-semibold text-foreground">Change Password</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Verifies your current credential before updating your account password
                  </p>
                </div>

                {pwError && (
                  <Alert className="bg-[var(--risk-high-bg)] border-[var(--risk-high-border)] text-[var(--risk-high)]">
                    <AlertCircle className="w-4 h-4 text-[var(--risk-high)]" />
                    <AlertDescription className="text-xs text-foreground">{pwError}</AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormInput
                      id="pw-current"
                      label="Current Password"
                      type="password"
                      placeholder="••••••••"
                      value={currentPw}
                      onChange={(e) => setCurrentPw(e.target.value)}
                    />
                    <FormInput
                      id="pw-new"
                      label="New Password"
                      type="password"
                      placeholder="Min 8 characters"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                    />
                    <FormInput
                      id="pw-confirm"
                      label="Confirm Password"
                      type="password"
                      placeholder="Re-enter password"
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      variant="outline"
                      className="rounded-md bg-background hover:bg-secondary text-foreground border-[var(--border-strong)]"
                    >
                      Update Password
                    </Button>
                  </div>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="notifications">
              <div className="border border-border rounded-lg bg-card divide-y divide-border">
                <div className="p-6">
                  <h2 className="text-base font-semibold text-foreground">
                    Account Preferences
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Control alert triggers and report reminders for your workspace
                  </p>
                </div>

                {[
                  {
                    key: 'highRiskWarnings',
                    label: 'High-Risk Threshold Warnings',
                    desc: 'Surface alerts in the header when any opportunity scores 61 or above.',
                  },
                  {
                    key: 'emailAlerts',
                    label: 'Report Export Prompts',
                    desc: 'Enable quick report download reminders after high-risk scans.',
                  },
                  {
                    key: 'weeklyDigest',
                    label: 'Weekly Scam Awareness Digest',
                    desc: 'Include weekly fraud pattern highlights in your safety feed.',
                  },
                ].map((pref) => (
                  <div
                    key={pref.key}
                    className="flex items-center justify-between gap-4 px-6 py-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{pref.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{pref.desc}</p>
                    </div>
                    <Switch
                      checked={Boolean(settings[pref.key])}
                      onCheckedChange={() => handleToggle(pref.key)}
                    />
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="appearance">
              <div className="border border-border rounded-lg bg-card p-6 space-y-6">
                <div className="pb-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      Appearance &amp; Brand System
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Switch seamlessly between Warm Ivory Light Mode and Deep Charcoal Dark Mode
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-secondary border border-border text-muted-foreground">
                    Active: <strong className="text-foreground capitalize">{resolvedTheme}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'light',
                      name: 'Light Mode',
                      desc: 'Champagne Ivory & Lavender-Greige with Rich Plum & Jade',
                      icon: Sun,
                      preview: 'bg-[#EEE5D8] border-[#5E1D3F]',
                    },
                    {
                      id: 'dark',
                      name: 'Dark Mode',
                      desc: 'Deep Charcoal surfaces with Aubergine & Champagne',
                      icon: Moon,
                      preview: 'bg-[#121114] border-[#DFC086]',
                    },
                    {
                      id: 'system',
                      name: 'System Default',
                      desc: 'Automatically match your operating system theme',
                      icon: Monitor,
                      preview: 'bg-gradient-to-br from-[#EEE5D8] to-[#121114] border-[var(--brand-primary)]',
                    },
                  ].map((mode) => {
                    const ModeIcon = mode.icon;
                    const active = themePreference === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          setThemePreference(mode.id);
                          updateSettings({ themePreference: mode.id });
                        }}
                        className={`p-4 rounded-md border text-left transition-colors ${
                          active
                            ? 'bg-secondary border-[var(--brand-primary)] text-foreground'
                            : 'bg-background border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className={`w-5 h-5 rounded-full border-2 ${mode.preview}`} />
                          <ModeIcon className={`w-4 h-4 ${active ? 'text-[var(--brand-primary)]' : 'text-muted-foreground'}`} />
                        </div>
                        <span className="block text-sm font-medium text-foreground">{mode.name}</span>
                        <span className="block text-xs text-muted-foreground mt-0.5">{mode.desc}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-border">
                  <p className="text-xs font-medium text-muted-foreground mb-3">
                    ScamShield Brand &amp; Risk Color Reference
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-[11px]">
                    {[
                      { label: 'Brand Plum', dot: 'bg-[var(--brand-primary)]' },
                      { label: 'Champagne', dot: 'bg-[var(--brand-secondary)]' },
                      { label: 'Low Risk · Jade', dot: 'bg-[var(--risk-low)]' },
                      { label: 'Medium · Amber', dot: 'bg-[var(--risk-medium)]' },
                      { label: 'High Risk · Coral', dot: 'bg-[var(--risk-high)]' },
                    ].map((swatch) => (
                      <div
                        key={swatch.label}
                        className="flex items-center gap-2 px-3 py-2 rounded-md bg-background border border-border text-foreground"
                      >
                        <span className={`w-3 h-3 rounded-full shrink-0 ${swatch.dot}`} />
                        <span className="truncate font-mono">{swatch.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="account">
              <div className="border border-border rounded-lg bg-card p-6 space-y-5">
                <div className="pb-4 border-b border-border">
                  <h2 className="text-base font-semibold text-foreground">Account &amp; Session</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Current user identity, isolated workspace counts, and secure sign out
                  </p>
                </div>

                <div className="divide-y divide-border border-t border-b border-border text-xs text-muted-foreground">
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Account Role</span>
                    <span className="font-mono uppercase text-[var(--brand-secondary)] font-semibold">
                      {verifiedRole || user.roleType || 'student'}
                    </span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Account ID</span>
                    <span className="font-mono text-foreground">{user.id}</span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Workspace Plan</span>
                    <span className="text-foreground font-medium">{user.plan}</span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Session State</span>
                    <span className="text-[var(--brand-primary)] font-medium">
                      {auth.isAuthenticated ? 'Active Session' : 'Signed Out'}
                    </span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Stored Records</span>
                    <span className="font-mono text-foreground">
                      {verifiedRole === USER_ROLES.RECRUITER
                        ? `${recruiterListings.length} job listings`
                        : `${stats.total} scans · ${stats.saved} saved · ${stats.reports} reports`}
                    </span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Member Since</span>
                    <span className="text-foreground font-medium">{user.joinedAt}</span>
                  </p>
                </div>

                <Button
                  variant="destructive"
                  onClick={() => setLogoutConfirm(true)}
                  className="rounded-md bg-[var(--risk-high)]/15 hover:bg-[var(--risk-high)]/25 text-[var(--risk-high)] border border-[var(--risk-high-border)]"
                >
                  <LogOut className="w-4 h-4" />
                  Log Out Securely
                </Button>
              </div>
            </TabsContent>
          </TabsContents>
        </Tabs>
      </div>

      <ConfirmDialog
        isOpen={logoutConfirm}
        onClose={() => setLogoutConfirm(false)}
        onConfirm={handleLogout}
        title="Sign Out"
        message="Sign out of your ScamShield AI workspace and return to the sign-in screen?"
        confirmLabel="Log Out"
      />
    </DashboardLayout>
  );
}
