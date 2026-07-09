// =============================================================================
// PROFILE & SETTINGS PAGES
// =============================================================================
import React, { useState } from 'react';
import { User, Mail, Lock, Save, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../lib/api';
import { Input, Textarea } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Card';
import toast from 'react-hot-toast';

export const ProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuthStore();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    bio: user?.bio || '',
  });
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!user) return null;

  const handleProfileSave = async () => {
    const errs: Record<string, string> = {};
    if (!profileForm.name.trim()) errs.name = 'Name required';
    if (!profileForm.email.includes('@')) errs.email = 'Valid email required';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      await updateProfile(profileForm);
      toast.success('Profile updated successfully!');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSave = async () => {
    const errs: Record<string, string> = {};
    if (!pwForm.current) errs.current = 'Current password required';
    if (pwForm.newPw.length < 6) errs.newPw = 'Min. 6 characters';
    if (pwForm.newPw !== pwForm.confirm) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPw(true);
    try {
      await authApi.changePassword(pwForm.current, pwForm.newPw);
      setPwForm({ current: '', newPw: '', confirm: '' });
      toast.success('Password changed successfully!');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSavingPw(false);
    }
  };

  const roleColors: Record<string, 'purple' | 'info' | 'default'> = {
    admin: 'purple', instructor: 'info', student: 'default',
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">My Profile</h1>

        <div className="space-y-6">
          {/* Profile Header */}
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
                <p className="text-slate-500 text-sm">{user.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={roleColors[user.role]}>{user.role}</Badge>
                  <Badge variant={user.isActive ? 'success' : 'error'}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>
            </div>
          </Card>

          {/* Edit Profile */}
          <Card>
            <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-600" /> Edit Profile
            </h2>
            <div className="space-y-4">
              <Input
                label="Full Name"
                value={profileForm.name}
                onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                error={errors.name}
                leftIcon={<User className="w-4 h-4" />}
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={profileForm.email}
                onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                error={errors.email}
                leftIcon={<Mail className="w-4 h-4" />}
                required
              />
              <Textarea
                label="Bio"
                value={profileForm.bio}
                onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })}
                rows={3}
                placeholder="Tell others about yourself..."
              />
              <Button onClick={handleProfileSave} isLoading={saving} leftIcon={<Save className="w-4 h-4" />}>
                Save Profile
              </Button>
            </div>
          </Card>

          {/* Change Password */}
          <Card>
            <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Lock className="w-4 h-4 text-indigo-600" /> Change Password
            </h2>
            <div className="space-y-4">
              <Input
                label="Current Password"
                type={showPw ? 'text' : 'password'}
                value={pwForm.current}
                onChange={e => setPwForm({ ...pwForm, current: e.target.value })}
                error={errors.current}
                leftIcon={<Lock className="w-4 h-4" />}
                rightElement={
                  <button type="button" onClick={() => setShowPw(!showPw)} className="text-slate-400 hover:text-slate-600">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
              <Input
                label="New Password"
                type="password"
                value={pwForm.newPw}
                onChange={e => setPwForm({ ...pwForm, newPw: e.target.value })}
                error={errors.newPw}
                leftIcon={<Lock className="w-4 h-4" />}
                hint="Minimum 6 characters"
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={pwForm.confirm}
                onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })}
                error={errors.confirm}
                leftIcon={<Lock className="w-4 h-4" />}
              />
              <Button onClick={handlePasswordSave} isLoading={savingPw} variant="secondary" leftIcon={<Lock className="w-4 h-4" />}>
                Change Password
              </Button>
            </div>
          </Card>

          {/* Account Info */}
          <Card>
            <h2 className="font-semibold text-slate-900 mb-4">Account Information</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">User ID</span>
                <span className="font-mono text-slate-700 text-xs">{user.id.slice(0, 12)}...</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Role</span>
                <span className="font-medium text-slate-900 capitalize">{user.role}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Member Since</span>
                <span className="font-medium text-slate-900">
                  {new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Account Status</span>
                <Badge variant={user.isActive ? 'success' : 'error'}>{user.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

// Settings page (alias to profile for simplicity)
export const SettingsPage: React.FC = () => <ProfilePage />;
