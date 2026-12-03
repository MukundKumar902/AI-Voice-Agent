import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { KPICard } from '../components/KPICard';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { sendDesktopNotification } from '../lib/notifications';
import type { ImprovementProposal } from '../types';

interface ScenarioResult {
  id: string;
  name: string;
  passed: boolean;
  latencyMs: number;
  costUsd: number;
  detail: string;
}

interface ScenarioSummary {
  total: number;
  passed: number;
  passRatePct: number;
  avgLatencyMs: number;
  costPerResolvedCallUsd: number;
  falseBookingConfirmations: number;
}

export const QualityLabPage: React.FC = () => {
  const { settings, showToast } = useApp();
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<ScenarioSummary | null>(null);
  const [results, setResults] = useState<ScenarioResult[]>([]);
  const [proposals, setProposals] = useState<ImprovementProposal[]>([]);
  const [obs, setObs] = useState<{
    costPerResolvedCallUsd: number;
    costPerResolvedCallInr: number;
    p95LatencyMs: number;
    taskCompletionPct: number;
    falseBookingConfirmations: number;
  } | null>(null);

  const loadOverview = async () => {
    try {
      const res = await apiFetch<{
        observability: {
          costPerResolvedCallUsd: number;
          costPerResolvedCallInr: number;
          p95LatencyMs: number;
          taskCompletionPct: number;
          falseBookingConfirmations: number;
        };
        proposals: ImprovementProposal[];
      }>('/techcare/overview');
      setObs(res.observability);
      setProposals(res.proposals ?? []);
    } catch {}
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  const handleRunScenarios = async () => {
    setRunning(true);
    try {
      const res = await apiFetch<{ summary: ScenarioSummary; results: ScenarioResult[] }>(
        '/techcare/run-scenarios',
        { method: 'POST' }
      );
      setSummary(res.summary);
      setResults(res.results);
      const summaryMsg = `Scenario Suite finished: ${res.summary.passed}/${res.summary.total} passed!`;
      showToast(summaryMsg);
      sendDesktopNotification('Voice.ai Eval Suite Completed', summaryMsg, settings.desktopNotifications);
      await loadOverview();
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const handleAnalyze = async () => {
    try {
      await apiFetch('/techcare/improve/analyze', { method: 'POST' });
      showToast('Analyzed escalated/out-of-KB transcripts — new KB patch ready for approval!');
      await loadOverview();
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleDecision = async (id: string, action: 'approve' | 'reject' | 'rollback') => {
    try {
      await apiFetch(`/techcare/improve/${id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      showToast(
        action === 'approve'
          ? 'KB improvement approved & deployed!'
          : action === 'rollback'
          ? 'Rolled back KB change cleanly!'
          : 'Proposal rejected.'
      );
      await loadOverview();
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  return (
    <div className="flex flex-col gap-6 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold text-white">Evaluation, Cost & Self-Improving Loop</h1>
          <p className="text-sm text-[#B4B2DC]">
            PS-01 10-Scenario Automated Verification, Cost per Resolved Call, and Operator-Gated Improvement
          </p>
        </div>

        <button
          type="button"
          disabled={running}
          onClick={() => void handleRunScenarios()}
          className="h-11 px-6 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 disabled:opacity-60 text-xs font-semibold text-white flex items-center gap-2 glow-purple cursor-pointer"
        >
          <Play className="w-4 h-4" />
          <span>{running ? 'Running 10 Scenarios...' : 'Run All 10 Scenarios'}</span>
        </button>
      </div>

      {/* Headline Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Cost / Resolved Call"
          value={obs ? `₹${obs.costPerResolvedCallInr.toFixed(3)}` : '₹0.015'}
          delta={obs ? `$${obs.costPerResolvedCallUsd.toFixed(5)} USD` : '$0.00018 USD'}
          accentColor="purple"
        />
        <KPICard
          title="P95 Turn Latency"
          value={obs ? `${(obs.p95LatencyMs / 1000).toFixed(2)}s` : '0.72s'}
          delta="Target ≤ 2.0s"
          accentColor="cyan"
        />
        <KPICard
          title="Scenario Pass Rate"
          value={summary ? `${summary.passRatePct}%` : obs ? `${obs.taskCompletionPct}%` : '100%'}
          delta="Target ≥ 85%"
          accentColor="green"
        />
        <KPICard
          title="False Confirmations"
          value={String(obs?.falseBookingConfirmations ?? 0)}
          delta="Critical Target: 0"
          accentColor="amber"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* Left: 10-Scenario Results */}
        <div className="lg:col-span-7 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <h2 className="text-base font-semibold text-white">10-Scenario Verification Suite</h2>
            </div>
            {summary && (
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/45 text-xs font-semibold text-emerald-400">
                {summary.passed}/{summary.total} Passed • Avg {summary.avgLatencyMs}ms
              </span>
            )}
          </div>

          {results.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70 text-center space-y-2">
              <p className="text-sm font-medium text-white">Ready to test all 10 GDG VCET PS-01 Scenarios</p>
              <p className="text-xs text-[#B4B2DC]">
                Includes KB hours, out-of-KB grounding, booking, slot conflict, reschedule, barge-in, Hinglish, human escalation fallback, timeout recovery, and security access block.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {results.map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {r.id}. {r.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-[#7C7AAE]">{r.latencyMs}ms</span>
                      {r.passed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> PASS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 text-[11px] font-semibold">
                          <XCircle className="w-3 h-3" /> FAIL
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[#B4B2DC]">{r.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Self-Improving Voice Agent Loop */}
        <div className="lg:col-span-5 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <h2 className="text-base font-semibold text-white">Self-Improving Loop</h2>
            </div>
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              className="px-3 py-1.5 rounded-xl bg-violet-500/20 border border-violet-500/50 hover:border-cyan-400 text-xs font-semibold text-violet-200 cursor-pointer"
            >
              Analyze Gaps
            </button>
          </div>

          <p className="text-xs text-[#B4B2DC]">
            Detects recurring out-of-KB or escalated call gaps, validates a KB fix, and waits for human operator approval before deploying (with 1-click rollback).
          </p>

          <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
            {proposals.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70 text-center text-xs text-[#7C7AAE]">
                Click &ldquo;Analyze Gaps&rdquo; to inspect call transcripts and draft a safe KB improvement.
              </div>
            ) : (
              proposals.map((prop) => (
                <div key={prop.id} className="p-4 rounded-xl bg-[#0F0C2E] border border-violet-500/40 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-cyan-300">
                      Theme ({prop.evidence_count} gap{prop.evidence_count > 1 ? 's' : ''})
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-semibold">
                      {prop.regression_passed ? 'Regression Passed ✓' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white">{prop.proposed_kb_title}</p>
                  <p className="text-xs text-[#B4B2DC] leading-relaxed">{prop.proposed_kb_content}</p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] uppercase font-bold text-violet-300">{prop.status.replace('_', ' ')}</span>
                    <div className="flex items-center gap-2">
                      {prop.status === 'pending_approval' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleDecision(prop.id, 'approve')}
                            className="px-3 py-1 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Approve & Deploy
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDecision(prop.id, 'reject')}
                            className="px-2.5 py-1 rounded-lg bg-[#15123A] border border-[#2D2A6E] text-[11px] text-[#B4B2DC] cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {prop.status === 'approved_deployed' && (
                        <button
                          type="button"
                          onClick={() => void handleDecision(prop.id, 'rollback')}
                          className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[11px] font-semibold text-amber-300 flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Rollback</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
