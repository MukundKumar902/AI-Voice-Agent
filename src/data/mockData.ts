import type { AIAgent, ActivityEntry, AppSettings, ConversationItem, UserProfile } from '../types';

export const INITIAL_USER: UserProfile = {
  name: 'Mukund Kumar',
  email: 'mukund@voice.ai',
  bio: 'Product Builder & AI Enthusiast',
  plan: 'free',
  memberSince: 'Dec 2026',
  validUntil: 'Jan 02, 2027',
  voiceMinutesUsed: 2912,
  storageUsedGb: 1.4,
  connectedAccounts: {
    google: true,
    github: true,
    microsoft: false,
  },
};

export const INITIAL_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'conv-1',
    title: 'How to use Voice.ai?',
    dateLabel: 'Today • 2:30 PM • 2 min',
    timeframe: 'today',
    duration: '0:12',
    durationSec: 12,
    messages: [
      { id: 'm1', sender: 'user', text: 'How to use Voice.ai?', timestamp: '2:30 PM' },
      {
        id: 'm2',
        sender: 'ai',
        text: "You can simply click on the mic button and start speaking. I'll respond instantly and remember context across your session!",
        timestamp: '2:30 PM',
      },
    ],
  },
  {
    id: 'conv-2',
    title: 'Project ideas for hackathon',
    dateLabel: 'Today • 1:15 PM • 3 min',
    timeframe: 'today',
    duration: '0:24',
    durationSec: 24,
    messages: [
      { id: 'm3', sender: 'user', text: 'Suggest a winning AI hackathon project idea for college.', timestamp: '1:15 PM' },
      {
        id: 'm4',
        sender: 'ai',
        text: 'Build a real-time multilingual Voice AI assistant for students that summarizes lectures, creates flashcards, and answers doubts hands-free!',
        timestamp: '1:15 PM',
      },
    ],
  },
  {
    id: 'conv-3',
    title: 'Explain AI in simple words',
    dateLabel: 'Yesterday • 8:45 PM • 4 min',
    timeframe: 'week',
    duration: '0:18',
    durationSec: 18,
    messages: [
      { id: 'm5', sender: 'user', text: 'Explain AI in simple words.', timestamp: '8:45 PM' },
      {
        id: 'm6',
        sender: 'ai',
        text: 'Artificial Intelligence is software trained on examples so it can understand language, recognize patterns, and help you solve tasks like a smart assistant.',
        timestamp: '8:45 PM',
      },
    ],
  },
  {
    id: 'conv-4',
    title: 'Best web technologies',
    dateLabel: 'Yesterday • 7:20 PM • 3 min',
    timeframe: 'week',
    duration: '0:15',
    durationSec: 15,
    messages: [
      { id: 'm7', sender: 'user', text: 'What are the best web technologies in 2026?', timestamp: '7:20 PM' },
      {
        id: 'm8',
        sender: 'ai',
        text: 'React with TypeScript, Next.js, Tailwind CSS, Supabase for instant Postgres & Auth, and Gemini API for multimodal voice intelligence.',
        timestamp: '7:20 PM',
      },
    ],
  },
];

export const INITIAL_AGENTS: AIAgent[] = [
  {
    id: 'agent-1',
    name: 'Nova Voice Bot',
    personality: 'Friendly & Helpful',
    language: 'English (US)',
    instructions: 'You are a helpful voice assistant for students and developers. Keep answers crisp and friendly.',
    voiceStyle: 'Crystal Clear',
    avatarVariant: 'nova',
  },
  {
    id: 'agent-2',
    name: 'Code Mentor AI',
    personality: 'Technical & Concise',
    language: 'English (US)',
    instructions: 'Help debug React, TypeScript, and system design questions step by step.',
    voiceStyle: 'Studio Warm',
    avatarVariant: 'cyber',
  },
  {
    id: 'agent-3',
    name: 'Hindi Sahayak',
    personality: 'Polite & Conversational',
    language: 'Hindi (IN)',
    instructions: 'Respond naturally in simple Hinglish/Hindi for daily productivity tasks.',
    voiceStyle: 'Natural Calm',
    avatarVariant: 'aura',
  },
];

export const INITIAL_SETTINGS: AppSettings = {
  micDevice: 'Studio USB Microphone (Default)',
  speakerDevice: 'Realtek High Definition Audio',
  defaultLanguage: 'English (India / US)',
  speechRate: 1.0,
  wakeWord: true,
  autoSaveTranscripts: true,
  noiseSuppression: true,
  desktopNotifications: false,
  usageTelemetry: false,
};

export const INITIAL_ACTIVITIES: ActivityEntry[] = [
  { id: 'a1', title: 'New conversation with Voice.ai', time: '2 min ago', badge: 'Completed', tone: 'success' },
  { id: 'a2', title: 'Agent configured (Nova Voice Bot)', time: '1 hour ago', badge: 'Updated', tone: 'info' },
  { id: 'a3', title: 'Viewed weekly analytics', time: '3 hours ago', badge: 'Viewed', tone: 'warning' },
];

export const ANALYTICS_SERIES = {
  '7D': [
    { day: 'Mon', calls: 120 },
    { day: 'Tue', calls: 340 },
    { day: 'Wed', calls: 290 },
    { day: 'Thu', calls: 620 },
    { day: 'Fri', calls: 540 },
    { day: 'Sat', calls: 1200 },
    { day: 'Sun', calls: 980 },
  ],
  '30D': [
    { day: 'Wk 1', calls: 840 },
    { day: 'Wk 2', calls: 1120 },
    { day: 'Wk 3', calls: 1460 },
    { day: 'Wk 4', calls: 1890 },
  ],
  '90D': [
    { day: 'Oct', calls: 2400 },
    { day: 'Nov', calls: 3650 },
    { day: 'Dec', calls: 4820 },
  ],
};

export const LANGUAGE_USAGE = [
  { name: 'English', value: 65, color: '#8B5CF6' },
  { name: 'Hindi', value: 35, color: '#22D3EE' },
];

export const PLAN_LIMITS = {
  free: {
    voiceMinutes: 3500,
    maxAgents: 5,
    storageGb: 5,
  },
  pro: {
    voiceMinutes: 25000,
    maxAgents: 999,
    storageGb: 50,
  },
};
