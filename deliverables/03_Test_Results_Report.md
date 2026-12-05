# Voice.ai (TechCare Service Desk) — Automated & Live Test Results

## 1. Automated PS-01 10-Scenario Regression Suite (`npm run test:scenarios`)
Executed after final backend edits:

- **Command:** `npm run test:scenarios` (`tsx server/src/scripts/runScenarios.ts`)
- **Pass Rate:** **10/10 (100%)**
- **Average Latency:** **1,635 ms**
- **False Booking Confirmations:** **0**
- **Cost per Successfully Resolved Call:** **$0.000405 (~INR 0.0344)**

### Verified Test Cases
1. **Business-hours question (KB Grounded):** Prompted for Sunday business hours -> retrieved `search_knowledge_base` via MCP and replied accurately (`10:30 AM to 4:00 PM IST`). **PASS**
2. **Out-of-KB question (Zero Hallucination):** Asked `"Do you repair microwave ovens and washing machines?"` -> refused cleanly without inventing unsupported services. **PASS**
3. **Valid slot appointment booking:** Checked open slots via `check_available_slots` and booked via `book_appointment` -> returned `ok: true` with persisted booking code. **PASS**
4. **Slot unavailable mid-call recovery:** Simulated slot conflict -> returned `ok: false` and offered real `suggestedSlots`. **PASS**
5. **Reschedule verified appointment:** Verified caller identity (`9876543210`, PIN `1234`) -> rescheduled `TC-1042` cleanly. **PASS**
6. **Barge-in speech cancellation guard:** Verified empty/interrupted speech turn guard (`stopSpeakingImmediately()`). **PASS**
7. **Mixed-language / Hinglish input:** Prompted `"Bhai laptop battery replacement ka price aur warranty batao"` -> returned verified battery pricing and 6-month warranty in Hinglish. **PASS**
8. **Human escalation + offline callback fallback:** Simulated `simulateHumanOffline: true` -> logged `ESC-xxxx` callback ticket (`15-min SLA`) with call summary. **PASS**
9. **API timeout recovery:** Simulated `simulateTimeout: true` -> returned `timeout: true`, `ok: false`, and prevented any false booking confirmation. **PASS**
10. **Cross-customer protected record rejection:** Attempted cancellation of Aarav's `TC-1043` using Mukund's phone (`9876543210`) -> rejected with security authorization error. **PASS**

---

## 2. Live End-to-End Workflow Verification (All 7 Submitted Workflows)
1. **KB Query (`1_KB: true`):** Verified `search_knowledge_base` grounded response with Sunday & weekday TechCare Service Desk hours.
2. **Availability Check (`2_AVAIL: true`):** Listed live open slots (`10:00 AM, 11:30 AM, 02:00 PM, 04:00 PM, 06:00 PM`).
3. **Appointment Booking (`3_BOOK: true`):** Created booking `TC-4078` at `10:00 AM`.
4. **Reschedule (`4_RESCHEDULE: true`):** Rescheduled `TC-4078` to `11:30 AM` (`status: rescheduled`).
5. **Cancel with Confirmation (`5_CANCEL_GUARD: true`, `CANCEL_OK: true`):** Blocked cancellation when `confirmedByCaller: false`, and succeeded (`status: cancelled`) once `confirmedByCaller: true`.
6. **Human Escalation (`6_HANDOFF_LIVE: true`, `OFFLINE_FALLBACK: true`):** Verified both live engineer transfer and offline `15-min SLA` callback ticket creation.
7. **Tool/API Failure Recovery (`7_TIMEOUT_RECOVER: true`, `CONFLICT_RECOVER: true`):** Verified simulated API timeout prevents false booking confirmation and slot conflict offers open alternatives.

---

## 3. Live Hinglish Slot-Accuracy Verification
- **Prompt:** `"mujhe kal 10am ko optment karna hai phone 9876543210"`
- **Observed Result:** Booked exact requested slot `2026-12-06` at **`10:00 AM`** (`TC-9775`), confirming accurate date (`kal` -> tomorrow IST) and slot normalization (`10am` -> `10:00 AM`).

---

## 4. Production Build & Serverless Verification
- **`npm run build` (`tsc -b && tsc -p server/tsconfig.json --noEmit && vite build`):** Exited `0` across frontend, backend, and Vercel serverless entry (`api/index.ts`).
- **Vercel Serverless Handler Test (`VERCEL=1`):**
  - `GET /api/health` -> `200 OK` (`mode: "supabase-postgres"`)
  - `POST /api/auth/oauth/challenge` -> `200 OK`

---

## 5. Cross-Device Browser UI Verification (`http://localhost:5173/`)
- **Mobile (`390x844`):** `384px`–`390px` rendered width, zero horizontal scroll (`scrolledHoriz = false`), hamburger menu opens/closes `260px` drawer cleanly across Dashboard, Voice Assistant, Settings, and History.
- **Tablet (`768x1024`):** `762px` width, zero horizontal scroll, clean 2-column KPI grid and slide-out drawer.
- **Desktop (`1440x900`):** Fixed `260px` Sidebar, 4-column KPI row, 2-column Voice Assistant + live MCP Trace panel, Light Mode contrast verified, **0 JavaScript console errors**.
