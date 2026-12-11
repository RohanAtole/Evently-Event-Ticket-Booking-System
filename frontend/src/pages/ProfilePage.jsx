import { useState } from 'react';
import { authApi } from '../api/client';
import { CornerLeaf } from '../components/LeafAccent';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage({ onToast }) {
  const { user, updateUserLocal } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const [prefs, setPrefs] = useState({
    bookingEmails: true,
    eventReminders: true,
    promotions: false,
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setSavingProfile(true);
    try {
      const updated = await authApi.updateProfile({ full_name: fullName, email });
      updateUserLocal(updated);
      onToast('Profile updated successfully.');
    } catch (err) {
      setProfileError(err.message || 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setSavingPassword(true);
    try {
      await authApi.changePassword({ old_password: oldPassword, new_password: newPassword });
      setOldPassword('');
      setNewPassword('');
      onToast('Password updated successfully.');
    } catch (err) {
      setPasswordError(err.message || 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto w-full px-gutter-md sm:px-gutter-lg py-section-sm flex flex-col gap-gutter-xl">
      <div>
        <span className="font-label text-label-sm text-deep-forest-green uppercase tracking-wider">
          Account Settings
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-primary-text">
          {user?.full_name || user?.username}
        </h1>
        <p className="font-body text-body-md text-secondary-text">
          Manage your personal details, security credentials, and booking notification preferences.
        </p>
      </div>

      {/* Account Badge Card */}
      <div className="relative">
        <CornerLeaf className="hidden sm:block -top-4 -right-3 w-[52px] h-[66px]" />
        <section className="relative z-10 bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-deep-forest-green text-on-deep-forest-green font-headline text-headline-sm">
            {(user?.full_name || user?.username || 'E').charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-title text-title-lg text-primary-text">{user?.full_name || user?.username}</p>
            <p className="font-body text-body-sm text-secondary-text">
              @{user?.username} • {user?.email}
            </p>
          </div>
        </div>
        <span className="self-start sm:self-auto px-gutter-md py-gutter-xs rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm">
          {user?.is_admin ? 'Administrator' : 'Verified Customer'}
        </span>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        {/* Edit Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-sm text-primary-text">Edit Profile</h2>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Full Name</span>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ananya Deshmukh"
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Email Address</span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          {profileError && (
            <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-md px-gutter-md py-gutter-sm">
              {profileError}
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="mt-auto rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-dark-green disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-sm text-primary-text">Change Password</h2>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Current Password</span>
            <input
              required
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">New Password</span>
            <input
              required
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm"
            />
          </label>

          {passwordError && (
            <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-md px-gutter-md py-gutter-sm">
              {passwordError}
            </p>
          )}

          <button
            type="submit"
            disabled={savingPassword}
            className="mt-auto rounded-full border border-deep-forest-green text-deep-forest-green bg-soft-mint px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-vibrant-lime/40 disabled:opacity-60"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Notification Preferences */}
      <section className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-primary-text">Notification Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
          {[
            { key: 'bookingEmails', label: 'Digital Ticket Receipts', desc: 'Receive QR pass confirmations' },
            { key: 'eventReminders', label: 'Event Reminders', desc: '24-hour pre-event alerts' },
            { key: 'promotions', label: 'Curated Picks', desc: 'Weekly featured events digest' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start gap-gutter-sm bg-warm-ivory border border-subtle-green-grey rounded-lg p-gutter-md cursor-pointer"
            >
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => {
                  setPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }));
                  onToast('Notification preferences updated.');
                }}
                className="mt-1 rounded border-subtle-green-grey text-deep-forest-green focus:ring-deep-forest-green"
              />
              <div>
                <p className="font-label text-label-md text-primary-text">{item.label}</p>
                <p className="font-body text-body-sm text-secondary-text">{item.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </section>
    </main>
  );
}
