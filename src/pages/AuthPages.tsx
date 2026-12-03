import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, MessageSquare, ShieldCheck, Sparkles, User } from 'lucide-react';
import { HeroMicIllustration } from '../components/HeroMicIllustration';
import { VoiceLogo } from '../components/VoiceLogo';
import { useApp } from '../context/AppContext';

export const AuthPages: React.FC<{ mode: 'login' | 'signup' | 'forgot' }> = ({ mode }) => {
  const {
    navigate,
    loginWithCredentials,
    signupWithCredentials,
    oauthLogin,
    requestPasswordReset,
    showToast,
  } = useApp();
  const [name, setName] = useState('Mukund Kumar');
  const [email, setEmail] = useState('mukund@voice.ai');
  const [password, setPassword] = useState('••••••••••••');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'forgot') {
      await requestPasswordReset(email);
      return;
    }
    if (mode === 'signup') {
      if (!agreeTerms) {
        showToast('Please agree to the Terms & Privacy Policy.');
        return;
      }
      if (confirmPassword && confirmPassword !== password) {
        showToast('Passwords do not match.');
        return;
      }
      await signupWithCredentials(name, email, password);
      return;
    }
    await loginWithCredentials(email, password);
  };

  return (
    <div className="min-h-screen w-full bg-[#0A0822] text-white relative overflow-hidden flex items-center justify-center px-6 py-10">
      {/* Ambient neon glows */}
      <div className="pointer-events-none fixed -top-32 -left-32 w-[620px] h-[620px] rounded-full bg-indigo-600/25 blur-[130px]" />
      <div className="pointer-events-none fixed bottom-0 right-0 w-[560px] h-[560px] rounded-full bg-violet-600/22 blur-[130px]" />
      <div className="pointer-events-none fixed -top-44 left-1/3 w-[420px] h-[420px] rounded-full bg-cyan-500/15 blur-[120px]" />

      <div className="w-full max-w-[1260px] grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
        {/* Left Showcase */}
        <div className="lg:col-span-7 flex flex-col items-center text-center space-y-6">
          <div className="w-full flex justify-start">
            <VoiceLogo />
          </div>

          <div className="space-y-2 pt-2">
            <h1 className="text-4xl xl:text-[44px] font-extrabold leading-tight tracking-tight text-white">
              Your Intelligent
              <span className="block bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] bg-clip-text text-transparent">
                Voice Assistant
              </span>
            </h1>
            <p className="text-sm font-medium text-[#B4B2DC] tracking-wide">
              Talk &nbsp;•&nbsp; Ask &nbsp;•&nbsp; Get Things Done
            </p>
          </div>

          <HeroMicIllustration />

          <div className="grid grid-cols-3 gap-4 w-full max-w-[540px]">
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
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-[460px] rounded-[22px] bg-[#0F0C2E]/95 border border-[#2D2A6E] shadow-2xl p-8 space-y-5">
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

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#B4B2DC]">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#7C7AAE] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Mukund Kumar"
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="mukund@voice.ai"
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
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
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
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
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
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 text-white font-semibold text-sm flex items-center justify-center gap-2 glow-purple transition cursor-pointer"
              >
                <span>
                  {mode === 'login'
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
                  <span>or continue with</span>
                  <span className="flex-1 h-px bg-[#2D2A6E]" />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {['Google', 'GitHub', 'Microsoft'].map((provider) => (
                    <button
                      key={provider}
                      type="button"
                      onClick={() => void oauthLogin(provider, email)}
                      className="h-11 rounded-xl bg-[#15123A] border border-[#2D2A6E] hover:border-violet-500 text-xs font-semibold text-white transition cursor-pointer"
                    >
                      {provider}
                    </button>
                  ))}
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
    </div>
  );
};
