import React, { useState } from 'react';
import { ArrowRight, Check, CreditCard, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const COMPARISON_ROWS = [
  ['Monthly Voice Minutes', '3,500 minutes', '25,000+ minutes (Priority Queue)'],
  ['Custom AI Agents', 'Up to 5 agents', 'Unlimited Agents & Custom Personas'],
  ['Cloud History & Export', '5 GB (View only)', '50 GB + Download PDF / TXT / MP3'],
  ['Voice Quality & Wake Word', 'Standard Voices', "HD Neural Voices + 'Hey Voice.ai'"],
  ['AI Engine & Speed', 'Standard Latency', 'Gemini Pro + Ultra-Low Latency'],
];

export const PricingPage: React.FC = () => {
  const { user, setPlan, createBillingOrder, verifyBillingPayment, upgradeWithBilling, navigate, showToast } = useApp();
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [loadingOrder, setLoadingOrder] = useState(false);

  const proPrice = billing === 'yearly' ? '₹299' : '₹399';
  const isPro = user.plan === 'pro';

  const handleStartUpgrade = async () => {
    setLoadingOrder(true);
    try {
      const order = await createBillingOrder(billing);
      const Rzp = (window as any).Razorpay;
      if (order && order.mode === 'live' && order.keyId && Rzp) {
        const rzp = new Rzp({
          key: order.keyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: 'Voice.ai',
          description: `Voice.ai Pro (${billing})`,
          order_id: order.orderId,
          prefill: { name: user.name, email: user.email },
          theme: { color: '#8B5CF6' },
          handler: async (resp: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const ok = await verifyBillingPayment({
              orderId: resp.razorpay_order_id,
              paymentId: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
            });
            if (ok) navigate('profile');
          },
        });
        rzp.on('payment.failed', () => {
          showToast('Payment failed or cancelled.');
        });
        rzp.open();
        return;
      }
      setCheckoutOpen(true);
    } finally {
      setLoadingOrder(false);
    }
  };

  const handleConfirmPayment = async () => {
    setCheckoutOpen(false);
    const ok = await upgradeWithBilling(billing);
    if (ok) navigate('profile');
  };

  return (
    <div className="flex flex-col gap-5 flex-1">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold text-white">Upgrade to Voice.ai Pro</h1>
          <p className="text-sm text-[#B4B2DC]">
            Compare Free vs Pro features and unlock unlimited AI voice power
          </p>
        </div>

        <div className="p-1 rounded-xl bg-[#15123A] border border-[#2D2A6E] flex items-center gap-1">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
              billing === 'monthly'
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] text-white'
                : 'text-[#B4B2DC] hover:text-white'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('yearly')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
              billing === 'yearly'
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] text-white'
                : 'text-[#B4B2DC] hover:text-white'
            }`}
          >
            Yearly • Save 20%
          </button>
        </div>
      </div>

      {/* Side-by-side Free vs Pro Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Free Plan */}
        <div className="rounded-[18px] bg-[#15123A] border border-[#2D2A6E] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Free Plan</h2>
              <span className="px-3 py-1 rounded-full bg-[#0F0C2E] border border-[#2D2A6E] text-xs font-semibold text-[#B4B2DC]">
                {!isPro ? 'Current Plan' : 'Basic Tier'}
              </span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-white">₹0</span>
              <span className="text-xs text-[#7C7AAE]">/ forever</span>
            </div>

            <ul className="space-y-2.5 text-sm text-[#B4B2DC]">
              {[
                '3,500 Voice Minutes / month',
                'Up to 5 Custom AI Agents',
                '5 GB Transcript Cloud Storage',
                'Standard AI Model & Voices',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#7C7AAE] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => (!isPro ? navigate('profile') : setPlan('free'))}
            className="w-fit h-11 px-6 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] hover:border-violet-500 text-xs font-semibold text-white cursor-pointer transition"
          >
            {!isPro ? 'Active on Free Plan' : 'Downgrade to Free'}
          </button>
        </div>

        {/* Pro Plan */}
        <div className="rounded-[18px] bg-gradient-to-br from-[#191445] to-[#2B1B63] border-[1.5px] border-violet-500 p-6 flex flex-col justify-between gap-4 glow-purple">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Voice.ai Pro</h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/60 text-xs font-semibold text-cyan-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isPro ? 'Active Plan' : 'Recommended'}</span>
              </span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-white">{proPrice}</span>
              <span className="text-xs text-[#B4B2DC]">
                / month {billing === 'yearly' ? '(billed yearly)' : ''}
              </span>
            </div>

            <ul className="space-y-2.5 text-sm text-white">
              {[
                '25,000+ Voice Minutes / month (Priority)',
                'Unlimited Custom AI Agents & Presets',
                '50 GB Storage + PDF / TXT / MP3 Export',
                "HD Neural Voices + Wake Word ('Hey Voice.ai')",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {isPro ? (
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="w-fit h-11 px-6 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-xs font-semibold text-emerald-300 cursor-pointer"
            >
              ✓ Pro Plan Active — View Benefits
            </button>
          ) : (
            <button
              type="button"
              disabled={loadingOrder}
              onClick={() => void handleStartUpgrade()}
              className="w-fit h-12 px-7 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 disabled:opacity-60 text-sm font-semibold text-white flex items-center gap-2 glow-purple cursor-pointer transition"
            >
              <span>{loadingOrder ? 'Preparing Checkout...' : 'Upgrade & Pay Now'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Free vs Paid Comparison Table */}
      <div className="rounded-[18px] bg-[#15123A] border border-[#2D2A6E] p-5 space-y-3 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-white">Free vs Pro Plan Comparison</h3>
          <span className="text-xs text-cyan-400">Instant activation via Razorpay / Stripe</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0F0C2E] text-xs font-semibold">
                <th className="py-2.5 px-4 rounded-l-lg text-[#7C7AAE]">Feature</th>
                <th className="py-2.5 px-4 text-[#B4B2DC]">Free Plan</th>
                <th className="py-2.5 px-4 rounded-r-lg text-cyan-400">Pro Plan (Paid)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2D2A6E]/50 text-sm">
              {COMPARISON_ROWS.map(([feat, freeVal, proVal]) => (
                <tr key={feat} className="hover:bg-[#0F0C2E]/50 transition">
                  <td className="py-2.5 px-4 font-medium text-white">{feat}</td>
                  <td className="py-2.5 px-4 text-[#B4B2DC]">{freeVal}</td>
                  <td className="py-2.5 px-4 font-semibold text-cyan-300">{proVal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Simulated Razorpay / UPI Checkout Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#15123A] border border-violet-500 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-cyan-400" />
                <h3 className="text-lg font-bold text-white">Voice.ai Pro Checkout</h3>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="text-[#7C7AAE] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">Voice.ai Pro ({billing})</p>
                <p className="text-xs text-[#B4B2DC]">Instant unlock • Cancel anytime</p>
              </div>
              <span className="text-xl font-bold text-cyan-300">{proPrice}/mo</span>
            </div>

            <div className="space-y-2 text-xs text-[#B4B2DC]">
              <p className="font-semibold text-white">Select Payment Method (Demo Simulation):</p>
              <div className="grid grid-cols-3 gap-2">
                {['UPI / GPay', 'Debit / Credit', 'NetBanking'].map((m, idx) => (
                  <div
                    key={m}
                    className={`p-2.5 rounded-xl border text-center font-medium ${
                      idx === 0
                        ? 'bg-violet-500/20 border-violet-500 text-white'
                        : 'bg-[#0F0C2E] border-[#2D2A6E]'
                    }`}
                  >
                    {m}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>256-bit encrypted demo checkout • Webhook verified</span>
            </div>

            <button
              type="button"
              onClick={handleConfirmPayment}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 text-sm font-semibold text-white glow-purple cursor-pointer"
            >
              Complete Payment & Unlock Pro →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
