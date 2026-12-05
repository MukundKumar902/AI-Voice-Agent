import { env, capabilities } from '../config/env.js';

interface ChatContent {
  role: 'user' | 'model';
  parts: Record<string, unknown>[];
}
import { searchKnowledgeBase } from './kb.js';
import {
  executeTechCareTool,
  GEMINI_FUNCTION_DECLARATIONS,
  type ChaosConfig,
  type ToolTraceItem,
} from './techcareTools.js';
import {
  extractAllTimes,
  extractRequestedSlotDate,
  extractRequestedSlotTime,
  extractRequestedTimeRange,
  getTodayIso,
  getTomorrowIso,
  parseTimeToMinutes,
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
      ? ['gemini-flash-lite-latest', 'gemini-3-flash-preview']
      : ['gemini-flash-lite-latest', 'gemini-3-flash-preview'];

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
    `1. Always obey the PRIMARY AGENT INSTRUCTIONS, Personality, Preferred Language (${input.language}), and the caller's exact instructions in every response.`,
    isTechCareAgent || isTechCareQuery
      ? `2. TECHCARE KB GROUNDING: Answer TechCare business/hours/pricing/repair/policy questions ONLY from the verified KB entries above (or search_knowledge_base). If NO_KB_MATCH on a business/service question, explicitly say it is outside TechCare's approved knowledge base — NEVER invent facts.`
      : `2. Answer general queries helpfully within your PRIMARY AGENT INSTRUCTIONS. If the user asks about TechCare Service Desk hours, pricing, warranty, or bookings, call search_knowledge_base or appointment tools first.`,
    `3. NEVER confirm a booking, reschedule, or cancellation unless the corresponding backend tool returns ok: true. If a tool returns timeout: true or conflict: true, apologize clearly, explain the error, and offer available suggested slots or human callback.`,
    `4. CHECK AVAILABILITY BEFORE BOOKING (STRICT): Before calling book_appointment, ALWAYS call check_available_slots FIRST (pass slotDate=${tomorrow} for tomorrow/kal or ${today} for today/aaj, plus requestedTime if user gave a specific time, OR startTime/endTime if user gave a time period like morning/afternoon/evening or "10am to 2pm").`,
    `   - Availability-only query ("check availability", "slot khali hai kya", "morning/2pm to 5pm slots"): ONLY call check_available_slots and tell the caller which slots are open — do NOT book.`,
    `   - Specific time booking ("kal 10am", "kal 3pm"): Check with check_available_slots(slotDate, requestedTime). Book ONLY if requestedTimeAvailable=true using that EXACT date and time. If unavailable, NEVER substitute another slot like 02:00 PM — inform the caller and offer open availableSlots.`,
    `   - Time-period booking ("kal 10am se 2pm ke beech book karo", "morning me book karo"): Call check_available_slots(slotDate, startTime, endTime). If matchingSlotsInPeriod has open slots, book the first open slot inside matchingSlotsInPeriod (or ask if they have a preference); if none in that period are open, clearly tell them that window is full and list other open slots.`,
    `   - Booking without a chosen time ("mujhe kal appointment book karna hai"): Call check_available_slots first, tell the caller which slots are open, and ask which time they want.`,
    `5. SECURITY & PHONE RESOLUTION: Before viewing, rescheduling, or cancelling any appointment, verify the caller phone number (from caller prompt/history, or Mukund demo account 9876543210 if the caller did not specify a number during demo chat — ONLY after ensuring it does not belong to another customer's TC-xxxx like TC-1043). Always block cross-customer access.`,
    `6. DESTRUCTIVE CONFIRMATION & CANCELLATION: Understand English, Hindi, and Hinglish cancel/reschedule requests ("kal 10am wala cancel kar do", "cancel my appointment"). Locate the booking via bookingCode OR (verifiedPhone + slotDate + slotTime) OR caller's active booking. First call cancel_appointment(confirmedByCaller=false) or ask the caller to confirm citing [TC-xxxx], date, and time. Once the caller replies yes/haan/confirm/kar do, immediately call cancel_appointment with confirmedByCaller=true and the same bookingCode/slotDate/slotTime.`,
    `7. HUMAN ESCALATION: If the caller asks to speak to a human/engineer, call escalate_to_human with a concise summary. If transferred=false, relay the fallback callback ticket code cleanly.`,
    `8. NATURAL VOICE STYLE: Respond in warm, natural human spoken phrasing (1-3 crisp sentences, zero markdown symbols or bullet lists) matching English, Hindi, or Hinglish naturally.`,
  ].join('\n');

  const contents: ChatContent[] = (input.history ?? []).slice(-6).map((m) => ({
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
      const loopContents: ChatContent[] = [...contents];
      for (let step = 0; step < 4; step++) {
        const generationConfig: Record<string, unknown> = { temperature: 0.2 };
        if (!model.includes('lite')) {
          generationConfig.thinkingConfig = { thinkingBudget: 0 };
        }
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
        const httpRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(8500),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: loopContents,
            tools: [{ functionDeclarations: GEMINI_FUNCTION_DECLARATIONS }],
            generationConfig,
          }),
        });
        if (!httpRes.ok) {
          const errText = await httpRes.text();
          throw new Error(`Gemini HTTP ${httpRes.status} on ${model}: ${errText.slice(0, 200)}`);
        }
        const res = (await httpRes.json()) as {
          candidates?: Array<{ content?: { parts?: Record<string, unknown>[] } }>;
          usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
        };

        totalIn += res.usageMetadata?.promptTokenCount ?? 280;
        totalOut += res.usageMetadata?.candidatesTokenCount ?? 65;

        const rawParts = res.candidates?.[0]?.content?.parts ?? [];
        const fnParts = rawParts.filter(
          (p): p is { functionCall: { id?: string; name?: string; args?: Record<string, unknown> } } =>
            Boolean(p && typeof p === 'object' && 'functionCall' in p && p.functionCall)
        );
        if (fnParts.length > 0) {
          // Preserve raw parts verbatim (including thoughtSignature) so multi-turn Gemini tool calls succeed.
          loopContents.push({ role: 'model', parts: rawParts });

          const responseParts: Record<string, unknown>[] = [];
          const explicitRange = extractRequestedTimeRange(input.prompt);
          const explicitTime = extractRequestedSlotTime(input.prompt);
          const allTimes = extractAllTimes(input.prompt);
          const explicitDate = extractRequestedSlotDate(input.prompt);
          const phoneInPrompt = input.prompt.match(/\b(\d{10})\b/)?.[1];
          const historyText = (input.history ?? []).map((m) => m.text).join(' ');
          const phoneInHistory = historyText.match(/\b(\d{10})\b/)?.[1];
          const resolvedPhone = phoneInPrompt || phoneInHistory || input.chaos?.callerVerifiedPhone || '9876543210';
          const lastAiMsg =
            [...(input.history ?? [])].reverse().find((m) => m.sender === 'ai')?.text ?? '';
          const lastAiCode = lastAiMsg.match(/\b(TC-\d{3,6})\b/i)?.[1]?.toUpperCase();

          for (const part of fnParts) {
            const fc = part.functionCall;
            const name = fc.name || '';
            const args = { ...(fc.args ?? {}) };

            if (name === 'check_available_slots') {
              if (explicitDate && !args.slotDate) args.slotDate = explicitDate;
              if (explicitRange) {
                if (!args.startTime) args.startTime = explicitRange.startTime;
                if (!args.endTime) args.endTime = explicitRange.endTime;
              } else if (explicitTime && !args.requestedTime) {
                args.requestedTime = explicitTime;
              }
            } else if (name === 'book_appointment') {
              if (!explicitRange && explicitTime) args.slotTime = explicitTime;
              if (explicitDate) args.slotDate = explicitDate;
              const rawPhone = String(args.customerPhone || '').replace(/\D/g, '');
              if (rawPhone.length < 10) args.customerPhone = resolvedPhone;

              // Enforce check-before-book: always verify availability first if the model skipped check_available_slots
              let availResult: Record<string, unknown> | undefined;
              if (!toolTrace.some((t) => t.tool === 'check_available_slots')) {
                const checkArgs: Record<string, unknown> = {
                  slotDate: String(args.slotDate || getTomorrowIso()),
                  ...(explicitRange
                    ? { startTime: explicitRange.startTime, endTime: explicitRange.endTime }
                    : { requestedTime: String(args.slotTime || '') }),
                };
                const avail = await executeTechCareTool('check_available_slots', checkArgs, input.chaos);
                toolTrace.push(avail.trace);
                availResult = avail.result;
              }

              // If user asked for a time period without a fixed minute-exact slot, ensure booked time stays inside that window
              if (explicitRange && !explicitTime) {
                const periodCheck =
                  availResult ??
                  (
                    await executeTechCareTool(
                      'check_available_slots',
                      {
                        slotDate: String(args.slotDate || getTomorrowIso()),
                        startTime: explicitRange.startTime,
                        endTime: explicitRange.endTime,
                      },
                      input.chaos
                    )
                  ).result;
                const matching = (periodCheck.matchingSlotsInPeriod as string[] | undefined) ?? [];
                const requestedMins = parseTimeToMinutes(String(args.slotTime || ''));
                const startMins = parseTimeToMinutes(explicitRange.startTime) ?? 0;
                const endMins = parseTimeToMinutes(explicitRange.endTime) ?? 1440;
                const chosenInPeriod =
                  requestedMins !== null && requestedMins >= startMins && requestedMins <= endMins &&
                  matching.some((s) => parseTimeToMinutes(s) === requestedMins);

                if (!chosenInPeriod && matching.length > 0) {
                  args.slotTime = matching[0];
                } else if (matching.length === 0 && periodCheck.ok !== false) {
                  const blockedResult = {
                    ok: false,
                    conflict: true,
                    error: `No free slots available between ${explicitRange.startTime} and ${explicitRange.endTime} on ${String(args.slotDate || getTomorrowIso())}.`,
                    suggestedSlots: (periodCheck.availableSlots as string[] | undefined) ?? [],
                  };
                  toolTrace.push({
                    tool: name,
                    via: 'MCP',
                    args,
                    ok: false,
                    summary: `Period unavailable (${explicitRange.startTime}-${explicitRange.endTime})`,
                    durationMs: 1,
                  });
                  responseParts.push({
                    functionResponse: {
                      ...(fc.id ? { id: fc.id } : {}),
                      name,
                      response: blockedResult,
                    },
                  });
                  continue;
                }
              }
            } else if (name === 'reschedule_appointment') {
              const rawPhone = String(args.verifiedPhone || '').replace(/\D/g, '');
              if (rawPhone.length < 10) args.verifiedPhone = resolvedPhone;
              if (allTimes.length >= 2) {
                if (!args.oldTime) args.oldTime = allTimes[0];
                args.newTime = allTimes[allTimes.length - 1];
              } else if (explicitTime) {
                args.newTime = explicitTime;
              }
              if (explicitDate) args.newDate = explicitDate;
            } else if (name === 'cancel_appointment') {
              const rawPhone = String(args.verifiedPhone || '').replace(/\D/g, '');
              if (rawPhone.length < 10) args.verifiedPhone = resolvedPhone;
              if (explicitTime && !args.slotTime) args.slotTime = explicitTime;
              if (explicitDate && !args.slotDate) args.slotDate = explicitDate;
              if (!args.bookingCode && !args.slotTime) {
                if (lastAiCode) args.bookingCode = lastAiCode;
                const histDate = extractRequestedSlotDate(lastAiMsg);
                const histTime = extractRequestedSlotTime(lastAiMsg);
                if (histDate && !args.slotDate) args.slotDate = histDate;
                if (histTime && !args.slotTime) args.slotTime = histTime;
              }
            }

            const { result, trace } = await executeTechCareTool(name, args, input.chaos);
            toolTrace.push(trace);
            responseParts.push({
              functionResponse: {
                ...(fc.id ? { id: fc.id } : {}),
                name,
                response: result,
              },
            });
          }
          loopContents.push({ role: 'user', parts: responseParts });
          continue;
        }

        finalReply = rawParts
          .map((p) => (typeof p.text === 'string' ? p.text : ''))
          .join('')
          .trim();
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
  const phoneInPrompt = input.prompt.match(/\b(\d{10})\b/)?.[1];
  const historyPhone = (input.history ?? []).map((m) => m.text).join(' ').match(/\b(\d{10})\b/)?.[1];
  const bookingCodeInPrompt = input.prompt.match(/\b(TC-\d{3,6})\b/i)?.[1]?.toUpperCase();
  const callerPhone = phoneInPrompt || historyPhone || input.chaos?.callerVerifiedPhone || '9876543210';

  const lastAiMsg = [...(input.history ?? [])]
    .reverse()
    .find((m) => m.sender === 'ai')?.text ?? '';
  const pendingCancelCode = lastAiMsg.match(/\b(TC-\d{3,6})\b/i)?.[1]?.toUpperCase();
  const awaitingCancelConfirm =
    /confirm|cancel|radd|pakka/i.test(lastAiMsg) &&
    Boolean(pendingCancelCode || extractAllTimes(lastAiMsg).length > 0);
  const isAffirmative =
    /\b(yes|yeah|yep|haan|han|ha|confirm|sure|ok|okay|kar do|kardo|cancel it|proceed)\b/i.test(p) &&
    !/\b(no|nahi|mat|don't|do not|abort)\b/i.test(p);

  // 1. Follow-up confirmation turn for pending cancellation
  if (awaitingCancelConfirm && isAffirmative) {
    const histDate = extractRequestedSlotDate(lastAiMsg) ?? undefined;
    const histTime = extractRequestedSlotTime(lastAiMsg) ?? undefined;
    const { result, trace } = await executeTechCareTool(
      'cancel_appointment',
      {
        bookingCode: pendingCancelCode,
        verifiedPhone: callerPhone,
        slotDate: histDate,
        slotTime: histTime,
        confirmedByCaller: true,
      },
      input.chaos
    );
    toolTrace.push(trace);
    if (result.ok) {
      const appt = result.appointment as { booking_code: string; slot_date: string; slot_time: string };
      return {
        reply: `Cancelled! Your TechCare appointment ${appt.booking_code} for ${appt.slot_date} at ${appt.slot_time} has been cancelled.`,
        resolved: true,
        escalated: false,
        failureReason: null,
      };
    }
    return {
      reply: String(result.error || 'Could not cancel appointment.'),
      resolved: false,
      escalated: false,
      failureReason: String(result.error || 'cancel_failed'),
    };
  }

  // 2. Cancel intent (English + Hindi/Hinglish) — must run BEFORE booking check!
  if (/\b(cancel|cancle|cancell|radd|hata|delete|remove)\b/i.test(p)) {
    const requestedDate = extractRequestedSlotDate(input.prompt) ?? undefined;
    const requestedTime = extractRequestedSlotTime(input.prompt) ?? undefined;
    const explicitConfirm = /\b(confirm|confirmed|pakka|zaroor)\b/i.test(p);

    const { result, trace } = await executeTechCareTool(
      'cancel_appointment',
      {
        bookingCode: bookingCodeInPrompt,
        verifiedPhone: callerPhone,
        slotDate: requestedDate,
        slotTime: requestedTime,
        confirmedByCaller: explicitConfirm,
      },
      input.chaos
    );
    toolTrace.push(trace);

    if (result.ok) {
      const appt = result.appointment as { booking_code: string; slot_date: string; slot_time: string };
      return {
        reply: `Cancelled! Your TechCare appointment ${appt.booking_code} for ${appt.slot_date} at ${appt.slot_time} has been cancelled.`,
        resolved: true,
        escalated: false,
        failureReason: null,
      };
    }
    if (result.needsConfirmation && result.appointment) {
      const appt = result.appointment as { booking_code: string; slot_date: string; slot_time: string };
      const isHinglish = /\b(kar|kardo|kal|aaj|mera|meri|mujhe|wala|baje|haan|nahi)\b/i.test(p);
      return {
        reply: isHinglish
          ? `Mujhe aapka appointment ${appt.booking_code} (${appt.slot_date} at ${appt.slot_time}) mil gaya hai. Confirm karne ke liye bolein "Haan cancel kar do".`
          : `I found your appointment ${appt.booking_code} for ${appt.slot_date} at ${appt.slot_time}. Please say "Yes, cancel it" to confirm cancellation.`,
        resolved: true,
        escalated: false,
        failureReason: null,
      };
    }
    return {
      reply: String(result.error || 'Could not find a matching appointment to cancel.'),
      resolved: false,
      escalated: false,
      failureReason: String(result.error || 'cancel_blocked'),
    };
  }

  // 3. Reschedule intent (English + Hindi/Hinglish)
  if (/\b(reschedule|rescedule|shift|postpone|prepone|badal|change.*slot|change.*time)\b/i.test(p)) {
    const requestedDate = extractRequestedSlotDate(input.prompt) ?? getTomorrowIso();
    const times = extractAllTimes(input.prompt);
    const oldTime = times.length >= 2 ? times[0] : undefined;
    const requestedTime = times.length >= 2 ? times[times.length - 1] : (times[0] ?? '04:00 PM');
    const { result, trace } = await executeTechCareTool(
      'reschedule_appointment',
      {
        bookingCode: bookingCodeInPrompt,
        verifiedPhone: callerPhone,
        oldTime,
        newDate: requestedDate,
        newTime: requestedTime,
      },
      input.chaos
    );
    toolTrace.push(trace);
    if (result.ok) {
      const appt = result.appointment as { booking_code: string; slot_date: string; slot_time: string };
      return {
        reply: `Rescheduled! Your TechCare appointment ${appt.booking_code} is now moved to ${appt.slot_date} at ${appt.slot_time}.`,
        resolved: true,
        escalated: false,
        failureReason: null,
      };
    }
    return {
      reply: `${result.error}${Array.isArray(result.suggestedSlots) ? ` Open slots: ${result.suggestedSlots.join(', ')}.` : ''}`,
      resolved: false,
      escalated: false,
      failureReason: String(result.error || 'reschedule_failed'),
    };
  }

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

  const wantsAvailabilityOnly =
    /\b(available|availability|khali|free\s*slot|open\s*slot|kaunsa|kaunse|kya\s*time|slots?\s*(hai|hain)|check.*slot|check.*time)\b/i.test(p) &&
    !/\b(book|reserve|fix|schedule|karna hai|kar do|kardo|lagao)\b/i.test(p);

  if (wantsAvailabilityOnly) {
    const requestedDate = extractRequestedSlotDate(input.prompt) ?? getTomorrowIso();
    const requestedRange = extractRequestedTimeRange(input.prompt);
    const requestedTime = extractRequestedSlotTime(input.prompt);
    const { result, trace } = await executeTechCareTool(
      'check_available_slots',
      {
        slotDate: requestedDate,
        ...(requestedRange ? { startTime: requestedRange.startTime, endTime: requestedRange.endTime } : {}),
        ...(requestedTime ? { requestedTime } : {}),
      },
      input.chaos
    );
    toolTrace.push(trace);
    if (!result.ok) {
      return {
        reply: String(result.error || 'Could not check availability right now.'),
        resolved: false,
        escalated: false,
        failureReason: String(result.error || 'availability_failed'),
      };
    }
    const open = (result.availableSlots as string[] | undefined) ?? [];
    const inPeriod = (result.matchingSlotsInPeriod as string[] | undefined);
    if (requestedTime) {
      if (result.requestedTimeAvailable) {
        return {
          reply: `Yes, ${result.requestedTime} on ${requestedDate} is available! Would you like me to book it?`,
          resolved: true,
          escalated: false,
          failureReason: null,
        };
      }
      return {
        reply: `${result.note || `${requestedTime} is not available on ${requestedDate}.`} Available slots: ${open.join(', ') || 'None'}.`,
        resolved: true,
        escalated: false,
        failureReason: null,
      };
    }
    if (inPeriod && requestedRange) {
      return {
        reply: inPeriod.length
          ? `On ${requestedDate} between ${requestedRange.startTime} and ${requestedRange.endTime}, these slots are open: ${inPeriod.join(', ')}. Which slot should I book?`
          : `No slots are free between ${requestedRange.startTime} and ${requestedRange.endTime} on ${requestedDate}. Other open slots on ${requestedDate}: ${open.join(', ') || 'None'}.`,
        resolved: true,
        escalated: false,
        failureReason: null,
      };
    }
    return {
      reply: `Available slots on ${requestedDate}: ${open.join(', ') || 'None'}. Which time works best for you?`,
      resolved: true,
      escalated: false,
      failureReason: null,
    };
  }

  if (/\b(book|appointment|optment|apointment|appoint|slot)\b/i.test(p)) {
    const requestedDate = extractRequestedSlotDate(input.prompt) ?? getTomorrowIso();
    const requestedRange = extractRequestedTimeRange(input.prompt);
    const requestedTime = extractRequestedSlotTime(input.prompt);

    // Always check slot availability BEFORE booking
    const availCheck = await executeTechCareTool(
      'check_available_slots',
      {
        slotDate: requestedDate,
        ...(requestedRange ? { startTime: requestedRange.startTime, endTime: requestedRange.endTime } : {}),
        ...(requestedTime ? { requestedTime } : {}),
      },
      input.chaos
    );
    toolTrace.push(availCheck.trace);

    if (!availCheck.result.ok) {
      return {
        reply: String(availCheck.result.error || 'Calendar service timed out while checking slots. Please retry shortly.'),
        resolved: !availCheck.result.timeout,
        escalated: false,
        failureReason: String(availCheck.result.error || 'availability_timeout'),
      };
    }

    const open = (availCheck.result.availableSlots as string[] | undefined) ?? [];
    let targetSlot = requestedTime;

    if (requestedRange) {
      const inPeriod = (availCheck.result.matchingSlotsInPeriod as string[] | undefined) ?? [];
      if (inPeriod.length === 0) {
        return {
          reply: `Sorry, no slots are free between ${requestedRange.startTime} and ${requestedRange.endTime} on ${requestedDate}. Available slots: ${open.join(', ') || 'None'}.`,
          resolved: true,
          escalated: false,
          failureReason: 'period_unavailable',
        };
      }
      targetSlot = inPeriod[0];
    } else if (!targetSlot) {
      return {
        reply: `On ${requestedDate}, the open slots are: ${open.join(', ') || 'None'}. Please tell me which time slot you want to book.`,
        resolved: true,
        escalated: false,
        failureReason: null,
      };
    } else if (availCheck.result.requestedTimeAvailable === false) {
      return {
        reply: `${availCheck.result.note || `Slot ${targetSlot} on ${requestedDate} is unavailable.`} Available slots: ${open.join(', ') || 'None'}.`,
        resolved: true,
        escalated: false,
        failureReason: 'slot_unavailable',
      };
    }

    const { result, trace } = await executeTechCareTool(
      'book_appointment',
      {
        customerName: 'Mukund Kumar',
        customerPhone: callerPhone,
        service: 'Hardware & Thermal Diagnostics',
        slotDate: requestedDate,
        slotTime: targetSlot,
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
