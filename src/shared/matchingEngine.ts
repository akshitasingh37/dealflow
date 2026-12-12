import { CompanyProfile, MatchResult, MatchScoreBreakdown } from '../types/coredealing';

/**
 * Indian geographic containment map so delivery region checks understand
 * city -> state -> macro-region -> Pan-India hierarchy.
 */
const GEO_ALIASES: Record<string, string[]> = {
  'pan-india': ['pan-india', 'pan india', 'all india', 'all-india', 'india', 'national', 'nationwide'],
  'central india': ['central india', 'madhya pradesh', 'mp', 'chhattisgarh', 'bhopal', 'indore', 'jabalpur', 'gwalior', 'ujjain', 'raipur', 'nagpur'],
  'madhya pradesh': ['madhya pradesh', 'mp', 'bhopal', 'indore', 'jabalpur', 'gwalior', 'ujjain', 'satna', 'rewa', 'sagar'],
  'maharashtra': ['maharashtra', 'mumbai', 'pune', 'nagpur', 'nashik', 'aurangabad', 'thane'],
  'gujarat': ['gujarat', 'ahmedabad', 'surat', 'vadodara', 'rajkot', 'vapi'],
  'rajasthan': ['rajasthan', 'jaipur', 'jodhpur', 'udaipur', 'kota', 'bhiwadi'],
  'uttar pradesh': ['uttar pradesh', 'up', 'lucknow', 'kanpur', 'noida', 'agra', 'varanasi', 'ghaziabad'],
  'delhi ncr': ['delhi ncr', 'delhi', 'new delhi', 'gurugram', 'gurgaon', 'noida', 'faridabad'],
  'karnataka': ['karnataka', 'bengaluru', 'bangalore', 'mysuru', 'hubli'],
  'tamil nadu': ['tamil nadu', 'chennai', 'coimbatore', 'madurai', 'hosur'],
  'telangana': ['telangana', 'hyderabad', 'warangal'],
  'andhra pradesh': ['andhra pradesh', 'visakhapatnam', 'vijayawada', 'guntur'],
  'chhattisgarh': ['chhattisgarh', 'raipur', 'bhilai', 'bilaspur'],
  'north india': ['north india', 'delhi ncr', 'uttar pradesh', 'rajasthan', 'haryana', 'punjab'],
  'west india': ['west india', 'maharashtra', 'gujarat', 'goa'],
  'south india': ['south india', 'karnataka', 'tamil nadu', 'telangana', 'andhra pradesh', 'kerala'],
};

/**
 * Semantic B2B synonym/concept clusters so matching does NOT rely purely
 * on literal keyword equality.
 */
const SEMANTIC_CONCEPTS: Record<string, string[]> = {
  flexible_packaging: [
    'pouch', 'pouches', 'packaging', 'laminate', 'laminates', 'laminated',
    'printed', 'food-grade', 'food grade', 'barrier', 'zipper', 'stand-up',
    'rotogravure', 'flexo', 'rollstock', 'wrapper', 'sachet', 'flexible', 'nitrogen-flush',
  ],
  food_contract_mfg: [
    'food', 'contract manufacturing', 'private-label', 'private label',
    'spare production', 'production capacity', 'processing', 'spice', 'spices',
    'snack', 'snacks', 'namkeen', 'blending', 'roasting', 'co-manufacture', 'masala',
  ],
  logistics_freight: [
    'logistics', 'freight', 'cold-chain', 'coldchain', 'reefer', 'transport',
    'warehousing', 'ftl', 'ptl', 'fleet', 'pallet', 'shipping', 'distribution', 'delivery',
  ],
  agro_raw_food: [
    'agriculture', 'agro', 'wheat', 'grain', 'grains', 'pulses', 'spices',
    'oilseeds', 'edible oil', 'organic', 'farm', 'oleoresins', 'preservatives', 'extracts',
  ],
  polymer_raw_material: [
    'bopp', 'pet', 'ldpe', 'polymer', 'granules', 'film', 'films', 'resin',
    'substrate', 'kraft', 'raw material', 'masterbatch',
  ],
  enterprise_software: [
    'software', 'erp', 'traceability', 'inventory', 'cloud', 'crm',
    'analytics', 'dashboard', 'portal', 'automation', 'compliance', 'app', 'wms',
  ],
  b2b_marketing: [
    'marketing', 'brand', 'strategy', 'campaign', 'demand generation',
    'linkedin', 'artwork', 'design', 'lead', 'digital', 'trade', 'launch',
  ],
  textiles_fabrics: [
    'textile', 'textiles', 'cotton', 'fabric', 'fabrics', 'woven', 'loom',
    'yarn', 'sack', 'sacks', 'filtration', 'apparel',
  ],
  fmcg_distribution: [
    'distribution', 'distributor', 'wholesale', 'retail', 'kirana',
    'supermarket', 'fmcg', 'channel', 'shelf',
  ],
};

/**
 * Industry supply-chain compatibility matrix (0.0 to 1.0).
 */
const INDUSTRY_COMPATIBILITY: Record<string, Record<string, number>> = {
  'Food Manufacturing': {
    'Food Manufacturing': 0.95,
    'Packaging': 1.0,
    'Agriculture': 0.92,
    'Logistics': 0.88,
    'Distribution': 0.94,
    'Raw Material Suppliers': 0.85,
    'Software Development': 0.72,
    'Marketing Agencies': 0.78,
    'Textile Manufacturing': 0.45,
  },
  'Packaging': {
    'Packaging': 1.0,
    'Food Manufacturing': 0.96,
    'Raw Material Suppliers': 0.95,
    'Logistics': 0.85,
    'Agriculture': 0.82,
    'Marketing Agencies': 0.78,
    'Software Development': 0.70,
    'Distribution': 0.75,
    'Textile Manufacturing': 0.55,
  },
  'Logistics': {
    'Logistics': 1.0,
    'Food Manufacturing': 0.90,
    'Packaging': 0.88,
    'Distribution': 0.92,
    'Agriculture': 0.86,
    'Raw Material Suppliers': 0.88,
    'Software Development': 0.84,
    'Textile Manufacturing': 0.82,
    'Marketing Agencies': 0.50,
  },
  'Agriculture': {
    'Agriculture': 0.95,
    'Food Manufacturing': 0.96,
    'Packaging': 0.88,
    'Logistics': 0.88,
    'Distribution': 0.90,
    'Raw Material Suppliers': 0.80,
    'Textile Manufacturing': 0.65,
    'Software Development': 0.65,
    'Marketing Agencies': 0.68,
  },
  'Software Development': {
    'Software Development': 1.0,
    'Logistics': 0.88,
    'Food Manufacturing': 0.82,
    'Packaging': 0.80,
    'Distribution': 0.85,
    'Marketing Agencies': 0.86,
    'Raw Material Suppliers': 0.76,
    'Textile Manufacturing': 0.76,
    'Agriculture': 0.72,
  },
  'Textile Manufacturing': {
    'Textile Manufacturing': 1.0,
    'Raw Material Suppliers': 0.92,
    'Marketing Agencies': 0.84,
    'Logistics': 0.85,
    'Distribution': 0.86,
    'Packaging': 0.74,
    'Software Development': 0.74,
    'Agriculture': 0.70,
    'Food Manufacturing': 0.45,
  },
  'Raw Material Suppliers': {
    'Raw Material Suppliers': 1.0,
    'Packaging': 0.96,
    'Food Manufacturing': 0.92,
    'Textile Manufacturing': 0.92,
    'Logistics': 0.88,
    'Agriculture': 0.84,
    'Software Development': 0.70,
    'Distribution': 0.74,
    'Marketing Agencies': 0.55,
  },
  'Marketing Agencies': {
    'Marketing Agencies': 1.0,
    'Food Manufacturing': 0.86,
    'Packaging': 0.85,
    'Software Development': 0.88,
    'Textile Manufacturing': 0.84,
    'Distribution': 0.82,
    'Agriculture': 0.74,
    'Logistics': 0.68,
    'Raw Material Suppliers': 0.65,
  },
  'Distribution': {
    'Distribution': 1.0,
    'Food Manufacturing': 0.96,
    'Agriculture': 0.90,
    'Logistics': 0.94,
    'Packaging': 0.78,
    'Marketing Agencies': 0.80,
    'Software Development': 0.82,
    'Textile Manufacturing': 0.80,
    'Raw Material Suppliers': 0.65,
  },
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'are', 'our', 'your',
  'company', 'looking', 'need', 'needs', 'seeking', 'within', 'every', 'month',
  'units', 'based', 'want', 'into', 'across', 'partner', 'partners', 'business',
  'compliant', 'materials', 'related', 'solutions', 'services', 'systems', 'india',
]);

function normalizeText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholePhrase(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  if (haystack === needle) return true;
  const pattern = new RegExp(`(?:^|[\\s-])${escapeRegex(needle)}(?:$|[\\s-])`);
  return pattern.test(haystack);
}

function tokenize(value: unknown): string[] {
  const norm = normalizeText(value);
  if (!norm) return [];
  const raw = norm.split(/[\s-]+/).filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  // Light stemming for plurals & -ing
  return raw.map((token) => {
    if (token.endsWith('ies') && token.length > 4) return token.slice(0, -3) + 'y';
    if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
    if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) return token.slice(0, -1);
    return token;
  });
}

function extractConceptVector(text: unknown): Set<string> {
  const norm = normalizeText(text);
  const matched = new Set<string>();
  if (!norm) return matched;
  for (const [concept, terms] of Object.entries(SEMANTIC_CONCEPTS)) {
    let hits = 0;
    for (const term of terms) {
      if (containsWholePhrase(norm, term)) hits += 1;
    }
    if (hits > 0) matched.add(concept);
  }
  return matched;
}

function normalizeCertification(cert: unknown): string {
  if (typeof cert !== 'string') return '';
  const trimmed = cert.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower.includes('fssai')) return 'FSSAI';
  if (lower.includes('22000')) return 'ISO 22000';
  if (lower.includes('9001')) return 'ISO 9001';
  if (lower.includes('27001')) return 'ISO 27001';
  if (/\bgmp\b/.test(lower)) return 'GMP';
  if (/\bhaccp\b/.test(lower)) return 'HACCP';
  if (/\bbrc(gs)?\b/.test(lower)) return 'BRCGS';
  if (/\bfsc\b/.test(lower)) return 'FSC';
  if (/\bgots\b/.test(lower)) return 'GOTS';
  if (/\bbis\b/.test(lower)) return 'BIS';
  if (lower === 'ce' || /\bce[\s-]?(?:certified|mark|marking|compliant)\b/.test(lower)) return 'CE';
  if (lower.includes('organic india') || /\bnpop\b/.test(lower)) return 'Organic India';
  return trimmed.toUpperCase();
}

function splitRequiredRegions(rawRegion: string): string[] {
  const rawParts = rawRegion
    .split(/(?:\band\b|&|\/|\+|,)/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParts.length <= 1) return rawParts;

  // Handle "City, State" pairs like "Nagpur, Maharashtra" or "Bhopal, MP"
  if (rawParts.length === 2 && rawRegion.includes(',')) {
    const first = normalizeText(rawParts[0]);
    const second = normalizeText(rawParts[1]);
    for (const [macro, members] of Object.entries(GEO_ALIASES)) {
      const secondIsState = second === macro || members.includes(second);
      const firstInState = members.includes(first);
      if (secondIsState && firstInState && first !== second) {
        return [rawParts[0]];
      }
    }
  }

  return rawParts;
}

function resolveSingleRegion(
  reqRaw: string,
  servedNorms: string[],
  supplierRegions: string[],
  supplierCity: string,
  supplierState: string
): { covered: boolean; tier: 'city' | 'state' | 'corridor' | 'pan-india' | 'none'; note: string } {
  const reqNorm = normalizeText(reqRaw);
  if (!reqNorm) {
    return { covered: true, tier: 'pan-india', note: 'No regional restriction specified' };
  }

  const supCityNorm = normalizeText(supplierCity);
  const supStateNorm = normalizeText(supplierState);
  const supplierIsPanIndia = servedNorms.some((s) =>
    GEO_ALIASES['pan-india'].some((alias) => s === alias)
  );
  const reqIsPanIndia = GEO_ALIASES['pan-india'].some((alias) => containsWholePhrase(reqNorm, alias));

  if (reqIsPanIndia) {
    if (supplierIsPanIndia) {
      return { covered: true, tier: 'pan-india', note: `Serves ${reqRaw} via Pan-India delivery network` };
    }
    return {
      covered: false,
      tier: 'none',
      note: `Does not cover requested region "${reqRaw}" (serves: ${supplierRegions.join(', ') || supplierState || 'unspecified'})`,
    };
  }

  // Direct city match (whole-word/phrase only)
  if (supCityNorm && (containsWholePhrase(reqNorm, supCityNorm) || containsWholePhrase(supCityNorm, reqNorm))) {
    return { covered: true, tier: 'city', note: `Located directly in ${supplierCity}` };
  }

  // Exact state or region match (whole-word/phrase only)
  for (const served of servedNorms) {
    if (served === reqNorm || containsWholePhrase(served, reqNorm) || containsWholePhrase(reqNorm, served)) {
      if (GEO_ALIASES['pan-india'].includes(served)) {
        return { covered: true, tier: 'pan-india', note: `Serves ${reqRaw} via Pan-India delivery network` };
      }
      if (supStateNorm && (supStateNorm === reqNorm || supStateNorm === served)) {
        return { covered: true, tier: 'state', note: `Serves ${reqRaw} directly from ${supplierCity}, ${supplierState}` };
      }
      return { covered: true, tier: 'state', note: `Actively serves ${reqRaw}` };
    }
  }

  // Check geographic containment hierarchy using whole-phrase checks
  for (const served of servedNorms) {
    if (GEO_ALIASES['pan-india'].includes(served)) {
      return { covered: true, tier: 'pan-india', note: `Serves ${reqRaw} via Pan-India coverage` };
    }
    for (const [macro, members] of Object.entries(GEO_ALIASES)) {
      if (macro === 'pan-india') continue;
      // Supplier covers macro/state if served equals macro or is an explicit state alias (e.g. 'mp' -> 'madhya pradesh')
      const supplierCoversMacro =
        served === macro ||
        (macro === 'madhya pradesh' && served === 'mp') ||
        (macro === 'uttar pradesh' && served === 'up');

      if (supplierCoversMacro && members.some((m) => containsWholePhrase(reqNorm, m))) {
        return { covered: true, tier: 'corridor', note: `Covers ${reqRaw} through ${macro} corridor` };
      }
      // Buyer asks for a macro region (e.g. Central India) and supplier serves a member state
      if (reqNorm === macro && members.some((m) => served === m)) {
        return { covered: true, tier: 'corridor', note: `Operates within ${reqRaw} (${supplierState})` };
      }
    }
  }

  return {
    covered: false,
    tier: 'none',
    note: `Does not cover requested region "${reqRaw}" (serves: ${supplierRegions.join(', ') || supplierState || 'unspecified'})`,
  };
}

function resolveRegionCoverage(
  requiredRegion: unknown,
  supplierRegions: unknown,
  supplierCity: unknown,
  supplierState: unknown
): { covered: boolean; tier: 'city' | 'state' | 'corridor' | 'pan-india' | 'none'; note: string } {
  const reqStr = typeof requiredRegion === 'string' ? requiredRegion.trim() : '';
  if (!reqStr) {
    return { covered: true, tier: 'pan-india', note: 'No regional restriction specified' };
  }

  const safeRegions = Array.isArray(supplierRegions)
    ? supplierRegions.map((r) => (typeof r === 'string' ? r.trim() : '')).filter(Boolean)
    : [];
  const safeCity = typeof supplierCity === 'string' ? supplierCity.trim() : '';
  const safeState = typeof supplierState === 'string' ? supplierState.trim() : '';

  const servedNorms = [
    ...safeRegions.map(normalizeText),
    normalizeText(safeCity),
    normalizeText(safeState),
  ].filter(Boolean);

  const requestedParts = splitRequiredRegions(reqStr);
  if (requestedParts.length <= 1) {
    return resolveSingleRegion(reqStr, servedNorms, safeRegions, safeCity, safeState);
  }

  const evaluations = requestedParts.map((part) => ({
    part,
    evalResult: resolveSingleRegion(part, servedNorms, safeRegions, safeCity, safeState),
  }));

  const uncovered = evaluations.filter((e) => !e.evalResult.covered);
  if (uncovered.length > 0) {
    return {
      covered: false,
      tier: 'none',
      note: `Does not cover requested region${uncovered.length > 1 ? 's' : ''} "${uncovered.map((u) => u.part).join(', ')}" (serves: ${safeRegions.join(', ') || safeState || 'unspecified'})`,
    };
  }

  const tierRank: Record<'city' | 'state' | 'corridor' | 'pan-india' | 'none', number> = {
    city: 4,
    state: 3,
    corridor: 2,
    'pan-india': 1,
    none: 0,
  };
  let bestTier: 'city' | 'state' | 'corridor' | 'pan-india' | 'none' = 'city';
  for (const e of evaluations) {
    if (tierRank[e.evalResult.tier] < tierRank[bestTier]) {
      bestTier = e.evalResult.tier;
    }
  }
  return {
    covered: true,
    tier: bestTier,
    note: `Covers all requested regions (${requestedParts.join(', ')})`,
  };
}

function isCountUnit(unitNorm: string): boolean {
  if (!unitNorm) return true;
  return /\b(unit|units|pouch|pouches|piece|pieces|pcs|carton|cartons|box|boxes|pack|packs|bottle|bottles|bag|bags|sachet|sachets|jar|jars|can|cans)\b/.test(
    unitNorm
  );
}

function isWeightUnit(unitNorm: string): boolean {
  return /\b(kg|kgs|kilogram|kilograms|ton|tons|tonne|tonnes|mt|metric ton|metric tons)\b/.test(
    unitNorm
  );
}

function isTonUnit(unitNorm: string): boolean {
  return /\b(ton|tons|tonne|tonnes|mt|metric ton|metric tons)\b/.test(unitNorm);
}

function checkMoqCompatibility(
  requiredQty: number,
  requiredUnit: unknown,
  supplierMoq: number,
  supplierMoqUnit: unknown
): { passed: boolean; scoreRatio: number; note: string } {
  if (!requiredQty || requiredQty <= 0 || !supplierMoq || supplierMoq <= 0) {
    return { passed: true, scoreRatio: 0.7, note: 'Flexible order volume terms' };
  }

  const reqUnitStr = typeof requiredUnit === 'string' ? requiredUnit : '';
  const supUnitStr = typeof supplierMoqUnit === 'string' ? supplierMoqUnit : '';
  const reqUnitNorm = normalizeText(reqUnitStr);
  const supUnitNorm = normalizeText(supUnitStr);

  const bothCount = isCountUnit(reqUnitNorm) && isCountUnit(supUnitNorm);
  const bothWeight = isWeightUnit(reqUnitNorm) && isWeightUnit(supUnitNorm);
  const reqBase = reqUnitNorm.split('/')[0]?.trim() || '';
  const supBase = supUnitNorm.split('/')[0]?.trim() || '';
  const bothSameUnit = bothCount || bothWeight || Boolean(reqBase && supBase && reqBase === supBase);

  if (!bothSameUnit) {
    return {
      passed: true,
      scoreRatio: 0.65,
      note: `Commercial terms negotiable (supplier MOQ: ${supplierMoq.toLocaleString('en-IN')} ${supUnitStr})`,
    };
  }

  // Normalize tons/MT -> kg when comparing weight
  let normReq = requiredQty;
  let normMoq = supplierMoq;
  if (bothWeight) {
    if (isTonUnit(reqUnitNorm)) normReq = requiredQty * 1000;
    if (isTonUnit(supUnitNorm)) normMoq = supplierMoq * 1000;
  }

  if (normReq < normMoq) {
    return {
      passed: false,
      scoreRatio: 0,
      note: `Requested volume (${requiredQty.toLocaleString('en-IN')} ${reqUnitStr}) is below supplier MOQ (${supplierMoq.toLocaleString('en-IN')} ${supUnitStr})`,
    };
  }

  const ratio = normReq / normMoq;
  const scoreRatio = ratio >= 1 && ratio <= 4 ? 1.0 : ratio > 4 ? 0.9 : 0.75;
  return {
    passed: true,
    scoreRatio,
    note: `Meets requested volume (${requiredQty.toLocaleString('en-IN')} ${reqUnitStr} fits supplier MOQ of ${supplierMoq.toLocaleString('en-IN')} ${supUnitStr})`,
  };
}

function evaluateOneWayFit(
  buyer: CompanyProfile,
  supplier: CompanyProfile
): {
  qualified: boolean;
  productScore: number;
  industryScore: number;
  regionScore: number;
  commercialScore: number;
  certificationScore: number;
  rawTotal: number;
  matchedCapabilities: string[];
  fulfilledRequirements: string[];
  failedConstraints: string[];
  missingOrPartial: string[];
  reasons: string[];
} {
  const failedConstraints: string[] = [];
  const missingOrPartial: string[] = [];
  const fulfilledRequirements: string[] = [];
  const reasons: string[] = [];

  // 1. HARD CONSTRAINT: Mandatory Certifications
  const requiredCerts = (buyer.requiredCertifications || [])
    .map(normalizeCertification)
    .filter(Boolean);
  const supplierCerts = (supplier.certifications || []).map(normalizeCertification);
  const supplierCertSet = new Set(supplierCerts);

  const missingCerts = requiredCerts.filter((c) => !supplierCertSet.has(c));
  if (missingCerts.length > 0) {
    failedConstraints.push(`Missing mandatory certification: ${missingCerts.join(', ')}`);
  } else if (requiredCerts.length > 0) {
    fulfilledRequirements.push(`Verified compliance: ${requiredCerts.join(', ')}`);
    reasons.push(`Holds required ${requiredCerts.join(', ')} certification${requiredCerts.length > 1 ? 's' : ''}`);
  }

  // 2. HARD CONSTRAINT: Delivery Region
  const regionEval = resolveRegionCoverage(
    buyer.requiredDeliveryRegion,
    supplier.regionsServed,
    supplier.city,
    supplier.state
  );
  if (!regionEval.covered) {
    failedConstraints.push(regionEval.note);
  } else if (buyer.requiredDeliveryRegion) {
    fulfilledRequirements.push(`Region covered: ${buyer.requiredDeliveryRegion}`);
    reasons.push(regionEval.note);
  }

  // 3. HARD CONSTRAINT: MOQ Check
  const moqEval = checkMoqCompatibility(
    buyer.requiredQuantity,
    buyer.requiredQuantityUnit,
    supplier.moq,
    supplier.moqUnit
  );
  if (!moqEval.passed) {
    failedConstraints.push(moqEval.note);
  } else if (buyer.requiredQuantity > 0) {
    fulfilledRequirements.push(`Volume fit: ${buyer.requiredQuantity.toLocaleString('en-IN')} ${buyer.requiredQuantityUnit}`);
    reasons.push(moqEval.note);
  }

  // 4. Semantic + Structured Product / Capability Alignment (0-40 pts)
  // Anchor on structured requiredProduct when present so buyer self-description
  // in requirementSummary (e.g. "We are a food manufacturing company...") does not
  // pollute supplier product matching with false positives.
  const primaryReqText = (buyer.requiredProduct || '').trim();
  const reqText = primaryReqText || (buyer.requirementSummary || '').trim();
  const reqTokens = new Set(tokenize(reqText));
  const reqConcepts = extractConceptVector(reqText);

  const safeOfferings = Array.isArray(supplier.offerings) ? supplier.offerings : [];
  const safeCapabilities = Array.isArray(supplier.capabilities) ? supplier.capabilities : [];

  const supplierCorpus = [
    ...safeOfferings,
    ...safeCapabilities,
    supplier.description || '',
    supplier.industry || '',
  ].join(' ');
  const supTokens = new Set(tokenize(supplierCorpus));
  const supConcepts = extractConceptVector(supplierCorpus);

  // Token overlap (recall against buyer requirement tokens)
  let tokenMatches = 0;
  for (const t of reqTokens) {
    if (supTokens.has(t)) tokenMatches += 1;
  }
  const tokenRecall = reqTokens.size > 0 ? tokenMatches / reqTokens.size : 0;

  // Concept overlap (semantic domain alignment)
  let conceptMatches = 0;
  for (const c of reqConcepts) {
    if (supConcepts.has(c)) conceptMatches += 1;
  }
  const conceptRecall = reqConcepts.size > 0 ? conceptMatches / reqConcepts.size : 0;

  // Identify specific matched offerings/capabilities for transparent display
  const matchedCapabilities: string[] = [];
  for (const item of [...safeOfferings, ...safeCapabilities]) {
    if (typeof item !== 'string') continue;
    const itemTokens = tokenize(item);
    const itemConcepts = extractConceptVector(item);
    const hasTokenOverlap = itemTokens.some((t) => reqTokens.has(t));
    const hasConceptOverlap = [...itemConcepts].some((c) => reqConcepts.has(c));
    if (hasTokenOverlap || hasConceptOverlap) {
      matchedCapabilities.push(item);
    }
  }

  // Combined semantic + token score (0-40)
  const blendedProductRatio = Math.min(1, tokenRecall * 0.62 + conceptRecall * 0.48);
  const productScore = Math.round(blendedProductRatio * 40);

  if (matchedCapabilities.length > 0 && productScore >= 16) {
    fulfilledRequirements.unshift(`Capability match: ${matchedCapabilities[0]}`);
    reasons.unshift(`Offers ${matchedCapabilities.slice(0, 2).join(' and ')}`);
  } else if (reqText.trim()) {
    missingOrPartial.push(`Limited overlap with requested product: "${buyer.requiredProduct || 'specified requirement'}"`);
  }

  // 5. Industry Compatibility (0-15 pts)
  const targetInd = buyer.requiredIndustry || '';
  const exactTargetIndustry = Boolean(targetInd && normalizeText(supplier.industry) === normalizeText(targetInd));
  let industryRatio = 0.5;
  if (exactTargetIndustry) {
    industryRatio = 1.0;
  } else {
    const matrixVal =
      INDUSTRY_COMPATIBILITY[buyer.industry]?.[supplier.industry] ??
      INDUSTRY_COMPATIBILITY[targetInd]?.[supplier.industry] ??
      0.45;
    industryRatio = matrixVal;
  }
  const industryScore = Math.round(industryRatio * 15);

  // 6. Region Proximity Score (0-15 pts)
  let regionScore = 0;
  if (regionEval.tier === 'city') regionScore = 15;
  else if (regionEval.tier === 'state') regionScore = 14;
  else if (regionEval.tier === 'corridor') regionScore = 12;
  else if (regionEval.tier === 'pan-india') regionScore = 10;

  // 7. Commercial, MOQ & Budget Compatibility (0-15 pts)
  let budgetRatio = 0.7;
  if (buyer.budgetMaxInr > 0 && supplier.budgetMaxInr > 0) {
    const overlapMin = Math.max(buyer.budgetMinInr || 0, supplier.budgetMinInr || 0);
    const overlapMax = Math.min(buyer.budgetMaxInr, supplier.budgetMaxInr);
    if (overlapMax >= overlapMin) {
      budgetRatio = 1.0;
      fulfilledRequirements.push('Commercial budget range aligned');
    } else {
      const gap = overlapMin - overlapMax;
      const scale = Math.max(buyer.budgetMaxInr, supplier.budgetMaxInr);
      budgetRatio = Math.max(0.25, 1 - gap / scale);
      missingOrPartial.push('Budget bands partially misaligned — commercial terms may need negotiation');
    }
  }
  const commercialScore = Math.round((moqEval.scoreRatio * 0.55 + budgetRatio * 0.45) * 15);

  // 8. Certification Depth Score (0-10 pts)
  let certificationScore = 0;
  if (missingCerts.length === 0) {
    const baseCert = requiredCerts.length > 0 ? 8 : 5;
    const extraBonus = Math.min(2, Math.max(0, supplierCerts.length - requiredCerts.length));
    certificationScore = Math.min(10, baseCert + extraBonus);
  }

  // Must have genuine product/capability relevance; require stronger overlap when outside explicit target industry
  const isRelevantProduct = targetInd
    ? (exactTargetIndustry && productScore >= 14) || (productScore >= 28 && tokenRecall >= 0.35)
    : productScore >= 16;
  const qualified = failedConstraints.length === 0 && Boolean(isRelevantProduct);
  if (failedConstraints.length === 0 && !isRelevantProduct) {
    missingOrPartial.push('Core offerings do not match the stated product requirement');
  }

  const rawTotal = productScore + industryScore + regionScore + commercialScore + certificationScore;

  return {
    qualified,
    productScore,
    industryScore,
    regionScore,
    commercialScore,
    certificationScore,
    rawTotal,
    matchedCapabilities: matchedCapabilities.slice(0, 5),
    fulfilledRequirements: fulfilledRequirements.slice(0, 5),
    failedConstraints,
    missingOrPartial,
    reasons: reasons.slice(0, 5),
  };
}

/**
 * Evaluate supplier/partner matches FOR `myCompany` based on `myCompany`'s requirements,
 * with automatic Two-Way Mutual Synergy detection and ranking boost.
 */
export function computeSupplierMatches(
  myCompany: CompanyProfile,
  allCompanies: CompanyProfile[]
): MatchResult[] {
  const candidates = allCompanies.filter((c) => c.id !== myCompany.id);

  const results: MatchResult[] = candidates.map((candidate) => {
    const forward = evaluateOneWayFit(myCompany, candidate);

    // Evaluate reverse direction: Does candidate need what myCompany offers?
    const hasCandidateRequirement = Boolean(
      (candidate.requiredProduct && candidate.requiredProduct.trim()) ||
      (candidate.requirementSummary && candidate.requirementSummary.trim())
    );
    const reverse = hasCandidateRequirement
      ? evaluateOneWayFit(candidate, myCompany)
      : null;

    const isTwoWayMatch = Boolean(
      forward.qualified && reverse && reverse.qualified && reverse.rawTotal >= 55 && reverse.productScore >= 16
    );
    const twoWayBonus = isTwoWayMatch
      ? Math.min(10, Math.round((reverse!.rawTotal - 45) / 5))
      : 0;

    const breakdown: MatchScoreBreakdown = {
      productScore: forward.productScore,
      industryScore: forward.industryScore,
      regionScore: forward.regionScore,
      commercialScore: forward.commercialScore,
      certificationScore: forward.certificationScore,
      twoWayBonus,
    };

    const score = Math.min(
      99,
      Math.max(
        12,
        forward.rawTotal + twoWayBonus
      )
    );

    const reasons = [...forward.reasons];
    if (isTwoWayMatch && reverse) {
      reasons.push(
        `Two-way synergy: ${candidate.name} is also seeking ${candidate.requiredProduct || 'your offerings'}`
      );
    }

    return {
      company: candidate,
      direction: 'supplier',
      qualified: forward.qualified,
      score,
      breakdown,
      matchedCapabilities: forward.matchedCapabilities,
      fulfilledRequirements: forward.fulfilledRequirements,
      failedConstraints: forward.failedConstraints,
      missingOrPartial: forward.missingOrPartial,
      reasons: reasons.slice(0, 5),
      isTwoWayMatch,
      reverseScore: reverse ? Math.min(99, reverse.rawTotal) : 0,
      reverseReasons: reverse ? reverse.reasons.slice(0, 3) : [],
    };
  });

  // Sort qualified first, then by score descending (with two-way boost naturally lifting mutual matches)
  return results.sort((a, b) => {
    if (a.qualified !== b.qualified) return a.qualified ? -1 : 1;
    return b.score - a.score;
  });
}

/**
 * Evaluate "Opportunities for You": companies whose stated requirements
 * can be fulfilled by `myCompany`'s offerings, capabilities, regions, and certifications.
 */
export function computeOpportunitiesForCompany(
  myCompany: CompanyProfile,
  allCompanies: CompanyProfile[]
): MatchResult[] {
  const candidates = allCompanies.filter((c) => c.id !== myCompany.id);

  const results: MatchResult[] = [];
  for (const prospect of candidates) {
    if (!prospect.requiredProduct && !prospect.requirementSummary) continue;

    // Prospect acts as buyer, myCompany acts as supplier
    const opportunityFit = evaluateOneWayFit(prospect, myCompany);
    // Check if prospect also supplies what myCompany needs (Two-way!)
    const reciprocalFit = evaluateOneWayFit(myCompany, prospect);
    const isTwoWayMatch = Boolean(
      opportunityFit.qualified && reciprocalFit.qualified && reciprocalFit.rawTotal >= 55 && reciprocalFit.productScore >= 16
    );
    const twoWayBonus = isTwoWayMatch
      ? Math.min(10, Math.round((reciprocalFit.rawTotal - 45) / 5))
      : 0;

    const score = Math.min(99, Math.max(15, opportunityFit.rawTotal + twoWayBonus));

    const reasons: string[] = [];
    if (opportunityFit.matchedCapabilities.length > 0) {
      reasons.push(
        `Needs "${prospect.requiredProduct}" — matches your ${opportunityFit.matchedCapabilities[0]}`
      );
    }
    if (opportunityFit.failedConstraints.length === 0) {
      if (prospect.requiredDeliveryRegion) {
        reasons.push(`Delivery region (${prospect.requiredDeliveryRegion}) is inside your service area`);
      }
      if (prospect.requiredCertifications.length > 0) {
        reasons.push(`Your certifications satisfy their ${prospect.requiredCertifications.join(', ')} requirement`);
      }
    }
    if (isTwoWayMatch) {
      reasons.push(`Mutual partner: Can also supply ${myCompany.requiredProduct || 'your business needs'}`);
    }

    results.push({
      company: prospect,
      direction: 'opportunity',
      qualified: opportunityFit.qualified,
      score,
      breakdown: {
        productScore: opportunityFit.productScore,
        industryScore: opportunityFit.industryScore,
        regionScore: opportunityFit.regionScore,
        commercialScore: opportunityFit.commercialScore,
        certificationScore: opportunityFit.certificationScore,
        twoWayBonus,
      },
      matchedCapabilities: opportunityFit.matchedCapabilities,
      fulfilledRequirements: opportunityFit.fulfilledRequirements,
      failedConstraints: opportunityFit.failedConstraints,
      missingOrPartial: opportunityFit.missingOrPartial,
      reasons: reasons.length > 0 ? reasons : opportunityFit.reasons,
      isTwoWayMatch,
      reverseScore: Math.min(99, reciprocalFit.rawTotal),
      reverseReasons: reciprocalFit.reasons.slice(0, 3),
    });
  }

  return results
    .filter((r) => r.qualified || r.breakdown.productScore >= 16)
    .sort((a, b) => {
      if (a.qualified !== b.qualified) return a.qualified ? -1 : 1;
      return b.score - a.score;
    });
}
