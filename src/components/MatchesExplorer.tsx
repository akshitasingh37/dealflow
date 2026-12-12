import React, { useMemo, useState } from 'react';
import { Filter, RotateCcw, Search } from 'lucide-react';
import {
  COMMON_CERTIFICATIONS,
  COMPANY_SIZES,
  CompanyProfile,
  ConnectionRequest,
  INDUSTRIES,
  MatchResult,
} from '../types/coredealing';
import { MatchCard } from './MatchCard';

interface MatchesExplorerProps {
  mode: 'supplier' | 'opportunity';
  myCompany: CompanyProfile;
  matches: MatchResult[];
  requests: ConnectionRequest[];
  onConnect: (match: MatchResult) => void;
  onEditRequirements: () => void;
}

export const MatchesExplorer: React.FC<MatchesExplorerProps> = ({
  mode,
  myCompany,
  matches,
  requests,
  onConnect,
  onEditRequirements,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [budgetFilter, setBudgetFilter] = useState('');
  const [certFilter, setCertFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'registered' | 'demo'>('all');
  const [sortBy, setSortBy] = useState<'score' | 'two-way' | 'moq'>('score');
  const [showDisqualified, setShowDisqualified] = useState(false);

  const uniqueLocations = useMemo(() => {
    const states = new Set<string>();
    for (const m of matches) {
      if (m.company.state) states.add(m.company.state);
    }
    return Array.from(states).sort();
  }, [matches]);

  const qualifiedCount = useMemo(() => matches.filter((m) => m.qualified).length, [matches]);
  const disqualifiedCount = matches.length - qualifiedCount;

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches
      .filter((m) => {
        if (!showDisqualified && !m.qualified) return false;
        if (industryFilter && m.company.industry !== industryFilter) return false;
        if (
          locationFilter &&
          m.company.state !== locationFilter &&
          !m.company.regionsServed.some((r) => r.toLowerCase().includes(locationFilter.toLowerCase()))
        ) {
          return false;
        }
        if (sizeFilter && m.company.companySize !== sizeFilter) return false;
        if (certFilter && !m.company.certifications.some((c) => c.toLowerCase().includes(certFilter.toLowerCase()))) {
          return false;
        }
        if (sourceFilter === 'registered' && m.company.isDemo) return false;
        if (sourceFilter === 'demo' && !m.company.isDemo) return false;
        if (budgetFilter) {
          const maxBudget = m.company.budgetMaxInr || 0;
          if (budgetFilter === 'under-3l' && maxBudget > 400000) return false;
          if (budgetFilter === '3l-7l' && (maxBudget < 250000 || m.company.budgetMinInr > 800000)) return false;
          if (budgetFilter === 'over-7l' && maxBudget < 700000) return false;
        }
        if (q) {
          const haystack = [
            m.company.name,
            m.company.industry,
            m.company.city,
            m.company.state,
            m.company.description,
            ...m.company.offerings,
            ...m.company.capabilities,
            m.company.requiredProduct,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.qualified !== b.qualified) return a.qualified ? -1 : 1;
        if (sortBy === 'two-way') {
          if (a.isTwoWayMatch !== b.isTwoWayMatch) return a.isTwoWayMatch ? -1 : 1;
          return b.score - a.score;
        }
        if (sortBy === 'moq') {
          return (a.company.moq || 0) - (b.company.moq || 0);
        }
        return b.score - a.score;
      });
  }, [
    matches,
    showDisqualified,
    industryFilter,
    locationFilter,
    sizeFilter,
    budgetFilter,
    certFilter,
    sourceFilter,
    searchQuery,
    sortBy,
  ]);

  const hasActiveFilters = Boolean(
    searchQuery || industryFilter || locationFilter || sizeFilter || budgetFilter || certFilter || sourceFilter !== 'all'
  );

  const resetFilters = () => {
    setSearchQuery('');
    setIndustryFilter('');
    setLocationFilter('');
    setSizeFilter('');
    setBudgetFilter('');
    setCertFilter('');
    setSourceFilter('all');
  };

  const findExistingRequest = (companyId: string) =>
    requests.find(
      (r) =>
        (r.targetCompanyId === companyId && r.senderCompanyId === myCompany.id) ||
        (r.senderCompanyId === companyId && r.targetCompanyId === myCompany.id)
    );

  const selectClass =
    'px-3 py-2 text-xs bg-[#F7F5F0] text-[#0E2240] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40 focus:border-[#0E2240]';

  return (
    <div className="space-y-6">
      {/* Header Context */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0E2240] tracking-tight">
            {mode === 'supplier' ? 'Smart Business Matches' : 'Opportunities for You'}
          </h1>
          <p className="text-sm text-[#3B4D66] mt-1">
            {mode === 'supplier' ? (
              <>
                Comparing your requirement (
                <span className="font-medium text-[#0E2240]">
                  {myCompany.requiredProduct || 'Not set'}
                </span>
                {myCompany.requiredDeliveryRegion ? ` · ${myCompany.requiredDeliveryRegion}` : ''}
                {myCompany.requiredCertifications.length > 0
                  ? ` · ${myCompany.requiredCertifications.join(', ')}`
                  : ''}
                ) against supplier capabilities.
              </>
            ) : (
              <>
                Two-way discovery: Businesses actively seeking{' '}
                <span className="font-medium text-[#0E2240]">
                  {myCompany.offerings.slice(0, 3).join(', ')}
                </span>{' '}
                that your company can supply.
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onEditRequirements}
            className="px-4 py-2 text-xs font-semibold text-[#0E2240] bg-[#F7F5F0] hover:bg-[#EFECE4] border border-[#CFC7B8] hover:border-[#B98B32] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {mode === 'supplier' ? 'Refine Requirement' : 'Update Offerings'}
          </button>
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by company name, capability, product, or city..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-[#F7F5F0] text-[#0E2240] placeholder:text-[#64748B] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40 focus:border-[#0E2240]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className="text-xs text-[#64748B] whitespace-nowrap">Sort by</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'score' | 'two-way' | 'moq')}
              className={`${selectClass} font-medium`}
            >
              <option value="score">Highest Match Score</option>
              <option value="two-way">Two-Way Synergy First</option>
              <option value="moq">Lowest MOQ</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <select
            aria-label="Filter by industry"
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className={selectClass}
          >
            <option value="">All Industries</option>
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className={selectClass}
          >
            <option value="">All Locations</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by company size"
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            className={selectClass}
          >
            <option value="">All Company Sizes</option>
            {COMPANY_SIZES.map((sz) => (
              <option key={sz} value={sz}>
                {sz} employees
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by budget"
            value={budgetFilter}
            onChange={(e) => setBudgetFilter(e.target.value)}
            className={selectClass}
          >
            <option value="">All Budgets</option>
            <option value="under-3l">Up to ₹4L / mo</option>
            <option value="3l-7l">₹2.5L – ₹8L / mo</option>
            <option value="over-7l">₹7L+ / mo</option>
          </select>

          <select
            aria-label="Filter by certification"
            value={certFilter}
            onChange={(e) => setCertFilter(e.target.value)}
            className={selectClass}
          >
            <option value="">All Certifications</option>
            {COMMON_CERTIFICATIONS.map((cert) => (
              <option key={cert} value={cert}>
                {cert}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by directory source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | 'registered' | 'demo')}
            className={selectClass}
          >
            <option value="all">All Sources</option>
            <option value="registered">Registered Businesses Only</option>
            <option value="demo">Demo Directory Only</option>
          </select>
        </div>

        <div className="pt-3 border-t border-[#E2DDD2] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-[#3B4D66]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0E2240] tabular-nums">
              <Filter className="w-3.5 h-3.5 text-[#B98B32]" />
              {showDisqualified ? (
                <>
                  Showing {filteredMatches.length} of {matches.length} total businesses (
                  {qualifiedCount} qualified, {disqualifiedCount} excluded)
                </>
              ) : (
                <>
                  Showing {filteredMatches.length} of {qualifiedCount} qualified{' '}
                  {mode === 'supplier' ? 'matches' : 'opportunities'}
                </>
              )}
            </span>

            {disqualifiedCount > 0 && (
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[#3B4D66]">
                <input
                  type="checkbox"
                  checked={showDisqualified}
                  onChange={(e) => setShowDisqualified(e.target.checked)}
                  className="rounded border-[#CFC7B8] bg-[#F7F5F0] accent-[#0E2240]"
                />
                <span>
                  Show {disqualifiedCount} excluded (failed hard constraints / non-matching)
                </span>
              </label>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[#996E1E] hover:text-[#0E2240] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Match Results Grid */}
      {filteredMatches.length > 0 ? (
        <div className="space-y-4">
          {filteredMatches.map((match) => (
            <MatchCard
              key={match.company.id}
              match={match}
              existingRequest={findExistingRequest(match.company.id)}
              onConnect={onConnect}
            />
          ))}
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-12 text-center">
          <p className="font-display text-base font-semibold text-[#0E2240] mb-1">
            No matching businesses found for these criteria
          </p>
          <p className="text-sm text-[#3B4D66] max-w-md mx-auto mb-5">
            {hasActiveFilters
              ? 'Try clearing one or more filters or enabling excluded companies to inspect hard-constraint mismatches.'
              : 'Try broadening your delivery region, adjusting required certifications, or updating your product description.'}
          </p>
          <div className="flex items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDisqualified(true)}
              className="px-4 py-2 text-xs font-semibold text-[#0E2240] bg-[#F7F5F0] border border-[#CFC7B8] hover:bg-[#EFECE4] rounded-lg cursor-pointer"
            >
              Inspect Excluded Companies
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
