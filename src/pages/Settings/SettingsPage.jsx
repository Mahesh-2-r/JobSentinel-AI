import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, KeyRound, LogOut, Palette, Shield, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsContents, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FormInput } from '../../components/shared/FormControls';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { useApp } from '../../context/AppContext';

export function SettingsPage() {
  const { user, settings, auth, updateUserProfile, updateSettings, signOutDemo } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const [institution, setInstitution] = useState(user.institution);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      toast.error('Name and email cannot be empty.');
      return;
    }
    updateUserProfile({
      fullName: fullName.trim(),
      email: email.trim(),
      role: role.trim(),
      institution: institution.trim(),
    });
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (!currentPw || newPw.length < 8) {
      toast.error('Enter your current password and a new password of at least 8 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    toast.success('Demo mode: password update simulated locally.');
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
      title="Settings"
      subtitle="Configure your profile, security controls, notifications, and theme mode"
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
              Security
            </TabsTrigger>
            <TabsTrigger value="notifications" className="text-xs px-3 py-2 text-[#8F9FA6] data-[state=active]:text-[#2EF2B8]">
              <Bell className="w-3.5 h-3.5" />
              Notifications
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
                  <h2 className="text-base font-semibold text-[#F2F6F5]">Profile Information</h2>
                  <p className="text-xs text-[#8F9FA6] mt-0.5">
                    Persisted locally in your browser for this demonstration workspace
                  </p>
                </div>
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
                      label="Role / Status"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    />
                    <FormInput
                      id="set-inst"
                      label="University / Organization"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                    />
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
                  <h2 className="text-base font-semibold text-[#F2F6F5]">
                    Change Password (Demo UI)
                  </h2>
                  <p className="text-xs text-[#8F9FA6] mt-0.5">
                    Simulated frontend password update — no auth server is connected
                  </p>
                </div>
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
                    Notification Preferences
                  </h2>
                  <p className="text-xs text-[#8F9FA6] mt-0.5">
                    Control workspace alert triggers and summary reminders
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
                    label: 'Report Export Prompts (Preview)',
                    desc: 'Enable quick report download reminders after high-risk scans.',
                  },
                  {
                    key: 'weeklyDigest',
                    label: 'Weekly Scam Awareness Digest',
                    desc: 'Include weekly fraud pattern highlights in your awareness feed.',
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
                    Current demo workspace metadata and session controls
                  </p>
                </div>

                <div className="divide-y divide-[#8F9FA6]/12 border-t border-b border-[#8F9FA6]/12 text-xs text-[#8F9FA6]">
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Workspace Plan</span>
                    <span className="text-[#F2F6F5] font-medium">{user.plan}</span>
                  </p>
                  <p className="py-2.5 flex justify-between">
                    <span className="font-mono uppercase text-[11px]">Session State</span>
                    <span className="text-[#F2F6F5] font-medium">
                      {auth.isAuthenticated ? 'Active (Local Demo)' : 'Signed Out'}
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
                  Sign Out of Workspace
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
        message="Sign out of the ScamShield AI demo workspace and return to the sign-in screen?"
        confirmLabel="Sign Out"
      />
    </DashboardLayout>
  );
}
