import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  StopCircle,
  Trash2,
} from 'lucide-react';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { usePlatform } from '../../context/PlatformContext';
import { createStableId, retrieveWorkspaceContext } from '../../lib/campusPackage';
import type { ChatMessage, ConversationThread, SourceCitation } from '../../types/platform';

function getStarterPrompts(category: string): string[] {
  switch (category) {
    case 'university':
    case 'school':
    case 'vocational':
      return [
        'Give me fees for all branches listed here.',
        'Are single hostel rooms available, and what housing tiers are stored?',
        'How do I request an official transcript or replace a campus ID card?',
      ];
    case 'hospital':
      return [
        'What are the inpatient visiting hours and visitor pass steps?',
        'How does long-stay family parking validation work?',
        'Where is Outpatient Registration and Billing Counseling located?',
      ];
    case 'military_admin':
      return [
        'What are the Central Dining Hall meal timings?',
        'How do I request a routine family guest day pass?',
        'Which recreation and family support facilities are listed?',
      ];
    case 'corporate_it':
      return [
        'How do visitors connect to guest Wi-Fi and get a day badge?',
        'What is the Metro-Link electric shuttle schedule and pass fee?',
        'How far in advance must I reserve Solstice Auditorium?',
      ];
    default:
      return [
        'Give me an overview of the departments and contact hours.',
        'What facilities and services are available on this campus?',
        'Are there any current announcements or key procedures I should know?',
      ];
  }
}

export const CampusAssistantPage: React.FC = () => {
  const {
    activeProfile,
    activeWorkspace,
    aiStatus,
    getThreads,
    saveThread,
    deleteThread,
    pushToast,
  } = usePlatform();

  const workspaceId = activeWorkspace?.id || '';
  const pkg = activeWorkspace?.packageData;

  const threads = useMemo(
    () => (workspaceId ? getThreads(workspaceId, 'campus-assistant') : []),
    [workspaceId, getThreads]
  );

  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  // Strictly reset view whenever user switches workspaces
  useEffect(() => {
    abortRef.current?.abort();
    setStreaming(false);
    setStreamingText('');
    setErrorBanner(null);
    const first = threads[0] || null;
    setActiveThreadId(first ? first.id : null);
    setMessages(first ? first.messages : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, streamingText]);

  if (!activeWorkspace || !pkg) return null;

  const starterPrompts = getStarterPrompts(pkg.manifest.category);

  const handleSelectThread = (thread: ConversationThread) => {
    abortRef.current?.abort();
    setStreaming(false);
    setStreamingText('');
    setErrorBanner(null);
    setActiveThreadId(thread.id);
    setMessages(thread.messages);
    setShowHistoryMobile(false);
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setStreamingText('');
    setErrorBanner(null);
    setActiveThreadId(null);
    setMessages([]);
    setShowHistoryMobile(false);
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      pushToast('Clipboard copy unavailable in this browser context.', 'warning');
    }
  };

  const sendQuestion = async (questionText: string, baseMessages?: ChatMessage[]) => {
    const trimmed = questionText.trim();
    if (!trimmed || streaming) return;

    setErrorBanner(null);
    setInput('');
    setStreaming(true);
    setStreamingText('');

    const prior = baseMessages ?? messages;
    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: createStableId('msg'),
      role: 'user',
      content: trimmed,
      createdAt: now,
    };
    const nextWithUser = [...prior, userMsg];
    setMessages(nextWithUser);

    const threadId = activeThreadId || createStableId('thr');
    setActiveThreadId(threadId);
    const threadTitle =
      prior.length === 0 ? trimmed.slice(0, 56) : threads.find((t) => t.id === threadId)?.title || trimmed.slice(0, 56);

    const retrieval = retrieveWorkspaceContext(pkg, trimmed);
    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';
    let streamError: string | null = null;

    try {
      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          campusName: pkg.manifest.name,
          campusCategory: pkg.manifest.category,
          contextText: retrieval.contextText,
          broadCoverageRequested: retrieval.broadCoverageRequested,
          query: trimmed,
          history: prior.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!resp.ok) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson.error || `Campus Assistant returned status ${resp.status}.`);
      }

      if (!resp.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';

        for (const frame of frames) {
          const lines = frame.split('\n');
          let eventType = 'message';
          let dataLine = '';
          for (const line of lines) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            if (line.startsWith('data:')) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;
          try {
            const payload = JSON.parse(dataLine);
            if (eventType === 'chunk' && typeof payload.text === 'string') {
              accumulated += payload.text;
              setStreamingText(accumulated);
            } else if (eventType === 'error') {
              streamError = payload.error || 'The AI assistant encountered an error while streaming.';
            }
          } catch {
            // Ignore malformed keepalive lines
          }
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        if (!accumulated) {
          streamError = 'Generation stopped.';
        }
      } else {
        streamError = err instanceof Error ? err.message : 'Unable to reach Campus Assistant.';
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
      setStreamingText('');
    }

    if (streamError && !accumulated) {
      setErrorBanner(streamError);
      // Persist the user message in thread so user can click Retry
      await saveThread({
        id: threadId,
        profileId: activeProfile?.id || 'guest-sandbox',
        workspaceId,
        role: 'campus-assistant',
        title: threadTitle,
        messages: nextWithUser,
        createdAt: threads.find((t) => t.id === threadId)?.createdAt || now,
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    const assistantMsg: ChatMessage = {
      id: createStableId('msg'),
      role: 'assistant',
      content: accumulated.trim(),
      createdAt: new Date().toISOString(),
      sources: retrieval.sources.slice(0, 6),
    };

    const finalMsgs = [...nextWithUser, assistantMsg];
    setMessages(finalMsgs);
    if (streamError) setErrorBanner(streamError);

    await saveThread({
      id: threadId,
      profileId: activeProfile?.id || 'guest-sandbox',
      workspaceId,
      role: 'campus-assistant',
      title: threadTitle,
      messages: finalMsgs,
      createdAt: threads.find((t) => t.id === threadId)?.createdAt || now,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRetryLast = () => {
    const lastUserIdx = [...messages].map((m) => m.role).lastIndexOf('user');
    if (lastUserIdx < 0) return;
    const question = messages[lastUserIdx].content;
    const prefix = messages.slice(0, lastUserIdx);
    sendQuestion(question, prefix);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
            AI Role Two · Strictly Grounded in {pkg.manifest.name}
          </p>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Campus Assistant
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Answers exclusively from approved records in this workspace. Conversations stay isolated to this campus.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistoryMobile((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span>History ({threads.length})</span>
          </button>
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {!aiStatus.aiConfigured && aiStatus.checked && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Live Gemini responses are currently unavailable because <code className="font-mono">GEMINI_API_KEY</code> is not configured on the server. You can browse this campus&apos;s verified records directly in the sidebar modules.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Isolated History Sidebar */}
        <aside
          aria-label="Workspace chat history"
          className={`${
            showHistoryMobile ? 'block' : 'hidden'
          } lg:block lg:col-span-3 bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2 max-h-[620px] overflow-y-auto`}
        >
          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Conversations ({threads.length})
          </p>
          {threads.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-500 dark:text-slate-400">
              No saved chats in this workspace yet.
            </p>
          ) : (
            <ul className="space-y-1">
              {threads.map((t) => (
                <li key={t.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleSelectThread(t)}
                    className={`flex-1 text-left px-2.5 py-2 rounded-lg text-xs truncate cursor-pointer ${
                      activeThreadId === t.id
                        ? 'bg-slate-100 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {t.title}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteThread(t.id);
                      if (activeThreadId === t.id) handleNewChat();
                    }}
                    className="p-1.5 rounded text-slate-400 hover:text-red-600 opacity-70 group-hover:opacity-100 cursor-pointer"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Main Chat Panel */}
        <section
          aria-label="Campus Assistant Chat"
          className="lg:col-span-9 bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col min-h-[540px] max-h-[680px]"
        >
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.length === 0 && !streaming ? (
              <div className="py-8 space-y-5 max-w-xl">
                <div className="space-y-1.5">
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    Ask {pkg.manifest.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Ask in English, Hindi, or Hinglish about departments, facilities, procedures, announcements, or stored fee schedules.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Suggested questions:</p>
                  <div className="flex flex-col gap-2">
                    {starterPrompts.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendQuestion(p)}
                        className="text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0F4C81] dark:hover:border-teal-500 bg-slate-50/70 dark:bg-[#0B1729] text-xs sm:text-sm text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[90%] rounded-xl px-4 py-3 ${
                      m.role === 'user'
                        ? 'bg-[#0F4C81] dark:bg-teal-700 text-white text-sm'
                        : 'bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    ) : (
                      <div className="space-y-3">
                        <MarkdownRenderer content={m.content} />

                        {/* Action bar + compact Sources strictly below reply */}
                        <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleCopy(m.id, m.content)}
                              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              {copiedId === m.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedId === m.id ? 'Copied' : 'Copy'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleRetryLast}
                              disabled={streaming}
                              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Retry</span>
                            </button>
                          </div>

                          {m.sources && m.sources.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSources((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                              }
                              className="inline-flex items-center gap-1 font-medium text-[#0F4C81] dark:text-teal-300 hover:underline cursor-pointer"
                            >
                              <BookOpen className="w-3 h-3" />
                              <span>Sources ({m.sources.length})</span>
                              {expandedSources[m.id] ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>

                        {m.sources && m.sources.length > 0 && expandedSources[m.id] && (
                          <ul className="pt-1 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                            {m.sources.map((src: SourceCitation) => (
                              <li key={`${m.id}-${src.id}`} className="flex items-center gap-2">
                                <span className="uppercase font-mono text-[10px] text-teal-700 dark:text-teal-300">
                                  {src.recordType}
                                </span>
                                <span className="truncate">{src.title}</span>
                                {src.version && <span className="text-slate-400">v{src.version}</span>}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {/* Live streaming bubble */}
            {streaming && (
              <div className="flex justify-start">
                <div className="max-w-[90%] rounded-xl px-4 py-3 bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800 space-y-2">
                  {streamingText ? (
                    <MarkdownRenderer content={streamingText} />
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600 dark:text-teal-400" />
                      <span>Searching approved records in {pkg.manifest.name}…</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Honest Error Notice with Retry */}
            {errorBanner && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-800 dark:text-red-200 flex items-center justify-between gap-3"
              >
                <span>{errorBanner}</span>
                {messages.some((m) => m.role === 'user') && !streaming && (
                  <button
                    type="button"
                    onClick={handleRetryLast}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${pkg.manifest.name}...`}
              disabled={streaming}
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            />
            {streaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                <StopCircle className="w-4 h-4" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            )}
          </form>
        </section>
      </div>
    </div>
  );
};
