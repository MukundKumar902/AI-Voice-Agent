import { GoogleGenAI, type Content } from '@google/genai';
import { env, capabilities } from '../config/env.js';
import { searchKnowledgeBase } from './kb.js';
import {
  executeTechCareTool,
  GEMINI_FUNCTION_DECLARATIONS,
  type ChaosConfig,
  type ToolTraceItem,
} from './techcareTools.js';
import {
  extractRequestedSlotDate,
  extractRequestedSlotTime,
  getTodayIso,
  getTomorrowIso,
  techcareStore,
} from './techcareStore.js';

export interface GeminiTurnInput {
  prompt: string;
  agentName: string;
  personality: string;
  language: string;
  instructions: string;
  plan: 'free' | 'pro';
  history?: { sender: 'user' | 'ai'; text: string }[];
  chaos?: ChaosConfig;
}

export interface GeminiTurnResult {
  reply: string;
  model: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  ttsChars: number;
  costUsd: number;
  toolsUsed: string[];
  toolTrace: ToolTraceItem[];
  resolved: boolean;
  escalated: boolean;
  failureReason: string | null;
}

export function estimateTurnCostUsd(inputTokens: number, outputTokens: number, ttsChars: number, model: string): number {
  const isPro = model.includes('pro');
  const inRate = isPro ? 0.00000125 : 0.0000001;
  const outRate = isPro ? 0.000005 : 0.0000004;
  const ttsRate = 0.000004; // ~$4 per 1M chars browser/neural estimate
  return Number((inputTokens * inRate + outputTokens * outRate + ttsChars * ttsRate).toFixed(6));
}

export async function generateVoiceReply(input: GeminiTurnInput): Promise<GeminiTurnResult> {
  const start = Date.now();
  const candidates =
    input.plan === 'pro'
      ? ['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite']
      : ['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite'];

  const toolTrace: ToolTraceItem[] = [];

  // Pre-retrieve grounded TechCare KB context in <1ms to avoid extra LLM round-trips on FAQ turns
  const kbStart = Date.now();
  const preKbHits = searchKnowledgeBase(input.prompt, techcareStore.getKbDocs());
  const preKbTrace: ToolTraceItem = {
    tool: 'search_knowledge_base',
    via: 'MCP',
    args: { query: input.prompt },
    ok: true,
    summary: preKbHits.length > 0 ? `Matched ${preKbHits.length} KB doc(s)` : 'Out of KB — grounded decline triggered',
    durationMs: Math.max(1, Date.now() - kbStart),
  };
  toolTrace.push(preKbTrace);

  if (!capabilities.gemini) {
    const fallback = await runDeterministicFallback(input, toolTrace);
    const latencyMs = Date.now() - start;
    const costUsd = estimateTurnCostUsd(240, 60, fallback.reply.length, 'deterministic-fallback');
    return {
      ...fallback,
      model: 'deterministic-fallback (no GEMINI_API_KEY)',
      latencyMs,
      inputTokens: 240,
      outputTokens: 60,
      ttsChars: fallback.reply.length,
      costUsd,
      toolsUsed: toolTrace.map((t) => t.tool),
      toolTrace,
    };
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const today = getTodayIso();
  const tomorrow = getTomorrowIso();

  const isTechCareAgent =
    /techcare|service desk|kb|knowledge base/i.test(`${input.agentName} ${input.instructions}`);
  const isTechCareQuery =
    preKbHits.length > 0 ||
    /\b(techcare|appointment|book|booking|reschedule|cancel|slot|repair|warranty|laptop|desktop|diagnos|engineer|human|agent|microwave|washing machine|pin|tc-\d+)\b/i.test(
      input.prompt
    );

  const kbContextBlock =
    preKbHits.length > 0
      ? `Verified TechCare KB Entries:\n${preKbHits.map((h) => `- ${h.title}: ${h.content}`).join('\n')}`
      : isTechCareAgent || isTechCareQuery
      ? `Verified TechCare KB Entries: NO_KB_MATCH (For TechCare business/service/product/policy questions not covered by tools, state clearly it is outside TechCare's approved knowledge base — NEVER invent facts.)`
      : `TechCare KB Entries: Not matched (Not a TechCare business query — follow the active agent's Custom Instructions directly).`;

  const systemInstruction = [
    `You are "${input.agentName}".`,
    `Personality: ${input.personality}. Preferred Language: ${input.language}.`,
    `PRIMARY AGENT INSTRUCTIONS (MUST FOLLOW STRICTLY): ${input.instructions}`,
    `Current Date Context: Today is ${today}, Tomorrow is ${tomorrow}.`,
    kbContextBlock,
    `OPERATIONAL, SAFETY & VOICE RULES:`,
    `1. Always obey the PRIMARY AGENT INSTRUCTIONS, Personality, and Preferred Language (${input.language}) above in every response.`,
    isTechCareAgent || isTechCareQuery
      ? `2. TECHCARE KB GROUNDING: Answer TechCare business/hours/pricing/repair/policy questions ONLY from the verified KB entries above (or search_knowledge_base). If NO_KB_MATCH on a business/service question, explicitly say it is outside TechCare's approved knowledge base — NEVER invent facts.`
      : `2. Answer general queries helpfully within your PRIMARY AGENT INSTRUCTIONS. If the user asks about TechCare Service Desk hours, pricing, warranty, or bookings, call search_knowledge_base or appointment tools first.`,
    `3. NEVER confirm a booking, reschedule, or cancellation unless the corresponding backend tool returns ok: true. If a tool returns timeout: true or conflict: true, apologize clearly, explain the error, and offer available suggested slots or human callback.`,
    `4. BOOKING TIME & DATE ACCURACY: Always book or reschedule for the EXACT date (today/aaj = ${today}, tomorrow/kal = ${tomorrow}) and EXACT slot time requested by the caller (standard slots: 10:00 AM, 11:30 AM, 02:00 PM, 04:00 PM, 06:00 PM). NEVER silently change 10:00 AM to 02:00 PM or substitute another time — if the requested slot is unavailable, inform the caller and offer open slots.`,
    `5. SECURITY: Before viewing, rescheduling, or cancelling any appointment, verify the caller using verify_caller(phone, pin). If a caller asks about another customer's booking without matching phone/PIN, refuse access cleanly.`,
    `6. DESTRUCTIVE CONFIRMATION: Before calling cancel_appointment with confirmedByCaller=true, ask the caller to confirm unless they explicitly confirmed in the current turn.`,
    `7. HUMAN ESCALATION: If the caller asks to speak to a human/engineer, call escalate_to_human with a concise summary. If transferred=false, relay the fallback callback ticket code cleanly.`,
    `8. NATURAL VOICE STYLE: Respond in warm, natural human spoken phrasing (1-3 crisp sentences, zero markdown symbols or bullet lists) matching English, Hindi, or Hinglish naturally.`,
  ].join('\n');

  const contents: Content[] = (input.history ?? []).slice(-6).map((m) => ({
    role: m.sender === 'user' ? 'user' : 'model',
    parts: [{ text: m.text }],
  }));
  contents.push({ role: 'user', parts: [{ text: input.prompt }] });

  let totalIn = 0;
  let totalOut = 0;
  let chosenModel = candidates[0];
  let finalReply = '';

  for (const model of candidates) {
    chosenModel = model;
    try {
      const loopContents: Content[] = [...contents];
      for (let step = 0; step < 4; step++) {
        const genConfig: Record<string, unknown> = {
          systemInstruction,
          temperature: 0.2,
          tools: [{ functionDeclarations: GEMINI_FUNCTION_DECLARATIONS }],
        };
        if (!model.includes('lite')) {
          genConfig.thinkingConfig = { thinkingBudget: 0 };
        }
        const res = await Promise.race([
          ai.models.generateContent({
            model,
            contents: loopContents,
            config: genConfig as any,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Model ${model} timed out after 5000ms`)), 5000)
          ),
        ]);

        totalIn += res.usageMetadata?.promptTokenCount ?? 280;
        totalOut += res.usageMetadata?.candidatesTokenCount ?? 65;

        const fnCalls = res.functionCalls;
        if (fnCalls && fnCalls.length > 0) {
          const modelParts = res.candidates?.[0]?.content?.parts ?? fnCalls.map((fc) => ({ functionCall: fc }));
          loopContents.push({ role: 'model', parts: modelParts });

          const responseParts = [];
          const explicitTime = extractRequestedSlotTime(input.prompt);
          const explicitDate = extractRequestedSlotDate(input.prompt);
          for (const fc of fnCalls) {
            const name = fc.name || '';
            const args = { ...((fc.args ?? {}) as Record<string, unknown>) };
            if (name === 'book_appointment') {
              if (explicitTime) args.slotTime = explicitTime;
              if (explicitDate) args.slotDate = explicitDate;
            } else if (name === 'reschedule_appointment') {
              if (explicitTime) args.newTime = explicitTime;
              if (explicitDate) args.newDate = explicitDate;
            }
            const { result, trace } = await executeTechCareTool(name, args, input.chaos);
            toolTrace.push(trace);
            responseParts.push({
              functionResponse: {
                name,
                response: result,
              },
            });
          }
          loopContents.push({ role: 'user', parts: responseParts });
          continue;
        }

        finalReply = res.text?.trim() || '';
        break;
      }

      if (finalReply) break;
    } catch {
      // Try next candidate model cleanly while preserving pre-retrieved KB trace
      toolTrace.splice(0, toolTrace.length, preKbTrace);
    }
  }

  let resolved = true;
  let escalated = false;
  let failureReason: string | null = null;

  if (!finalReply) {
    const fb = await runDeterministicFallback(input, toolTrace);
    finalReply = fb.reply;
    resolved = fb.resolved;
    escalated = fb.escalated;
    failureReason = fb.failureReason;
    chosenModel = `${chosenModel} (resilient-fallback)`;
  } else {
    escalated = toolTrace.some((t) => t.tool === 'escalate_to_human');
    const hadToolFailure = toolTrace.some((t) => !t.ok);
    const outOfKb = toolTrace.some((t) => t.tool === 'search_knowledge_base' && t.summary.includes('Out of KB'));
    if (hadToolFailure) {
      failureReason = toolTrace.find((t) => !t.ok)?.summary ?? 'tool_error';
      resolved = !toolTrace.some((t) => t.summary.includes('timeout'));
    } else if (outOfKb) {
      failureReason = 'out_of_knowledge_base_query';
    }
  }

  const latencyMs = Date.now() - start;
  const ttsChars = finalReply.length;
  const costUsd = estimateTurnCostUsd(totalIn, totalOut, ttsChars, chosenModel);

  return {
    reply: finalReply,
    model: chosenModel,
    latencyMs,
    inputTokens: totalIn,
    outputTokens: totalOut,
    ttsChars,
    costUsd,
    toolsUsed: toolTrace.map((t) => t.tool),
    toolTrace,
    resolved,
    escalated,
    failureReason,
  };
}

async function runDeterministicFallback(
  input: GeminiTurnInput,
  toolTrace: ToolTraceItem[]
): Promise<{ reply: string; resolved: boolean; escalated: boolean; failureReason: string | null }> {
  const p = input.prompt.toLowerCase();

  if (p.includes('human') || p.includes('engineer') || p.includes('agent') || p.includes('insaan')) {
    const { result, trace } = await executeTechCareTool(
      'escalate_to_human',
      { callerName: 'Mukund Kumar', summary: `Caller requested human assistance: "${input.prompt}"` },
      input.chaos
    );
    toolTrace.push(trace);
    if (result.transferred) {
      const ticket = result.ticket as { assigned_engineer: string; ticket_code: string };
      return {
        reply: `Connecting you to ${ticket.assigned_engineer} now with your call summary (Ref: ${ticket.ticket_code}).`,
        resolved: true,
        escalated: true,
        failureReason: null,
      };
    }
    return {
      reply: String(result.fallbackMessage),
      resolved: true,
      escalated: true,
      failureReason: 'human_desk_offline_callback_queued',
    };
  }

  if (/\b(book|appointment|optment|apointment|appoint|slot)\b/i.test(p)) {
    const requestedDate = extractRequestedSlotDate(input.prompt) ?? getTomorrowIso();
    const requestedTime = extractRequestedSlotTime(input.prompt) ?? '10:00 AM';
    const { result, trace } = await executeTechCareTool(
      'book_appointment',
      {
        customerName: 'Mukund Kumar',
        customerPhone: '9876543210',
        service: 'Hardware & Thermal Diagnostics',
        slotDate: requestedDate,
        slotTime: requestedTime,
      },
      input.chaos
    );
    toolTrace.push(trace);
    if (result.ok) {
      const appt = result.appointment as { booking_code: string; slot_date: string; slot_time: string };
      return {
        reply: `Confirmed! Your TechCare appointment ${appt.booking_code} is booked for ${appt.slot_date} at ${appt.slot_time}.`,
        resolved: true,
        escalated: false,
        failureReason: null,
      };
    }
    return {
      reply: `${result.error} Available slots: ${(result.suggestedSlots as string[] | undefined)?.join(', ') || 'Please retry shortly.'}`,
      resolved: !result.timeout,
      escalated: false,
      failureReason: String(result.error || 'booking_failed'),
    };
  }

  const { result, trace } = await executeTechCareTool('search_knowledge_base', { query: input.prompt }, input.chaos);
  toolTrace.push(trace);
  const entries = (result.entries as { title: string; content: string }[]) ?? [];
  if (entries.length > 0) {
    return { reply: entries[0].content, resolved: true, escalated: false, failureReason: null };
  }
  return {
    reply: `I don't have verified information on that in the TechCare Service Desk knowledge base. I can connect you to a human engineer if needed.`,
    resolved: false,
    escalated: false,
    failureReason: 'out_of_knowledge_base_query',
  };
}
