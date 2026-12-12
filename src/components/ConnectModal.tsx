import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, Send, X } from 'lucide-react';
import {
  CompanyProfile,
  IntroGenerationResponse,
  MatchResult,
} from '../types/coredealing';

interface ConnectModalProps {
  senderCompany: CompanyProfile;
  match: MatchResult | null;
  onClose: () => void;
  onSendRequest: (match: MatchResult, message: string) => Promise<void>;
}

export const ConnectModal: React.FC<ConnectModalProps> = ({
  senderCompany,
  match,
  onClose,
  onSendRequest,
}) => {
  const [message, setMessage] = useState('');
  const [draftEngine, setDraftEngine] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const generateDraft = async (targetMatch: MatchResult) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-intro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          senderCompany,
          targetCompany: targetMatch.company,
          matchResult: targetMatch,
        }),
      });
      const data = (await res.json()) as IntroGenerationResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not draft message.');
      if (!controller.signal.aborted) {
        setMessage(data.message);
        setDraftEngine(
          data.engine === 'gemini'
            ? 'Drafted with Gemini AI (editable)'
            : 'Drafted with structured B2B template (editable)'
        );
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Failed to draft introduction.');
    } finally {
      if (abortRef.current === controller) {
        setGenerating(false);
      }
    }
  };

  useEffect(() => {
    if (match) {
      setMessage('');
      setDraftEngine('');
      setError(null);
      generateDraft(match);
    } else {
      abortRef.current?.abort();
      setMessage('');
      setDraftEngine('');
      setError(null);
      setGenerating(false);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [match?.company.id, match?.direction]);

  if (!match) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 10) {
      setError('Please write at least 10 characters in your introduction message.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      await onSendRequest(match, trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send connection request.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E2240]/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-modal-title"
    >
      <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto text-[#0E2240] shadow-xl">
        <div className="flex items-start justify-between gap-4 p-6 border-b border-[#E2DDD2]">
          <div>
            <p className="text-xs text-[#64748B] mb-1">
              Connection Request · Match Score <span className="font-mono font-semibold text-[#0F6E4A]">{match.score}%</span> ·{' '}
              {match.company.isDemo ? 'Demo Directory' : 'Registered Business'}
            </p>
            <h2
              id="connect-modal-title"
              className="font-display text-lg font-semibold text-[#0E2240]"
            >
              Connect with {match.company.name}
            </h2>
            <p className="text-xs text-[#3B4D66] mt-0.5">
              To: {match.company.representativeName} ({match.company.city}, {match.company.state})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#64748B] hover:text-[#0E2240] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSend} className="p-6 space-y-5">
          {match.reasons.length > 0 && (
            <div className="p-4 rounded-lg bg-[#F7F5F0] border border-[#E2DDD2]">
              <p className="text-xs font-semibold text-[#0E2240] mb-1.5">
                Shared Match Context Included
              </p>
              <ul className="space-y-1 text-xs text-[#3B4D66] list-disc pl-4">
                {match.reasons.slice(0, 3).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <label className="text-xs font-semibold text-[#0E2240]">
                Introduction Message
              </label>
              <div className="flex items-center gap-3">
                {draftEngine && <span className="text-xs text-[#64748B]">{draftEngine}</span>}
                <button
                  type="button"
                  onClick={() => generateDraft(match)}
                  disabled={generating}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#996E1E] hover:text-[#0E2240] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                  Regenerate
                </button>
              </div>
            </div>

            {generating ? (
              <div className="h-44 border border-[#E2DDD2] rounded-lg bg-[#F7F5F0] flex items-center justify-center gap-2 text-xs text-[#3B4D66]">
                <Loader2 className="w-4 h-4 animate-spin text-[#B98B32]" />
                Generating tailored business introduction...
              </div>
            ) : (
              <textarea
                rows={8}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 text-sm bg-[#F7F5F0] text-[#0E2240] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40 focus:border-[#0E2240] leading-relaxed"
              />
            )}
          </div>

          {error && (
            <p className="text-xs text-[#B42332] bg-[#FDF0F1] border border-[#F2C6CB] rounded-lg px-3.5 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2DDD2]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#3B4D66] hover:text-[#0E2240] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending || generating}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4 text-[#DFC070]" />
              {sending ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
