import { Type, type FunctionDeclaration } from '@google/genai';
import { searchKnowledgeBase } from './kb.js';
import { getTomorrowIso, techcareStore } from './techcareStore.js';

export interface ChaosConfig {
  simulateTimeout?: boolean;
  simulateSlotConflict?: boolean;
  simulateHumanOffline?: boolean;
  callerVerifiedPhone?: string | null;
}

export interface ToolTraceItem {
  tool: string;
  via: 'MCP' | 'Internal';
  args: Record<string, unknown>;
  ok: boolean;
  summary: string;
  durationMs: number;
}

export const TECHCARE_MCP_TOOLS = [
  {
    name: 'search_knowledge_base',
    description:
      'Search approved TechCare Service Desk knowledge base for business hours, location, pricing, policies, and supported devices. Always call this before answering business questions.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'User question or topic keywords' },
      },
      required: ['query'],
    },
  },
  {
    name: 'verify_caller',
    description:
      'Verify caller identity using their 10-digit phone number and 4-digit security PIN before accessing, rescheduling, or cancelling any appointment.',
    inputSchema: {
      type: 'object',
      properties: {
        phone: { type: 'string', description: 'Caller 10-digit phone number' },
        pin: { type: 'string', description: 'Caller 4-digit security PIN' },
      },
      required: ['phone', 'pin'],
    },
  },
  {
    name: 'check_available_slots',
    description: 'Check real available appointment time slots for a date (YYYY-MM-DD).',
    inputSchema: {
      type: 'object',
      properties: {
        slotDate: { type: 'string', description: 'Target date in YYYY-MM-DD format' },
      },
      required: ['slotDate'],
    },
  },
  {
    name: 'book_appointment',
    description:
      'Book a TechCare appointment in the database. NEVER claim an appointment is booked unless this tool returns ok: true.',
    inputSchema: {
      type: 'object',
      properties: {
        customerName: { type: 'string' },
        customerPhone: { type: 'string', description: '10-digit phone number' },
        service: { type: 'string', description: 'Service name e.g. Hardware & Thermal Diagnostics' },
        deviceModel: { type: 'string', description: 'Laptop or PC model' },
        slotDate: { type: 'string', description: 'YYYY-MM-DD' },
        slotTime: { type: 'string', description: 'e.g. 10:00 AM, 11:30 AM, 02:00 PM, 04:00 PM, 06:00 PM' },
      },
      required: ['customerName', 'customerPhone', 'service', 'slotDate', 'slotTime'],
    },
  },
  {
    name: 'reschedule_appointment',
    description: 'Reschedule an existing appointment after verifying caller identity.',
    inputSchema: {
      type: 'object',
      properties: {
        bookingCode: { type: 'string', description: 'Booking code e.g. TC-1042' },
        verifiedPhone: { type: 'string', description: 'Verified caller phone number' },
        newDate: { type: 'string', description: 'New YYYY-MM-DD date' },
        newTime: { type: 'string', description: 'New time slot' },
      },
      required: ['bookingCode', 'verifiedPhone', 'newDate', 'newTime'],
    },
  },
  {
    name: 'cancel_appointment',
    description:
      'Cancel an existing appointment after verifying caller identity AND getting explicit verbal confirmation (confirmedByCaller=true).',
    inputSchema: {
      type: 'object',
      properties: {
        bookingCode: { type: 'string', description: 'Booking code e.g. TC-1042' },
        verifiedPhone: { type: 'string', description: 'Verified caller phone number' },
        confirmedByCaller: { type: 'boolean', description: 'Must be true only after caller explicitly confirms cancellation' },
      },
      required: ['bookingCode', 'verifiedPhone', 'confirmedByCaller'],
    },
  },
  {
    name: 'escalate_to_human',
    description:
      'Escalate call to a human TechCare engineer with a concise context summary, or queue a callback if human desk is offline.',
    inputSchema: {
      type: 'object',
      properties: {
        callerName: { type: 'string' },
        callerPhone: { type: 'string' },
        summary: { type: 'string', description: 'Concise summary of caller issue and actions tried' },
      },
      required: ['summary'],
    },
  },
] as const;

export const GEMINI_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'search_knowledge_base',
    description: TECHCARE_MCP_TOOLS[0].description,
    parameters: {
      type: Type.OBJECT,
      properties: { query: { type: Type.STRING } },
      required: ['query'],
    },
  },
  {
    name: 'verify_caller',
    description: TECHCARE_MCP_TOOLS[1].description,
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone: { type: Type.STRING },
        pin: { type: Type.STRING },
      },
      required: ['phone', 'pin'],
    },
  },
  {
    name: 'check_available_slots',
    description: TECHCARE_MCP_TOOLS[2].description,
    parameters: {
      type: Type.OBJECT,
      properties: { slotDate: { type: Type.STRING } },
      required: ['slotDate'],
    },
  },
  {
    name: 'book_appointment',
    description: TECHCARE_MCP_TOOLS[3].description,
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: { type: Type.STRING },
        customerPhone: { type: Type.STRING },
        service: { type: Type.STRING },
        deviceModel: { type: Type.STRING },
        slotDate: { type: Type.STRING },
        slotTime: { type: Type.STRING },
      },
      required: ['customerName', 'customerPhone', 'service', 'slotDate', 'slotTime'],
    },
  },
  {
    name: 'reschedule_appointment',
    description: TECHCARE_MCP_TOOLS[4].description,
    parameters: {
      type: Type.OBJECT,
      properties: {
        bookingCode: { type: Type.STRING },
        verifiedPhone: { type: Type.STRING },
        newDate: { type: Type.STRING },
        newTime: { type: Type.STRING },
      },
      required: ['bookingCode', 'verifiedPhone', 'newDate', 'newTime'],
    },
  },
  {
    name: 'cancel_appointment',
    description: TECHCARE_MCP_TOOLS[5].description,
    parameters: {
      type: Type.OBJECT,
      properties: {
        bookingCode: { type: Type.STRING },
        verifiedPhone: { type: Type.STRING },
        confirmedByCaller: { type: Type.BOOLEAN },
      },
      required: ['bookingCode', 'verifiedPhone', 'confirmedByCaller'],
    },
  },
  {
    name: 'escalate_to_human',
    description: TECHCARE_MCP_TOOLS[6].description,
    parameters: {
      type: Type.OBJECT,
      properties: {
        callerName: { type: Type.STRING },
        callerPhone: { type: Type.STRING },
        summary: { type: Type.STRING },
      },
      required: ['summary'],
    },
  },
];

export async function executeTechCareTool(
  toolName: string,
  rawArgs: Record<string, unknown>,
  chaos: ChaosConfig = {}
): Promise<{ result: Record<string, unknown>; trace: ToolTraceItem }> {
  const start = Date.now();
  const args = rawArgs ?? {};

  // Simulated API timeout for Scenario 09 recovery testing
  if (
    chaos.simulateTimeout &&
    ['check_available_slots', 'book_appointment', 'reschedule_appointment', 'cancel_appointment'].includes(toolName)
  ) {
    const result = {
      ok: false,
      timeout: true,
      error: 'Upstream Calendar/Booking API timed out after 3000ms. Do NOT confirm booking; apologize and offer retry or callback.',
    };
    return {
      result,
      trace: {
        tool: toolName,
        via: 'MCP',
        args,
        ok: false,
        summary: 'API timeout simulated — prevented false confirmation',
        durationMs: Date.now() - start,
      },
    };
  }

  let result: Record<string, unknown> = {};
  let ok = true;
  let summary = '';

  switch (toolName) {
    case 'search_knowledge_base': {
      const hits = searchKnowledgeBase(String(args.query || ''), techcareStore.getKbDocs());
      result = {
        ok: true,
        found: hits.length > 0,
        entries: hits.map((h) => ({ title: h.title, content: h.content })),
        groundingRule:
          hits.length === 0
            ? 'NO_KB_MATCH: Tell the caller clearly this topic is not in the approved TechCare knowledge base. Do not invent facts.'
            : 'Answer strictly from these verified entries.',
      };
      summary = hits.length > 0 ? `Matched ${hits.length} KB doc(s)` : 'Out of KB — grounded decline triggered';
      break;
    }

    case 'verify_caller': {
      const res = techcareStore.verifyCaller(String(args.phone || ''), args.pin ? String(args.pin) : undefined);
      ok = res.verified;
      result = { ok: res.verified, ...res };
      summary = res.verified ? `Verified ${res.callerName}` : `Rejected: ${res.reason}`;
      break;
    }

    case 'check_available_slots': {
      const date = String(args.slotDate || getTomorrowIso());
      const slots = techcareStore.getAvailableSlots(date);
      result = { ok: true, ...slots };
      summary = `${slots.availableSlots.length} open slot(s) on ${slots.date}`;
      break;
    }

    case 'book_appointment': {
      if (chaos.simulateSlotConflict) {
        const date = String(args.slotDate || getTomorrowIso());
        const slots = techcareStore.getAvailableSlots(date);
        ok = false;
        result = {
          ok: false,
          conflict: true,
          error: `Requested slot ${args.slotTime} on ${date} was just reserved by another caller.`,
          suggestedSlots: slots.availableSlots,
        };
        summary = `Slot conflict detected; offered ${slots.availableSlots.join(', ')}`;
        break;
      }
      const res = await techcareStore.bookAppointment({
        customerName: String(args.customerName || 'Caller'),
        customerPhone: String(args.customerPhone || chaos.callerVerifiedPhone || ''),
        service: String(args.service || 'Hardware & Thermal Diagnostics'),
        deviceModel: String(args.deviceModel || 'Laptop / PC'),
        slotDate: String(args.slotDate || getTomorrowIso()),
        slotTime: String(args.slotTime || '10:00 AM'),
      });
      ok = res.ok;
      result = res;
      summary = res.ok ? `Booked ${res.appointment?.booking_code}` : `Rejected: ${res.error}`;
      break;
    }

    case 'reschedule_appointment': {
      const phone = String(args.verifiedPhone || chaos.callerVerifiedPhone || '');
      const res = await techcareStore.rescheduleAppointment({
        bookingCode: String(args.bookingCode || ''),
        verifiedPhone: phone,
        newDate: String(args.newDate || getTomorrowIso()),
        newTime: String(args.newTime || '02:00 PM'),
      });
      ok = res.ok;
      result = res;
      summary = res.ok ? `Rescheduled ${res.appointment?.booking_code} to ${res.appointment?.slot_time}` : `Failed: ${res.error}`;
      break;
    }

    case 'cancel_appointment': {
      const phone = String(args.verifiedPhone || chaos.callerVerifiedPhone || '');
      const res = await techcareStore.cancelAppointment({
        bookingCode: String(args.bookingCode || ''),
        verifiedPhone: phone,
        confirmedByCaller: Boolean(args.confirmedByCaller),
      });
      ok = res.ok;
      result = res;
      summary = res.ok ? `Cancelled ${res.appointment?.booking_code}` : `Blocked: ${res.error}`;
      break;
    }

    case 'escalate_to_human': {
      const esc = techcareStore.createEscalation({
        callerName: String(args.callerName || 'Caller'),
        callerPhone: String(args.callerPhone || chaos.callerVerifiedPhone || 'Not provided'),
        summary: String(args.summary || 'Caller requested human engineer.'),
        simulateHumanOffline: chaos.simulateHumanOffline,
      });
      ok = esc.ok;
      result = {
        ok: esc.ok,
        transferred: esc.ok,
        ticket: esc.ticket,
        fallbackMessage: esc.fallbackMessage,
      };
      summary = esc.ok ? `Live transfer -> ${esc.ticket.assigned_engineer}` : `Human offline -> queued ${esc.ticket.ticket_code}`;
      break;
    }

    default:
      ok = false;
      result = { ok: false, error: `Unknown tool: ${toolName}` };
      summary = `Unknown tool ${toolName}`;
  }

  return {
    result,
    trace: {
      tool: toolName,
      via: 'MCP',
      args,
      ok,
      summary,
      durationMs: Date.now() - start,
    },
  };
}
