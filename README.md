# Voice.ai — Intelligent Voice Assistant (Full-Stack)

**Voice.ai** is a modern, dark-neon desktop web application for an AI-powered voice assistant. It includes a React + TypeScript + Tailwind CSS frontend and an Express + TypeScript backend supporting **Supabase (PostgreSQL)**, **Google Gemini AI**, **Razorpay Subscriptions**, and optional **ElevenLabs HD Voices**.

---

## Features

- **Authentication Flow:** Login, Sign Up, Forgot Password, and OAuth endpoints backed by JWT & bcrypt (`server/src/routes/auth.ts`).
- **Dashboard & Analytics:** Greeting banner, live KPI counters, and interactive `7D / 30D / 90D` Conversation Trends & Language Usage charts.
- **Live Voice Assistant:** Browser **Web Speech API** mic capture + **Google Gemini AI** (`gemini-2.5-flash` for Free, `gemini-2.5-pro` for Pro) + spoken replies.
- **Conversation History:** Searchable past conversations saved in the database, audio playback bar, and Pro-gated `.txt` transcript export.
- **My AI Agents:** Create custom AI personas with personalities, languages (`English (US)` / `Hindi (IN)`), instructions, and Free plan 5-agent enforcement.
- **User Profile & Pro Upgrade:** Profile management, usage quota bars, **Free vs. Pro** comparison page, Razorpay order creation + HMAC-SHA256 payment & webhook verification.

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
   - Paste the SQL from `supabase/schema.sql` into **Supabase Dashboard → SQL Editor** and run it.
5. Start both Frontend (`http://localhost:5173`) and Backend (`http://localhost:4000`):
   ```bash
   npm run dev
   ```

### Production Build Check

```bash
npm run build
```
