import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowLeftRight, Building2, Check, MapPin, ShieldCheck } from 'lucide-react';
import { CoredealingLogo } from './CoredealingLogo';

interface MatchScenario {
  id: string;
  label: string;
  score: number;
  businessA: {
    name: string;
    location: string;
    sector: string;
    needs: string;
    offers: string;
  };
  businessB: {
    name: string;
    location: string;
    sector: string;
    offers: string;
    needs: string;
  };
  gates: string[];
  synergyNote: string;
}

const MATCH_SCENARIOS: MatchScenario[] = [
  {
    id: 'packaging',
    label: 'Packaging Synergy',
    score: 95,
    businessA: {
      name: 'Sharma Foods',
      location: 'Bhopal, MP',
      sector: 'Food Manufacturing',
      needs: '20,000 FSSAI printed pouches/mo',
      offers: '40T/mo spare snack line',
    },
    businessB: {
      name: 'Narmada FlexiPack',
      location: 'Indore, MP',
      sector: 'Flexible Packaging',
      offers: 'Food-grade pouches (MOQ 10k)',
      needs: 'MP snack line trials',
    },
    gates: ['FSSAI Certified', 'MP Corridor', 'MOQ Fits Volume'],
    synergyNote: 'Two-way fit: Supplier fulfills pouches and requires snack line trials.',
  },
  {
    id: 'distribution',
    label: 'Private-Label Trade',
    score: 93,
    businessA: {
      name: 'Central India Retail',
      location: 'Jabalpur, MP',
      sector: 'FMCG Distribution',
      needs: '10,000 kg/mo private-label snacks',
      offers: '180+ town retail network',
    },
    businessB: {
      name: 'Sharma Foods',
      location: 'Bhopal, MP',
      sector: 'Food Manufacturing',
      offers: 'ISO 22000 contract production',
      needs: 'Regional distributor growth',
    },
    gates: ['FSSAI & ISO 22000', 'Central India', 'Capacity Verified'],
    synergyNote: 'Direct opportunity: Idle factory capacity matched with regional retail demand.',
  },
  {
    id: 'logistics',
    label: 'Cold-Chain & ERP',
    score: 91,
    businessA: {
      name: 'Satpura ColdChain',
      location: 'Indore, MP',
      sector: 'Reefer Logistics',
      needs: 'Fleet traceability ERP software',
      offers: 'Daily MP–Maharashtra reefer fleet',
    },
    businessB: {
      name: 'Kshitij Cloud ERP',
      location: 'Pune, MH',
      sector: 'Software Development',
      offers: 'ISO 27001 GST & fleet ERP',
      needs: 'Mid-market SME deployments',
    },
    gates: ['ISO 27001 Verified', 'Pan-India Rollout', 'Budget Aligned'],
    synergyNote: 'Precision alignment across compliance, deployment scope, and budget.',
  },
];

export const MatchNetworkIllustration: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const scenario = MATCH_SCENARIOS[activeIndex];

  return (
    <div className="relative w-full h-full flex flex-col justify-between rounded-2xl bg-[#FFFFFF] text-[#0E2240] border border-[#E2DDD2] overflow-hidden p-6 sm:p-8">
      {/* Subtle architectural parchment dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(rgba(14, 34, 64, 0.08) 1px, transparent 1px), radial-gradient(rgba(185, 139, 50, 0.14) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          backgroundPosition: '0 0, 14px 14px',
        }}
      />

      {/* Top Interactive Scenario Selector */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E2DDD2]">
        <div>
          <p className="text-xs font-semibold text-[#996E1E]">Intelligent Matching Network</p>
          <p className="text-xs text-[#64748B] mt-0.5">Live two-way B2B alignment preview</p>
        </div>
        <div
          role="tablist"
          aria-label="Preview match scenarios"
          className="flex items-center gap-1 p-1 rounded-lg bg-[#F7F5F0] border border-[#E2DDD2] w-fit"
        >
          {MATCH_SCENARIOS.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIndex(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0E2240] text-[#FFFFFF] font-semibold'
                    : 'text-[#3B4D66] hover:text-[#0E2240]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center Animated Network Diagram */}
      <div className="relative z-10 my-7">
        {/* Background SVG animated connection lines for desktop */}
        <svg
          viewBox="0 0 600 170"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="hidden sm:block absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-36 pointer-events-none"
        >
          <defs>
            <linearGradient id="cd-arc-gold" x1="80" y1="50" x2="520" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B98B32" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#B98B32" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#B98B32" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="cd-arc-navy" x1="520" y1="120" x2="80" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0E2240" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#1E467A" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0E2240" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* Static structural rails */}
          <path
            d="M 145 58 C 225 18, 375 18, 455 58"
            stroke="rgba(14, 34, 64, 0.12)"
            strokeWidth="1.5"
          />
          <path
            d="M 455 112 C 375 152, 225 152, 145 112"
            stroke="rgba(14, 34, 64, 0.12)"
            strokeWidth="1.5"
          />

          {/* Animated forward pulse (Need -> Supplier) */}
          <motion.path
            d="M 145 58 C 225 18, 375 18, 455 58"
            stroke="url(#cd-arc-gold)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="10 14"
            animate={prefersReducedMotion ? undefined : { strokeDashoffset: [48, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
          />

          {/* Animated return pulse (Opportunity -> Buyer) */}
          <motion.path
            d="M 455 112 C 375 152, 225 152, 145 112"
            stroke="url(#cd-arc-navy)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="10 14"
            animate={prefersReducedMotion ? undefined : { strokeDashoffset: [48, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
          />
        </svg>

        <AnimatePresence mode="wait">
          <motion.div
            key={scenario.id}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 sm:grid-cols-11 gap-4 items-center"
          >
            {/* Business Node A */}
            <div className="sm:col-span-4 rounded-xl bg-[#F7F5F0] border border-[#E2DDD2] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span className="font-semibold text-[#996E1E]">Business Need</span>
                <span className="inline-flex items-center gap-1 text-[#64748B]">
                  <MapPin className="w-3 h-3 text-[#B98B32]" />
                  {scenario.businessA.location}
                </span>
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-[#0E2240]">
                  {scenario.businessA.name}
                </p>
                <p className="text-[11px] text-[#64748B]">{scenario.businessA.sector}</p>
              </div>
              <div className="pt-2 border-t border-[#E2DDD2] space-y-1.5 text-[11px]">
                <p className="text-[#0E2240] leading-snug">
                  <span className="text-[#64748B]">Needs: </span>
                  {scenario.businessA.needs}
                </p>
                <p className="text-[#3B4D66] leading-snug">
                  <span className="text-[#64748B]">Offers: </span>
                  {scenario.businessA.offers}
                </p>
              </div>
            </div>

            {/* Central Intelligent Matching Core */}
            <div className="sm:col-span-3 flex flex-col items-center justify-center py-2">
              <div className="relative flex items-center justify-center">
                <motion.div
                  aria-hidden="true"
                  className="absolute w-24 h-24 rounded-full border border-[#B98B32]/40"
                  animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                />
                <motion.div
                  aria-hidden="true"
                  className="absolute w-28 h-28 rounded-full border border-dashed border-[#0E2240]/20"
                  animate={prefersReducedMotion ? undefined : { rotate: -360 }}
                  transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                />
                <div className="relative w-18 h-18 rounded-2xl bg-[#0E2240] border border-[#B98B32]/70 flex flex-col items-center justify-center shadow-sm">
                  <CoredealingLogo size={26} />
                  <span className="font-mono text-sm font-semibold text-[#F4DC9A] tabular-nums mt-0.5">
                    {scenario.score}%
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-[#0E2240] whitespace-nowrap">
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#B98B32]" />
                <span>Two-Way Match</span>
              </div>
            </div>

            {/* Business Node B */}
            <div className="sm:col-span-4 rounded-xl bg-[#F7F5F0] border border-[#E2DDD2] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span className="font-semibold text-[#0E2240]">Verified Partner</span>
                <span className="inline-flex items-center gap-1 text-[#64748B]">
                  <Building2 className="w-3 h-3 text-[#0E2240]" />
                  {scenario.businessB.location}
                </span>
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-[#0E2240]">
                  {scenario.businessB.name}
                </p>
                <p className="text-[11px] text-[#64748B]">{scenario.businessB.sector}</p>
              </div>
              <div className="pt-2 border-t border-[#E2DDD2] space-y-1.5 text-[11px]">
                <p className="text-[#0E2240] leading-snug">
                  <span className="text-[#64748B]">Offers: </span>
                  {scenario.businessB.offers}
                </p>
                <p className="text-[#3B4D66] leading-snug">
                  <span className="text-[#64748B]">Seeks: </span>
                  {scenario.businessB.needs}
                </p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Verification Gates & Explanation */}
      <div className="relative z-10 pt-4 border-t border-[#E2DDD2] space-y-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#0E2240] font-medium">
          {scenario.gates.map((gate) => (
            <span key={gate} className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#0F6E4A]" />
              <span>{gate}</span>
            </span>
          ))}
        </div>
        <p className="text-xs text-[#3B4D66] leading-relaxed flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#B98B32] shrink-0 mt-0.5" />
          <span>{scenario.synergyNote}</span>
        </p>
      </div>
    </div>
  );
};
