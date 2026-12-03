export interface KBEntry {
  id: string;
  category: string;
  title: string;
  content: string;
  keywords: string[];
}

export const INITIAL_KB_DOCS: KBEntry[] = [
  {
    id: 'kb-hours',
    category: 'Business Info',
    title: 'TechCare Service Desk Hours & Location',
    content:
      'TechCare Service Desk is located at Shop 12, Near VCET Campus Gate, Vasai West. Open Monday to Saturday from 9:30 AM to 8:00 PM IST, and Sunday from 10:30 AM to 4:00 PM IST. Walk-ins and pre-booked appointments are supported.',
    keywords: ['hours', 'timing', 'open', 'close', 'sunday', 'saturday', 'location', 'address', 'vasai', 'vcet', 'samay', 'kab'],
  },
  {
    id: 'kb-services',
    category: 'Services & Pricing',
    title: 'Repair Services & Standard Pricing',
    content:
      'Approved TechCare Services: (1) Hardware & Thermal Diagnostics: ₹299 (waived if repaired), (2) Laptop/PC OS & Software Recovery: ₹799 (2 hours), (3) Laptop Battery Replacement: ₹2,499–₹4,999 depending on model, (4) Screen & Hinge Repair: ₹3,999+, (5) RAM/SSD Upgrade Installation: ₹499 labor + part cost.',
    keywords: ['price', 'cost', 'rate', 'service', 'repair', 'laptop', 'battery', 'screen', 'os', 'ssd', 'ram', 'diagnostic', 'charge', 'kitna'],
  },
  {
    id: 'kb-warranty',
    category: 'Policies',
    title: 'Warranty, Data Privacy & Cancellation Policy',
    content:
      'All TechCare hardware replacements carry a 90-day service warranty. Caller identity verification (registered phone number + 4-digit PIN or booking code) is strictly required before viewing, rescheduling, or cancelling any appointment. Free cancellation or rescheduling is allowed up to 2 hours before the booked slot.',
    keywords: ['warranty', 'guarantee', 'cancel', 'reschedule', 'policy', 'privacy', 'security', 'pin', 'verify', 'refund'],
  },
  {
    id: 'kb-escalation',
    category: 'Support',
    title: 'Human Engineer Escalation & Emergency Desk',
    content:
      'Senior hardware engineers are available for live transfer during business hours (9:30 AM – 8:00 PM IST). If all engineers are busy or offline, TechCare logs a priority callback ticket with your call summary and guarantees a callback within 15 minutes.',
    keywords: ['human', 'agent', 'manager', 'engineer', 'transfer', 'escalate', 'talk to', 'person', 'support', 'insaan'],
  },
];

export function searchKnowledgeBase(query: string, kbDocs: KBEntry[]): KBEntry[] {
  const q = query.toLowerCase();
  const scored = kbDocs.map((doc) => {
    let score = 0;
    for (const kw of doc.keywords) {
      if (q.includes(kw)) score += 2;
    }
    const words = q.split(/\s+/).filter((w) => w.length > 2);
    for (const w of words) {
      if (doc.title.toLowerCase().includes(w) || doc.content.toLowerCase().includes(w)) {
        score += 1;
      }
    }
    return { doc, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.doc);
}
