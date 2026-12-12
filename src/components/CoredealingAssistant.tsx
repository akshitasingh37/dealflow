import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  MapPin,
  Maximize2,
  MessageSquarePlus,
  Minus,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CoredealingRobotMascot,
  type RobotExpression,
} from './CoredealingRobotMascot';
import type {
  AssistantCompanyCard,
  AssistantConnectionDraft,
} from '../shared/assistantTools';
import type {
  CompanyProfile,
  ConnectionRequest,
  MatchResult,
} from '../types/coredealing';

interface CoredealingAssistantProps {
  activeCompany: CompanyProfile | null;
  registeredCompanies: CompanyProfile[];
  allCompanies: CompanyProfile[];
  requests: ConnectionRequest[];
  isSignedIn: boolean;
  onSendConnectionRequest: (match: MatchResult, message: string) => Promise<void>;
  onEnterDemo: () => void;
  onSignIn: () => void;
}

type ChatViewState = 'closed' | 'open' | 'minimized';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  matchedCompanies?: AssistantCompanyCard[];
  connectionDraft?: AssistantConnectionDraft | null;
  isError?: boolean;
  retryPrompt?: string;
}

const SUGGESTED_QUESTIONS: string[] = [
  'Find suppliers for my business.',
  'Find potential buyers.',
  'Explain my business matches.',
  'Discover collaboration opportunities.',
  'Help me create a connection message.',
];

const SEARCH_INTENT_REGEX =
  /\b(find|search|supplier|suppliers|vendor|buyer|buyers|distributor|distributors|partner|partners|collaborat|match|matches|directory|packaging|pouch|logistics|manufacturer|sourcing|opportunity|opportunities|need|looking for)\b/i;

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createWelcomeMessage(activeCompany: CompanyProfile | null): ChatMessage {
  const greeting = activeCompany
    ? `Hello ${activeCompany.representativeName || 'there'}! I'm Coredealing AI, your smart business companion for ${activeCompany.name}. Let's find the right opportunities together!`
    : "Hello! I'm Coredealing AI, your smart business companion. Let's find the right opportunities together!";

  return {
    id: 'welcome_msg',
    role: 'model',
    text: greeting,
    timestamp: formatTime(new Date()),
  };
}

/**
 * Safely render inline **bold** segments without raw HTML injection.
 */
function renderInlineText(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((segment, idx) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#0E2240]">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{segment}</React.Fragment>;
  });
}

function FormattedMessageText({ text, isUser }: { text: string; isUser: boolean }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed break-words">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span
                className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                  isUser ? 'bg-[#93C5FD]' : 'bg-[#2563EB]'
                }`}
              />
              <span>{isUser ? bulletMatch[1] : renderInlineText(bulletMatch[1])}</span>
            </div>
          );
        }
        return <p key={idx}>{isUser ? rawLine : renderInlineText(rawLine)}</p>;
      })}
    </div>
  );
}

interface DraftCardProps {
  draft: AssistantConnectionDraft;
  allCompanies: CompanyProfile[];
  requests: ConnectionRequest[];
  activeCompany: CompanyProfile | null;
  isSignedIn: boolean;
  onSendConnectionRequest: (match: MatchResult, message: string) => Promise<void>;
  onEnterDemo: () => void;
  onSignIn: () => void;
  onDraftSent?: () => void;
}

function EditableConnectionDraftCard({
  draft,
  allCompanies,
  requests,
  activeCompany,
  isSignedIn,
  onSendConnectionRequest,
  onEnterDemo,
  onSignIn,
  onDraftSent,
}: DraftCardProps) {
  const [messageText, setMessageText] = useState(draft.message);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const existingRequest = useMemo(() => {
    if (!activeCompany) return null;
    return (
      requests.find(
        (r) =>
          (r.senderCompanyId === activeCompany.id &&
            r.targetCompanyId === draft.targetCompanyId) ||
          (r.targetCompanyId === activeCompany.id &&
            r.senderCompanyId === draft.targetCompanyId)
      ) || null
    );
  }, [requests, activeCompany, draft.targetCompanyId]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const handleConfirmSend = async () => {
    const trimmed = messageText.trim();
    if (!trimmed) {
      setSendError('Please enter a message before sending.');
      return;
    }

    const targetCompany = allCompanies.find((c) => c.id === draft.targetCompanyId);
    if (!targetCompany) {
      setSendError('Target company profile could not be loaded. Please refresh and try again.');
      return;
    }

    setSending(true);
    setSendError(null);
    try {
      const syntheticMatch: MatchResult = {
        company: targetCompany,
        direction: draft.direction,
        score: draft.matchScore,
        qualified: true,
        isTwoWayMatch: false,
        reverseScore: 0,
        reverseReasons: [],
        breakdown: {
          productScore: 0,
          industryScore: 0,
          regionScore: 0,
          commercialScore: 0,
          certificationScore: 0,
          twoWayBonus: 0,
        },
        reasons: draft.matchReasons,
        fulfilledRequirements: [],
        matchedCapabilities: [],
        failedConstraints: [],
        missingOrPartial: [],
      };
      await onSendConnectionRequest(syntheticMatch, trimmed);
      setSentSuccess(true);
      onDraftSent?.();
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : 'Unable to send connection request right now.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-2.5 rounded-xl border border-[#D4DFEE] bg-[#FFFFFF] overflow-hidden shadow-xs">
      <div className="px-3.5 py-2.5 bg-[#0E2240] text-[#FFFFFF] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold truncate">
            Draft Connection Request · {draft.targetCompanyName}
          </p>
          <p className="text-[11px] text-[#BDD0EC] truncate">
            To {draft.targetRepresentativeName || 'Business Team'}
            {draft.targetLocation ? ` · ${draft.targetLocation}` : ''}
          </p>
        </div>
        {draft.matchScore > 0 && (
          <span className="font-mono text-[11px] font-semibold text-[#93C5FD] shrink-0 tabular-nums">
            {draft.matchScore}% Fit
          </span>
        )}
      </div>

      <div className="p-3 space-y-2.5">
        <label className="block text-[11px] font-medium text-[#526074]">
          Review and edit your message before sending:
        </label>
        <textarea
          value={messageText}
          onChange={(e) => {
            setMessageText(e.target.value);
            if (sendError) setSendError(null);
          }}
          rows={6}
          disabled={sentSuccess || sending}
          className="w-full rounded-lg border border-[#D4DFEE] bg-[#F8FAFD] px-3 py-2 text-xs text-[#0E2240] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#1E4E9E] resize-y disabled:opacity-75"
        />

        {sendError && (
          <p className="text-[11px] text-[#B42332] flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{sendError}</span>
          </p>
        )}

        {sentSuccess || existingRequest ? (
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#156548]">
              <CheckCircle2 className="w-4 h-4" />
              {sentSuccess
                ? 'Connection Request Sent'
                : existingRequest?.status === 'accepted'
                ? 'Already Connected'
                : 'Request Pending'}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#3B4D66] hover:text-[#0E2240] bg-[#F1F5FB] rounded-lg transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#156548]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        ) : isSignedIn && activeCompany ? (
          <div className="space-y-2 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-medium text-[#3B4D66] hover:text-[#0E2240] bg-[#F1F5FB] hover:bg-[#E5EDF8] rounded-lg transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#156548]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleConfirmSend}
                disabled={sending || !messageText.trim()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#93C5FD]" />
                {sending ? 'Sending...' : 'Confirm & Send Request'}
              </button>
            </div>
            <p className="text-[10px] text-[#64748B]">
              Nothing is sent until you click Confirm &amp; Send Request.
            </p>
          </div>
        ) : (
          <div className="space-y-2 pt-0.5">
            <p className="text-[11px] text-[#526074]">
              Copy this draft or open your workspace to send the connection request directly on Coredealing.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#3B4D66] bg-[#F1F5FB] hover:bg-[#E5EDF8] rounded-lg transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#156548]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? 'Copied' : 'Copy Draft'}
              </button>
              <button
                type="button"
                onClick={onEnterDemo}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg transition-colors cursor-pointer"
              >
                Try Demo Workspace
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#0E2240] border border-[#D4DFEE] hover:bg-[#F1F5FB] rounded-lg transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function CoredealingAssistant({
  activeCompany,
  registeredCompanies,
  allCompanies,
  requests,
  isSignedIn,
  onSendConnectionRequest,
  onEnterDemo,
  onSignIn,
}: CoredealingAssistantProps) {
  const prefersReducedMotion = useReducedMotion();
  const [viewState, setViewState] = useState<ChatViewState>('closed');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(activeCompany),
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Mascot interactive state & expression engine
  const [robotExpression, setRobotExpression] = useState<RobotExpression>('idle');
  const [isMascotHovered, setIsMascotHovered] = useState(false);
  const [lookOffset, setLookOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastCompanyIdRef = useRef<string | null>(activeCompany?.id ?? null);
  const exprTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchPhaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearExpressionTimers = () => {
    if (exprTimerRef.current) {
      clearTimeout(exprTimerRef.current);
      exprTimerRef.current = null;
    }
    if (searchPhaseTimerRef.current) {
      clearTimeout(searchPhaseTimerRef.current);
      searchPhaseTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearExpressionTimers();
  }, []);

  const triggerTemporaryExpression = (expr: RobotExpression, durationMs: number) => {
    clearExpressionTimers();
    setRobotExpression(expr);
    exprTimerRef.current = setTimeout(() => {
      setRobotExpression('idle');
      exprTimerRef.current = null;
    }, durationMs);
  };

  // Refresh welcome message seamlessly if the user signs in/out before starting a conversation
  useEffect(() => {
    const nextId = activeCompany?.id ?? null;
    if (nextId !== lastCompanyIdRef.current) {
      lastCompanyIdRef.current = nextId;
      setMessages((prev) =>
        prev.length === 1 && prev[0].id === 'welcome_msg'
          ? [createWelcomeMessage(activeCompany)]
          : prev
      );
    }
  }, [activeCompany]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (viewState === 'open') {
      messagesEndRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [messages, isLoading, viewState, prefersReducedMotion]);

  // Focus input when opening chat
  useEffect(() => {
    if (viewState === 'open') {
      const t = setTimeout(() => inputRef.current?.focus(), 220);
      return () => clearTimeout(t);
    }
  }, [viewState]);

  // Close with Escape
  useEffect(() => {
    if (viewState !== 'open') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseChat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewState]);

  const handleOpenChat = () => {
    setViewState('open');
    setIsMascotHovered(false);
    setLookOffset({ x: 0, y: 0 });
    if (!isLoading) {
      triggerTemporaryExpression('welcome', 2400);
    }
  };

  const handleMinimizeChat = () => {
    setViewState('minimized');
    if (!isLoading) {
      setRobotExpression('idle');
    }
  };

  const handleCloseChat = () => {
    setViewState('closed');
    setIsMascotHovered(false);
    setLookOffset({ x: 0, y: 0 });
    if (!isLoading) {
      clearExpressionTimers();
      setRobotExpression('idle');
    }
  };

  const handleMascotMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setLookOffset({
      x: Math.max(-1, Math.min(1, relX)) * 2.8,
      y: Math.max(-1, Math.min(1, relY)) * 1.9,
    });
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: formatTime(new Date()),
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome_msg' && !m.isError)
      .slice(-18)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // Transition robot expression smoothly: Thinking -> Searching when looking up businesses
    clearExpressionTimers();
    const isSearchQuery = SEARCH_INTENT_REGEX.test(trimmed);
    setRobotExpression('thinking');
    if (isSearchQuery) {
      searchPhaseTimerRef.current = setTimeout(() => {
        setRobotExpression('searching');
      }, 450);
    }

    try {
      const response = await fetch('/api/assistant-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          activeCompany,
          registeredCompanies,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        matchedCompanies?: AssistantCompanyCard[];
        connectionDraft?: AssistantConnectionDraft | null;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.error || 'Coredealing AI could not complete that request.'
        );
      }

      const matched = Array.isArray(data.matchedCompanies) ? data.matchedCompanies : [];
      const draft = data.connectionDraft ?? null;

      const assistantMessage: ChatMessage = {
        id: `model_${Date.now()}`,
        role: 'model',
        text:
          data.reply ||
          'I checked the Coredealing directory for you. Let me know how you would like to refine your search.',
        timestamp: formatTime(new Date()),
        matchedCompanies: matched,
        connectionDraft: draft,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (matched.length > 0 || draft) {
        triggerTemporaryExpression('success', 4500);
      } else {
        triggerTemporaryExpression('welcome', 1800);
      }
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Unable to reach Coredealing AI. Please try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'model',
          text: errorText,
          timestamp: formatTime(new Date()),
          isError: true,
          retryPrompt: trimmed,
        },
      ]);
      clearExpressionTimers();
      setRobotExpression('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    if (isLoading) return;
    setMessages([createWelcomeMessage(activeCompany)]);
    setInputValue('');
    triggerTemporaryExpression('welcome', 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const showQuickSuggestions = messages.length <= 1 && !isLoading;

  const statusLine = useMemo(() => {
    if (robotExpression === 'searching') return 'Scanning Coredealing directory...';
    if (robotExpression === 'thinking') return 'Thinking through your request...';
    if (robotExpression === 'success') return 'Found great opportunities for you!';
    if (robotExpression === 'error') return 'Hit a small snag — ready to retry';
    return 'Your smart business companion';
  }, [robotExpression]);

  return (
    <>
      {/* Expanded Chat Window */}
      <AnimatePresence>
        {viewState === 'open' && (
          <motion.section
            role="dialog"
            aria-label="Coredealing AI Chat Window"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 24, scale: 0.94 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.95 }
            }
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-3 bottom-3 h-[82vh] sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[420px] sm:h-[625px] max-h-[86vh] z-40 flex flex-col rounded-2xl bg-[#FFFFFF] border border-[#D4DFEE] shadow-[0_24px_64px_-16px_rgba(14,34,64,0.34)] overflow-hidden"
          >
            {/* Navy & Royal-Blue Robot Mascot Header */}
            <header className="bg-gradient-to-r from-[#0B1C36] via-[#0E2240] to-[#15315E] text-[#FFFFFF] px-4 py-3 flex items-center justify-between gap-2.5 shrink-0 border-b border-[#1E3B6B]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#16315C]/90 border border-[#3B82F6]/35 flex items-center justify-center shrink-0 shadow-inner">
                  <CoredealingRobotMascot
                    expression={robotExpression}
                    size="header"
                    disableFloat
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold tracking-tight text-[#FFFFFF] truncate">
                    Coredealing AI
                  </h2>
                  <p className="text-[11px] text-[#BDD0EC] truncate">
                    {statusLine}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={handleClearChat}
                  disabled={isLoading}
                  title="Clear chat"
                  aria-label="Clear chat"
                  className="p-2 rounded-lg text-[#BDD0EC] hover:text-[#FFFFFF] hover:bg-[#1E3B6B] transition-colors cursor-pointer disabled:opacity-40"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleMinimizeChat}
                  title="Minimize chat"
                  aria-label="Minimize chat"
                  className="p-2 rounded-lg text-[#BDD0EC] hover:text-[#FFFFFF] hover:bg-[#1E3B6B] transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCloseChat}
                  title="Close chat"
                  aria-label="Close chat"
                  className="p-2 rounded-lg text-[#BDD0EC] hover:text-[#FFFFFF] hover:bg-[#1E3B6B] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Clean Grounding Context Bar */}
            <div className="px-4 py-2 bg-[#F4F7FC] border-b border-[#E3EAF5] flex items-center justify-between gap-2 text-[11px] text-[#4A5D78] shrink-0">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Building2 className="w-3.5 h-3.5 text-[#1E4E9E] shrink-0" />
                <span className="truncate">
                  {activeCompany
                    ? `Active Profile: ${activeCompany.name}`
                    : `Connected to ${allCompanies.length} Coredealing businesses`}
                </span>
              </span>
              <span className="text-[11px] text-[#64748B] shrink-0">
                Live Directory
              </span>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-[#F8FAFD]">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <motion.div
                    key={msg.id}
                    initial={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 ${
                        isUser
                          ? 'bg-[#0E2240] text-[#FFFFFF] rounded-br-sm shadow-xs'
                          : msg.isError
                          ? 'bg-[#FDF0F1] text-[#8E1C28] border border-[#F2C6CB] rounded-bl-sm'
                          : 'bg-[#FFFFFF] text-[#1E2E45] border border-[#DCE5F2] rounded-bl-sm shadow-xs'
                      }`}
                    >
                      {msg.isError ? (
                        <div className="space-y-2">
                          <div className="flex items-start gap-2 text-xs leading-relaxed">
                            <AlertCircle className="w-4 h-4 text-[#B42332] shrink-0 mt-0.5" />
                            <span>{msg.text}</span>
                          </div>
                          {msg.retryPrompt && (
                            <button
                              type="button"
                              onClick={() => sendMessage(msg.retryPrompt!)}
                              disabled={isLoading}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#0E2240] bg-[#FFFFFF] border border-[#D4DFEE] hover:bg-[#F1F5FB] rounded-lg transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Try Again
                            </button>
                          )}
                        </div>
                      ) : (
                        <FormattedMessageText text={msg.text} isUser={isUser} />
                      )}

                      {/* Real Matched Business Cards */}
                      {!isUser && msg.matchedCompanies && msg.matchedCompanies.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {msg.matchedCompanies.map((company) => (
                            <div
                              key={company.id}
                              className="rounded-xl border border-[#DCE5F2] bg-[#F8FAFD] p-3 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#0E2240] truncate">
                                    {company.name}
                                  </p>
                                  <p className="text-[11px] text-[#526074] flex items-center gap-1 mt-0.5">
                                    <MapPin className="w-3 h-3 text-[#1E4E9E] shrink-0" />
                                    <span className="truncate">
                                      {company.city}
                                      {company.state ? `, ${company.state}` : ''} · {company.industry}
                                    </span>
                                  </p>
                                </div>
                                {company.score > 0 && (
                                  <span className="font-mono text-xs font-bold text-[#0E2240] shrink-0 tabular-nums">
                                    {company.score}% Fit
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#3B4D66]">
                                {company.moq > 0 && (
                                  <span className="font-mono tabular-nums">
                                    MOQ: {company.moq.toLocaleString('en-IN')} {company.moqUnit}
                                  </span>
                                )}
                                {company.certifications.length > 0 && (
                                  <span className="inline-flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3 text-[#156548] shrink-0" />
                                    {company.certifications.slice(0, 3).join(', ')}
                                  </span>
                                )}
                              </div>

                              {company.reasons.length > 0 && (
                                <p className="text-[11px] text-[#526074] leading-snug">
                                  {company.reasons[0]}
                                </p>
                              )}

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() =>
                                    sendMessage(`Why is ${company.name} a good match?`)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#0E2240] bg-[#FFFFFF] border border-[#D4DFEE] hover:border-[#0E2240] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <HelpCircle className="w-3 h-3 text-[#1E4E9E]" />
                                  Why this match?
                                </button>
                                <button
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() =>
                                    sendMessage(
                                      `Write a professional connection request to ${company.name}.`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <MessageSquarePlus className="w-3 h-3 text-[#93C5FD]" />
                                  Draft Message
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Editable Connection Message Card */}
                      {!isUser && msg.connectionDraft && (
                        <EditableConnectionDraftCard
                          draft={msg.connectionDraft}
                          allCompanies={allCompanies}
                          requests={requests}
                          activeCompany={activeCompany}
                          isSignedIn={isSignedIn}
                          onSendConnectionRequest={onSendConnectionRequest}
                          onDraftSent={() => triggerTemporaryExpression('success', 3600)}
                          onEnterDemo={() => {
                            handleCloseChat();
                            onEnterDemo();
                          }}
                          onSignIn={() => {
                            handleCloseChat();
                            onSignIn();
                          }}
                        />
                      )}
                    </div>

                    <span className="mt-1 px-1 text-[10px] font-mono text-[#7D8A9C] tabular-nums">
                      {msg.timestamp}
                    </span>
                  </motion.div>
                );
              })}

              {/* Quick Suggestion Buttons */}
              {showQuickSuggestions && (
                <div className="pt-1 space-y-2">
                  <p className="text-[11px] font-semibold text-[#526074] px-0.5">
                    Try asking Coredealing AI
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {SUGGESTED_QUESTIONS.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => sendMessage(question)}
                        className="text-left px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#DCE5F2] hover:border-[#1E4E9E] hover:bg-[#F1F6FD] text-xs font-medium text-[#0E2240] transition-colors flex items-center justify-between gap-2 cursor-pointer group"
                      >
                        <span>{question}</span>
                        <Send className="w-3 h-3 text-[#2563EB] opacity-60 group-hover:opacity-100 shrink-0 transition-opacity" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Typing & Thinking Indicator */}
              {isLoading && (
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-end gap-2"
                >
                  <div className="bg-[#FFFFFF] border border-[#DCE5F2] rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-xs flex items-center gap-2.5">
                    <CoredealingRobotMascot
                      expression={robotExpression}
                      size="mini"
                      disableFloat
                    />
                    <div className="flex items-center gap-1" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0E2240] animate-bounce [animation-delay:-0.25s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce [animation-delay:-0.12s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#60A5FA] animate-bounce" />
                    </div>
                    <span className="text-xs text-[#526074]">
                      {robotExpression === 'searching'
                        ? 'Scanning verified matches...'
                        : 'Coredealing AI is thinking...'}
                    </span>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(inputValue);
              }}
              className="p-3 bg-[#FFFFFF] border-t border-[#E3EAF5] shrink-0"
            >
              <div className="flex items-end gap-2 bg-[#F4F7FC] border border-[#D4DFEE] focus-within:border-[#1E4E9E] focus-within:ring-2 focus-within:ring-[#2563EB]/15 rounded-xl px-3 py-2 transition-all">
                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Coredealing AI about suppliers, buyers, or matches..."
                  rows={1}
                  maxLength={2000}
                  disabled={isLoading}
                  className="flex-1 bg-transparent text-xs text-[#0E2240] placeholder:text-[#7D8A9C] focus:outline-none resize-none max-h-24 leading-relaxed py-0.5"
                />
                <button
                  type="submit"
                  disabled={isLoading || !inputValue.trim()}
                  aria-label="Send message"
                  className="w-8 h-8 rounded-lg bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-40 text-[#FFFFFF] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#93C5FD]" />
                </button>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Cute Animated Robot Mascot Companion (when closed or minimized) */}
      <AnimatePresence>
        {viewState !== 'open' && (
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.85, y: 12 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.85, y: 12 }
            }
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex items-end gap-2.5 pointer-events-none"
          >
            {/* Hover Speech Bubble OR Minimized Resume Bar */}
            <AnimatePresence mode="wait">
              {viewState === 'minimized' ? (
                <motion.div
                  key="minimized-bar"
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                  animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-auto mb-3 flex items-center gap-2 bg-[#0E2240] text-[#FFFFFF] pl-3.5 pr-2 py-2 rounded-xl shadow-[0_14px_34px_-10px_rgba(14,34,64,0.45)] border border-[#2B4E87]"
                >
                  <button
                    type="button"
                    onClick={handleOpenChat}
                    className="flex items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded-md"
                  >
                    <span className="text-xs font-semibold whitespace-nowrap">
                      Resume Coredealing AI
                    </span>
                    <Maximize2 className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseChat}
                    aria-label="Close minimized chat"
                    className="p-1 rounded-md text-[#BDD0EC] hover:text-[#FFFFFF] hover:bg-[#1E3B6B] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ) : (
                isMascotHovered && (
                  <motion.div
                    key="hover-bubble"
                    role="tooltip"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6, scale: 0.94 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, y: 0, scale: 1 }
                    }
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 4, scale: 0.95 }
                    }
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="relative mb-6 max-w-[240px] sm:max-w-[265px] rounded-2xl rounded-br-sm bg-[#FFFFFF] text-[#0E2240] border border-[#D4DFEE] px-3.5 py-2.5 shadow-[0_14px_34px_-10px_rgba(14,34,64,0.28)]"
                  >
                    <p className="text-xs font-medium leading-snug text-[#0E2240]">
                      Hey there! I&apos;m <span className="font-bold text-[#1E4E9E]">Coredealing AI</span>. How can I help you today?
                    </p>
                    {/* Subtle Speech Bubble Tail */}
                    <span
                      aria-hidden="true"
                      className="absolute -right-1.5 bottom-3 w-3 h-3 rotate-45 bg-[#FFFFFF] border-r border-t border-[#D4DFEE]"
                    />
                  </motion.div>
                )
              )}
            </AnimatePresence>

            {/* Interactive Robot Companion Trigger */}
            <motion.button
              type="button"
              onClick={handleOpenChat}
              onMouseEnter={() => setIsMascotHovered(true)}
              onMouseLeave={() => {
                setIsMascotHovered(false);
                setLookOffset({ x: 0, y: 0 });
              }}
              onMouseMove={handleMascotMouseMove}
              onFocus={() => setIsMascotHovered(true)}
              onBlur={() => setIsMascotHovered(false)}
              aria-label="Open Coredealing AI Assistant"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto group relative flex flex-col items-center justify-center rounded-2xl p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
            >
              <CoredealingRobotMascot
                expression={robotExpression}
                size="floating"
                isHovered={isMascotHovered}
                lookOffset={lookOffset}
              />
              <span className="sr-only">Chat with Coredealing AI</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
