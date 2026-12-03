import { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  Plus,
  Trash2,
  AlertCircle,
  Sparkles,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { aiService } from '../services/aiService';
import { CitySearchInput } from '../components/layout/CitySearchInput';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

const SUGGESTED_PROMPTS = [
  'Will it rain tomorrow?',
  'Should I carry an umbrella today?',
  'Is the weather suitable for outdoor activities?',
  'Summarize the weather for the next seven days.',
  'Suggest places to visit in this city.',
  'Compare air quality and weather between these two cities.',
];

export function AIAssistantPage() {
  const { selectedCity } = useCity();
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();

  const [status, setStatus] = useState({ configured: true, checked: false });
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [compareCity, setCompareCity] = useState(null);

  const bottomRef = useRef(null);

  useEffect(() => {
    aiService
      .getStatus()
      .then((s) => setStatus({ ...s, checked: true }))
      .catch(() => setStatus({ configured: false, checked: true, reason: 'Unable to reach AI service.' }));
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setConversations([]);
      return;
    }
    aiService
      .listConversations()
      .then(setConversations)
      .catch(() => {});
  }, [isAuthenticated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSelectConversation = async (conv) => {
    setActiveConvId(conv._id);
    try {
      const full = await aiService.getConversation(conv._id);
      setMessages(full.messages || []);
    } catch (err) {
      addToast({ type: 'error', title: 'Could not load conversation', message: err.message });
    }
  };

  const handleNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
  };

  const handleDeleteConv = async (id, e) => {
    e.stopPropagation();
    try {
      await aiService.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (activeConvId === id) handleNewChat();
    } catch (err) {
      addToast({ type: 'error', title: 'Delete failed', message: err.message });
    }
  };

  const handleSend = async (promptText) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;

    setInput('');
    const userMsg = { role: 'user', content: text, createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const res = await aiService.ask({
        message: text,
        conversationId: activeConvId,
        city: selectedCity,
        compareCities: compareCity ? [compareCity] : [],
      });

      const assistantMsg = {
        role: 'assistant',
        content: res.reply,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (res.conversationId && !activeConvId) {
        setActiveConvId(res.conversationId);
        if (isAuthenticated) {
          aiService.listConversations().then(setConversations).catch(() => {});
        }
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Error: ${err.message}`,
          isError: true,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AI City Intelligence Assistant
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Grounded in live CityPulse Open-Meteo weather, air quality, and OpenStreetMap places for{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{selectedCity.name}</span>
          </p>
        </div>

        <div className="flex w-full sm:w-auto flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <CitySearchInput
            placeholder="Optional 2nd city to compare..."
            className="w-full sm:w-60"
            onSelect={setCompareCity}
          />
          {compareCity && (
            <button
              type="button"
              onClick={() => setCompareCity(null)}
              className="cp-btn-secondary text-xs"
            >
              × {compareCity.name}
            </button>
          )}
        </div>
      </div>

      {status.checked && !status.configured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">OpenAI API Key Not Configured</p>
            <p className="mt-0.5">
              Set <code className="rounded bg-amber-100 dark:bg-amber-900/50 px-1 py-0.5 font-mono">OPENAI_API_KEY</code> in{' '}
              <code className="font-mono">.env</code> on the backend server and restart to enable AI responses. All other CityPulse modules remain fully functional.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Conversation History Sidebar */}
        <Card
          className="lg:col-span-1"
          title="Conversations"
          action={
            <button type="button" onClick={handleNewChat} className="cp-btn-ghost px-2 py-1 text-xs">
              <Plus className="h-3.5 w-3.5" /> New
            </button>
          }
        >
          {!isAuthenticated ? (
            <p className="text-xs text-slate-500">
              Sign in to automatically persist your AI conversation history in MongoDB. Guest chats work for the current session.
            </p>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-slate-500">No saved conversations yet. Ask a question to start one.</p>
          ) : (
            <div className="space-y-1.5 max-h-44 lg:max-h-[420px] overflow-y-auto">
              {conversations.map((conv) => (
                <div
                  key={conv._id}
                  onClick={() => handleSelectConversation(conv)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleSelectConversation(conv)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                    activeConvId === conv._id
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate font-medium">{conv.title || 'City Chat'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteConv(conv._id, e)}
                    aria-label="Delete conversation"
                    className="rounded p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Chat Area */}
        <Card className="lg:col-span-3 flex flex-col" bodyClassName="flex flex-col h-[calc(100vh-19rem)] min-h-[380px] max-h-[600px] sm:h-[560px]">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Badge tone="brand">
              <Sparkles className="h-3 w-3" /> Active context: {selectedCity.name}
            </Badge>
            {compareCity && <Badge tone="emerald">Comparing: {compareCity.name}</Badge>}
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center px-4">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                  <Bot className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Ask CityPulse AI about {selectedCity.name}
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                  Every answer uses real-time weather, forecast, air quality, and nearby place data fetched by the backend.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2 max-w-xl">
                  {SUGGESTED_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSend(p)}
                      disabled={!status.configured || sending}
                      className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-brand-600 text-white'
                        : m.isError
                          ? 'border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                          : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" />
                  Querying live city data &amp; generating answer...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="mt-2 flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about weather, air quality, or places in ${selectedCity.name}...`}
              disabled={sending}
              className="cp-input flex-1"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending || !status.configured}
              className="cp-btn-primary shrink-0 px-3 sm:px-4"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
