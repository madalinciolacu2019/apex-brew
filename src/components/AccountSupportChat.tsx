'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  KeyRound,
  LifeBuoy,
  Lock,
  LogIn,
  MessageSquare,
  PanelLeft,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface TicketReceipt {
  ticketNumber: string;
  status: string;
  priority: string;
  category: string;
  subject: string;
  createdAt: string;
}

interface ActionBadge {
  type: 'ACCOUNT_STATUS_CHECKED' | 'PASSWORD_RESET_INITIATED' | 'TICKET_CREATED';
  summary: string;
  ticket?: TicketReceipt;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  actions?: ActionBadge[];
  ticket?: TicketReceipt | null;
}

interface SavedConversationSummary {
  id: string;
  title: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

const SUGGESTED_QUESTIONS = [
  "I can't sign into my account — what should I check?",
  'How do I reset my forgotten password?',
  'Why would an account be restricted or disabled?',
  'How does APEX protect my account and session cookies?',
  'How does email verification work during recovery?',
  'I need to escalate an account issue to an Administrator.',
];

function formatTimeLabel(isoOrNow?: string): string {
  const d = isoOrNow ? new Date(isoOrNow) : new Date();
  if (Number.isNaN(d.getTime())) {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createWelcomeTurn(fullName?: string): ChatTurn {
  return {
    id: 'welcome-turn',
    role: 'assistant',
    content: fullName
      ? `Hello ${fullName}. Welcome to your private APEX Account Support assistant. Every conversation here is isolated to your account and saved automatically so you can continue anytime — or click "+ New Chat" to start a fresh topic. For your safety, please never share your password.`
      : 'Welcome to APEX Technical Account Support. You are currently in an isolated Guest session. Log in to keep your own private, saved conversation history across visits. For your protection, never share your password or tokens here.',
    timestamp: formatTimeLabel(),
  };
}

type AuthenticatedCustomer = NonNullable<ReturnType<typeof useAuth>['user']>;

export default function AccountSupportChat() {
  const { user, loading: authLoading } = useAuth();

  // Purge any legacy shared browser sessionStorage key from older versions
  useEffect(() => {
    try {
      sessionStorage.removeItem('apex_ai_account_support_session_v1');
    } catch {
      // ignore
    }
  }, []);

  // Keying by user.id guarantees a completely fresh, isolated assistant mount
  // whenever a customer logs in, logs out, or switches accounts on the same browser.
  const sessionKey = authLoading ? 'auth-loading' : user ? `user-${user.id}` : 'guest';

  return <AccountSupportSession key={sessionKey} user={user} authLoading={authLoading} />;
}

function AccountSupportSession({
  user,
  authLoading,
}: {
  user: AuthenticatedCustomer | null;
  authLoading: boolean;
}) {
  const [conversations, setConversations] = useState<SavedConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>(() => [createWelcomeTurn(user?.fullName)]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(() => Boolean(user) && !authLoading);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<{ code?: string; text: string } | null>(null);

  // Manual Escalation Fallback Dialog (native <dialog>)
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [ticketName, setTicketName] = useState(user?.fullName || '');
  const [ticketEmail, setTicketEmail] = useState(user?.email || '');
  const [ticketIdentifier, setTicketIdentifier] = useState(user?.username || '');
  const [ticketCategory, setTicketCategory] = useState('LOGIN_ISSUE');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketModalError, setTicketModalError] = useState<string | null>(null);

  // IME composition timestamp tracking (Modern Web Guidance: ime-safe-enter-submit)
  const lastCompositionEndAtRef = useRef<number | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const turnSeqRef = useRef(0);

  const nextLocalTurnId = (prefix: string) => {
    turnSeqRef.current += 1;
    return `${prefix}-${turnSeqRef.current}`;
  };

  const mapServerMessagesToTurns = useCallback(
    (
      serverMessages: Array<{
        id: string;
        role: 'user' | 'assistant';
        content: string;
        actions?: ActionBadge[];
        ticket?: TicketReceipt | null;
        createdAt?: string;
      }>
    ): ChatTurn[] => {
      if (!serverMessages || serverMessages.length === 0) {
        return [createWelcomeTurn(user?.fullName)];
      }
      return serverMessages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: formatTimeLabel(m.createdAt),
        actions: Array.isArray(m.actions) ? m.actions : [],
        ticket: m.ticket || null,
      }));
    },
    [user?.fullName]
  );

  // Load saved conversations asynchronously for authenticated customers
  useEffect(() => {
    if (authLoading || !user) return;

    let cancelled = false;

    const loadUserConversations = async () => {
      try {
        const res = await fetch('/api/ai/account-support/conversations?latest=true', {
          cache: 'no-store',
        });
        if (!res.ok) {
          if (!cancelled) {
            setConversations([]);
            setActiveConversationId(null);
            setTurns([createWelcomeTurn(user.fullName)]);
          }
          return;
        }
        const data = await res.json();
        if (cancelled) return;

        const list: SavedConversationSummary[] = data.conversations || [];
        setConversations(list);

        if (data.activeConversation) {
          setActiveConversationId(data.activeConversation.id);
          setTurns(mapServerMessagesToTurns(data.activeConversation.messages || []));
        } else {
          // Brand-new customer with 0 prior chats gets a fresh assistant
          setActiveConversationId(null);
          setTurns([createWelcomeTurn(user.fullName)]);
        }
      } catch {
        if (!cancelled) {
          setConversations([]);
          setActiveConversationId(null);
          setTurns([createWelcomeTurn(user.fullName)]);
        }
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    };

    loadUserConversations();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, mapServerMessagesToTurns]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns, isLoading]);

  const handleSelectConversation = async (convId: string) => {
    if (!user || isLoading) return;
    setSidebarOpenMobile(false);
    setErrorBanner(null);
    setLoadingHistory(true);

    try {
      const res = await fetch(
        `/api/ai/account-support/conversations?conversationId=${encodeURIComponent(convId)}`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.activeConversation) {
        setActiveConversationId(data.activeConversation.id);
        setTurns(mapServerMessagesToTurns(data.activeConversation.messages || []));
        if (Array.isArray(data.conversations)) {
          setConversations(data.conversations);
        }
      } else {
        setErrorBanner({
          text: data.error || 'Could not load that conversation.',
        });
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleStartNewConversation = () => {
    setActiveConversationId(null);
    setTurns([createWelcomeTurn(user?.fullName)]);
    setInput('');
    setErrorBanner(null);
    setSidebarOpenMobile(false);
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;

    const res = await fetch(
      `/api/ai/account-support/conversations?id=${encodeURIComponent(convId)}`,
      { method: 'DELETE' }
    );
    if (!res.ok) return;

    const remaining = conversations.filter((c) => c.id !== convId);
    setConversations(remaining);

    if (activeConversationId === convId) {
      if (remaining.length > 0) {
        handleSelectConversation(remaining[0].id);
      } else {
        handleStartNewConversation();
      }
    }
  };

  const refreshConversationListQuietly = async (activeId?: string | null) => {
    if (!user) return;
    try {
      const res = await fetch('/api/ai/account-support/conversations', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
        if (activeId) setActiveConversationId(activeId);
      }
    } catch {
      // ignore
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    setErrorBanner(null);
    const userTurn: ChatTurn = {
      id: nextLocalTurnId('u'),
      role: 'user',
      content: trimmed,
      timestamp: formatTimeLabel(),
    };

    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setInput('');
    setIsLoading(true);

    try {
      const apiMessages = nextTurns
        .filter((t) => t.id !== 'welcome-turn')
        .slice(-20)
        .map((t) => ({
          role: t.role,
          content: t.content,
        }));

      const res = await fetch('/api/ai/account-support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: user ? activeConversationId : undefined,
          messages: apiMessages,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorBanner({
          code: data.errorCode,
          text:
            data.error ||
            'Unable to complete AI support request right now. Please retry or submit an escalation ticket.',
        });
        return;
      }

      const assistantTurn: ChatTurn = {
        id: nextLocalTurnId('a'),
        role: 'assistant',
        content: data.reply || 'Please let me know how else I can assist with your account.',
        timestamp: formatTimeLabel(),
        actions: Array.isArray(data.actions) ? data.actions : [],
        ticket: data.createdTicket || null,
      };

      // Remove synthetic welcome card once real persisted thread starts
      setTurns((prev) => [
        ...prev.filter((t) => t.id !== 'welcome-turn'),
        assistantTurn,
      ]);

      if (user && data.conversation?.id) {
        setActiveConversationId(data.conversation.id);
        await refreshConversationListQuietly(data.conversation.id);
      }
    } catch {
      setErrorBanner({
        code: 'NETWORK_ERROR',
        text: 'Network connection error while contacting AI Account Support. Check your local server connection and try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleTextareaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (event.nativeEvent.isComposing) {
        return;
      }
      if (
        lastCompositionEndAtRef.current !== null &&
        Math.abs(event.timeStamp - lastCompositionEndAtRef.current) < 50
      ) {
        return;
      }
      formRef.current?.requestSubmit();
    }
  };

  const openManualEscalationModal = () => {
    setTicketModalError(null);
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  };

  const closeManualEscalationModal = () => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  };

  const handleManualTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketModalError(null);
    setTicketSubmitting(true);

    try {
      const res = await fetch('/api/v1/support-tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName: ticketName,
          contactEmail: ticketEmail,
          accountIdentifier: ticketIdentifier || undefined,
          category: ticketCategory,
          priority: 'HIGH',
          subject: ticketSubject,
          problemDescription: ticketDesc,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ticket) {
        setTicketModalError(data.error || 'Could not submit support ticket.');
        return;
      }

      closeManualEscalationModal();
      setTicketSubject('');
      setTicketDesc('');

      setTurns((prev) => [
        ...prev,
        {
          id: nextLocalTurnId('sys'),
          role: 'assistant',
          content: `Your escalation request has been officially logged and assigned to an Administrator under reference ${data.ticket.ticketNumber}.`,
          timestamp: formatTimeLabel(),
          ticket: data.ticket,
        },
      ]);
    } catch {
      setTicketModalError('Network error while submitting ticket.');
    } finally {
      setTicketSubmitting(false);
    }
  };

  const showPrompts =
    turns.length === 1 && turns[0]?.id === 'welcome-turn' && !isLoading && !loadingHistory;

  const activeConversationTitle =
    conversations.find((c) => c.id === activeConversationId)?.title || null;

  return (
    <section
      aria-label="AI Account Support Assistant"
      className="rounded-3xl bg-zinc-900/90 border border-white/10 shadow-2xl overflow-hidden flex flex-col h-[740px] max-h-[85vh]"
    >
      {/* Top Racing Red Accent */}
      <div className="h-[3px] w-full bg-gradient-to-r from-racing-red via-red-500 to-racing-red" />

      <div className="flex-1 flex min-h-0 relative">
        {/* Left Sidebar: Per-Customer Conversation History (ChatGPT-style) */}
        <aside
          aria-label="Your saved conversations"
          className={`${
            sidebarOpenMobile ? 'fixed inset-y-0 left-0 z-50 w-72' : 'hidden'
          } md:static md:flex md:w-64 bg-[#08080e] border-r border-white/10 flex-col shrink-0`}
        >
          <div className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleStartNewConversation}
              className="flex-1 py-2.5 px-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-[0_0_16px_rgba(225,6,0,0.3)]"
            >
              <Plus size={14} />
              <span>New Chat</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpenMobile(false)}
              aria-label="Close conversation sidebar"
              className="md:hidden p-2 rounded-xl bg-white/5 text-white/70 hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {user ? (
              <>
                <div className="px-2 py-1 flex items-center justify-between text-[10px] font-mono uppercase text-white/45">
                  <span>@{user.username} History</span>
                  <span>{conversations.length}</span>
                </div>

                {conversations.length === 0 ? (
                  <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 text-xs text-white/50 leading-relaxed">
                    No saved conversations yet. Send a message to start your first private thread.
                  </div>
                ) : (
                  conversations.map((conv) => {
                    const isActive = conv.id === activeConversationId;
                    return (
                      <div
                        key={conv.id}
                        onClick={() => handleSelectConversation(conv.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectConversation(conv.id);
                          }
                        }}
                        className={`group p-2.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                          isActive
                            ? 'bg-racing-red/20 border-racing-red/60 text-white'
                            : 'bg-zinc-900/60 hover:bg-zinc-800/80 border-white/5 text-white/75 hover:text-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <MessageSquare
                              size={12}
                              className={isActive ? 'text-racing-red shrink-0' : 'text-white/40 shrink-0'}
                            />
                            <span className="text-xs font-medium truncate">{conv.title}</span>
                          </div>
                          <div className="text-[10px] font-mono text-white/40 mt-1 pl-4">
                            {new Date(conv.updatedAt).toLocaleDateString('ro-RO', {
                              day: '2-digit',
                              month: 'short',
                            })}{' '}
                            • {conv.messageCount} msg
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteConversation(conv.id, e)}
                          aria-label={`Delete conversation ${conv.title}`}
                          title="Delete chat"
                          className="opacity-70 group-hover:opacity-100 p-1 rounded-lg hover:bg-red-500/20 text-white/40 hover:text-red-300 cursor-pointer shrink-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })
                )}
              </>
            ) : (
              <div className="p-4 rounded-2xl bg-zinc-900/80 border border-white/10 space-y-3 text-xs">
                <div className="font-orbitron text-[11px] font-bold uppercase text-white flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-racing-red" />
                  <span>Guest Session</span>
                </div>
                <p className="text-white/60 leading-relaxed">
                  Each customer gets their own private AI assistant and saved chat history. Log in to save and resume your conversations anytime.
                </p>
                <Link
                  href="/auth?next=/support"
                  className="w-full py-2 px-3 rounded-xl bg-white text-black hover:bg-racing-red hover:text-white font-orbitron text-[10px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <LogIn size={12} />
                  <span>Log In to Save Chats</span>
                </Link>
              </div>
            )}
          </div>
        </aside>

        {/* Main Chat Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="px-4 sm:px-5 py-3.5 bg-black/70 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpenMobile(true)}
                aria-label="Open saved conversations drawer"
                className="md:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white cursor-pointer shrink-0"
              >
                <PanelLeft size={17} />
              </button>

              <div className="relative w-10 h-10 rounded-2xl bg-racing-red/20 border border-racing-red/50 flex items-center justify-center text-racing-red shadow-[0_0_20px_rgba(225,6,0,0.28)] shrink-0">
                <Bot size={20} />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-black"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-orbitron text-xs sm:text-sm font-black uppercase tracking-wider text-white truncate">
                    {activeConversationTitle || 'APEX AI Account Specialist'}
                  </h2>
                  <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 font-mono text-[10px] text-white/70 shrink-0">
                    <ShieldCheck size={11} className="text-racing-red" />
                    {user ? `Private to @${user.username}` : 'Isolated Guest'}
                  </span>
                </div>
                <p className="text-[11px] text-white/50 font-mono truncate">
                  {user
                    ? 'Auto-saved to your account • Remembers full thread context'
                    : 'Ephemeral guest mode • Login diagnostics & secure recovery'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openManualEscalationModal}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white/80 hover:text-white font-orbitron text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Ticket size={13} className="text-racing-red" />
                <span>Escalate Ticket</span>
              </button>
              <button
                type="button"
                onClick={handleStartNewConversation}
                className="md:hidden px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-white font-orbitron text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} className="text-racing-red" />
                <span>New</span>
              </button>
            </div>
          </div>

          {/* Conversation Thread */}
          <div
            role="log"
            aria-live="polite"
            aria-label="Support conversation history"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 carbon-pattern"
          >
            {loadingHistory ? (
              <div className="py-12 text-center font-mono text-xs text-white/50">
                Loading your private conversation history...
              </div>
            ) : (
              turns.map((turn) => {
                const isUser = turn.role === 'user';
                return (
                  <div
                    key={turn.id}
                    className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <div
                      aria-hidden="true"
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        isUser
                          ? 'bg-white/10 border-white/20 text-white'
                          : 'bg-racing-red/20 border-racing-red/45 text-racing-red'
                      }`}
                    >
                      {isUser ? <UserIcon size={15} /> : <Bot size={16} />}
                    </div>

                    <div
                      className={`max-w-[85%] sm:max-w-[78%] space-y-2 ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'bg-racing-red text-white shadow-[0_6px_22px_rgba(225,6,0,0.28)]'
                            : 'bg-zinc-900/95 border border-white/10 text-white/90'
                        }`}
                      >
                        {turn.content}
                      </div>

                      {turn.actions && turn.actions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {turn.actions.map((act, idx) => (
                            <span
                              key={`${turn.id}-act-${idx}`}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[11px]"
                            >
                              <CheckCircle2 size={12} />
                              {act.summary}
                            </span>
                          ))}
                        </div>
                      )}

                      {turn.ticket && (
                        <div className="rounded-2xl bg-black/85 border border-emerald-500/45 p-4 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-orbitron text-xs font-black uppercase text-emerald-300 flex items-center gap-1.5">
                              <CheckCircle2 size={14} />
                              Ticket Submitted: {turn.ticket.ticketNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] uppercase">
                              {turn.ticket.status}
                            </span>
                          </div>
                          <p className="text-white/80 font-medium">{turn.ticket.subject}</p>
                          <p className="text-[11px] font-mono text-white/50">
                            Assigned to: Administrator • Priority: {turn.ticket.priority} • Category:{' '}
                            {turn.ticket.category.replace(/_/g, ' ')}
                          </p>
                        </div>
                      )}

                      <div
                        className={`text-[10px] font-mono text-white/40 px-1 ${
                          isUser ? 'text-right' : 'text-left'
                        }`}
                      >
                        {isUser ? (user ? `@${user.username}` : 'You') : 'APEX AI Support'} •{' '}
                        {turn.timestamp}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {isLoading && (
              <div className="flex items-start gap-3" role="status" aria-label="AI Specialist is typing">
                <div className="w-8 h-8 rounded-xl bg-racing-red/20 border border-racing-red/45 text-racing-red flex items-center justify-center shrink-0">
                  <Bot size={16} />
                </div>
                <div className="rounded-2xl px-4 py-3 bg-zinc-900/95 border border-white/10 flex items-center gap-2.5">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-racing-red animate-bounce [animation-delay:-0.25s]" />
                    <span className="w-2 h-2 rounded-full bg-racing-red animate-bounce [animation-delay:-0.12s]" />
                    <span className="w-2 h-2 rounded-full bg-racing-red animate-bounce" />
                  </div>
                  <span className="text-xs font-mono text-white/60">
                    Analyzing account diagnostics...
                  </span>
                </div>
              </div>
            )}

            {showPrompts && (
              <div className="pt-2 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-orbitron uppercase tracking-widest text-white/50">
                  <Sparkles size={12} className="text-racing-red" />
                  <span>Suggested Support Topics</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left p-3 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 hover:border-racing-red/45 text-xs text-white/80 hover:text-white transition-all cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {errorBanner && (
              <div
                role="alert"
                className="rounded-2xl bg-red-950/70 border border-red-500/45 p-4 space-y-2.5 text-xs text-red-100"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-orbitron text-[11px] font-bold uppercase text-red-300">
                      Support Service Notice {errorBanner.code ? `(${errorBanner.code})` : ''}
                    </div>
                    <p className="leading-relaxed">{errorBanner.text}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pl-6">
                  <Link
                    href="/auth/reset-password"
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1"
                  >
                    <KeyRound size={11} />
                    Self-Service Password Reset
                  </Link>
                  <button
                    type="button"
                    onClick={openManualEscalationModal}
                    className="px-3 py-1.5 rounded-lg bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LifeBuoy size={11} />
                    Submit Admin Ticket Directly
                  </button>
                </div>
              </div>
            )}

            <div ref={threadEndRef} />
          </div>

          {/* Input Composer */}
          <form
            ref={formRef}
            onSubmit={handleFormSubmit}
            className="p-4 bg-black/80 border-t border-white/10 space-y-2"
          >
            <div className="flex items-end gap-2.5">
              <div className="flex-1">
                <label htmlFor="ai-support-message-input" className="sr-only">
                  Describe your account or sign-in issue (never enter your password)
                </label>
                <textarea
                  id="ai-support-message-input"
                  name="message"
                  rows={2}
                  maxLength={2000}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onCompositionEnd={(e) => {
                    lastCompositionEndAtRef.current = e.timeStamp;
                  }}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder="Message APEX AI Support... (Never enter your password)"
                  className="w-full min-h-[52px] max-h-32 px-4 py-3 rounded-2xl bg-zinc-900 border border-white/15 text-base text-white placeholder:text-white/35 focus:outline-none focus:border-racing-red resize-y"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="min-h-[52px] px-5 py-3 rounded-2xl bg-racing-red hover:bg-red-700 disabled:opacity-45 text-white font-orbitron text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0 shadow-[0_0_20px_rgba(225,6,0,0.3)]"
              >
                <Send size={15} />
                <span className="hidden sm:inline">{isLoading ? 'Sending' : 'Send'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/45 px-1">
              <span className="inline-flex items-center gap-1">
                <Lock size={11} className="text-racing-red" />
                Never share passwords or reset tokens. Enter to send, Shift+Enter for new line.
              </span>
              <Link href="/auth/reset-password" className="text-racing-red hover:underline font-medium">
                Direct Reset Form →
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Native <dialog> Direct Administrator Escalation Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="manual-ticket-dialog-title"
        className="m-auto w-full max-w-lg rounded-3xl bg-[#0d0d14] text-white border border-white/15 p-0 shadow-2xl"
      >
        <form onSubmit={handleManualTicketSubmit} className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <span className="font-mono text-[10px] uppercase text-racing-red">
                ADMINISTRATOR ESCALATION
              </span>
              <h1 id="manual-ticket-dialog-title" className="font-orbitron text-lg font-black uppercase">
                Create Support Ticket
              </h1>
            </div>
            <button
              type="button"
              onClick={closeManualEscalationModal}
              aria-label="Close escalation dialog"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {ticketModalError && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
              {ticketModalError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tk-name" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                Your Name *
              </label>
              <input
                id="tk-name"
                type="text"
                required
                value={ticketName}
                onChange={(e) => setTicketName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-base text-white"
              />
            </div>
            <div>
              <label htmlFor="tk-email" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                Contact Email *
              </label>
              <input
                id="tk-email"
                type="email"
                required
                value={ticketEmail}
                onChange={(e) => setTicketEmail(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-base text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tk-id" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                Affected Username / Email
              </label>
              <input
                id="tk-id"
                type="text"
                value={ticketIdentifier}
                onChange={(e) => setTicketIdentifier(e.target.value)}
                placeholder="e.g. driver"
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-base text-white"
              />
            </div>
            <div>
              <label htmlFor="tk-cat" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                Issue Category *
              </label>
              <select
                id="tk-cat"
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-base text-white"
              >
                <option value="LOGIN_ISSUE">Login / Sign-In Problem</option>
                <option value="ACCOUNT_LOCKOUT">Disabled / Restricted Account</option>
                <option value="PASSWORD_RESET">Password Recovery Help</option>
                <option value="EMAIL_VERIFICATION">Email Verification</option>
                <option value="SECURITY_CONCERN">Security Concern</option>
                <option value="OTHER">Other Account Request</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tk-subj" className="block text-xs font-semibold uppercase text-white/80 mb-1">
              Subject *
            </label>
            <input
              id="tk-subj"
              type="text"
              required
              minLength={4}
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Brief summary of your account issue"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-base text-white"
            />
          </div>

          <div>
            <label htmlFor="tk-desc" className="block text-xs font-semibold uppercase text-white/80 mb-1">
              Problem Description * (Do NOT include passwords)
            </label>
            <textarea
              id="tk-desc"
              rows={3}
              required
              minLength={10}
              value={ticketDesc}
              onChange={(e) => setTicketDesc(e.target.value)}
              placeholder="Describe what happens when you try to access your account..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeManualEscalationModal}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-orbitron uppercase cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={ticketSubmitting}
              className="px-5 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-50 text-white font-orbitron text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              {ticketSubmitting ? 'Submitting...' : 'Submit Ticket to Admin'}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
