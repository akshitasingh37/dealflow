import React, { useMemo, useState } from 'react';
import { Check, Inbox, Send, Trash2, X } from 'lucide-react';
import { CompanyProfile, ConnectionRequest, ConnectionStatus } from '../types/coredealing';

interface ConnectionsViewProps {
  myCompany: CompanyProfile;
  currentUserId: string;
  requests: ConnectionRequest[];
  onRespond: (requestId: string, status: 'accepted' | 'rejected') => Promise<void>;
  onWithdraw: (requestId: string) => Promise<void>;
  onExploreMatches: () => void;
}

type FilterTab = 'all' | 'inbound' | 'outbound' | ConnectionStatus;

export const ConnectionsView: React.FC<ConnectionsViewProps> = ({
  myCompany,
  currentUserId,
  requests,
  onRespond,
  onWithdraw,
  onExploreMatches,
}) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isInbound = (req: ConnectionRequest) =>
    req.targetCompanyId === myCompany.id || req.targetUserId === currentUserId;

  const counts = useMemo(() => {
    return {
      all: requests.length,
      inbound: requests.filter(isInbound).length,
      outbound: requests.filter((r) => !isInbound(r)).length,
      pending: requests.filter((r) => r.status === 'pending').length,
      accepted: requests.filter((r) => r.status === 'accepted').length,
      rejected: requests.filter((r) => r.status === 'rejected').length,
    };
  }, [requests, myCompany.id, currentUserId]);

  const visibleRequests = useMemo(() => {
    return requests.filter((r) => {
      if (activeTab === 'all') return true;
      if (activeTab === 'inbound') return isInbound(r);
      if (activeTab === 'outbound') return !isInbound(r);
      return r.status === activeTab;
    });
  }, [requests, activeTab, myCompany.id, currentUserId]);

  const handleAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update connection request. Please try again.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'inbound', label: 'Received', count: counts.inbound },
    { id: 'outbound', label: 'Sent', count: counts.outbound },
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'accepted', label: 'Accepted', count: counts.accepted },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0E2240] tracking-tight">
            Connection Requests
          </h1>
          <p className="text-sm text-[#3B4D66] mt-1">
            Manage inbound partnership inquiries and track your sent B2B introductions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F7F5F0] border border-[#E2DDD2] rounded-lg">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                activeTab === tab.id
                  ? 'bg-[#0E2240] text-[#FFFFFF] font-semibold'
                  : 'text-[#3B4D66] hover:text-[#0E2240]'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-lg bg-[#FDF0F1] border border-[#F2C6CB] text-xs text-[#B42332]">
          {actionError}
        </div>
      )}

      {visibleRequests.length > 0 ? (
        <div className="space-y-4">
          {visibleRequests.map((req) => {
            const inbound = isInbound(req);
            const partnerName = inbound ? req.senderCompanyName : req.targetCompanyName;
            const partnerIsDemo = inbound
              ? req.senderCompanyId.startsWith('demo-')
              : req.targetIsDemo;
            const canActAsRecipient = inbound && req.status === 'pending';
            const canSimulateDemoResponse = !inbound && req.targetIsDemo && req.status === 'pending';

            const statusTextClass =
              req.status === 'accepted'
                ? 'text-[#0F6E4A]'
                : req.status === 'rejected'
                ? 'text-[#B42332]'
                : 'text-[#996515]';

            return (
              <article
                key={req.id}
                className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E2DDD2]">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#64748B] mb-1">
                      <span className="inline-flex items-center gap-1 font-medium text-[#0E2240]">
                        {inbound ? (
                          <>
                            <Inbox className="w-3.5 h-3.5 text-[#996E1E]" />
                            Inbound Request
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5 text-[#0E2240]" />
                            Sent Request
                          </>
                        )}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums font-medium text-[#0F6E4A]">Match {req.matchScore}%</span>
                      <span aria-hidden="true">·</span>
                      <span>{partnerIsDemo ? 'Demo Directory' : 'Registered Business'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(req.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#0E2240]">
                      {partnerName}
                    </h3>
                  </div>

                  <span
                    className={`text-xs font-semibold capitalize whitespace-nowrap shrink-0 ${statusTextClass}`}
                  >
                    Status: {req.status}
                  </span>
                </div>

                <p className="text-sm text-[#3B4D66] whitespace-pre-line leading-relaxed">
                  {req.message}
                </p>

                {req.matchReasons && req.matchReasons.length > 0 && (
                  <div className="text-xs text-[#3B4D66] pt-3 border-t border-[#E2DDD2]">
                    <span className="font-semibold text-[#0E2240]">Matched Basis: </span>
                    {req.matchReasons.slice(0, 3).join(' · ')}
                  </div>
                )}

                <div className="pt-3 border-t border-[#E2DDD2] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {canActAsRecipient && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleAction(req.id, () => onRespond(req.id, 'accepted'))}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Check className="w-3.5 h-3.5 text-[#DFC070]" />
                          Accept Connection
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleAction(req.id, () => onRespond(req.id, 'rejected'))}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#B42332] bg-[#FDF0F1] hover:bg-[#F9E1E3] border border-[#F2C6CB] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </>
                    )}

                    {canSimulateDemoResponse && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-[#64748B]">Demo partner simulation:</span>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleAction(req.id, () => onRespond(req.id, 'accepted'))}
                          className="px-3 py-1.5 text-xs font-semibold text-[#0F6E4A] bg-[#ECF7F2] hover:bg-[#DEF2E8] border border-[#B8E3D0] rounded-md cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Simulate Accept
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleAction(req.id, () => onRespond(req.id, 'rejected'))}
                          className="px-3 py-1.5 text-xs font-semibold text-[#B42332] bg-[#FDF0F1] hover:bg-[#F9E1E3] border border-[#F2C6CB] rounded-md cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Simulate Reject
                        </button>
                      </div>
                    )}
                  </div>

                  {!inbound && req.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleAction(req.id, () => onWithdraw(req.id))}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#B42332] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Withdraw Request
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-12 text-center">
          <p className="font-display text-base font-semibold text-[#0E2240] mb-1">
            No connection requests in this view
          </p>
          <p className="text-sm text-[#3B4D66] max-w-md mx-auto mb-5">
            Browse your qualified matches or inbound opportunities to send tailored B2B
            introductions.
          </p>
          <button
            type="button"
            onClick={onExploreMatches}
            className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg cursor-pointer"
          >
            Explore Qualified Matches
          </button>
        </div>
      )}
    </div>
  );
};
