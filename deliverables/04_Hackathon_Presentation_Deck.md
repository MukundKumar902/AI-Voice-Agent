# Voice.ai (TechCare Service Desk) — Hackathon Presentation Deck (10 Slides)

---

## Slide 1: Title Slide
- **Project:** Voice.ai — TechCare Service Desk
- **Track:** GDG on Campus VCET Mini Hackathon · `PS-01 · AI Voice Agent`
- **Tagline:** *Understand · Act · Verify · Recover · Improve*
- **Built By:** Mukund Kumar

---

## Slide 2: The Problem
- Traditional IVR menus frustrate callers with rigid keypad trees and long wait times.
- Naive LLM voice bots **hallucinate business policies**, ignore **interruptions (barge-in)**, fail on **Hinglish/mixed speech**, and **falsely confirm bookings** when backend APIs fail or time out.

---

## Slide 3: Our Solution — Voice.ai for TechCare Service Desk
- A production-minded AI Voice Agent that speaks naturally in **English, Hindi, and Hinglish** using **ElevenLabs Multilingual Studio TTS** and browser neural voices.
- Supports instant **Barge-In**, strict **Knowledge Base grounding**, **phone + PIN caller verification**, **MCP tool execution**, **chaos/failure recovery**, and a **self-improving feedback loop**.

---

## Slide 4: End-to-End Workflows Demonstrated
1. **Grounded FAQ Resolution:** Business hours, diagnostic fees, battery pricing, and 6-month warranty from approved KB (`0%` hallucination on out-of-KB queries).
2. **Deterministic Booking (`book_appointment`):** Parses natural Hinglish/English date & time (`"kal 10am"` -> `10:00 AM` tomorrow), checks live slot availability, and saves to DB.
3. **Verified Reschedule & Cancel:** Checks `verify_caller(phone, pin)`, blocks cross-customer access (`TC-1043`), and requires explicit confirmation before cancelling.
4. **Human Escalation & Callback Fallback:** Transfers with concise call summary or creates a `15-min SLA` callback ticket (`ESC-xxxx`) when human engineers are offline.

---

## Slide 5: Technical Architecture (6 Modular Layers)
- **Audio & Interface:** React 19 + Web Speech API + `MediaRecorder` audio capture + instant Barge-In.
- **API & Serverless:** Express 4 + Vercel Serverless (`api/index.ts`) + LAN Dev access.
- **AI Orchestration:** Google Gemini (`gemini-flash-lite-latest` + fallback models) with 6-turn memory and 5s timeout guard.
- **Tools & MCP:** Standard JSON-RPC 2.0 MCP Server (`/api/mcp`) + 7 deterministic TechCare tools.
- **Speech Output:** ElevenLabs `eleven_multilingual_v2` (10 curated studio voices) + neural browser fallback.
- **Database:** Live **Supabase PostgreSQL** (`profiles`, `ai_agents`, `conversations`, `messages`, `user_settings`, `billing_orders`, `appointments`, `turn_logs`).

---

## Slide 6: Safety, Security & Zero False Confirmations
- **Strict Grounding:** `NO_KB_MATCH` forces honest decline on unknown services (e.g., microwave/washing machine repair).
- **Caller Authorization:** Every reschedule/cancel validates caller phone ownership; unauthorized attempts on `TC-1043` are blocked.
- **Chaos Simulation Built-In:** Toggle **Sim API Timeout**, **Sim Slot Taken**, or **Sim Human Offline** live in UI — **0 false booking confirmations** guaranteed.

---

## Slide 7: Latency & Cost Engineering
- **Pre-Retrieved KB (`< 3ms`):** Eliminates extra LLM tool-calling round-trips on FAQ turns.
- **Lite Model Routing & Context Cap:** `gemini-flash-lite-latest` + 6-turn history cap + voice-crisp replies keep token usage ultra-low.
- **Headline Metric:** **Cost per Successfully Resolved Call = `$0.000405` (~INR `0.0344`)**.

---

## Slide 8: 10-Scenario Eval Suite Results
- **Automated Regression Suite (`npm run test:scenarios` & `Eval & Improve` UI):**
  - **Pass Rate:** **10/10 (100%)** *(Target >= 85%)*
  - **Average Latency:** **1,635 ms (1.64s)** *(Target <= 2.0s)*
  - **False Confirmations:** **0** *(Target: 0)*
  - **Hallucinations:** **0%** *(Target <= 2%)*

---

## Slide 9: Innovation Track — Self-Improving Voice Agent
- **Controlled Improvement Loop (`/api/techcare/improve/*`):**
  1. Analyzes failed, escalated, or out-of-KB call logs (`turn_logs`).
  2. Clusters recurring gaps into themes and drafts a new KB entry.
  3. Runs automated regression validation (`regression_passed: true`).
  4. Waits for **human operator approval (`Approve & Deploy` / `Reject`)** — never silently overwrites production, with **1-click Rollback** ready.

---

## Slide 10: Live Demo & Cross-Device UX
- Full **Mobile, Tablet, Desktop, and TV** responsive design + **8 customizable themes** (including Light Mode, Dark Mode, Midnight Neon) + real Windows Desktop Notifications + saved microphone recordings in History.
- **Thank You! Ready for Live Judge Q&A.**
