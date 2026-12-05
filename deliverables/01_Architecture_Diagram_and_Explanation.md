# Voice.ai (TechCare Service Desk) — System Architecture & Latency/Cost Optimizations

## 1. Overview
**Voice.ai** is a modular, production-minded AI voice agent built for **TechCare Service Desk** (`PS-01 · AI Voice Agent`). It combines real-time browser speech recognition, live audio capture, **Google Gemini** function calling, a **Model Context Protocol (MCP)** JSON-RPC 2.0 server, **ElevenLabs Multilingual Studio TTS** (with natural neural browser fallback), **Supabase PostgreSQL** persistence, and a human-in-the-loop **Self-Improving Voice Agent** loop.

---

## 2. Six-Layer Modular Architecture

```mermaid
flowchart TB
    U["Caller Interface & Audio\n(React 19 + Web Speech API + MediaRecorder + Barge-In)"]
    W["API Gateway / Serverless Runtime\n(Express 4 on Local/LAN or Vercel /api/index.ts)"]
    O["Agent Orchestration\n(server/src/lib/gemini.ts: Intent, 6-Turn Context, Multi-Model Fallback)"]
    K["Knowledge & Deterministic Tool Layer\n(kb.ts + techcareTools.ts + techcareStore.ts)"]
    M["MCP Tool Server\n(POST /api/mcp — JSON-RPC 2.0 tools/list & tools/call)"]
    T["Speech Output (TTS)\n(ElevenLabs eleven_multilingual_v2 + Natural Browser Fallback + Barge-In)"]
    D["Persistence & Observability\n(Supabase PostgreSQL + JSON Fallback + turn_logs + Self-Improve Loop)"]

    U -->|Voice/Text + Chaos Flags| W
    W --> O
    O <-->|Pre-Retrieved KB + Function Calls| K
    M <--> K
    O -->|Reply + Tool Trace + Latency/Cost| W
    W --> D
    W --> T
    T -->|Audio Stream / Instant Interrupt| U
```

### Layer-by-Layer Breakdown
1. **Caller Interface & Audio (`src/pages/VoiceAssistantPage.tsx`, `src/lib/voiceSynthesis.ts`)**:
   - Captures live speech via Web Speech API (`SpeechRecognition`) and records real microphone audio clips via `MediaRecorder` (`POST /api/recordings`).
   - Supports **Wake Word Detection** (`"Hey Voice.ai"`), hardware **Noise Suppression / Echo Cancellation**, selectable Mic/Speaker devices, and **instant Barge-In / Interrupt** (immediately halts active HTML `<audio>` or `speechSynthesis` playback when the caller speaks or taps the orb).
2. **Agent Orchestration (`server/src/lib/gemini.ts`, `server/src/routes/voice.ts`)**:
   - Routes requests across Gemini candidate models (`gemini-flash-lite-latest`, `gemini-3-flash-preview`, `gemini-2.5-flash-lite`) with a `5000ms` per-call timeout and deterministic fallback so no turn stalls indefinitely.
   - Preserves custom agent instructions (`My AI Agents`) while enforcing strict TechCare Knowledge Base grounding and caller-verification policy on service desk queries.
3. **Knowledge Base & Deterministic Business Tools (`server/src/lib/kb.ts`, `server/src/lib/techcareTools.ts`)**:
   - Approved Knowledge Base entries (`kb-hours`, `kb-services`, `kb-warranty`, `kb-escalation`) with explicit `NO_KB_MATCH` out-of-scope refusal.
   - 7 deterministic tools: `search_knowledge_base`, `verify_caller`, `check_available_slots`, `book_appointment`, `reschedule_appointment`, `cancel_appointment`, and `escalate_to_human`.
4. **MCP Server (`server/src/routes/mcp.ts`)**:
   - Exposes standard JSON-RPC 2.0 endpoints (`POST /api/mcp`, `GET /api/mcp/tools`) supporting `initialize`, `tools/list`, and `tools/call` for external MCP interoperability.
5. **Speech Output (`POST /api/voice/tts`, `src/data/elevenLabsVoices.ts`)**:
   - Synthesizes studio audio using ElevenLabs `eleven_multilingual_v2` (supporting 10 premade English/Hindi/Hinglish studio voices) with automatic fallback to top-ranked natural/neural browser voices.
6. **Persistence, Observability & Self-Improvement (`server/src/lib/store.ts`, `server/src/lib/techcareStore.ts`, `src/pages/QualityLabPage.tsx`)**:
   - Stores user profiles, AI agents, conversation transcripts, voice recordings, appointments, and turn logs in **Supabase PostgreSQL** (with automatic local/serverless `/tmp` JSON fallback).
   - Tracks turn latency, token counts, TTS characters, and **Cost per Successfully Resolved Call**, and runs an operator-approved **Self-Improving Voice Agent** loop with one-click rollback.

---

## 3. Latency & Cost Optimizations
1. **Zero-Roundtrip KB Pre-Retrieval (`< 3ms`)**: `gemini.ts` executes `searchKnowledgeBase()` before invoking the LLM and injects matched verified KB docs directly into the system context, eliminating an extra LLM tool-call round-trip on FAQ queries.
2. **Fast Lite Model Routing & Disabled Thinking Overhead**: Defaults to `gemini-flash-lite-latest` (`$0.10 / 1M` input tokens, `$0.40 / 1M` output tokens) and sets `thinkingBudget: 0` on non-lite models to minimize time-to-first-token.
3. **Context Window Compression**: Caps conversation history passed to Gemini at the **last 6 turns**, preventing prompt token bloat over multi-turn calls.
4. **5-Second Per-Attempt Timeout Guard**: Prevents hung upstream model calls from exceeding latency targets by failing over cleanly to fallback models or deterministic tool execution.
5. **Concise Voice-First Prompts (`1–3` spoken sentences)**: Instructs the model to return crisp spoken replies without markdown, reducing both output token cost and TTS character synthesis cost.
