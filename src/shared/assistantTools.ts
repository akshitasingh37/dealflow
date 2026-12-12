import { DEMO_COMPANIES } from '../data/demoCompanies.ts';
import {
  computeOpportunitiesForCompany,
  computeSupplierMatches,
} from './matchingEngine.ts';
import type { CompanyProfile, MatchResult } from '../types/coredealing.ts';

export interface AssistantCompanyCard {
  id: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  representativeName: string;
  score: number;
  qualified: boolean;
  isTwoWayMatch: boolean;
  direction: 'supplier' | 'opportunity';
  moq: number;
  moqUnit: string;
  certifications: string[];
  regionsServed: string[];
  offerings: string[];
  requiredProduct: string;
  reasons: string[];
  failedConstraints: string[];
  isDemo: boolean;
}

export interface AssistantConnectionDraft {
  targetCompanyId: string;
  targetCompanyName: string;
  targetRepresentativeName: string;
  targetLocation: string;
  targetIsDemo: boolean;
  direction: 'supplier' | 'opportunity';
  matchScore: number;
  matchReasons: string[];
  message: string;
}

export interface ToolExecutionContext {
  directory: CompanyProfile[];
  activeCompany: CompanyProfile | null;
  collectedCards: Map<string, AssistantCompanyCard>;
  draftedConnection: AssistantConnectionDraft | null;
}

function cleanStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function cleanStrArr(val: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => cleanStr(item, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function cleanNum(val: unknown, maxVal = 1000000000): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(maxVal, num);
}

/**
 * Sanitize a client-supplied company object (e.g., from Firestore public directory
 * or the active workspace company) before merging into the searchable server directory.
 */
export function sanitizeCompanyForAssistant(raw: unknown): CompanyProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = cleanStr(obj.id, 120);
  const name = cleanStr(obj.name, 140);
  if (!id || !name) return null;

  const validRoles = cleanStrArr(obj.businessRoles, 3, 30).filter(
    (r): r is 'Buyer' | 'Seller' | 'Collaborator' =>
      r === 'Buyer' || r === 'Seller' || r === 'Collaborator'
  );

  return {
    id,
    ownerId: cleanStr(obj.ownerId, 120) || 'unknown',
    name,
    representativeName: cleanStr(obj.representativeName, 120) || 'Business Representative',
    description: cleanStr(obj.description, 1500),
    industry: cleanStr(obj.industry, 80) || 'Food Manufacturing',
    city: cleanStr(obj.city, 80),
    state: cleanStr(obj.state, 80),
    companySize: (cleanStr(obj.companySize, 20) as CompanyProfile['companySize']) || '11-50',
    businessRoles: validRoles.length > 0 ? validRoles : ['Buyer', 'Seller'],
    offerings: cleanStrArr(obj.offerings, 20, 120),
    capabilities: cleanStrArr(obj.capabilities, 20, 140),
    requirementSummary: cleanStr(obj.requirementSummary, 1000),
    requiredProduct: cleanStr(obj.requiredProduct, 200),
    requiredIndustry: cleanStr(obj.requiredIndustry, 80),
    requiredQuantity: cleanNum(obj.requiredQuantity, 100000000),
    requiredQuantityUnit: cleanStr(obj.requiredQuantityUnit, 60),
    requiredDeliveryRegion: cleanStr(obj.requiredDeliveryRegion, 120),
    requiredCertifications: cleanStrArr(obj.requiredCertifications, 15, 60),
    requiredBudgetLabel: cleanStr(obj.requiredBudgetLabel, 100),
    moq: cleanNum(obj.moq, 100000000),
    moqUnit: cleanStr(obj.moqUnit, 60),
    budgetMinInr: cleanNum(obj.budgetMinInr, 1000000000),
    budgetMaxInr: cleanNum(obj.budgetMaxInr, 1000000000),
    regionsServed: cleanStrArr(obj.regionsServed, 20, 80),
    certifications: cleanStrArr(obj.certifications, 15, 60),
    isPublicDirectory: obj.isPublicDirectory !== false,
    isDemo: Boolean(obj.isDemo),
    createdAt: cleanStr(obj.createdAt, 60),
    updatedAt: cleanStr(obj.updatedAt, 60),
  };
}

/**
 * Build the authoritative directory for this request by merging the built-in
 * Coredealing directory with any live registered Firestore companies passed from the client.
 */
export function buildSearchableDirectory(
  rawRegisteredCompanies: unknown,
  activeCompany: CompanyProfile | null
): CompanyProfile[] {
  const map = new Map<string, CompanyProfile>();
  for (const demo of DEMO_COMPANIES) {
    map.set(demo.id, demo);
  }
  if (Array.isArray(rawRegisteredCompanies)) {
    for (const item of rawRegisteredCompanies.slice(0, 100)) {
      const sanitized = sanitizeCompanyForAssistant(item);
      if (sanitized && sanitized.isPublicDirectory) {
        map.set(sanitized.id, sanitized);
      }
    }
  }
  if (activeCompany) {
    map.set(activeCompany.id, activeCompany);
  }
  return Array.from(map.values());
}

function toCompanyCard(match: MatchResult): AssistantCompanyCard {
  const c = match.company;
  return {
    id: c.id,
    name: c.name,
    industry: c.industry,
    city: c.city,
    state: c.state,
    representativeName: c.representativeName,
    score: match.score,
    qualified: match.qualified,
    isTwoWayMatch: match.isTwoWayMatch,
    direction: match.direction,
    moq: c.moq,
    moqUnit: c.moqUnit,
    certifications: c.certifications,
    regionsServed: c.regionsServed,
    offerings: c.offerings,
    requiredProduct: c.requiredProduct,
    reasons: match.reasons,
    failedConstraints: match.failedConstraints,
    isDemo: c.isDemo,
  };
}

function createSyntheticBuyer(
  baseCompany: CompanyProfile | null,
  params: {
    requiredProduct?: string;
    industry?: string;
    location?: string;
    quantity?: number;
    quantityUnit?: string;
    certifications?: string[];
  }
): CompanyProfile {
  const now = new Date().toISOString();
  return {
    id: baseCompany?.id || '__assistant_query_buyer__',
    ownerId: baseCompany?.ownerId || '__assistant_query__',
    name: baseCompany?.name || 'Prospective Buyer',
    representativeName: baseCompany?.representativeName || 'Business User',
    description: baseCompany?.description || 'B2B buyer searching Coredealing partners.',
    industry: baseCompany?.industry || 'Food Manufacturing',
    city: baseCompany?.city || '',
    state: baseCompany?.state || '',
    companySize: baseCompany?.companySize || '11-50',
    businessRoles: baseCompany?.businessRoles || ['Buyer'],
    offerings: baseCompany?.offerings || [],
    capabilities: baseCompany?.capabilities || [],
    requirementSummary: params.requiredProduct || baseCompany?.requirementSummary || '',
    requiredProduct: params.requiredProduct ?? baseCompany?.requiredProduct ?? '',
    requiredIndustry: params.industry ?? '',
    requiredQuantity:
      typeof params.quantity === 'number' && params.quantity > 0
        ? params.quantity
        : 0,
    requiredQuantityUnit: params.quantityUnit ?? 'units/month',
    requiredDeliveryRegion: params.location ?? '',
    requiredCertifications: Array.isArray(params.certifications) ? params.certifications : [],
    requiredBudgetLabel: '',
    moq: baseCompany?.moq || 0,
    moqUnit: baseCompany?.moqUnit || '',
    budgetMinInr: baseCompany?.budgetMinInr || 0,
    budgetMaxInr: baseCompany?.budgetMaxInr || 0,
    regionsServed: baseCompany?.regionsServed || [],
    certifications: baseCompany?.certifications || [],
    isPublicDirectory: false,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };
}

function findCompanyByNameOrId(
  directory: CompanyProfile[],
  query: string
): CompanyProfile | null {
  const needle = query.trim().toLowerCase();
  if (!needle) return null;

  const exactId = directory.find((c) => c.id.toLowerCase() === needle);
  if (exactId) return exactId;

  const exactName = directory.find((c) => c.name.toLowerCase() === needle);
  if (exactName) return exactName;

  const partial = directory.find(
    (c) =>
      c.name.toLowerCase().includes(needle) ||
      needle.includes(c.name.toLowerCase())
  );
  if (partial) return partial;

  const tokens = needle.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length === 0) return null;
  let best: { company: CompanyProfile; hits: number } | null = null;
  for (const c of directory) {
    const lowerName = c.name.toLowerCase();
    const hits = tokens.filter((t) => lowerName.includes(t)).length;
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { company: c, hits };
    }
  }
  return best ? best.company : null;
}

export function executeSearchSuppliers(
  ctx: ToolExecutionContext,
  args: Record<string, unknown>
): Record<string, unknown> {
  const useActive = Boolean(args.useActiveProfileRequirement);
  const explicitProduct = cleanStr(args.requiredProduct, 200);
  const explicitIndustry = cleanStr(args.industry, 80);
  const explicitLocation = cleanStr(args.location, 120);
  const explicitQty = cleanNum(args.quantity, 100000000);
  const explicitUnit = cleanStr(args.quantityUnit, 60);
  const explicitCerts = cleanStrArr(args.certifications, 15, 60);

  let buyerProfile: CompanyProfile;
  if (useActive && ctx.activeCompany && !explicitProduct) {
    buyerProfile = ctx.activeCompany;
  } else if (explicitProduct || explicitIndustry || explicitLocation || explicitCerts.length > 0) {
    buyerProfile = createSyntheticBuyer(ctx.activeCompany, {
      requiredProduct: explicitProduct || (useActive ? ctx.activeCompany?.requiredProduct : ''),
      industry: explicitIndustry || (useActive && !explicitProduct ? ctx.activeCompany?.requiredIndustry : ''),
      location: explicitLocation,
      quantity: explicitQty,
      quantityUnit: explicitUnit || 'units/month',
      certifications: explicitCerts,
    });
  } else if (ctx.activeCompany && (ctx.activeCompany.requiredProduct || ctx.activeCompany.requirementSummary)) {
    buyerProfile = ctx.activeCompany;
  } else {
    return {
      status: 'needs_details',
      message:
        'No active sourcing requirement is set yet. Ask the user what product/service, location, monthly quantity, or certifications they need.',
      qualifiedMatches: [],
    };
  }

  const allMatches = computeSupplierMatches(buyerProfile, ctx.directory);
  const qualified = allMatches.filter((m) => m.qualified).slice(0, 6);
  const excluded = allMatches.filter((m) => !m.qualified);

  // Collect top qualified cards for rich UI rendering
  for (const m of qualified.slice(0, 4)) {
    ctx.collectedCards.set(m.company.id, toCompanyCard(m));
  }

  // Highlight relevant excluded companies (those that matched the product/industry but failed a hard constraint)
  const relevantExcluded = excluded
    .filter((m) => m.failedConstraints.length > 0 && (m.breakdown.productScore >= 14 || m.breakdown.industryScore >= 14))
    .slice(0, 4)
    .map((m) => ({
      name: m.company.name,
      city: m.company.city,
      state: m.company.state,
      industry: m.company.industry,
      failedConstraints: m.failedConstraints,
    }));

  return {
    evaluatedRequirement: {
      product: buyerProfile.requiredProduct || buyerProfile.requirementSummary,
      industry: buyerProfile.requiredIndustry || 'Any compatible industry',
      location: buyerProfile.requiredDeliveryRegion || 'Any Indian region',
      quantity: buyerProfile.requiredQuantity,
      quantityUnit: buyerProfile.requiredQuantityUnit,
      certifications: buyerProfile.requiredCertifications,
    },
    totalDirectoryChecked: allMatches.length,
    qualifiedCount: allMatches.filter((m) => m.qualified).length,
    excludedCount: excluded.length,
    qualifiedMatches: qualified.map((m) => ({
      id: m.company.id,
      name: m.company.name,
      industry: m.company.industry,
      city: m.company.city,
      state: m.company.state,
      representativeName: m.company.representativeName,
      companySize: m.company.companySize,
      isDemo: m.company.isDemo,
      score: m.score,
      isTwoWayMatch: m.isTwoWayMatch,
      moq: m.company.moq,
      moqUnit: m.company.moqUnit,
      certifications: m.company.certifications,
      regionsServed: m.company.regionsServed,
      offerings: m.company.offerings,
      reasons: m.reasons,
      matchedCapabilities: m.matchedCapabilities,
      missingOrPartial: m.missingOrPartial,
      breakdown: m.breakdown,
    })),
    notableExcludedForConstraints: relevantExcluded,
  };
}

export function executeFindBuyersAndOpportunities(
  ctx: ToolExecutionContext,
  args: Record<string, unknown>
): Record<string, unknown> {
  const offering = cleanStr(args.offeringOrProduct, 200);
  const industry = cleanStr(args.industry, 80);
  const location = cleanStr(args.location, 120);
  const roleFocus = cleanStr(args.roleFocus, 30).toLowerCase();

  let results: MatchResult[] = [];

  if (ctx.activeCompany && !offering) {
    results = computeOpportunitiesForCompany(ctx.activeCompany, ctx.directory);
  } else if (offering || industry) {
    const tempSupplier: CompanyProfile = {
      ...(ctx.activeCompany || createSyntheticBuyer(null, {})),
      id: ctx.activeCompany?.id || '__assistant_query_supplier__',
      industry: industry || ctx.activeCompany?.industry || 'Food Manufacturing',
      offerings: offering ? [offering] : ctx.activeCompany?.offerings || [],
      capabilities: offering ? [offering] : ctx.activeCompany?.capabilities || [],
      regionsServed: location
        ? [location, 'Pan-India']
        : ctx.activeCompany?.regionsServed?.length
        ? ctx.activeCompany.regionsServed
        : ['Pan-India'],
      certifications:
        ctx.activeCompany?.certifications?.length
          ? ctx.activeCompany.certifications
          : ['FSSAI', 'ISO 9001', 'ISO 22000', 'GMP', 'ISO 27001'],
      moq: ctx.activeCompany?.moq || 0,
    };
    results = computeOpportunitiesForCompany(tempSupplier, ctx.directory);
  } else {
    // No active profile and no offering stated: filter directory by roleFocus (Buyer / Distribution / Collaborator)
    const matchingCompanies = ctx.directory.filter((c) => {
      if (roleFocus === 'distributor') {
        return c.industry === 'Distribution' || c.offerings.some((o) => o.toLowerCase().includes('distribut'));
      }
      if (roleFocus === 'collaborator') {
        return c.businessRoles.includes('Collaborator');
      }
      if (roleFocus === 'buyer') {
        return c.businessRoles.includes('Buyer') && Boolean(c.requiredProduct);
      }
      return Boolean(c.requiredProduct);
    });

    const filteredLoc = location
      ? matchingCompanies.filter((c) =>
          `${c.city} ${c.state} ${c.regionsServed.join(' ')} ${c.requiredDeliveryRegion}`
            .toLowerCase()
            .includes(location.toLowerCase())
        )
      : matchingCompanies;

    const topList = filteredLoc.slice(0, 6);
    for (const c of topList.slice(0, 4)) {
      ctx.collectedCards.set(c.id, {
        id: c.id,
        name: c.name,
        industry: c.industry,
        city: c.city,
        state: c.state,
        representativeName: c.representativeName,
        score: 0,
        qualified: true,
        isTwoWayMatch: false,
        direction: 'opportunity',
        moq: c.moq,
        moqUnit: c.moqUnit,
        certifications: c.certifications,
        regionsServed: c.regionsServed,
        offerings: c.offerings,
        requiredProduct: c.requiredProduct,
        reasons: [
          c.requiredProduct
            ? `Actively seeking: ${c.requiredProduct}`
            : `Offers: ${c.offerings.slice(0, 2).join(', ')}`,
        ],
        failedConstraints: [],
        isDemo: c.isDemo,
      });
    }

    return {
      mode: 'directory_prospects',
      roleFocus: roleFocus || 'any',
      totalFound: filteredLoc.length,
      prospects: topList.map((c) => ({
        id: c.id,
        name: c.name,
        industry: c.industry,
        city: c.city,
        state: c.state,
        representativeName: c.representativeName,
        businessRoles: c.businessRoles,
        requiredProduct: c.requiredProduct,
        requiredQuantity: c.requiredQuantity,
        requiredQuantityUnit: c.requiredQuantityUnit,
        requiredDeliveryRegion: c.requiredDeliveryRegion,
        requiredCertifications: c.requiredCertifications,
        offerings: c.offerings,
        isDemo: c.isDemo,
      })),
    };
  }

  // Optional role filter on computed opportunities
  let filtered = results.filter((m) => m.qualified);
  if (roleFocus === 'distributor') {
    const distOnly = filtered.filter(
      (m) =>
        m.company.industry === 'Distribution' ||
        m.company.offerings.some((o) => o.toLowerCase().includes('distribut'))
    );
    if (distOnly.length > 0) filtered = distOnly;
  } else if (roleFocus === 'collaborator') {
    const collabOnly = filtered.filter(
      (m) => m.isTwoWayMatch || m.company.businessRoles.includes('Collaborator')
    );
    if (collabOnly.length > 0) filtered = collabOnly;
  }

  const topOpportunities = filtered.slice(0, 6);
  for (const m of topOpportunities.slice(0, 4)) {
    ctx.collectedCards.set(m.company.id, toCompanyCard(m));
  }

  return {
    mode: 'opportunity_match',
    evaluatedAs: ctx.activeCompany?.name || offering || 'Your business',
    totalQualifiedOpportunities: filtered.length,
    opportunities: topOpportunities.map((m) => ({
      id: m.company.id,
      name: m.company.name,
      industry: m.company.industry,
      city: m.company.city,
      state: m.company.state,
      representativeName: m.company.representativeName,
      businessRoles: m.company.businessRoles,
      isDemo: m.company.isDemo,
      score: m.score,
      isTwoWayMatch: m.isTwoWayMatch,
      theirRequiredProduct: m.company.requiredProduct,
      theirRequiredQuantity: m.company.requiredQuantity,
      theirRequiredQuantityUnit: m.company.requiredQuantityUnit,
      theirRequiredDeliveryRegion: m.company.requiredDeliveryRegion,
      theirRequiredCertifications: m.company.requiredCertifications,
      reasons: m.reasons,
      matchedCapabilities: m.matchedCapabilities,
      breakdown: m.breakdown,
    })),
  };
}

export function executeExplainCompanyMatch(
  ctx: ToolExecutionContext,
  args: Record<string, unknown>
): Record<string, unknown> {
  const query = cleanStr(args.companyNameOrId, 140);
  const target = findCompanyByNameOrId(ctx.directory, query);
  if (!target) {
    return {
      found: false,
      message: `No company matching "${query}" was found in the Coredealing directory.`,
    };
  }

  const direction = args.direction === 'opportunity' ? 'opportunity' : 'supplier';
  const customProduct = cleanStr(args.customRequirementProduct, 200);
  const customLocation = cleanStr(args.customLocation, 120);
  const customQty = cleanNum(args.customQuantity, 100000000);
  const customCerts = cleanStrArr(args.customCertifications, 15, 60);

  const sourceCompany =
    customProduct || customLocation || customQty > 0 || customCerts.length > 0
      ? createSyntheticBuyer(ctx.activeCompany, {
          requiredProduct: customProduct || ctx.activeCompany?.requiredProduct || '',
          location: customLocation || ctx.activeCompany?.requiredDeliveryRegion || '',
          quantity: customQty || ctx.activeCompany?.requiredQuantity || 0,
          quantityUnit: ctx.activeCompany?.requiredQuantityUnit || 'units/month',
          certifications:
            customCerts.length > 0 ? customCerts : ctx.activeCompany?.requiredCertifications || [],
        })
      : ctx.activeCompany;

  if (!sourceCompany) {
    return {
      found: true,
      mode: 'profile_only',
      company: {
        id: target.id,
        name: target.name,
        industry: target.industry,
        city: target.city,
        state: target.state,
        representativeName: target.representativeName,
        businessRoles: target.businessRoles,
        description: target.description,
        offerings: target.offerings,
        capabilities: target.capabilities,
        moq: target.moq,
        moqUnit: target.moqUnit,
        regionsServed: target.regionsServed,
        certifications: target.certifications,
        requiredProduct: target.requiredProduct,
        isDemo: target.isDemo,
      },
      note: 'User is not signed in with a business profile yet; share the company profile facts and invite them to describe their requirement or try Demo Mode for an exact percentage match score.',
    };
  }

  const supplierResult = computeSupplierMatches(sourceCompany, [sourceCompany, target]).find(
    (m) => m.company.id === target.id
  );
  const oppResult = computeOpportunitiesForCompany(sourceCompany, [sourceCompany, target]).find(
    (m) => m.company.id === target.id
  );

  const chosen =
    direction === 'opportunity' && oppResult
      ? oppResult
      : supplierResult || oppResult || null;

  if (chosen) {
    ctx.collectedCards.set(chosen.company.id, toCompanyCard(chosen));
  }

  return {
    found: true,
    comparedAgainstCompany: sourceCompany.name,
    direction: chosen?.direction || direction,
    company: {
      id: target.id,
      name: target.name,
      industry: target.industry,
      city: target.city,
      state: target.state,
      representativeName: target.representativeName,
      offerings: target.offerings,
      capabilities: target.capabilities,
      moq: target.moq,
      moqUnit: target.moqUnit,
      regionsServed: target.regionsServed,
      certifications: target.certifications,
      requiredProduct: target.requiredProduct,
      isDemo: target.isDemo,
    },
    matchAudit: chosen
      ? {
          qualified: chosen.qualified,
          score: chosen.score,
          isTwoWayMatch: chosen.isTwoWayMatch,
          breakdown: {
            capabilityFit: `${chosen.breakdown.productScore}/40`,
            industryFit: `${chosen.breakdown.industryScore}/15`,
            locationFit: `${chosen.breakdown.regionScore}/15`,
            moqAndBudgetFit: `${chosen.breakdown.commercialScore}/15`,
            certificationsFit: `${chosen.breakdown.certificationScore}/10`,
            twoWaySynergyBonus: `+${chosen.breakdown.twoWayBonus}`,
          },
          fulfilledRequirements: chosen.fulfilledRequirements,
          matchedCapabilities: chosen.matchedCapabilities,
          reasons: chosen.reasons,
          failedConstraints: chosen.failedConstraints,
          missingOrPartial: chosen.missingOrPartial,
        }
      : null,
  };
}

export function executeGetDirectoryOverview(
  ctx: ToolExecutionContext,
  args: Record<string, unknown>
): Record<string, unknown> {
  const industry = cleanStr(args.industry, 80).toLowerCase();
  const role = cleanStr(args.role, 30).toLowerCase();
  const location = cleanStr(args.location, 120).toLowerCase();

  const pool = ctx.directory.filter((c) => {
    if (ctx.activeCompany && c.id === ctx.activeCompany.id) return false;
    if (industry && !c.industry.toLowerCase().includes(industry)) return false;
    if (role && !c.businessRoles.some((r) => r.toLowerCase().includes(role))) {
      if (role === 'distributor' && c.industry.toLowerCase() === 'distribution') {
        // allow distributor industry match
      } else {
        return false;
      }
    }
    if (
      location &&
      !`${c.city} ${c.state} ${c.regionsServed.join(' ')}`.toLowerCase().includes(location)
    ) {
      return false;
    }
    return true;
  });

  const sample = pool.slice(0, 8);
  return {
    totalMatchingInDirectory: pool.length,
    companies: sample.map((c) => ({
      id: c.id,
      name: c.name,
      industry: c.industry,
      city: c.city,
      state: c.state,
      businessRoles: c.businessRoles,
      offerings: c.offerings.slice(0, 3),
      certifications: c.certifications,
      moq: c.moq,
      moqUnit: c.moqUnit,
      regionsServed: c.regionsServed.slice(0, 4),
      requiredProduct: c.requiredProduct,
      isDemo: c.isDemo,
    })),
  };
}

export function executeDraftConnectionMessage(
  ctx: ToolExecutionContext,
  args: Record<string, unknown>
): Record<string, unknown> {
  const targetQuery = cleanStr(args.targetCompanyNameOrId, 140);
  const customNote = cleanStr(args.customNote, 300);
  const requestedDirection = args.direction === 'opportunity' ? 'opportunity' : 'supplier';

  const target = findCompanyByNameOrId(ctx.directory, targetQuery);
  if (!target) {
    return {
      found: false,
      message: `Could not find a company named "${targetQuery}" in Coredealing. Ask the user to confirm the exact company name from the directory.`,
    };
  }

  const sender = ctx.activeCompany;
  let match: MatchResult | undefined;
  if (sender) {
    const list =
      requestedDirection === 'opportunity'
        ? computeOpportunitiesForCompany(sender, [sender, target])
        : computeSupplierMatches(sender, [sender, target]);
    match = list.find((m) => m.company.id === target.id);
    if (!match) {
      const altList =
        requestedDirection === 'opportunity'
          ? computeSupplierMatches(sender, [sender, target])
          : computeOpportunitiesForCompany(sender, [sender, target]);
      match = altList.find((m) => m.company.id === target.id);
    }
  }

  const direction = match?.direction || requestedDirection;
  const score = match?.score ?? 0;
  const reasons = match?.reasons || [];

  const senderName = sender?.name || '[Your Company Name]';
  const senderRep = sender?.representativeName || '[Your Name]';
  const senderLoc = sender?.city
    ? `${sender.city}${sender.state ? `, ${sender.state}` : ''}`
    : 'India';

  let draftBody: string;
  if (direction === 'opportunity') {
    draftBody =
      `Hello ${target.representativeName || 'Team'},\n\n` +
      `I am ${senderRep} from ${senderName} (${senderLoc}). ` +
      `We saw on Coredealing that ${target.name} is looking for ${target.requiredProduct || 'a B2B partner'}, ` +
      `and our team provides ${sender?.offerings?.slice(0, 2).join(' and ') || 'aligned B2B capabilities'}.\n\n` +
      `${reasons.length > 0 ? `Our profiles align well: ${reasons.slice(0, 2).join('; ')}.` : `We believe our teams can build a reliable commercial partnership.`}` +
      `${customNote ? ` ${customNote}` : ''}\n\n` +
      `Would you be open to a brief introductory call this week to share samples, capacity timelines, and pricing?\n\n` +
      `Best regards,\n${senderRep}\n${senderName}`;
  } else {
    draftBody =
      `Hello ${target.representativeName || 'Team'},\n\n` +
      `I am ${senderRep} from ${senderName} (${senderLoc}). ` +
      `We are sourcing ${sender?.requiredProduct || target.offerings[0] || 'a B2B partner'}` +
      `${sender?.requiredQuantity ? ` (${sender.requiredQuantity.toLocaleString('en-IN')} ${sender.requiredQuantityUnit || ''})` : ''}` +
      `${sender?.requiredDeliveryRegion ? ` with delivery to ${sender.requiredDeliveryRegion}` : ''}.\n\n` +
      `${reasons.length > 0 ? `Coredealing highlighted strong compatibility with ${target.name}: ${reasons.slice(0, 2).join('; ')}.` : `Your offerings in ${target.offerings.slice(0, 2).join(' and ') || target.industry} align well with our sourcing goals.`}` +
      `${customNote ? ` ${customNote}` : ''}\n\n` +
      `Could we schedule a short call to discuss specifications, MOQ terms, and lead times?\n\n` +
      `Best regards,\n${senderRep}\n${senderName}`;
  }

  ctx.draftedConnection = {
    targetCompanyId: target.id,
    targetCompanyName: target.name,
    targetRepresentativeName: target.representativeName,
    targetLocation: [target.city, target.state].filter(Boolean).join(', '),
    targetIsDemo: target.isDemo,
    direction,
    matchScore: score,
    matchReasons: reasons,
    message: draftBody,
  };

  return {
    found: true,
    readyForUserReview: true,
    sentAutomatically: false,
    targetCompany: {
      id: target.id,
      name: target.name,
      representativeName: target.representativeName,
      location: [target.city, target.state].filter(Boolean).join(', '),
    },
    matchScore: score,
    matchReasons: reasons,
    draftMessage: draftBody,
    instruction:
      'An editable connection request card has been prepared in the chat UI. Inform the user they can edit the message below and click Confirm & Send when ready—do not claim it has already been sent.',
  };
}
