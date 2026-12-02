# Voice.ai — Intelligent Voice Assistant (Frontend)

**Voice.ai** is a modern, dark-neon desktop web application UI for an AI-powered voice assistant. Built with React, TypeScript, Vite, and Tailwind CSS, it includes complete authentication screens, a live browser voice assistant, conversation history, custom AI agent creation, analytics charts, settings, user profile, and a Free vs. Pro upgrade flow.

---

## Features

- **Authentication Flow:** Login, Sign Up, and Forgot Password pages with password visibility toggle and demo social login buttons.
- **Dashboard:** Personalized greeting banner, 4 KPI metric cards, quick "Start Talking" card, and recent activity feed.
- **Live Voice Assistant:** Uses the browser's built-in **Web Speech API** (`SpeechRecognition` & `speechSynthesis`) for microphone input and spoken AI replies (works best in Chrome or Edge), plus a typed chat fallback and animated equalizer orb.
- **Conversation History:** Searchable past conversations, timeframe filter (`All Time`, `Today`, `This Week`), transcript viewer, audio playback bar, and `.txt` transcript export (unlocked on Pro).
- **My AI Agents:** Create and switch between custom AI personas with selectable avatars, personalities, languages (`English (US)` / `Hindi (IN)`), instructions, voice preview, and Free plan limit (`5` agents).
- **Analytics Overview:** Interactive `7D`, `30D`, and `90D` usage trends area chart and language usage donut chart powered by Recharts.
- **Settings:** Audio input/output device selectors, speech rate slider, and persistent toggle switches saved in `localStorage`.
- **User Profile & Pro Upgrade:** Profile page with usage progress bars, a **Free vs. Pro** pricing comparison page, and a demo checkout modal that unlocks Pro features (`25,000+` voice minutes, unlimited agents, `50 GB` storage, and transcript export).

---

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 6
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React
- **Charts:** Recharts
- **State & Storage:** React Context API + Browser `localStorage`

---

## Project Structure

```text
AI Voice Agent/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── types.ts
    ├── context/
    │   └── AppContext.tsx
    ├── data/
    │   └── mockData.ts
    ├── components/
    │   ├── AppShell.tsx
    │   ├── HeroMicIllustration.tsx
    │   ├── KPICard.tsx
    │   ├── RobotAvatarIllustration.tsx
    │   ├── Sidebar.tsx
    │   ├── ToggleSwitch.tsx
    │   ├── Topbar.tsx
    │   └── VoiceLogo.tsx
    └── pages/
        ├── AgentsPage.tsx
        ├── AnalyticsPage.tsx
        ├── AuthPages.tsx
        ├── DashboardPage.tsx
        ├── HistoryPage.tsx
        ├── PricingPage.tsx
        ├── ProfilePage.tsx
        ├── SettingsPage.tsx
        └── VoiceAssistantPage.tsx
```

---

## How to Run Locally (Windows / PC)

1. Open a terminal inside the project folder (`AI Voice Agent`):
   ```bash
   cd "C:\Users\mukund kumar\Desktop\AI Voice Agent"
   ```
2. Install dependencies (first time only):
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the local URL shown in the terminal (by default `http://localhost:5173/`) in Chrome or Edge.

### Build for Production

```bash
npm run build
```

This runs TypeScript type-checking (`tsc -b`) and generates optimized static files in the `dist/` folder.
