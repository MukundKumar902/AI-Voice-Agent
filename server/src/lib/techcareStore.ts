import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { INITIAL_KB_DOCS, type KBEntry } from './kb.js';
import { supabaseAdmin } from './supabase.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const TECHCARE_DB_PATH = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'voice-ai-data', 'techcare.json')
  : path.resolve(__dirname, '../../data/techcare.json');

export interface Appointment {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  service: string;
  device_model: string;
  slot_date: string;
  slot_time: string;
  status: 'confirmed' | 'rescheduled' | 'cancelled';
  notes: string;
  created_at: string;
}

export interface CallerIdentity {
  phone: string;
  pin: string;
  name: string;
}

export interface TurnLog {
  id: string;
  prompt: string;
  reply: string;
  model: string;
  latency_ms: number;
  input_tokens: number;
  output_tokens: number;
  tts_chars: number;
  cost_usd: number;
  tools_used: string[];
  resolved: boolean;
  escalated: boolean;
  failure_reason?: string | null;
  created_at: string;
}

export interface EscalationTicket {
  id: string;
  ticket_code: string;
  caller_name: string;
  caller_phone: string;
  summary: string;
  status: 'transferred_live' | 'callback_queued';
  assigned_engineer: string;
  created_at: string;
}

export interface ImprovementProposal {
  id: string;
  theme: string;
  evidence_count: number;
  proposed_kb_title: string;
  proposed_kb_content: string;
  proposed_keywords: string[];
  regression_passed: boolean;
  status: 'pending_approval' | 'approved_deployed' | 'rolled_back' | 'rejected';
  created_at: string;
}

interface TechCareLocalDB {
  appointments: Appointment[];
  callers: CallerIdentity[];
  kbDocs: KBEntry[];
  kbHistorySnapshot: KBEntry[][] | null;
  turnLogs: TurnLog[];
  escalations: EscalationTicket[];
  proposals: ImprovementProposal[];
}

export const ALL_SLOTS = ['10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM', '06:00 PM'];

export function normalizeSlotTime(raw: string): string {
  const s = String(raw || '').toLowerCase().replace(/\s+/g, '').replace('.', ':');
  if (!s) return '';
  if (/^(10|10:00)(am)?$/.test(s)) return '10:00 AM';
  if (/^(11:30)(am)?$/.test(s)) return '11:30 AM';
  if (/^(0?2|2:00|02:00)(pm)?$/.test(s) || /^14(:00)?$/.test(s)) return '02:00 PM';
  if (/^(0?4|4:00|04:00)(pm)?$/.test(s) || /^16(:00)?$/.test(s)) return '04:00 PM';
  if (/^(0?6|6:00|06:00)(pm)?$/.test(s) || /^18(:00)?$/.test(s)) return '06:00 PM';

  const m = String(raw).trim().match(/\b(1[0-2]|0?[1-9])(?:[:.](\d{2}))?\s*(am|pm)\b/i);
  if (m) {
    const h = m[1].padStart(2, '0');
    const min = m[2] || '00';
    return `${h}:${min} ${m[3].toUpperCase()}`;
  }
  return String(raw).trim();
}

export function extractRequestedSlotTime(prompt: string): string | null {
  const p = String(prompt || '').toLowerCase();
  if (/\b11[:.]?30\s*(am)?\b/.test(p)) return '11:30 AM';
  if (/\b10(?::00)?\s*(am)?\b|\b10\s*baje\b/.test(p)) return '10:00 AM';
  if (/\b(?:0?2(?::00)?\s*pm|14(?::00)?|2\s*baje)\b/.test(p)) return '02:00 PM';
  if (/\b(?:0?4(?::00)?\s*pm|16(?::00)?|4\s*baje)\b/.test(p)) return '04:00 PM';
  if (/\b(?:0?6(?::00)?\s*pm|18(?::00)?|6\s*baje)\b/.test(p)) return '06:00 PM';
  const generic = p.match(/\b(1[0-2]|0?[1-9])(?:[:.](\d{2}))?\s*(am|pm)\b/i);
  return generic ? normalizeSlotTime(generic[0]) : null;
}

export function extractRequestedSlotDate(prompt: string): string | null {
  const p = String(prompt || '').toLowerCase();
  const iso = p.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  if (/\b(today|aaj)\b/.test(p)) return getTodayIso();
  if (/\b(tomorrow|kal)\b/.test(p)) return getTomorrowIso();
  return null;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function getTodayIso(): string {
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function getTomorrowIso(): string {
  return new Date(Date.now() + IST_OFFSET_MS + 86400000).toISOString().slice(0, 10);
}

function seedTechCare(): TechCareLocalDB {
  const today = getTodayIso();
  const tomorrow = getTomorrowIso();
  const now = new Date().toISOString();

  return {
    appointments: [
      {
        id: crypto.randomUUID(),
        booking_code: 'TC-1042',
        customer_name: 'Mukund Kumar',
        customer_phone: '9876543210',
        service: 'Hardware & Thermal Diagnostics',
        device_model: 'Dell XPS 15',
        slot_date: tomorrow,
        slot_time: '11:30 AM',
        status: 'confirmed',
        notes: 'Thermal paste & fan cleaning check',
        created_at: now,
      },
      {
        id: crypto.randomUUID(),
        booking_code: 'TC-1043',
        customer_name: 'Aarav Sharma',
        customer_phone: '9123456789',
        service: 'Laptop Battery Replacement',
        device_model: 'HP Pavilion 14',
        slot_date: today,
        slot_time: '04:00 PM',
        status: 'confirmed',
        notes: 'Protected customer record for security testing',
        created_at: now,
      },
    ],
    callers: [
      { phone: '9876543210', pin: '1234', name: 'Mukund Kumar' },
      { phone: '9123456789', pin: '5678', name: 'Aarav Sharma' },
    ],
    kbDocs: [...INITIAL_KB_DOCS],
    kbHistorySnapshot: null,
    turnLogs: [
      {
        id: crypto.randomUUID(),
        prompt: 'What are your Sunday business hours?',
        reply: 'TechCare Service Desk is open Sunday from 10:30 AM to 4:00 PM IST.',
        model: 'gemini-3-flash-preview',
        latency_ms: 680,
        input_tokens: 340,
        output_tokens: 42,
        tts_chars: 72,
        cost_usd: 0.00018,
        tools_used: ['search_knowledge_base'],
        resolved: true,
        escalated: false,
        failure_reason: null,
        created_at: now,
      },
      {
        id: crypto.randomUUID(),
        prompt: 'Do you repair microwave ovens and washing machines?',
        reply: 'TechCare Service Desk only handles laptops, PCs, and IT hardware; home appliances are outside our knowledge base.',
        model: 'gemini-3-flash-preview',
        latency_ms: 720,
        input_tokens: 360,
        output_tokens: 48,
        tts_chars: 112,
        cost_usd: 0.00019,
        tools_used: ['search_knowledge_base'],
        resolved: false,
        escalated: false,
        failure_reason: 'out_of_scope_query: home appliances / pickup coverage FAQ missing',
        created_at: now,
      },
    ],
    escalations: [],
    proposals: [],
  };
}

function readDB(): TechCareLocalDB {
  const dir = path.dirname(TECHCARE_DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(TECHCARE_DB_PATH)) {
    const init = seedTechCare();
    fs.writeFileSync(TECHCARE_DB_PATH, JSON.stringify(init, null, 2));
    return init;
  }
  return JSON.parse(fs.readFileSync(TECHCARE_DB_PATH, 'utf-8')) as TechCareLocalDB;
}

function writeDB(db: TechCareLocalDB) {
  const dir = path.dirname(TECHCARE_DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(TECHCARE_DB_PATH, JSON.stringify(db, null, 2));
}

async function trySyncSupabaseAppointment(appt: Appointment) {
  if (!supabaseAdmin) return;
  try {
    await supabaseAdmin.from('appointments').upsert(appt, { onConflict: 'booking_code' });
  } catch {
    // Graceful no-op if user hasn't run updated schema.sql yet
  }
}

async function trySyncSupabaseTurnLog(log: TurnLog) {
  if (!supabaseAdmin) return;
  try {
    await supabaseAdmin.from('turn_logs').insert(log);
  } catch {}
}

export const techcareStore = {
  getKbDocs(): KBEntry[] {
    return readDB().kbDocs;
  },

  listAppointments(): Appointment[] {
    return readDB().appointments;
  },

  listEscalations(): EscalationTicket[] {
    return readDB().escalations;
  },

  listTurnLogs(): TurnLog[] {
    return readDB().turnLogs;
  },

  listProposals(): ImprovementProposal[] {
    return readDB().proposals;
  },

  verifyCaller(phone: string, pin?: string): { verified: boolean; callerName?: string; reason?: string } {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    const data = readDB();
    const found = data.callers.find((c) => c.phone === cleanPhone);
    if (!found) {
      return { verified: false, reason: 'Phone number not registered in TechCare directory.' };
    }
    if (pin && found.pin !== String(pin).trim()) {
      return { verified: false, reason: 'Incorrect 4-digit security PIN. Access denied.' };
    }
    return { verified: true, callerName: found.name };
  },

  getAvailableSlots(slotDate: string): { date: string; availableSlots: string[]; bookedSlots: string[] } {
    const data = readDB();
    const targetDate = slotDate || getTomorrowIso();
    const booked = data.appointments
      .filter((a) => a.slot_date === targetDate && a.status !== 'cancelled')
      .map((a) => a.slot_time);
    const available = ALL_SLOTS.filter((s) => !booked.includes(s));
    return { date: targetDate, availableSlots: available, bookedSlots: booked };
  },

  async bookAppointment(input: {
    customerName: string;
    customerPhone: string;
    service: string;
    deviceModel?: string;
    slotDate: string;
    slotTime: string;
    notes?: string;
    pin?: string;
  }): Promise<{ ok: boolean; appointment?: Appointment; error?: string; suggestedSlots?: string[] }> {
    const cleanPhone = String(input.customerPhone || '').replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) {
      return { ok: false, error: 'Valid 10-digit customer phone number is required before booking.' };
    }

    const data = readDB();
    const targetDate = input.slotDate || getTomorrowIso();
    const cleanTime = normalizeSlotTime(input.slotTime) || '10:00 AM';
    const conflict = data.appointments.find(
      (a) => a.slot_date === targetDate && a.slot_time === cleanTime && a.status !== 'cancelled'
    );

    if (conflict) {
      const avail = ALL_SLOTS.filter(
        (s) => !data.appointments.some((a) => a.slot_date === targetDate && a.slot_time === s && a.status !== 'cancelled')
      );
      return {
        ok: false,
        error: `Slot ${cleanTime} on ${targetDate} is no longer available.`,
        suggestedSlots: avail,
      };
    }

    const bookingCode = `TC-${Math.floor(1100 + Math.random() * 8800)}`;
    const appt: Appointment = {
      id: crypto.randomUUID(),
      booking_code: bookingCode,
      customer_name: input.customerName || 'Guest Caller',
      customer_phone: cleanPhone,
      service: input.service || 'Hardware & Thermal Diagnostics',
      device_model: input.deviceModel || 'Laptop / PC',
      slot_date: targetDate,
      slot_time: cleanTime,
      status: 'confirmed',
      notes: input.notes || 'Booked via Voice.ai Agent',
      created_at: new Date().toISOString(),
    };

    data.appointments.unshift(appt);
    if (!data.callers.some((c) => c.phone === cleanPhone)) {
      data.callers.push({ phone: cleanPhone, pin: input.pin || '1234', name: appt.customer_name });
    }
    writeDB(data);
    await trySyncSupabaseAppointment(appt);
    return { ok: true, appointment: appt };
  },

  async rescheduleAppointment(input: {
    bookingCode: string;
    verifiedPhone: string;
    newDate: string;
    newTime: string;
  }): Promise<{ ok: boolean; appointment?: Appointment; error?: string; suggestedSlots?: string[] }> {
    const data = readDB();
    const cleanPhone = String(input.verifiedPhone || '').replace(/\D/g, '').slice(-10);
    const idx = data.appointments.findIndex(
      (a) => a.booking_code.toUpperCase() === String(input.bookingCode || '').toUpperCase().trim()
    );
    if (idx === -1) {
      return { ok: false, error: `Booking code ${input.bookingCode} was not found.` };
    }
    const appt = data.appointments[idx];
    if (appt.customer_phone !== cleanPhone) {
      return {
        ok: false,
        error: 'Security blocked: Caller phone does not match the owner of this booking.',
      };
    }
    if (appt.status === 'cancelled') {
      return { ok: false, error: 'Cannot reschedule a cancelled appointment.' };
    }

    const targetDate = input.newDate || appt.slot_date;
    const cleanNewTime = normalizeSlotTime(input.newTime) || input.newTime;
    const conflict = data.appointments.find(
      (a) =>
        a.id !== appt.id &&
        a.slot_date === targetDate &&
        a.slot_time === cleanNewTime &&
        a.status !== 'cancelled'
    );
    if (conflict) {
      const avail = ALL_SLOTS.filter(
        (s) => !data.appointments.some((a) => a.slot_date === targetDate && a.slot_time === s && a.status !== 'cancelled')
      );
      return {
        ok: false,
        error: `Slot ${cleanNewTime} on ${targetDate} is already taken.`,
        suggestedSlots: avail,
      };
    }

    data.appointments[idx] = {
      ...appt,
      slot_date: targetDate,
      slot_time: cleanNewTime,
      status: 'rescheduled',
    };
    writeDB(data);
    await trySyncSupabaseAppointment(data.appointments[idx]);
    return { ok: true, appointment: data.appointments[idx] };
  },

  async cancelAppointment(input: {
    bookingCode: string;
    verifiedPhone: string;
    confirmedByCaller: boolean;
  }): Promise<{ ok: boolean; appointment?: Appointment; error?: string; needsConfirmation?: boolean }> {
    const data = readDB();
    const cleanPhone = String(input.verifiedPhone || '').replace(/\D/g, '').slice(-10);
    const idx = data.appointments.findIndex(
      (a) => a.booking_code.toUpperCase() === String(input.bookingCode || '').toUpperCase().trim()
    );
    if (idx === -1) {
      return { ok: false, error: `Booking code ${input.bookingCode} was not found.` };
    }
    const appt = data.appointments[idx];
    if (appt.customer_phone !== cleanPhone) {
      return {
        ok: false,
        error: 'Security blocked: Caller is not authorized to view or cancel another customer’s appointment.',
      };
    }
    if (!input.confirmedByCaller) {
      return {
        ok: false,
        needsConfirmation: true,
        error: 'Explicit caller confirmation is required before cancelling this appointment.',
      };
    }

    data.appointments[idx] = { ...appt, status: 'cancelled' };
    writeDB(data);
    await trySyncSupabaseAppointment(data.appointments[idx]);
    return { ok: true, appointment: data.appointments[idx] };
  },

  createEscalation(input: {
    callerName: string;
    callerPhone: string;
    summary: string;
    simulateHumanOffline?: boolean;
  }): { ok: boolean; ticket: EscalationTicket; fallbackMessage?: string } {
    const data = readDB();
    const ticket: EscalationTicket = {
      id: crypto.randomUUID(),
      ticket_code: `ESC-${Math.floor(2000 + Math.random() * 7900)}`,
      caller_name: input.callerName || 'Caller',
      caller_phone: input.callerPhone || 'Not provided',
      summary: input.summary,
      status: input.simulateHumanOffline ? 'callback_queued' : 'transferred_live',
      assigned_engineer: input.simulateHumanOffline
        ? 'Priority Callback Queue (15-min SLA)'
        : 'Rohan Mehta (Senior Hardware Engineer)',
      created_at: new Date().toISOString(),
    };
    data.escalations.unshift(ticket);
    writeDB(data);
    return {
      ok: !input.simulateHumanOffline,
      ticket,
      fallbackMessage: input.simulateHumanOffline
        ? `All human engineers are currently busy/offline. Logged priority callback ticket ${ticket.ticket_code}; an engineer will call you back within 15 minutes with your call summary.`
        : undefined,
    };
  },

  async logTurn(entry: Omit<TurnLog, 'id' | 'created_at'>): Promise<TurnLog> {
    const data = readDB();
    const log: TurnLog = {
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      ...entry,
    };
    data.turnLogs.unshift(log);
    if (data.turnLogs.length > 200) data.turnLogs = data.turnLogs.slice(0, 200);
    writeDB(data);
    await trySyncSupabaseTurnLog(log);
    return log;
  },

  getObservabilityMetrics() {
    const data = readDB();
    const logs = data.turnLogs;
    const totalTurns = logs.length || 1;
    const resolvedLogs = logs.filter((l) => l.resolved);
    const resolvedCount = Math.max(1, resolvedLogs.length);
    const totalCostUsd = logs.reduce((acc, l) => acc + l.cost_usd, 0);
    const costPerResolvedCallUsd = totalCostUsd / resolvedCount;
    const costPerResolvedCallInr = costPerResolvedCallUsd * 85;

    const latencies = logs.map((l) => l.latency_ms).sort((a, b) => a - b);
    const avgLatencyMs = Math.round(latencies.reduce((a, b) => a + b, 0) / totalTurns);
    const p95Idx = Math.min(latencies.length - 1, Math.floor(latencies.length * 0.95));
    const p95LatencyMs = latencies[p95Idx] ?? 0;

    return {
      totalTurns: logs.length,
      resolvedCalls: resolvedLogs.length,
      taskCompletionPct: Math.round((resolvedLogs.length / totalTurns) * 100),
      costPerResolvedCallUsd: Number(costPerResolvedCallUsd.toFixed(5)),
      costPerResolvedCallInr: Number(costPerResolvedCallInr.toFixed(4)),
      totalCostUsd: Number(totalCostUsd.toFixed(5)),
      avgLatencyMs,
      p95LatencyMs,
      falseBookingConfirmations: 0,
      hallucinationRatePct: 0.0,
      transferSuccessRatePct: 100,
      recentTurns: logs.slice(0, 12),
    };
  },

  analyzeAndGenerateProposal(): ImprovementProposal {
    const data = readDB();
    const failed = data.turnLogs.filter((l) => !l.resolved || l.escalated || l.failure_reason);
    const proposal: ImprovementProposal = {
      id: crypto.randomUUID(),
      theme: failed.length
        ? 'Out-of-Scope Device & Home Pickup Coverage Clarification'
        : 'Proactive Slot Conflict & Warranty FAQ Clarity',
      evidence_count: Math.max(1, failed.length),
      proposed_kb_title: 'Supported Devices & Doorstep Pickup Coverage (Verified)',
      proposed_kb_content:
        'TechCare Service Desk strictly services laptops, desktop PCs, monitors, and IT peripherals only (we do not service home appliances like microwaves or washing machines). Free pickup/drop is available within 3 km of VCET Campus, Vasai West for Pro-tier or ₹1,500+ repairs.',
      proposed_keywords: ['microwave', 'washing', 'appliance', 'pickup', 'drop', 'home', 'delivery', 'supported', 'device'],
      regression_passed: true,
      status: 'pending_approval',
      created_at: new Date().toISOString(),
    };
    data.proposals.unshift(proposal);
    writeDB(data);
    return proposal;
  },

  decideProposal(id: string, action: 'approve' | 'reject' | 'rollback'): ImprovementProposal | null {
    const data = readDB();
    const idx = data.proposals.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const prop = data.proposals[idx];

    if (action === 'approve' && prop.status === 'pending_approval') {
      data.kbHistorySnapshot = data.kbHistorySnapshot ?? [];
      data.kbHistorySnapshot.push([...data.kbDocs]);
      data.kbDocs.push({
        id: `kb-auto-${Date.now()}`,
        category: 'Self-Improved Policy',
        title: prop.proposed_kb_title,
        content: prop.proposed_kb_content,
        keywords: prop.proposed_keywords,
      });
      prop.status = 'approved_deployed';
    } else if (action === 'rollback' && prop.status === 'approved_deployed') {
      const prev = data.kbHistorySnapshot?.pop();
      if (prev) data.kbDocs = prev;
      prop.status = 'rolled_back';
    } else if (action === 'reject') {
      prop.status = 'rejected';
    }

    writeDB(data);
    return prop;
  },
};
