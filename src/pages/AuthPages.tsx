import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  X,
} from 'lucide-react';
import { HeroMicIllustration } from '../components/HeroMicIllustration';
import { VoiceLogo } from '../components/VoiceLogo';
import { useApp } from '../context/AppContext';
import { fileToAvatarDataUrl } from '../data/avatars';

type OAuthProvider = 'google' | 'github';

export const AuthPages: React.FC<{ mode: 'login' | 'signup' | 'forgot' }> = ({ mode }) => {
  const {
    navigate,
    loginWithCredentials,
    signupWithCredentials,
    requestOAuthChallenge,
    verifyOAuthChallenge,
    requestPasswordReset,
    showToast,
  } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // OAuth verification modal state (never logs in directly without verification)
  const [oauthProvider, setOauthProvider] = useState<OAuthProvider | null>(null);
  const [oauthEmail, setOauthEmail] = useState('');
  const [oauthName, setOauthName] = useState('');
  const [oauthCode, setOauthCode] = useState('');
  const [oauthBusy, setOauthBusy] = useState(false);
  const [challenge, setChallenge] = useState<{
    challengeId: string;
    provider: OAuthProvider;
    maskedEmail: string;
    expiresInSec: number;
    verificationCode: string;
  } | null>(null);

  useEffect(() => {
    setPassword('');
    setConfirmPassword('');
    setShowPass(false);
    if (mode !== 'signup') {
      setAvatarUrl('');
    }
  }, [mode]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      setAvatarUrl(dataUrl);
      showToast('Profile picture selected!');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      e.target.value = '';
    }
  };

  const openOAuthVerification = (provider: OAuthProvider) => {
    setOauthProvider(provider);
    setOauthEmail('');
    setOauthName('');
    setOauthCode('');
    setChallenge(null);
  };

  const closeOAuthVerification = () => {
    setOauthProvider(null);
    setChallenge(null);
    setOauthCode('');
    setOauthBusy(false);
  };

  const handleRequestOAuthCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oauthProvider) return;
    setOauthBusy(true);
    const res = await requestOAuthChallenge(oauthProvider, oauthEmail, oauthName);
    setOauthBusy(false);
    if (res) {
      setChallenge(res);
      setOauthCode('');
      showToast(`Verification code sent to ${res.maskedEmail}`);
    }
  };

  const handleVerifyOAuthCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setOauthBusy(true);
    const ok = await verifyOAuthChallenge(challenge.challengeId, oauthCode);
    setOauthBusy(false);
    if (ok) {
      closeOAuthVerification();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'forgot') {
      setSubmitting(true);
      await requestPasswordReset(email);
      setSubmitting(false);
      return;
    }
    if (mode === 'signup') {
      if (!agreeTerms) {
        showToast('Please agree to the Terms & Privacy Policy.');
        return;
      }
      if (confirmPassword !== password) {
        showToast('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      await signupWithCredentials(name, email, password, avatarUrl || undefined);
      setSubmitting(false);
      return;
    }
    setSubmitting(true);
    await loginWithCredentials(email, password);
    setSubmitting(false);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0A0822] text-white relative overflow-x-hidden flex items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
      {/* Ambient neon glows */}
      <div className="pointer-events-none fixed -top-32 -left-32 w-[620px] h-[620px] rounded-full bg-indigo-600/25 blur-[130px]" />
      <div className="pointer-events-none fixed bottom-0 right-0 w-[560px] h-[560px] rounded-full bg-violet-600/22 blur-[130px]" />
      <div className="pointer-events-none fixed -top-44 left-1/3 w-[420px] h-[420px] rounded-full bg-cyan-500/15 blur-[120px]" />

      <div className="w-full max-w-[1260px] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
        {/* Left Showcase */}
        <div className="lg:col-span-7 flex flex-col items-center text-center space-y-4 sm:space-y-6 order-2 lg:order-1">
          <div className="w-full hidden lg:flex justify-start">
            <VoiceLogo />
          </div>

          <div className="space-y-2 pt-1 lg:pt-2">
            <h1 className="text-3xl sm:text-4xl xl:text-[44px] font-extrabold leading-tight tracking-tight text-white">
              Your Intelligent
              <span className="block bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] bg-clip-text text-transparent">
                Voice Assistant
              </span>
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#B4B2DC] tracking-wide">
              Talk &nbsp;•&nbsp; Ask &nbsp;•&nbsp; Get Things Done
            </p>
          </div>

          <HeroMicIllustration />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 w-full max-w-[540px]">
            {[
              { label: 'Natural Conversations', icon: MessageSquare, color: 'text-violet-400 border-violet-500/60 bg-violet-500/15' },
              { label: 'Powered by Gemini AI', icon: Sparkles, color: 'text-cyan-400 border-cyan-500/60 bg-cyan-500/15' },
              { label: 'Secure & Private', icon: ShieldCheck, color: 'text-blue-400 border-blue-500/60 bg-blue-500/15' },
            ].map(({ label, icon: Icon, color }) => (
              <div
                key={label}
                className="rounded-2xl bg-[#15123A]/90 border border-[#2D2A6E] p-3.5 flex flex-col items-center gap-2.5"
              >
                <div className={`w-8 h-8 rounded-full border flex items-center justify-center ${color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-medium text-[#B4B2DC]">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-5 flex flex-col items-center gap-5 order-1 lg:order-2">
          <div className="w-full flex lg:hidden justify-center">
            <VoiceLogo />
          </div>
          <div className="w-full max-w-[470px] rounded-[22px] bg-[#0F0C2E]/95 border border-[#2D2A6E] shadow-2xl p-5 sm:p-8 space-y-5">
            {mode !== 'forgot' && (
              <div className="grid grid-cols-2 border-b border-[#2D2A6E]">
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className={`pb-3 text-[15px] font-semibold relative cursor-pointer transition ${
                    mode === 'login' ? 'text-white' : 'text-[#B4B2DC] hover:text-white'
                  }`}
                >
                  Login
                  {mode === 'login' && (
                    <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('signup')}
                  className={`pb-3 text-[15px] font-semibold relative cursor-pointer transition ${
                    mode === 'signup' ? 'text-white' : 'text-[#B4B2DC] hover:text-white'
                  }`}
                >
                  Sign Up
                  {mode === 'signup' && (
                    <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]" />
                  )}
                </button>
              </div>
            )}

            <div className="text-center space-y-1.5">
              {mode === 'forgot' && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-500/50 text-xs font-semibold text-violet-200 mb-2">
                  <Lock className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Encrypted Recovery Link</span>
                </div>
              )}
              <h2 className="text-[26px] font-bold text-white">
                {mode === 'login'
                  ? 'Welcome Back!'
                  : mode === 'signup'
                  ? 'Create Your Account'
                  : 'Reset Password'}
              </h2>
              <p className="text-sm text-[#B4B2DC]">
                {mode === 'login'
                  ? 'Sign in to continue your journey'
                  : mode === 'signup'
                  ? 'Start talking with Voice.ai in seconds'
                  : 'Enter your email to receive a password reset link'}
              </p>
            </div>

            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
              {mode === 'signup' && (
                <>
                  {/* Optional Profile Picture Upload */}
                  <div className="rounded-xl bg-[#15123A]/85 border border-[#2D2A6E] p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#8B5CF6]/40 to-[#22D3EE]/30 border border-[#2D2A6E] flex items-center justify-center overflow-hidden shrink-0">
                          {avatarUrl ? (
                            <img src={avatarUrl} alt="Selected profile" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-5 h-5 text-[#B4B2DC]" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white">
                            Profile Picture <span className="text-[#7C7AAE] font-normal">(Optional)</span>
                          </p>
                          <p className="text-[11px] text-[#B4B2DC]">Upload a photo from your system</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-8 px-3 rounded-lg bg-[#0F0C2E] border border-[#2D2A6E] hover:border-cyan-400 text-[11px] font-semibold text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{avatarUrl ? 'Change' : 'Upload'}</span>
                        </button>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            title="Remove selected picture"
                            className="h-8 w-8 rounded-lg bg-[#0F0C2E] border border-[#2D2A6E] hover:border-rose-400 text-[#B4B2DC] hover:text-rose-300 inline-flex items-center justify-center cursor-pointer transition"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#B4B2DC]">Full Name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#7C7AAE] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B4B2DC]">
                  {mode === 'forgot' ? 'Registered Email Address' : 'Email Address'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7C7AAE] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#B4B2DC]">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#7C7AAE] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full h-12 pl-11 pr-11 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7C7AAE] hover:text-white cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#B4B2DC]">Confirm Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#7C7AAE] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-[#B4B2DC] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="rounded border-[#2D2A6E] bg-[#15123A] accent-violet-500"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => navigate('forgot')}
                    className="font-semibold text-violet-400 hover:text-cyan-300 cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              {mode === 'signup' && (
                <label className="flex items-center gap-2 text-xs text-[#B4B2DC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="rounded border-[#2D2A6E] bg-[#15123A] accent-violet-500"
                  />
                  <span>I agree to Voice.ai Terms & Privacy Policy</span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 glow-purple transition cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Login'
                    : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {mode === 'forgot' ? (
              <button
                type="button"
                onClick={() => navigate('login')}
                className="w-full h-11 rounded-xl bg-[#15123A] border border-[#2D2A6E] hover:border-violet-500 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Login</span>
              </button>
            ) : (
              <>
                <div className="flex items-center gap-3 text-[11px] text-[#7C7AAE]">
                  <span className="flex-1 h-px bg-[#2D2A6E]" />
                  <span>or verify with</span>
                  <span className="flex-1 h-px bg-[#2D2A6E]" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => openOAuthVerification('google')}
                    className="h-11 rounded-xl bg-[#15123A] border border-[#2D2A6E] hover:border-violet-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12S6.6 21.7 12 21.7c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.2H12z"
                      />
                    </svg>
                    <span>Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openOAuthVerification('github')}
                    className="h-11 rounded-xl bg-[#15123A] border border-[#2D2A6E] hover:border-violet-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55 0-.27-.01-1.18-.02-2.14-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.02 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
                    </svg>
                    <span>GitHub</span>
                  </button>
                </div>

                <p className="text-center text-xs text-[#B4B2DC]">
                  {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => navigate(mode === 'login' ? 'signup' : 'login')}
                    className="font-semibold text-violet-400 hover:text-cyan-300 cursor-pointer"
                  >
                    {mode === 'login' ? 'Sign Up' : 'Login'}
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* OAuth Identity Verification Modal */}
      {oauthProvider && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="w-full max-w-[420px] rounded-[22px] bg-[#0F0C2E] border border-[#2D2A6E] shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-500/50 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-cyan-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {oauthProvider === 'google' ? 'Google Account Verification' : 'GitHub Account Verification'}
                  </h3>
                  <p className="text-[11px] text-[#B4B2DC]">2-step verification required before sign in</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeOAuthVerification}
                className="w-8 h-8 rounded-lg bg-[#15123A] border border-[#2D2A6E] hover:border-violet-400 flex items-center justify-center text-[#B4B2DC] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!challenge ? (
              <form onSubmit={handleRequestOAuthCode} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#B4B2DC]">
                    {oauthProvider === 'google' ? 'Google Email Address' : 'GitHub Verified Email'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#7C7AAE] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="off"
                      value={oauthEmail}
                      onChange={(e) => setOauthEmail(e.target.value)}
                      placeholder={oauthProvider === 'google' ? 'you@gmail.com' : 'you@example.com'}
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#B4B2DC]">
                    Display Name <span className="text-[#7C7AAE]">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={oauthName}
                    onChange={(e) => setOauthName(e.target.value)}
                    placeholder={oauthProvider === 'github' ? 'Your name or @handle' : 'Your full name'}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
                  />
                </div>

                <div className="rounded-xl bg-[#15123A] border border-[#2D2A6E] p-3 text-[11px] text-[#B4B2DC] space-y-1">
                  <p className="font-semibold text-white">Requested Verification Scopes</p>
                  <p>• Verify primary {oauthProvider === 'google' ? 'Google' : 'GitHub'} email ownership</p>
                  <p>• Bind verified identity to your Voice.ai session</p>
                </div>

                <button
                  type="submit"
                  disabled={oauthBusy}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <span>{oauthBusy ? 'Sending Code...' : 'Send Verification Code'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOAuthCode} className="space-y-4">
                <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/40 p-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-cyan-200">
                    Verification code sent to {challenge.maskedEmail}
                  </p>
                  <p className="text-[11px] text-[#B4B2DC]">
                    Sandbox Verification Code:{' '}
                    <span className="font-mono font-bold text-white tracking-widest px-2 py-0.5 rounded bg-[#0A0822] border border-[#2D2A6E]">
                      {challenge.verificationCode}
                    </span>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#B4B2DC]">Enter 6-Digit Verification Code</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#7C7AAE] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      maxLength={6}
                      inputMode="numeric"
                      value={oauthCode}
                      onChange={(e) => setOauthCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit code"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm font-mono tracking-widest text-white placeholder-[#7C7AAE] focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setChallenge(null)}
                    className="h-11 px-4 rounded-xl bg-[#15123A] border border-[#2D2A6E] hover:border-violet-400 text-xs font-semibold text-[#B4B2DC] hover:text-white cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={oauthBusy || oauthCode.length < 6}
                    className="flex-1 h-11 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <span>{oauthBusy ? 'Verifying...' : 'Verify & Sign In'}</span>
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
