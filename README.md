# Voice.ai — Intelligent Voice Assistant (Full-Stack)

**Voice.ai** is a modern, dark-neon desktop web application for an AI-powered voice assistant. It includes a React + TypeScript + Tailwind CSS frontend and an Express + TypeScript backend supporting **Supabase (PostgreSQL)**, **Google Gemini AI**, **Razorpay Subscriptions**, and optional **ElevenLabs HD Voices**.

---

## Features

- **Authentication Flow:** Login, Sign Up, Forgot Password, and OAuth endpoints backed by JWT & bcrypt (`server/src/routes/auth.ts`).
- **Dashboard & Analytics:** Greeting banner, live KPI counters, and interactive `7D / 30D / 90D` Conversation Trends & Language Usage charts.
- **Live Voice Assistant & Barge-In:** Browser **Web Speech API** mic capture + **Google Gemini AI** + immediate **Barge-In / Interrupt** speech cancellation + Chaos Simulation toggles (`API Timeout`, `Slot Conflict`, `Human Offline`).
- **TechCare Service Desk (Appointments & Grounded KB):** Deterministic booking, rescheduling, and cancellation workflows with caller identity verification (`phone` + `PIN`), cross-customer access protection, and approved Knowledge Base grounding (`src/pages/AppointmentsPage.tsx`).
- **MCP Tool Server (`/api/mcp`):** JSON-RPC 2.0 Model Context Protocol endpoint (`tools/list`, `tools/call`) exposing `search_knowledge_base`, `check_available_slots`, `verify_caller`, `book_appointment`, `reschedule_appointment`, `cancel_appointment`, and `escalate_to_human`.
- **Eval & Self-Improving Voice Agent (`src/pages/QualityLabPage.tsx`):** 10-scenario automated regression suite, live latency & **Cost per Successfully Resolved Call** observability, and human-approved KB self-improvement with 1-click rollback.
- **Conversation History & Agents:** Searchable past conversations, custom AI personas (`English (US)` / `Hindi (IN)` / Hinglish), and Pro plan upgrades via Razorpay.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide React, Recharts
- **Backend:** Node.js, Express 4, TypeScript (`tsx`)
- **Database:** Supabase PostgreSQL (`supabase/schema.sql`) with automatic local JSON fallback (`server/data/db.json`) when Supabase keys are not set
- **AI & Voice:** Google Gemini API (`@google/genai`), Browser Web Speech API, optional ElevenLabs TTS
- **Billing:** Razorpay (`razorpay`) + Webhook signature verification

---

## Quick Setup (Windows / PC)

1. Open the project folder:
   ```bash
   cd "C:\Users\mukund kumar\Desktop\AI Voice Agent"
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables:
   - Copy `.env.example` to `.env`
   - Add your API keys:
     - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
     - `GEMINI_API_KEY`
     - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
     - `ELEVENLABS_API_KEY` *(optional, for Pro HD voices)*
4. Set up the database (if using Supabase):
   - Paste the SQL from `supabase/schema.sql` (includes `users`, `agents`, `conversations`, `subscriptions`, `appointments`, and `turn_logs`) into **Supabase Dashboard → SQL Editor** and run it.
5. Start both Frontend (`http://localhost:5173`) and Backend (`http://localhost:4000`, MCP at `/api/mcp`):
   ```bash
   npm run dev
   ```

### Verification & Hackathon Test Suite

```bash
npm run build
npm run test:scenarios
```

`npm run test:scenarios` runs all 10 PS-01 evaluation scenarios (KB grounding, zero-hallucination guard, deterministic booking, slot-conflict recovery, reschedule, barge-in guard, Hinglish input, human escalation fallback, API timeout recovery, and cross-customer protection) and prints a Performance & Cost report.
