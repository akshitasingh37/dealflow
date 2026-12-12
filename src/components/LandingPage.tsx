import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  Factory,
  GitCompareArrows,
  Layers,
  Megaphone,
  Menu,
  Package,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Store,
  Truck,
  Code2,
  Scissors,
  X,
} from 'lucide-react';
import { DEMO_COMPANIES } from '../data/demoCompanies';
import { CoredealingBrand } from './CoredealingLogo';
import { MatchNetworkIllustration } from './MatchNetworkIllustration';

interface LandingPageProps {
  onGetStarted: () => void;
  onExploreDemo: () => void;
  onExploreOpportunities: () => void;
  onSignIn: () => void;
}

const HERO_PARTNERSHIP_IMG = '/src/assets/images/hero_b2b_partnership_1797063105594.jpg';
const PACKAGING_IMG = '/src/assets/images/feature_packaging_facility_1797055161535.jpg';

function ResilientImage({
  src,
  alt,
  className,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br from-[#0E2240] via-[#152E54] to-[#0B1B33] flex flex-col items-center justify-center p-8 text-center text-[#F7F5F0] ${className || ''}`}
      >
        <Building2 className="w-10 h-10 text-[#DFC070] mb-3" />
        <p className="text-sm font-medium text-[#D6DFEB]">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface AnimatedStatProps {
  target: number;
  suffix?: string;
  label: string;
  sublabel: string;
}

const AnimatedStat: React.FC<AnimatedStatProps> = ({
  target,
  suffix = '',
  label,
  sublabel,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(prefersReducedMotion ? target : 0);

  useEffect(() => {
    if (!isInView) return;
    if (prefersReducedMotion) {
      setDisplayValue(target);
      return;
    }

    let rafId = 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, target, prefersReducedMotion]);

  return (
    <div ref={ref} className="py-2">
      <p className="font-mono text-3xl lg:text-4xl font-semibold text-[#0E2240] tabular-nums tracking-tight">
        {displayValue}
        <span className="text-[#B98B32]">{suffix}</span>
      </p>
      <p className="font-display text-sm font-semibold text-[#0E2240] mt-2">{label}</p>
      <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{sublabel}</p>
    </div>
  );
};

interface CategoryMeta {
  name: string;
  detail: string;
  icon: React.ReactNode;
}

const CATEGORY_CATALOG: CategoryMeta[] = [
  {
    name: 'Food Manufacturing',
    detail: 'Contract processing, snack lines, spice blending & QA labs',
    icon: <Factory className="w-4 h-4 text-[#0E2240]" />,
  },
  {
    name: 'Packaging',
    detail: 'FSSAI flexible pouches, laminates, cartons & sealing systems',
    icon: <Package className="w-4 h-4 text-[#996E1E]" />,
  },
  {
    name: 'Logistics',
    detail: 'Cold-chain reefer freight, FTL/PTL hubs & regional dispatch',
    icon: <Truck className="w-4 h-4 text-[#0E2240]" />,
  },
  {
    name: 'Agriculture',
    detail: 'Organic grains, cleaned spices, pulses & cold-pressed oils',
    icon: <Sprout className="w-4 h-4 text-[#0F6E4A]" />,
  },
  {
    name: 'Software Development',
    detail: 'Manufacturing ERP, batch traceability & GST compliance tools',
    icon: <Code2 className="w-4 h-4 text-[#0E2240]" />,
  },
  {
    name: 'Textile Manufacturing',
    detail: 'Organic woven fabrics, bulk grain sacks & industrial cloth',
    icon: <Scissors className="w-4 h-4 text-[#996E1E]" />,
  },
  {
    name: 'Raw Material Suppliers',
    detail: 'BOPP barrier films, LDPE polymers & botanical extracts',
    icon: <Layers className="w-4 h-4 text-[#0E2240]" />,
  },
  {
    name: 'Marketing Agencies',
    detail: 'B2B trade campaigns, pouch artwork & distributor launches',
    icon: <Megaphone className="w-4 h-4 text-[#996E1E]" />,
  },
  {
    name: 'Distribution',
    detail: 'Multi-town wholesale fleets, modern trade & retail shelves',
    icon: <Store className="w-4 h-4 text-[#0E2240]" />,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onExploreDemo,
  onExploreOpportunities,
  onSignIn,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const company of DEMO_COMPANIES) {
      map.set(company.industry, (map.get(company.industry) || 0) + 1);
    }
    return map;
  }, []);

  const revealMotion = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
      };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0E2240]">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/92 backdrop-blur-md border-b border-[#E2DDD2]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Royal Emblem + Single-line Wordmark */}
          <a
            href="#top"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98B32] rounded-lg"
          >
            <CoredealingBrand
              size={34}
              textClassName="text-xl font-bold tracking-tight font-display text-[#0E2240]"
            />
          </a>

          {/* Zone 2: 5 clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3B4D66]">
            <a
              href="#how-it-works"
              className="hover:text-[#0E2240] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hover:text-[#0E2240] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#categories"
              className="hover:text-[#0E2240] transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="#why-coredealing"
              className="hover:text-[#0E2240] transition-colors whitespace-nowrap shrink-0"
            >
              Why Coredealing
            </a>
            <button
              type="button"
              onClick={onSignIn}
              className="hover:text-[#0E2240] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="hidden md:flex items-center shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="px-4 py-2 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 text-[#3B4D66] hover:text-[#0E2240]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2DDD2] bg-[#FFFFFF] px-6 py-4 space-y-2.5">
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#0E2240] py-1.5"
            >
              How It Works
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#0E2240] py-1.5"
            >
              Features
            </a>
            <a
              href="#categories"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#0E2240] py-1.5"
            >
              Categories
            </a>
            <a
              href="#why-coredealing"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#0E2240] py-1.5"
            >
              Why Coredealing
            </a>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-2.5 text-sm font-medium text-[#0E2240] border border-[#CFC7B8] rounded-lg"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={onGetStarted}
                className="w-full py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] rounded-lg"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 1. Premium Hero Section */}
      <section
        id="top"
        className="relative overflow-hidden bg-[#F7F5F0] border-b border-[#E2DDD2]"
      >
        {/* Subtle Warm Ivory architectural blueprint grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(14, 34, 64, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(185, 139, 50, 0.05) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-6 py-14 lg:py-22">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Proposition & Primary Actions */}
            <motion.div
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="md:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-semibold text-[#996E1E] mb-4">
                Intelligent B2B Matchmaking · High-Trust Trade Network
              </p>

              <h1
                className="font-display font-bold text-[#0E2240] tracking-tight leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 3.9vw, 3.65rem)', textWrap: 'balance' }}
              >
                Where Business Needs Meet Business Opportunities.
              </h1>

              <p className="text-base lg:text-lg text-[#3B4D66] leading-relaxed max-w-xl mb-8">
                Discover the right suppliers, buyers and business partners through intelligent
                AI-powered matchmaking.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 mb-9">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Find Business Partners
                  <ArrowRight className="w-4 h-4 text-[#DFC070]" />
                </button>
                <button
                  type="button"
                  onClick={onExploreOpportunities}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#0E2240] bg-[#FFFFFF] hover:bg-[#EFECE4] border border-[#CFC7B8] hover:border-[#B98B32] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore Opportunities
                  <ArrowUpRight className="w-4 h-4 text-[#996E1E]" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#64748B] border-t border-[#E2DDD2] pt-5">
                <span>Mandatory compliance &amp; MOQ filtering</span>
                <span aria-hidden="true">·</span>
                <span>Two-way buyer &amp; supplier discovery</span>
                <span aria-hidden="true">·</span>
                <span>Explainable match scores</span>
              </div>
            </motion.div>

            {/* Right Column: Bespoke Architectural B2B Trade Corridor Visual */}
            <motion.div
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="md:col-span-6 flex"
            >
              <div className="relative w-full min-h-[300px] md:min-h-[400px] rounded-2xl overflow-hidden border border-[#CFC7B8] bg-[#0E2240]">
                <ResilientImage
                  src={HERO_PARTNERSHIP_IMG}
                  alt="Modern B2B corporate headquarters and automated manufacturing facility connected by luminous supply chain corridors at dusk"
                  fallbackTitle="Connected B2B Trade Network"
                  className="w-full h-full object-cover"
                />
                {/* Measured Royal Navy scrim for high-contrast editorial caption */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1A33]/95 via-[#0E2240]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[#F4DC9A]/25 pt-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F4DC9A]">
                        Verified Two-Way Trade Corridor
                      </p>
                      <p className="font-display text-sm sm:text-base font-semibold text-[#FFFFFF] mt-0.5">
                        Sharma Foods ↔ Narmada FlexiPack
                      </p>
                      <p className="text-xs text-[#D6DFEB] mt-1">
                        FSSAI Certified · Madhya Pradesh · MOQ &amp; Volume Aligned
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="font-mono text-2xl font-bold text-[#F4DC9A] tabular-nums leading-none">
                          95%
                        </p>
                        <p className="text-[11px] text-[#CBD8EB] mt-1">Match Fit</p>
                      </div>
                      <button
                        type="button"
                        onClick={onExploreDemo}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0E2240] bg-[#F7F5F0] hover:bg-[#FFFFFF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Preview Demo
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#996E1E]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Animated Statistics Section */}
      <section className="bg-[#FFFFFF] border-b border-[#E2DDD2]">
        <div className="max-w-7xl mx-auto px-6 py-12 lg:py-14">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            <AnimatedStat
              target={DEMO_COMPANIES.length}
              suffix="+"
              label="Verified Partner Profiles"
              sublabel="Pre-loaded Indian B2B directory ready to test alongside registered firms"
            />
            <AnimatedStat
              target={CATEGORY_CATALOG.length}
              label="Core Trade Categories"
              sublabel="Manufacturing, packaging, cold-chain logistics, agro, ERP & distribution"
            />
            <AnimatedStat
              target={95}
              suffix="%"
              label="Peak Two-Way Match Fit"
              sublabel="Reciprocal buyer-supplier scoring verified on live operational constraints"
            />
            <AnimatedStat
              target={3}
              label="Hard-Constraint Gates"
              sublabel="Certifications, delivery corridor coverage, and supplier MOQ checked first"
            />
          </div>
        </div>
      </section>

      {/* 3. How Coredealing Works Section */}
      <section id="how-it-works" className="py-20 lg:py-24 bg-[#F7F5F0] border-b border-[#E2DDD2]">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div {...revealMotion} className="max-w-2xl mb-14">
            <p className="text-xs font-semibold text-[#996E1E] mb-2">How Coredealing Works</p>
            <h2
              className="font-display text-3xl lg:text-4xl font-bold text-[#0E2240] tracking-tight mb-4"
              style={{ textWrap: 'balance' }}
            >
              From plain business need to verified partner in three steps
            </h2>
            <p className="text-base text-[#3B4D66] leading-relaxed">
              No manual directory filtering or guesswork. Describe your requirement once and let
              structured verification surface partners ready to deliver.
            </p>
          </motion.div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-11 left-[16%] right-[16%] h-px bg-gradient-to-r from-[#B98B32]/20 via-[#B98B32]/60 to-[#0E2240]/20 pointer-events-none"
            />

            {[
              {
                step: '01',
                title: 'Describe Your Requirement',
                summary:
                  'State what you need in natural language—product specifications, monthly quantities, delivery regions, and required certifications like FSSAI or ISO.',
                detail: 'Editable structured fields extracted automatically without invented budgets.',
              },
              {
                step: '02',
                title: 'Filter & Score Automatically',
                summary:
                  'Every business is verified against mandatory certifications, Indian regional service corridors, and minimum order quantities before receiving a compatibility score.',
                detail: 'Disqualified vendors are excluded with clear, auditable reasons.',
              },
              {
                step: '03',
                title: 'Connect & Trade Both Ways',
                summary:
                  'Reach qualified suppliers while discovering inbound buyers who need your spare production capacity or services—complete with tailored introduction drafts.',
                detail: 'Track sent, received, and accepted partnerships from one workspace.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={prefersReducedMotion ? undefined : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="relative bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-7 flex flex-col justify-between hover:border-[#B98B32]/70 transition-colors"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#0E2240] text-[#F4DC9A] font-mono text-sm font-semibold flex items-center justify-center mb-6 tabular-nums">
                    {item.step}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#0E2240] mb-3">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#3B4D66] leading-relaxed mb-5">{item.summary}</p>
                </div>
                <p className="text-xs text-[#64748B] pt-4 border-t border-[#E2DDD2]">
                  {item.detail}
                </p>
              </motion.div>
            ))}
          </div>

          <motion.div {...revealMotion} className="mt-12">
            <MatchNetworkIllustration />
          </motion.div>
        </div>
      </section>

      {/* 4. Key Platform Features Section (Asymmetric Editorial Bento) */}
      <section id="features" className="py-20 lg:py-24 bg-[#FFFFFF] border-b border-[#E2DDD2]">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div {...revealMotion} className="max-w-2xl mb-14">
            <p className="text-xs font-semibold text-[#996E1E] mb-2">Key Platform Features</p>
            <h2
              className="font-display text-3xl lg:text-4xl font-bold text-[#0E2240] tracking-tight mb-4"
              style={{ textWrap: 'balance' }}
            >
              Precision tools built for serious B2B partnerships
            </h2>
            <p className="text-base text-[#3B4D66] leading-relaxed">
              Every feature is engineered to shorten vendor discovery while giving commercial teams
              full visibility into why each match qualifies.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Marquee Feature 1 */}
            <motion.div
              {...revealMotion}
              className="lg:col-span-7 bg-[#F7F5F0] border border-[#E2DDD2] rounded-xl p-7 lg:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="w-9 h-9 rounded-lg bg-[#FFFFFF] border border-[#E2DDD2] flex items-center justify-center mb-5">
                  <Sparkles className="w-4 h-4 text-[#B98B32]" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#0E2240] mb-2.5">
                  AI Requirement Extraction
                </h3>
                <p className="text-sm text-[#3B4D66] leading-relaxed max-w-xl mb-6">
                  Paste an ordinary sourcing paragraph and convert it into clean, structured
                  procurement parameters—product, volume, delivery states, and certifications—ready
                  to review and refine before matching.
                </p>
              </div>

              <div className="pt-5 border-t border-[#E2DDD2] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <p className="text-[#64748B] mb-0.5">Product</p>
                  <p className="font-semibold text-[#0E2240]">Printed Pouches</p>
                </div>
                <div>
                  <p className="text-[#64748B] mb-0.5">Volume</p>
                  <p className="font-mono font-semibold text-[#0E2240] tabular-nums">20,000 / mo</p>
                </div>
                <div>
                  <p className="text-[#64748B] mb-0.5">Delivery Corridor</p>
                  <p className="font-semibold text-[#0E2240]">Madhya Pradesh</p>
                </div>
                <div>
                  <p className="text-[#64748B] mb-0.5">Compliance</p>
                  <p className="font-semibold text-[#0F6E4A]">FSSAI Required</p>
                </div>
              </div>
            </motion.div>

            {/* Marquee Feature 2: Signature Royal Navy Contrast Card */}
            <motion.div
              {...revealMotion}
              className="lg:col-span-5 bg-[#0E2240] text-[#FFFFFF] border border-[#0E2240] rounded-xl p-7 lg:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="w-9 h-9 rounded-lg bg-[#17335C] border border-[#B98B32]/40 flex items-center justify-center mb-5">
                  <GitCompareArrows className="w-4 h-4 text-[#F4DC9A]" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#FFFFFF] mb-2.5">
                  Two-Way Opportunity Discovery
                </h3>
                <p className="text-sm text-[#CBD8EB] leading-relaxed mb-6">
                  Operate as a buyer, seller, and collaborator from a single verified profile. While
                  you source suppliers, Coredealing simultaneously surfaces inbound buyers looking
                  for your spare capacity.
                </p>
              </div>
              <div className="pt-4 border-t border-[#FFFFFF]/15 flex items-center justify-between text-xs">
                <span className="text-[#F4DC9A] font-medium">Reciprocal Synergy Boost</span>
                <button
                  type="button"
                  onClick={onExploreOpportunities}
                  className="inline-flex items-center gap-1 text-[#FFFFFF] hover:text-[#F4DC9A] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  See live opportunities
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>

            {/* Feature 3 */}
            <motion.div
              {...revealMotion}
              className="lg:col-span-4 bg-[#F7F5F0] border border-[#E2DDD2] rounded-xl p-7"
            >
              <div className="w-9 h-9 rounded-lg bg-[#FFFFFF] border border-[#E2DDD2] flex items-center justify-center mb-5">
                <ShieldCheck className="w-4 h-4 text-[#0E2240]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0E2240] mb-2">
                Hard-Constraint Verification
              </h3>
              <p className="text-sm text-[#3B4D66] leading-relaxed">
                Suppliers missing mandatory FSSAI, ISO, or GMP credentials, outside your delivery
                region, or above your order volume are filtered out automatically before ranking.
              </p>
            </motion.div>

            {/* Feature 4 */}
            <motion.div
              {...revealMotion}
              className="lg:col-span-4 bg-[#F7F5F0] border border-[#E2DDD2] rounded-xl p-7"
            >
              <div className="w-9 h-9 rounded-lg bg-[#FFFFFF] border border-[#E2DDD2] flex items-center justify-center mb-5">
                <SlidersHorizontal className="w-4 h-4 text-[#B98B32]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0E2240] mb-2">
                Explainable Match Scores
              </h3>
              <p className="text-sm text-[#3B4D66] leading-relaxed">
                Inspect the exact 6-factor score breakdown—product fit, industry alignment,
                location, compliance, MOQ, and two-way synergy—on every single business card.
              </p>
            </motion.div>

            {/* Feature 5 */}
            <motion.div
              {...revealMotion}
              className="lg:col-span-4 bg-[#F7F5F0] border border-[#E2DDD2] rounded-xl p-7"
            >
              <div className="w-9 h-9 rounded-lg bg-[#FFFFFF] border border-[#E2DDD2] flex items-center justify-center mb-5">
                <Building2 className="w-4 h-4 text-[#0E2240]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0E2240] mb-2">
                Tailored Outreach &amp; Tracking
              </h3>
              <p className="text-sm text-[#3B4D66] leading-relaxed">
                Draft concise, editable B2B introductions grounded in shared operational fit and
                manage pending, accepted, and received connection requests cleanly.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 5. Business Categories Section */}
      <section id="categories" className="py-20 lg:py-24 bg-[#F7F5F0] border-b border-[#E2DDD2]">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            {...revealMotion}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
          >
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#996E1E] mb-2">Business Categories</p>
              <h2
                className="font-display text-3xl lg:text-4xl font-bold text-[#0E2240] tracking-tight mb-3"
                style={{ textWrap: 'balance' }}
              >
                Connected across nine high-demand B2B sectors
              </h2>
              <p className="text-base text-[#3B4D66] leading-relaxed">
                Explore active Indian manufacturers, converters, logistics operators, and service
                partners across complementary supply-chain industries.
              </p>
            </div>
            <button
              type="button"
              onClick={onExploreDemo}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E2240] hover:text-[#996E1E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore full directory
              <ArrowRight className="w-4 h-4 text-[#B98B32]" />
            </button>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CATEGORY_CATALOG.map((cat) => {
              const count = categoryCounts.get(cat.name) || 0;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={onExploreDemo}
                  className="group text-left bg-[#FFFFFF] hover:bg-[#FCFBF8] border border-[#E2DDD2] hover:border-[#B98B32] rounded-xl p-5 transition-all cursor-pointer flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 mb-2">
                      <span className="w-8 h-8 rounded-lg bg-[#F7F5F0] border border-[#E2DDD2] flex items-center justify-center shrink-0">
                        {cat.icon}
                      </span>
                      <h3 className="font-display text-sm font-semibold text-[#0E2240] group-hover:text-[#996E1E] transition-colors truncate">
                        {cat.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[#3B4D66] leading-relaxed mb-2.5">{cat.detail}</p>
                    <p className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {count} {count === 1 ? 'demo partner' : 'demo partners'} active
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#B98B32] shrink-0 mt-1 transition-colors" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Why Choose Coredealing Section */}
      <section id="why-coredealing" className="py-20 lg:py-24 bg-[#FFFFFF] border-b border-[#E2DDD2]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left: 4 Clear Value Pillars */}
            <motion.div {...revealMotion} className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#996E1E] mb-2">Why Choose Coredealing</p>
              <h2
                className="font-display text-3xl lg:text-4xl font-bold text-[#0E2240] tracking-tight mb-4"
                style={{ textWrap: 'balance' }}
              >
                Designed for commercial clarity, not noisy lead lists
              </h2>
              <p className="text-base text-[#3B4D66] leading-relaxed mb-10 max-w-2xl">
                Traditional B2B directories reward whoever pays to appear first. Coredealing ranks
                businesses strictly by verified operational compatibility.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  {
                    title: 'Zero Cold Directory Clutter',
                    body: 'Every ranked partner has already passed your mandatory compliance, delivery region, and MOQ thresholds.',
                  },
                  {
                    title: 'Indian Corridor Intelligence',
                    body: 'Understands city-to-state hierarchies, regional corridors like Central India, and Pan-India distribution networks.',
                  },
                  {
                    title: 'One Profile, Both Sides of Trade',
                    body: 'Turn spare manufacturing or logistics capacity into qualified inbound deals while sourcing your own supplies.',
                  },
                  {
                    title: 'Honest, Auditable AI',
                    body: 'Missing budgets or certifications are never fabricated, and registered Firestore businesses stay clearly separated from demo profiles.',
                  },
                ].map((pillar) => (
                  <div key={pillar.title} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#B98B32] shrink-0" />
                      <h3 className="font-display text-sm font-semibold text-[#0E2240]">
                        {pillar.title}
                      </h3>
                    </div>
                    <p className="text-sm text-[#3B4D66] leading-relaxed pl-6">{pillar.body}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right: Real Match Proof Card */}
            <motion.div {...revealMotion} className="lg:col-span-5 flex">
              <article className="w-full bg-[#F7F5F0] border border-[#E2DDD2] rounded-2xl overflow-hidden flex flex-col">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E2240] border-b border-[#E2DDD2]">
                  <ResilientImage
                    src={PACKAGING_IMG}
                    alt="Food-grade flexible packaging manufacturing facility in Madhya Pradesh"
                    fallbackTitle="Verified Packaging & Food Manufacturing Corridor"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-7 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-3 text-xs mb-3">
                    <span className="text-[#64748B]">Live Demo Proof · Bhopal–Indore</span>
                    <span className="font-mono font-semibold text-[#0F6E4A] tabular-nums">
                      95% Two-Way Fit
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#0E2240] mb-2.5">
                    Sharma Foods × Narmada FlexiPack
                  </h3>
                  <p className="text-sm text-[#3B4D66] leading-relaxed mb-6">
                    Sharma Foods needs 20,000 FSSAI printed pouches/month in Madhya Pradesh.
                    Narmada FlexiPack meets every hard gate and receives a two-way boost because it
                    also needs a local snack line for barrier film trials.
                  </p>
                  <div className="mt-auto pt-4 border-t border-[#E2DDD2] flex items-center justify-between gap-4">
                    <span className="text-xs text-[#64748B]">FSSAI · MOQ 10k · MP Corridor</span>
                    <button
                      type="button"
                      onClick={onExploreDemo}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E2240] hover:text-[#996E1E] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Inspect in workspace
                      <ArrowRight className="w-3.5 h-3.5 text-[#B98B32]" />
                    </button>
                  </div>
                </div>
              </article>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 7. Attractive Final CTA Section (Signature Deep Royal Navy & Antique Gold Banner) */}
      <section className="py-20 lg:py-24 bg-[#F7F5F0]">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            {...revealMotion}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0E2240] via-[#132C52] to-[#0A1930] border border-[#B98B32]/45 px-8 py-14 lg:px-16 lg:py-20 text-center text-[#FFFFFF]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(244, 220, 154, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(244, 220, 154, 0.14) 1px, transparent 1px)',
                backgroundSize: '56px 56px',
              }}
            />

            <div className="relative z-10 max-w-2xl mx-auto">
              <p className="text-xs font-semibold text-[#F4DC9A] mb-3">
                Start Matching With Confidence
              </p>
              <h2
                className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#FFFFFF] mb-4"
                style={{ textWrap: 'balance' }}
              >
                Ready to connect your business needs with the right partners?
              </h2>
              <p className="text-sm lg:text-base text-[#CBD8EB] leading-relaxed mb-9">
                Create your verified business profile in minutes, or explore the interactive
                matchmaking workspace right away to test AI requirement extraction and two-way
                opportunity discovery.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#0E2240] bg-[#DFC070] hover:bg-[#ECD28A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Find Business Partners
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onExploreOpportunities}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] bg-[#FFFFFF]/10 hover:bg-[#FFFFFF]/18 border border-[#F4DC9A]/35 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore Opportunities
                  <ArrowUpRight className="w-4 h-4 text-[#F4DC9A]" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-[#FFFFFF] border-t border-[#E2DDD2] py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-[#64748B]">
          <div className="flex flex-wrap items-center gap-4">
            <CoredealingBrand
              size={28}
              textClassName="font-display font-bold text-[#0E2240] text-base tracking-tight"
            />
            <span aria-hidden="true" className="text-[#CFC7B8]">·</span>
            <span>AI-Powered B2B Business Matchmaking</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a href="#how-it-works" className="hover:text-[#0E2240] transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#0E2240] transition-colors">
              Features
            </a>
            <a href="#categories" className="hover:text-[#0E2240] transition-colors">
              Categories
            </a>
            <button
              type="button"
              onClick={onSignIn}
              className="hover:text-[#0E2240] transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-6 pt-6 border-t border-[#E2DDD2] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#64748B]">
          <p>© {new Date().getFullYear()} Coredealing. All rights reserved.</p>
          <p>Demo directory companies are fictional and clearly separated from registered businesses.</p>
        </div>
      </footer>
    </div>
  );
};
