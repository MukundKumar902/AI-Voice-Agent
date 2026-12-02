import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Send, Settings, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ChatMessage } from '../types';

export const VoiceAssistantPage: React.FC = () => {
  const { navigate, agents, activeAgentId, setActiveAgentId, settings, addConversation, showToast } = useApp();
  const activeAgent = agents.find((a) => a.id === activeAgentId) ?? agents[0];

  const [isListening, setIsListening] = useState(false);
  const [livePanelOpen, setLivePanelOpen] = useState(true);
  const [textInput, setTextInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'user',
      text: 'Hello, can you help me with my project?',
      timestamp: 'Now',
    },
    {
      id: 'init-2',
      sender: 'ai',
      text: `Of course! I'm ${activeAgent.name} (${activeAgent.personality}). What would you like to know?`,
      timestamp: 'Now',
    },
  ]);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
        window.speechSynthesis?.cancel();
      } catch {}
    };
  }, []);

  const speakReply = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = settings.speechRate;
      utter.lang = activeAgent.language === 'Hindi (IN)' ? 'hi-IN' : 'en-US';
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  const generateDemoReply = (prompt: string): string => {
    const p = prompt.toLowerCase();
    if (activeAgent.language === 'Hindi (IN)' || p.includes('hindi') || p.includes('kaise') || p.includes('kya')) {
      return `Bilkul! Main ${activeAgent.name} hoon. Aapne pucha: "${prompt}". Voice.ai me aap mic se ya typing se koi bhi task, code, ya project idea turant pooch sakte hain!`;
    }
    if (p.includes('project') || p.includes('hackathon')) {
      return `Great question! For your project, I recommend structuring Voice.ai with React + TypeScript, real-time Web Speech capture, and Gemini AI routing for fast responses.`;
    }
    if (p.includes('pro') || p.includes('upgrade')) {
      return `With Voice.ai Pro you unlock 25,000+ monthly voice minutes, unlimited custom AI agents, HD neural voices, and 1-click PDF/MP3 transcript exports.`;
    }
    return `Got it! As ${activeAgent.name} (${activeAgent.personality}), here's my response to "${prompt}": everything is ready—let me know the next step you'd like to automate.`;
  };

  const handleUserPrompt = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: nowLabel,
    };
    const replyText = generateDemoReply(trimmed);
    const aiMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'ai',
      text: replyText,
      timestamp: nowLabel,
    };
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    speakReply(replyText);

    if (settings.autoSaveTranscripts) {
      addConversation({
        id: `conv-${Date.now()}`,
        title: trimmed.length > 42 ? `${trimmed.slice(0, 42)}...` : trimmed,
        dateLabel: `Today • ${nowLabel} • 1 min`,
        timeframe: 'today',
        duration: '0:14',
        durationSec: 14,
        messages: [userMsg, aiMsg],
      });
    }
  };

  const toggleMic = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setIsListening(true);
      showToast('Mic listening simulated (use Chrome/Edge for live Web Speech API)');
      setTimeout(() => {
        setIsListening(false);
        handleUserPrompt('Give me a quick summary of my Voice.ai project');
      }, 2000);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = activeAgent.language === 'Hindi (IN)' ? 'hi-IN' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        setIsListening(false);
        if (transcript) handleUserPrompt(transcript);
      };
      recognition.onerror = () => {
        setIsListening(false);
        showToast('Mic access blocked or unavailable — try typing below!');
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      showToast('Unable to start browser speech recognition.');
    }
  };

  const handleEndCall = () => {
    try {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    } catch {}
    setIsListening(false);
    navigate('dashboard');
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
      {/* Center Voice Orb Stage */}
      <div className="flex-1 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-7 flex flex-col items-center justify-between gap-6">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/25 border border-violet-500/60 text-xs font-semibold text-violet-200">
            <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-cyan-400 animate-ping' : 'bg-violet-400'}`} />
            <span>{isListening ? 'Listening...' : 'Ready to Listen'}</span>
          </div>

          <select
            value={activeAgent.id}
            onChange={(e) => setActiveAgentId(e.target.value)}
            className="h-9 px-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-xs font-medium text-[#B4B2DC] focus:outline-none focus:border-violet-500"
          >
            {agents.map((ag) => (
              <option key={ag.id} value={ag.id}>
                Agent: {ag.name} ({ag.language})
              </option>
            ))}
          </select>
        </div>

        {/* Glowing Concentric Orb */}
        <div className="flex flex-col items-center gap-5 my-2">
          <button
            type="button"
            onClick={toggleMic}
            className={`relative w-[220px] h-[220px] rounded-full bg-gradient-to-b from-[#15123A] to-[#0A0822] border-4 flex items-center justify-center cursor-pointer transition-all ${
              isListening
                ? 'border-cyan-400 orb-pulse'
                : 'border-violet-500/80 hover:border-cyan-400 glow-cyan'
            }`}
          >
            <div className="flex items-center gap-2.5 h-16">
              {[22, 42, 58, 64, 52, 38, 22].map((h, idx) => (
                <span
                  key={idx}
                  className={`w-2 rounded-full bg-gradient-to-t from-cyan-400 to-violet-500 ${
                    isListening ? 'eq-bar' : ''
                  }`}
                  style={{
                    height: `${h}px`,
                    animationDelay: `${idx * 0.11}s`,
                  }}
                />
              ))}
            </div>
          </button>

          <div className="text-center space-y-1">
            <h2 className="text-lg font-semibold text-white">
              {isListening ? 'Speak now...' : 'Tap to start speaking'}
            </h2>
            <p className="text-xs text-[#B4B2DC]">
              Or allow microphone access to talk with Voice.ai ({activeAgent.language})
            </p>
          </div>
        </div>

        {/* Bottom Voice Controls */}
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => navigate('settings')}
            title="Audio Settings"
            className="w-12 h-12 rounded-full bg-[#0F0C2E] border border-[#2D2A6E] hover:border-violet-500 flex items-center justify-center text-[#B4B2DC] hover:text-white cursor-pointer transition"
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={toggleMic}
            title={isListening ? 'Stop Listening' : 'Start Mic'}
            className={`w-[68px] h-[68px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] flex items-center justify-center text-white glow-purple cursor-pointer transition hover:scale-105 ${
              isListening ? 'ring-4 ring-cyan-400/50' : ''
            }`}
          >
            {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
          </button>

          <button
            type="button"
            onClick={handleEndCall}
            title="End Session"
            className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white cursor-pointer transition"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Right Live Conversation Panel */}
      {livePanelOpen ? (
        <div className="w-full lg:w-[390px] shrink-0 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span>Live Conversation</span>
            </div>
            <button
              type="button"
              onClick={() => setLivePanelOpen(false)}
              className="text-[#7C7AAE] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[360px] pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-indigo-900 to-indigo-600 text-white ml-6'
                    : 'bg-[#0F0C2E] border border-violet-500/45 text-white mr-4'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          {/* Quick type/send fallback + Spectrum */}
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUserPrompt(textInput);
                setTextInput('');
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type a prompt to test..."
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-xs text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] flex items-center justify-center text-white cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            {/* Audio spectrum visualizer */}
            <div className="flex items-center justify-between gap-1.5 h-10 px-2">
              {[12, 28, 40, 20, 36, 44, 28, 36, 44, 24, 36, 28, 40, 20, 32, 16].map((h, i) => (
                <span
                  key={i}
                  className={`w-1 rounded-full ${
                    i % 3 === 0 ? 'bg-cyan-400' : i % 2 === 0 ? 'bg-violet-500' : 'bg-indigo-500'
                  } ${isListening ? 'eq-bar' : 'opacity-75'}`}
                  style={{ height: `${h}px`, animationDelay: `${i * 0.08}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setLivePanelOpen(true)}
          className="self-start px-4 py-2 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-xs font-semibold text-cyan-300 cursor-pointer"
        >
          Show Live Chat
        </button>
      )}
    </div>
  );
};
