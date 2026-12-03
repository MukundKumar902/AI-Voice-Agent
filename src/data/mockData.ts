import type { AIAgent, ActivityEntry, AppSettings, ConversationItem, ThemeId, UserProfile } from '../types';

export const APP_THEMES: {
  id: ThemeId;
  label: string;
  bg: string;
  surface: string;
  accent: string;
  accent2: string;
}[] = [
  { id: 'midnight-neon', label: 'Midnight Neon', bg: '#0A0822', surface: '#15123A', accent: '#8B5CF6', accent2: '#22D3EE' },
  { id: 'pure-light', label: 'Light Mode', bg: '#F8FAFC', surface: '#FFFFFF', accent: '#E2E8F0', accent2: '#4F46E5' },
  { id: 'pitch-black', label: 'Dark Mode', bg: '#000000', surface: '#0B0B0E', accent: '#18181B', accent2: '#3F3F46' },
  { id: 'cyber-emerald', label: 'Cyber Emerald', bg: '#041915', surface: '#092721', accent: '#10B981', accent2: '#22D3EE' },
  { id: 'crimson-ember', label: 'Crimson Ember', bg: '#1B0712', surface: '#2B0E1E', accent: '#F43F5E', accent2: '#FB923C' },
  { id: 'royal-aurora', label: 'Royal Aurora', bg: '#071326', surface: '#0E223F', accent: '#3B82F6', accent2: '#A855F7' },
  { id: 'arctic-slate', label: 'Arctic Slate', bg: '#0B1120', surface: '#162033', accent: '#06B6D4', accent2: '#818CF8' },
];

export const INITIAL_USER: UserProfile = {
  name: 'Mukund Kumar',
  email: 'mukund@voice.ai',
  bio: 'Product Builder & AI Enthusiast',
  avatarUrl: '',
  plan: 'free',
  memberSince: 'Dec 2026',
  validUntil: 'Jan 02, 2027',
  voiceMinutesUsed: 728,
  storageUsedGb: 1.4,
  connectedAccounts: {
    google: true,
    github: true,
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
  theme: 'midnight-neon',
  preferredVoice: 'eleven:EXAVITQu4vr4xnSDxMaL',
};

export const INITIAL_ACTIVITIES: ActivityEntry[] = [
  { id: 'a1', title: 'New conversation with Voice.ai', time: '2 min ago', badge: 'Completed', tone: 'success' },
  { id: 'a2', title: 'Agent configured (Nova Voice Bot)', time: '1 hour ago', badge: 'Updated', tone: 'info' },
  { id: 'a3', title: 'Viewed weekly analytics', time: '3 hours ago', badge: 'Viewed', tone: 'warning' },
];

export const ANALYTICS_SERIES = {
  '7D': [
    { day: 'Mon', calls: 30 },
    { day: 'Tue', calls: 85 },
    { day: 'Wed', calls: 73 },
    { day: 'Thu', calls: 155 },
    { day: 'Fri', calls: 135 },
    { day: 'Sat', calls: 300 },
    { day: 'Sun', calls: 245 },
  ],
  '30D': [
    { day: 'Wk 1', calls: 210 },
    { day: 'Wk 2', calls: 280 },
    { day: 'Wk 3', calls: 365 },
    { day: 'Wk 4', calls: 473 },
  ],
  '90D': [
    { day: 'Oct', calls: 600 },
    { day: 'Nov', calls: 913 },
    { day: 'Dec', calls: 1205 },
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
