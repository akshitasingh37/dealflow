import { StructuredRequirement } from '../types/coredealing';

const REGION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'Pan-India', regex: /\b(pan[\s-]?india|all[\s-]?india|nationwide|across india)\b/i },
  { label: 'Madhya Pradesh', regex: /\b(madhya pradesh|bhopal|indore|jabalpur|gwalior|ujjain|\bmp\b)\b/i },
  { label: 'Central India', regex: /\b(central india)\b/i },
  { label: 'Maharashtra', regex: /\b(maharashtra|mumbai|pune|nagpur|nashik|thane)\b/i },
  { label: 'Gujarat', regex: /\b(gujarat|ahmedabad|surat|vadodara|rajkot)\b/i },
  { label: 'Rajasthan', regex: /\b(rajasthan|jaipur|jodhpur|udaipur|kota)\b/i },
  { label: 'Delhi NCR', regex: /\b(delhi ncr|new delhi|delhi|gurugram|gurgaon|noida|faridabad)\b/i },
  { label: 'Karnataka', regex: /\b(karnataka|bengaluru|bangalore|mysuru)\b/i },
  { label: 'Tamil Nadu', regex: /\b(tamil nadu|chennai|coimbatore|madurai)\b/i },
  { label: 'Telangana', regex: /\b(telangana|hyderabad)\b/i },
  { label: 'Andhra Pradesh', regex: /\b(andhra pradesh|visakhapatnam|vijayawada|guntur|tirupati)\b/i },
  { label: 'Uttar Pradesh', regex: /\b(uttar pradesh|lucknow|kanpur|agra|varanasi)\b/i },
  { label: 'Chhattisgarh', regex: /\b(chhattisgarh|raipur|bhilai)\b/i },
];

const CERT_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'FSSAI', regex: /\bfssai\b/i },
  { label: 'ISO 22000', regex: /\biso[\s-]?22000\b/i },
  { label: 'ISO 9001', regex: /\biso[\s-]?9001\b/i },
  { label: 'ISO 27001', regex: /\biso[\s-]?27001\b/i },
  { label: 'GMP', regex: /\bgmp\b/i },
  { label: 'HACCP', regex: /\bhaccp\b/i },
  { label: 'BRCGS', regex: /\bbrc(gs)?\b/i },
  { label: 'FSC', regex: /\bfsc\b/i },
  { label: 'GOTS', regex: /\bgots\b/i },
  { label: 'BIS', regex: /\bbis\b/i },
  { label: 'CE', regex: /\bce[\s-]?(?:certified|mark|marking|compliant)\b/i },
  { label: 'Organic India', regex: /\b(organic india|npop|usda organic)\b/i },
];

const INDUSTRY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'Packaging', regex: /\b(pouch|pouches|packaging|laminate|laminated|carton|cartons|corrugated|box|boxes|bottle|label|wrapper|flexo|gravure)\b/i },
  { label: 'Food Manufacturing', regex: /\b(food manufacturing|contract manufacturing|spice|spices|snack|snacks|namkeen|bakery|dairy|beverage|food processing|stone[\s-]?ground|flour)\b/i },
  { label: 'Logistics', regex: /\b(logistics|freight|cold[\s-]?chain|reefer|refrigerated|transport|warehouse|warehousing|trucking|ftl|ptl|dispatches)\b/i },
  { label: 'Software Development', regex: /\b(software|erp|crm|saas|traceability|portal|dashboard|mobile app|automation)\b/i },
  { label: 'Raw Material Suppliers', regex: /\b(bopp|pet film|ldpe|hdpe|polymer|granules|oleoresin|preservative|raw material|resin|kraft paper)\b/i },
  { label: 'Agriculture', regex: /\b(organic wheat|grains|pulses|oilseed|agri|farm|whole spices|cold[\s-]?pressed)\b/i },
  { label: 'Textile Manufacturing', regex: /\b(textile|fabric|cotton|yarn|loom|apparel|woven sack|garment)\b/i },
  { label: 'Marketing Agencies', regex: /\b(marketing|brand strategy|digital campaign|linkedin|demand generation|packaging design|agency|seo|marketplace ads)\b/i },
  { label: 'Distribution', regex: /\b(distributor|distribution|wholesale|retail network|kirana|supermarket)\b/i },
];

/**
 * Deterministic rule-based requirement extractor used strictly as an honest fallback
 * when GEMINI_API_KEY is not configured. Never invents certifications or budgets.
 */
export function ruleBasedExtractRequirements(rawText: string): StructuredRequirement {
  const text = rawText.trim();

  // Extract quantity + optional multiplier (lakh/k) + unit + frequency
  let requiredQuantity = 0;
  let requiredQuantityUnit = '';
  const qtyMatch = text.match(
    /(\d[\d,]*(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|k)?\s*(?:[\w-]+\s+){0,2}?(units?|pouches?|pcs|pieces|cartons?|boxes?|bags?|rolls?|packs?|kg|kilograms?|tons?|tonnes?|mt|metric\s+tons?|liters?|litres?|meters?|cases?|shipments?)\b(?:\s*(?:(?:every|per|\/)\s*(month|week|quarter|year|batch|order)|(monthly|weekly|quarterly|yearly|annually)))?/i
  );
  if (qtyMatch) {
    const baseNum = Number(qtyMatch[1].replace(/,/g, '')) || 0;
    const multToken = (qtyMatch[2] || '').toLowerCase();
    const multiplier =
      multToken.startsWith('la') ? 100000 : multToken === 'k' ? 1000 : 1;
    requiredQuantity = Math.round(baseNum * multiplier);

    const rawUnit = qtyMatch[3].toLowerCase().replace(/\s+/g, ' ');
    let freq = '';
    if (qtyMatch[4]) {
      freq = `/${qtyMatch[4].toLowerCase()}`;
    } else if (qtyMatch[5]) {
      const adv = qtyMatch[5].toLowerCase();
      freq =
        adv === 'monthly'
          ? '/month'
          : adv === 'weekly'
          ? '/week'
          : adv === 'quarterly'
          ? '/quarter'
          : '/year';
    }
    const unitNorm = rawUnit.startsWith('pouch')
      ? 'units'
      : rawUnit === 'mt' || rawUnit.startsWith('metric ton')
      ? 'tons'
      : rawUnit;
    requiredQuantityUnit = `${unitNorm}${freq}`;
  }

  // Extract required product phrase after common intent verbs (preserving commas & decimal quantities like 1.5 lakh)
  let requiredProduct = '';
  const productMatch = text.match(
    /(?:looking for|looking to buy|needing|need|needs|seeking|require|requiring|sourcing|procure|want to buy)\s+((?:\d+\.\d+|[^.;\n]){4,140})/i
  );
  if (productMatch?.[1]) {
    requiredProduct = productMatch[1]
      .replace(
        /^\d[\d,]*(?:\.\d+)?\s*(?:lakh|lakhs|lac|lacs|k)?\s*(?:units?|pouches?|pcs|pieces|cartons?|boxes?|meters?|kg|tons?|tonnes?|mt|liters?|litres?)?(?:\s*(?:\/|per|every)\s*(?:month|week|quarter|year|batch|order))?\s*(?:of\s+)?/i,
        ''
      )
      .replace(/\b(?:delivered|delivery|in|within|across|with|for delivery|budget)\b.*$/i, '')
      .replace(/\b(?:every|per)\s+(?:month|week|quarter|year)\b.*$/i, '')
      .replace(/\b(?:monthly|weekly|quarterly|yearly)\b.*$/i, '')
      .replace(/^(?:a|an|some)\s+/i, '')
      .replace(/[,\s]+$/g, '')
      .trim();
  }
  if (!requiredProduct) {
    requiredProduct = text.slice(0, 90);
  }
  if (requiredProduct) {
    requiredProduct = requiredProduct.charAt(0).toUpperCase() + requiredProduct.slice(1);
  }

  // Extract delivery region(s) (prefer explicit delivery phrase if present)
  const extractRegionsFrom = (source: string): string[] => {
    const found: string[] = [];
    for (const rp of REGION_PATTERNS) {
      if (rp.regex.test(source) && !found.includes(rp.label)) {
        found.push(rp.label);
      }
    }
    if (found.includes('Pan-India')) return ['Pan-India'];
    return found;
  };

  const deliveryClause = text.match(
    /(?:deliver(?:y|ed)?|ship(?:ping|ped)?|supply)\s+(?:within|to|in|across)\s+([^.;\n]{2,60})/i
  );
  let regions = deliveryClause ? extractRegionsFrom(deliveryClause[1]) : [];
  if (regions.length === 0) {
    const acrossMatches = Array.from(text.matchAll(/\b(?:across|within|in)\s+([^.;\n]{2,60})/gi));
    for (let i = acrossMatches.length - 1; i >= 0; i -= 1) {
      const candidateRegions = extractRegionsFrom(acrossMatches[i][1]);
      if (candidateRegions.length > 0) {
        regions = candidateRegions;
        break;
      }
    }
  }
  if (regions.length === 0) {
    regions = extractRegionsFrom(text);
  }
  const requiredDeliveryRegion = regions.slice(0, 3).join(', ');

  // Extract certifications strictly when mentioned
  const requiredCertifications: string[] = [];
  for (const cp of CERT_PATTERNS) {
    if (cp.regex.test(text)) {
      requiredCertifications.push(cp.label);
    }
  }

  // Extract budget strictly when explicitly mentioned (supports ₹8L, ₹2.5L, Rs 6 lakh to 10 lakh, etc.)
  let requiredBudgetLabel = '';
  const budgetMatch = text.match(
    /(?:budget(?:\s*(?:is|of|around|range))?[:\s]*)?((?:₹|rs\.?|inr)\s*[\d,.]+(?:\s*(?:k|l\b|lac|lacs|lakh|lakhs|cr|crore))?(?:\s*(?:-|to|–)\s*(?:₹|rs\.?|inr)?\s*[\d,.]+(?:\s*(?:k|l\b|lac|lacs|lakh|lakhs|cr|crore))?)?(?:\s*(?:\/|per)\s*(?:month|order|year|unit))?)/i
  );
  if (budgetMatch?.[1]) {
    requiredBudgetLabel = budgetMatch[1].trim();
  }

  // Determine target industry (check product phrase first, then full text)
  let requiredIndustry = '';
  for (const ip of INDUSTRY_PATTERNS) {
    if (ip.regex.test(requiredProduct)) {
      requiredIndustry = ip.label;
      break;
    }
  }
  if (!requiredIndustry) {
    for (const ip of INDUSTRY_PATTERNS) {
      if (ip.regex.test(text)) {
        requiredIndustry = ip.label;
        break;
      }
    }
  }

  return {
    requirementSummary: text.slice(0, 1000),
    requiredProduct: requiredProduct.slice(0, 200),
    requiredIndustry,
    requiredQuantity,
    requiredQuantityUnit: requiredQuantityUnit.slice(0, 60),
    requiredDeliveryRegion: requiredDeliveryRegion.slice(0, 120),
    requiredCertifications,
    requiredBudgetLabel: requiredBudgetLabel.slice(0, 100),
  };
}
