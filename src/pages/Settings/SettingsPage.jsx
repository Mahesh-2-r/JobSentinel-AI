import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, KeyRound, LogOut, Palette, Shield, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsContents, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FormInput } from '../../components/shared/FormControls';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { USER_ROLES } from '../../models/opportunity';
import { useApp } from '../../context/AppContext';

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
          <TabsList className="bg-[#0E1318] border border-[#8F9FA6]/18 p-1 h-auto flex-wrap w-full sm:w-fit rounded-md">
            <TabsTrigger value="profile" className="text-xs px-3 py-2 text-[#8F9FA6] data-[state=active]:text-[#2EF2B8]">
              <User className="w-3.5 h-3.5" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="security" className="text-xs px-3 py-2 text-[#8F9FA6] data-[state=active]:text-[#2EF2B8]">
              <KeyRound className="w-3.5 h-3.5" />
              Password
            </TabsTrigger>
            <TabsTrigger value="notifications" className="text-xs px-3 py-2 text-[#8F9FA6] data-[state=active]:text-[#2EF2B8]">
              <Bell className="w-3.5 h-3.5" />
              Preferences
            </TabsTrigger>
            <TabsTrigger value="appearance" className="text-xs px-3 py-2 text-[#8F9FA6] data-[state=active]:text-[#2EF2B8]">
              <Palette className="w-3.5 h-3.5" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="account" className="text-xs px-3 py-2 text-[#8F9FA6] data-[state=active]:text-[#2EF2B8]">
              <Shield className="w-3.5 h-3.5" />
              Account
            </TabsTrigger>
          </TabsList>

          <TabsContents>
            <TabsContent value="profile">
              <div className="border border-[#8F9FA6]/18 rounded-lg bg-[#0E1318] p-6 space-y-5">
                <div className="pb-4 border-b border-[#8F9FA6]/14">
                  <h2 className="text-base font-semibold text-[#F2F6F5]">Account Information</h2>
                  <p className="text-xs text-[#8F9FA6] mt-0.5">
                    Update your name, email, status, and organization tied to your account
                  </p>
                </div>

                {profileError && (
                  <Alert className="bg-[#FF4D6A]/12 border-[#FF4D6A]/40 text-[#FF4D6A]">
                    <AlertCircle className="w-4 h-4 text-[#FF4D6A]" />
                    <AlertDescription className="text-xs text-[#F2F6F5]">{profileError}</AlertDescription>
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
                      className="rounded-md bg-[#C8FF3D] hover:bg-[#2EF2B8] text-[#080B0E] font-semibold"
                    >
                      Save Profile
                    </Button>
                  </div>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="security">
              <div className="border border-[#8F9FA6]/18 rounded-lg bg-[#0E1318] p-6 space-y-5">
                <div className="pb-4 border-b border-[#8F9FA6]/14">
                  <h2 className="text-base font-semibold text-[#F2F6F5]">Change Password</h2>
                  <p className="text-xs text-[#8F9FA6] mt-0.5">
                    Verifies your current credential before updating your account password
                  </p>
                </div>

                {pwError && (
                  <Alert className="bg-[#FF4D6A]/12 border-[#FF4D6A]/40 text-[#FF4D6A]">
                    <AlertCircle className="w-4 h-4 text-[#FF4D6A]" />
                    <AlertDescription className="text-xs text-[#F2F6F5]">{pwError}</AlertDescription>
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
                      className="rounded-md bg-[#080B0E] hover:bg-[#141B22] text-[#F2F6F5] border-[#8F9FA6]/25"
                    >
                      Update Password
                    </Button>
                  </div>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="notifications">
              <div className="border border-[#8F9FA6]/18 rounded-lg bg-[#0E1318] divide-y divide-[#8F9FA6]/14">
                <div className="p-6">
                  <h2 className="text-base font-semibold text-[#F2F6F5]">
                    Account Preferences
                  </h2>
                  <p className="text-xs text-[#8F9FA6] mt-0.5">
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
                      <p className="text-sm font-medium text-[#F2F6F5]">{pref.label}</p>
                      <p className="text-xs text-[#8F9FA6] mt-0.5">{pref.desc}</p>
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
              <div className="border border-[#8F9FA6]/18 rounded-lg bg-[#0E1318] p-6 space-y-5">
                <div className="pb-4 border-b border-[#8F9FA6]/14">
                  <h2 className="text-base font-semibold text-[#F2F6F5]">
                    Theme &amp; Brand Accent
                  </h2>
                  <p className="text-xs text-[#8F9FA6] mt-0.5">
                    Select surface contrast and primary highlight accent across your workspace
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'hybrid',
                      name: 'Midnight + Daylight Methodology',
                      desc: 'Midnight charcoal shell with ice-mint landing contrast',
                      swatch: 'bg-[#F2F6F5] border border-[#2EF2B8]',
                    },
                    {
                      id: 'dark',
                      name: 'Pure Midnight Charcoal',
                      desc: 'Unified dark cybersecurity workspace across screens',
                      swatch: 'bg-[#080B0E] border border-[#2EF2B8]',
                    },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => updateSettings({ themeMode: mode.id })}
                      className={`p-4 rounded-md border text-left transition-colors ${
                        (settings.themeMode || 'hybrid') === mode.id
                          ? 'bg-[#141B22] border-[#2EF2B8]/60 text-[#F2F6F5]'
                          : 'bg-[#080B0E] border-[#8F9FA6]/18 text-[#8F9FA6] hover:text-[#F2F6F5]'
                      }`}
                    >
                      <span className={`block w-4 h-4 rounded-full ${mode.swatch} mb-2`} />
                      <span className="block text-sm font-medium">{mode.name}</span>
                      <span className="block text-xs text-[#8F9FA6] mt-0.5">{mode.desc}</span>
                    </button>
                  ))}
                </div>

                <div className="pt-4 border-t border-[#8F9FA6]/14">
                  <p className="text-xs font-medium text-[#8F9FA6] mb-2.5">Highlight Accent</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { id: 'arctic-mint', name: 'Fresh Mint (#2EF2B8)', swatch: 'bg-[#2EF2B8]' },
                      { id: 'electric-lime', name: 'Electric Lime (#C8FF3D)', swatch: 'bg-[#C8FF3D]' },
                    ].map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => updateSettings({ themeAccent: theme.id })}
                        className={`p-3.5 rounded-md border text-left transition-colors ${
                          settings.themeAccent === theme.id
                            ? 'bg-[#141B22] border-[#2EF2B8]/55 text-[#F2F6F5]'
                            : 'bg-[#080B0E] border-[#8F9FA6]/18 text-[#8F9FA6] hover:text-[#F2F6F5]'
                        }`}
                      >
                        <span className={`block w-4 h-4 rounded-full ${theme.swatch} mb-2`} />
                        <span className="text-xs font-medium">{theme.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="account">
              <div className="border border-[#8F9FA6]/18 rounded-lg bg-[#0E1318] p-6 space-y-5">
                <div className="pb-4 border-b border-[#8F9FA6]/14">
                  <h2 className="text-base font-semibold text-[#F2F6F5]">Account &amp; Session</h2>
                  <p className="text-xs text-[#8F9FA6] mt-0.5">
                    Current user identity, isolated workspace counts, and secure sign out
                  </p>
                </div>

                <div className="divide-y divide-[#8F9FA6]/12 border-t border-b border-[#8F9FA6]/12 text-xs text-[#8F9FA6]">
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Account Role</span>
                    <span className="font-mono uppercase text-[#C8FF3D] font-semibold">
                      {verifiedRole || user.roleType || 'student'}
                    </span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Account ID</span>
                    <span className="font-mono text-[#F2F6F5]">{user.id}</span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Workspace Plan</span>
                    <span className="text-[#F2F6F5] font-medium">{user.plan}</span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Session State</span>
                    <span className="text-[#2EF2B8] font-medium">
                      {auth.isAuthenticated ? 'Active Session' : 'Signed Out'}
                    </span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Stored Records</span>
                    <span className="font-mono text-[#F2F6F5]">
                      {verifiedRole === USER_ROLES.RECRUITER
                        ? `${recruiterListings.length} job listings`
                        : `${stats.total} scans · ${stats.saved} saved · ${stats.reports} reports`}
                    </span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Member Since</span>
                    <span className="text-[#F2F6F5] font-medium">{user.joinedAt}</span>
                  </p>
                </div>

                <Button
                  variant="destructive"
                  onClick={() => setLogoutConfirm(true)}
                  className="rounded-md bg-[#FF4D6A]/15 hover:bg-[#FF4D6A]/25 text-[#FF4D6A] border border-[#FF4D6A]/35"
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
