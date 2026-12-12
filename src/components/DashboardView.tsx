import React, { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  GitCompareArrows,
  Search,
  Sparkles,
  UserCheck,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ActivityLog,
  CompanyProfile,
  ConnectionRequest,
  MatchResult,
} from '../types/coredealing';

interface DashboardViewProps {
  myCompany: CompanyProfile;
  supplierMatches: MatchResult[];
  opportunities: MatchResult[];
  requests: ConnectionRequest[];
  activities: ActivityLog[];
  allCompanies: CompanyProfile[];
  onNavigate: (tab: 'matches' | 'opportunities' | 'extractor' | 'connections' | 'profile') => void;
  onConnect: (match: MatchResult) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  myCompany,
  supplierMatches,
  opportunities,
  requests,
  activities,
  allCompanies,
  onNavigate,
  onConnect,
}) => {
  const qualifiedSuppliers = useMemo(
    () => supplierMatches.filter((m) => m.qualified),
    [supplierMatches]
  );
  const qualifiedOpportunities = useMemo(
    () => opportunities.filter((m) => m.qualified),
    [opportunities]
  );

  const pendingRequests = requests.filter((r) => r.status === 'pending').length;
  const acceptedConnections = requests.filter((r) => r.status === 'accepted').length;

  const topScoreData = useMemo(() => {
    return qualifiedSuppliers.slice(0, 6).map((m) => ({
      name: m.company.name.length > 18 ? `${m.company.name.slice(0, 16)}…` : m.company.name,
      score: m.score,
      fullName: m.company.name,
    }));
  }, [qualifiedSuppliers]);

  const industryDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of allCompanies) {
      if (c.id === myCompany.id) continue;
      counts.set(c.industry, (counts.get(c.industry) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([industry, count]) => ({
        industry: industry.length > 16 ? `${industry.slice(0, 14)}…` : industry,
        fullIndustry: industry,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [allCompanies, myCompany.id]);

  const recommendedPartners = useMemo(() => {
    const picked: MatchResult[] = [];
    const seen = new Set<string>();
    for (const s of qualifiedSuppliers) {
      if (picked.length >= 2) break;
      if (!seen.has(s.company.id)) {
        seen.add(s.company.id);
        picked.push(s);
      }
    }
    for (const opp of qualifiedOpportunities) {
      if (picked.length >= 3) break;
      if (!seen.has(opp.company.id)) {
        seen.add(opp.company.id);
        picked.push(opp);
      }
    }
    return picked;
  }, [qualifiedSuppliers, qualifiedOpportunities]);

  const findExistingRequest = (companyId: string) =>
    requests.find(
      (r) =>
        (r.targetCompanyId === companyId && r.senderCompanyId === myCompany.id) ||
        (r.senderCompanyId === companyId && r.targetCompanyId === myCompany.id)
    );

  return (
    <div className="space-y-8">
      {/* Welcome Summary & Quick Access */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="min-w-0">
          <p className="text-xs text-[#64748B] mb-1">
            {myCompany.industry} · {myCompany.city}, {myCompany.state} · Roles:{' '}
            {myCompany.businessRoles.join(', ')}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0E2240] tracking-tight">
            {myCompany.name} Overview
          </h1>
          <p className="text-sm text-[#3B4D66] mt-1 max-w-2xl">
            Active sourcing:{' '}
            <span className="font-medium text-[#0E2240]">
              {myCompany.requiredProduct || 'No active requirement configured yet'}
            </span>
            {myCompany.requiredQuantity > 0 && (
              <span>
                {' '}
                ({myCompany.requiredQuantity.toLocaleString('en-IN')} {myCompany.requiredQuantityUnit})
              </span>
            )}
            {myCompany.requiredDeliveryRegion && (
              <span> · Region: {myCompany.requiredDeliveryRegion}</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('extractor')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#DFC070]" />
            Extract Requirement
          </button>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0E2240] bg-[#F7F5F0] hover:bg-[#EFECE4] border border-[#CFC7B8] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#996E1E]" />
            Search Matches
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0E2240] bg-[#F7F5F0] hover:bg-[#EFECE4] border border-[#CFC7B8] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Building2 className="w-3.5 h-3.5 text-[#0E2240]" />
            Edit Profile
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('matches')}
          className="text-left bg-[#FFFFFF] border border-[#E2DDD2] hover:border-[#B98B32] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#64748B]">Qualified Supplier Matches</p>
          <p className="font-mono text-3xl font-semibold text-[#0E2240] tabular-nums mt-2">
            {qualifiedSuppliers.length}
          </p>
          <p className="text-xs text-[#64748B] mt-1.5">
            {supplierMatches.length - qualifiedSuppliers.length} filtered out by constraints
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('opportunities')}
          className="text-left bg-[#FFFFFF] border border-[#E2DDD2] hover:border-[#B98B32] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#64748B]">New Two-Way Opportunities</p>
          <p className="font-mono text-3xl font-semibold text-[#996E1E] tabular-nums mt-2">
            {qualifiedOpportunities.length}
          </p>
          <p className="text-xs text-[#64748B] mt-1.5">Companies needing your offerings</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('connections')}
          className="text-left bg-[#FFFFFF] border border-[#E2DDD2] hover:border-[#B98B32] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#64748B]">Pending Requests</p>
          <p className="font-mono text-3xl font-semibold text-[#996515] tabular-nums mt-2">
            {pendingRequests}
          </p>
          <p className="text-xs text-[#64748B] mt-1.5">Awaiting partner response</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('connections')}
          className="text-left bg-[#FFFFFF] border border-[#E2DDD2] hover:border-[#B98B32] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#64748B]">Accepted Connections</p>
          <p className="font-mono text-3xl font-semibold text-[#0F6E4A] tabular-nums mt-2">
            {acceptedConnections}
          </p>
          <p className="text-xs text-[#64748B] mt-1.5">Active B2B partnerships</p>
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0E2240]">
                Top Qualified Match Scores
              </h2>
              <p className="text-xs text-[#64748B]">
                Live calculated compatibility percentages across eligible suppliers
              </p>
            </div>
          </div>
          {topScoreData.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topScoreData} margin={{ top: 8, right: 8, left: -16, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD2" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#3B4D66' }}
                    axisLine={{ stroke: '#E2DDD2' }}
                    tickLine={{ stroke: '#E2DDD2' }}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2DDD2' }}
                    tickLine={{ stroke: '#E2DDD2' }}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [`${val}%`, 'Match Score']}
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullName || ''}
                    cursor={{ fill: 'rgba(185, 139, 50, 0.1)' }}
                    contentStyle={{
                      backgroundColor: '#0E2240',
                      borderRadius: '8px',
                      border: '1px solid #B98B32',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#F4DC9A' }}
                  />
                  <Bar dataKey="score" fill="#0E2240" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center text-center p-6 bg-[#F7F5F0] rounded-lg border border-[#E2DDD2]">
              <p className="text-sm font-medium text-[#0E2240]">No qualified supplier matches yet</p>
              <p className="text-xs text-[#64748B] mt-1 mb-3">
                Describe a sourcing need in the Requirement Extractor to score partners.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('extractor')}
                className="text-xs font-semibold text-[#996E1E] hover:text-[#0E2240] cursor-pointer"
              >
                Open Requirement Extractor
              </button>
            </div>
          )}
        </div>

        <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Network Directory by Industry
            </h2>
            <p className="text-xs text-[#64748B]">
              Available companies across registered and demo B2B sectors
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={industryDistribution}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD2" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2DDD2' }}
                  tickLine={{ stroke: '#E2DDD2' }}
                />
                <YAxis
                  type="category"
                  dataKey="industry"
                  width={118}
                  tick={{ fontSize: 11, fill: '#3B4D66' }}
                  axisLine={{ stroke: '#E2DDD2' }}
                  tickLine={{ stroke: '#E2DDD2' }}
                />
                <Tooltip
                  formatter={(val: unknown) => [`${val} businesses`, 'Directory Count']}
                  labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullIndustry || ''}
                  cursor={{ fill: 'rgba(14, 34, 64, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#0E2240',
                    borderRadius: '8px',
                    border: '1px solid #B98B32',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#F4DC9A' }}
                />
                <Bar dataKey="count" fill="#B98B32" radius={[0, 6, 6, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recommended Partners + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2] mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0E2240]">
                Recommended Business Partners
              </h2>
              <p className="text-xs text-[#64748B]">
                Highest-ranked qualified suppliers and mutual opportunities
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E2240] hover:text-[#996E1E] cursor-pointer whitespace-nowrap shrink-0"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5 text-[#B98B32]" />
            </button>
          </div>

          {recommendedPartners.length > 0 ? (
            <div className="divide-y divide-[#E2DDD2]">
              {recommendedPartners.map((m) => {
                const existingReq = findExistingRequest(m.company.id);
                return (
                  <div
                    key={`${m.direction}-${m.company.id}`}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#64748B] mb-0.5">
                        <span>{m.direction === 'opportunity' ? 'Inbound Opportunity' : 'Qualified Supplier'}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {m.company.city}, {m.company.state}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{m.company.isDemo ? 'Demo Directory' : 'Registered'}</span>
                      </div>
                      <h3 className="font-display text-sm font-semibold text-[#0E2240]">
                        {m.company.name}
                      </h3>
                      <p className="text-xs text-[#3B4D66] mt-1 line-clamp-1">
                        {m.reasons[0] || m.company.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="font-mono text-lg font-semibold text-[#0F6E4A] tabular-nums">
                          {m.score}%
                        </p>
                        {m.isTwoWayMatch && (
                          <p className="text-[11px] font-medium text-[#996E1E] inline-flex items-center gap-1">
                            <GitCompareArrows className="w-3 h-3" />
                            Two-Way
                          </p>
                        )}
                      </div>
                      {existingReq ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('connections')}
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            existingReq.status === 'accepted'
                              ? 'text-[#0F6E4A] bg-[#ECF7F2] border-[#B8E3D0] hover:bg-[#DEF2E8]'
                              : existingReq.status === 'rejected'
                              ? 'text-[#3B4D66] bg-[#F7F5F0] border-[#CFC7B8] hover:bg-[#EFECE4]'
                              : 'text-[#8A5A10] bg-[#FDF7EA] border-[#EBD6A7] hover:bg-[#FAF0D6]'
                          }`}
                        >
                          {existingReq.status === 'accepted'
                            ? 'Connected'
                            : existingReq.status === 'rejected'
                            ? 'Declined'
                            : 'Pending'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onConnect(m)}
                          className="px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Connect
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[#64748B] py-8 text-center">
              Update your requirements or offerings to see recommended business partners.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2] mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Recent Activity
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">{activities.length} events</span>
          </div>

          {activities.length > 0 ? (
            <div className="space-y-4">
              {activities.slice(0, 6).map((act) => (
                <div key={act.id} className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0">
                    {act.type === 'connection_accepted' ? (
                      <UserCheck className="w-4 h-4 text-[#0F6E4A]" />
                    ) : (
                      <Clock className="w-4 h-4 text-[#B98B32]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0E2240]">{act.title}</p>
                    <p className="text-xs text-[#3B4D66] mt-0.5 leading-relaxed">{act.detail}</p>
                    <p className="text-[11px] text-[#64748B] mt-1 font-mono tabular-nums">
                      {new Date(act.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#64748B] py-6 text-center">
              Activity will appear here as you extract requirements and connect with partners.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
