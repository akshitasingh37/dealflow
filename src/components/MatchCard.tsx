import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  GitCompareArrows,
  Send,
  XCircle,
} from 'lucide-react';
import { ConnectionRequest, MatchResult } from '../types/coredealing';

interface MatchCardProps {
  match: MatchResult;
  existingRequest?: ConnectionRequest;
  onConnect: (match: MatchResult) => void;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  match,
  existingRequest,
  onConnect,
}) => {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const { company, breakdown } = match;

  const scoreTone = !match.qualified
    ? 'text-[#B42332]'
    : match.score >= 85
    ? 'text-[#0F6E4A]'
    : match.score >= 70
    ? 'text-[#0E2240]'
    : 'text-[#64748B]';

  const statusLabel = existingRequest
    ? existingRequest.status === 'accepted'
      ? 'Connected'
      : existingRequest.status === 'pending'
      ? 'Request Pending'
      : 'Request Declined'
    : null;

  return (
    <article className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6 transition-colors hover:border-[#B98B32]/70">
      {/* Header Row: Title + Unboxed Metadata + Computed Score */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E2DDD2]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] mb-1">
            <span>{company.industry}</span>
            <span aria-hidden="true">·</span>
            <span>
              {company.city}, {company.state}
            </span>
            <span aria-hidden="true">·</span>
            <span>{company.companySize} employees</span>
            <span aria-hidden="true">·</span>
            <span className={company.isDemo ? 'text-[#64748B]' : 'text-[#996E1E] font-medium'}>
              {company.isDemo ? 'Demo Directory' : 'Registered Business'}
            </span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#0E2240] leading-snug">
            {company.name}
          </h3>

          <p className="text-xs text-[#64748B] mt-1">
            Roles: {company.businessRoles.join(', ')} · Representative: {company.representativeName}
          </p>
        </div>

        <div className="sm:text-right shrink-0">
          <p className="text-xs text-[#64748B]">
            {match.qualified ? 'Match Score' : 'Disqualified'}
          </p>
          <p className={`font-mono text-2xl font-semibold tabular-nums ${scoreTone}`}>
            {match.score}%
          </p>
          {match.isTwoWayMatch && match.qualified && (
            <p className="inline-flex items-center gap-1 text-xs font-medium text-[#996E1E] mt-0.5">
              <GitCompareArrows className="w-3.5 h-3.5" />
              Two-Way Synergy (+{breakdown.twoWayBonus})
            </p>
          )}
        </div>
      </div>

      {/* Description & Commercial Snapshot */}
      <p className="text-sm text-[#3B4D66] leading-relaxed mt-4 mb-4">{company.description}</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3.5 border-y border-[#E2DDD2] text-xs mb-4">
        <div>
          <p className="text-[#64748B] mb-0.5">
            {match.direction === 'opportunity' ? 'Their Stated Need' : 'Products & Services'}
          </p>
          <p className="font-medium text-[#0E2240]">
            {match.direction === 'opportunity'
              ? company.requiredProduct || company.requirementSummary
              : company.offerings.slice(0, 3).join(', ')}
          </p>
        </div>
        <div>
          <p className="text-[#64748B] mb-0.5">MOQ &amp; Regions</p>
          <p className="font-medium text-[#0E2240] tabular-nums">
            {company.moq > 0
              ? `MOQ ${company.moq.toLocaleString('en-IN')}${company.moqUnit ? ` ${company.moqUnit}` : ''}`
              : 'Flexible MOQ'}{' '}
            · {company.regionsServed.length > 0 ? company.regionsServed.slice(0, 3).join(', ') : 'Regions on request'}
          </p>
        </div>
        <div>
          <p className="text-[#64748B] mb-0.5">Certifications &amp; Scale</p>
          <p className="font-medium text-[#0E2240] tabular-nums">
            {company.certifications.length > 0 ? company.certifications.join(', ') : 'None listed'} ·{' '}
            {company.budgetMinInr > 0 && company.budgetMaxInr > 0
              ? `₹${(company.budgetMinInr / 100000).toFixed(1)}L–₹${(company.budgetMaxInr / 100000).toFixed(1)}L`
              : company.budgetMaxInr > 0
              ? `Up to ₹${(company.budgetMaxInr / 100000).toFixed(1)}L`
              : company.budgetMinInr > 0
              ? `From ₹${(company.budgetMinInr / 100000).toFixed(1)}L`
              : 'Budget flexible'}
          </p>
        </div>
      </div>

      {/* Hard Constraint Failures (if any) */}
      {match.failedConstraints.length > 0 && (
        <div className="mb-4 p-3.5 rounded-lg bg-[#FDF0F1] border border-[#F2C6CB] space-y-1.5">
          <p className="text-xs font-semibold text-[#B42332] flex items-center gap-1.5">
            <XCircle className="w-4 h-4 shrink-0 text-[#B42332]" />
            Excluded by Hard Constraint Check
          </p>
          <ul className="space-y-1 text-xs text-[#911D29] pl-5 list-disc">
            {match.failedConstraints.map((fail, i) => (
              <li key={i}>{fail}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Why This Is a Match */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs font-semibold text-[#0E2240] mb-2">
            {match.direction === 'opportunity'
              ? 'Why this is an opportunity for you'
              : 'Why this company is a match'}
          </p>
          <ul className="space-y-1.5">
            {match.reasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-[#3B4D66]">
                <Check className="w-3.5 h-3.5 text-[#0F6E4A] shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          {match.matchedCapabilities.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#0E2240] mb-1.5">Matching Capabilities</p>
              <p className="text-xs text-[#3B4D66] leading-relaxed">
                {match.matchedCapabilities.slice(0, 4).join(' · ')}
              </p>
            </div>
          )}

          {match.missingOrPartial.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#8A5A10] mb-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-[#B98B32]" />
                Notes / Partial Gaps
              </p>
              <ul className="space-y-1 text-xs text-[#8A5A10]">
                {match.missingOrPartial.map((gap, idx) => (
                  <li key={idx}>{gap}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Transparent Score Breakdown */}
      {showBreakdown && (
        <div className="mb-4 p-4 rounded-lg bg-[#F7F5F0] border border-[#E2DDD2]">
          <p className="text-xs font-semibold text-[#0E2240] mb-3">
            Computed Match Score Breakdown
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div>
              <p className="text-[#64748B]">Capability Fit</p>
              <p className="font-mono font-semibold text-[#0E2240] tabular-nums">
                {breakdown.productScore}/40
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">Industry Fit</p>
              <p className="font-mono font-semibold text-[#0E2240] tabular-nums">
                {breakdown.industryScore}/15
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">Region Fit</p>
              <p className="font-mono font-semibold text-[#0E2240] tabular-nums">
                {breakdown.regionScore}/15
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">MOQ &amp; Budget</p>
              <p className="font-mono font-semibold text-[#0E2240] tabular-nums">
                {breakdown.commercialScore}/15
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">Compliance</p>
              <p className="font-mono font-semibold text-[#0E2240] tabular-nums">
                {breakdown.certificationScore}/10
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">Two-Way Bonus</p>
              <p className="font-mono font-semibold text-[#996E1E] tabular-nums">
                +{breakdown.twoWayBonus}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="pt-3 border-t border-[#E2DDD2] flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B4D66] hover:text-[#0E2240] cursor-pointer whitespace-nowrap shrink-0"
        >
          {showBreakdown ? (
            <>
              <ChevronUp className="w-4 h-4 text-[#B98B32]" />
              Hide Score Breakdown
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4 text-[#B98B32]" />
              Inspect Score Calculation
            </>
          )}
        </button>

        {statusLabel ? (
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              existingRequest?.status === 'accepted'
                ? 'text-[#0F6E4A]'
                : existingRequest?.status === 'pending'
                ? 'text-[#996515]'
                : 'text-[#64748B]'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            {statusLabel}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onConnect(match)}
            className={
              match.qualified
                ? 'inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0'
                : 'inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#8A5A10] bg-[#FDF7EA] hover:bg-[#FAF0D6] border border-[#EBD6A7] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0'
            }
          >
            <Send className="w-3.5 h-3.5" />
            {match.qualified ? 'Connect' : 'Connect Anyway (Excluded)'}
          </button>
        )}
      </div>
    </article>
  );
};
