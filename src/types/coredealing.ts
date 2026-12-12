export type BusinessRole = 'Buyer' | 'Seller' | 'Collaborator';

export type CompanySize = '1-10' | '11-50' | '51-200' | '201-500' | '500+';

export type IndustryCategory =
  | 'Food Manufacturing'
  | 'Packaging'
  | 'Logistics'
  | 'Agriculture'
  | 'Software Development'
  | 'Textile Manufacturing'
  | 'Raw Material Suppliers'
  | 'Marketing Agencies'
  | 'Distribution';

export interface StructuredRequirement {
  requirementSummary: string;
  requiredProduct: string;
  requiredIndustry: string;
  requiredQuantity: number;
  requiredQuantityUnit: string;
  requiredDeliveryRegion: string;
  requiredCertifications: string[];
  requiredBudgetLabel: string;
}

export interface CompanyProfile extends StructuredRequirement {
  id: string;
  ownerId: string;
  name: string;
  representativeName: string;
  description: string;
  industry: IndustryCategory | string;
  city: string;
  state: string;
  companySize: CompanySize;
  businessRoles: BusinessRole[];
  offerings: string[];
  capabilities: string[];
  moq: number;
  moqUnit: string;
  budgetMinInr: number;
  budgetMaxInr: number;
  regionsServed: string[];
  certifications: string[];
  isPublicDirectory: boolean;
  isDemo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MatchScoreBreakdown {
  productScore: number;       // 0-40
  industryScore: number;      // 0-15
  regionScore: number;        // 0-15
  commercialScore: number;    // 0-15
  certificationScore: number; // 0-10
  twoWayBonus: number;        // 0-12
}

export interface MatchResult {
  company: CompanyProfile;
  direction: 'supplier' | 'opportunity';
  qualified: boolean;
  score: number;
  breakdown: MatchScoreBreakdown;
  matchedCapabilities: string[];
  fulfilledRequirements: string[];
  failedConstraints: string[];
  missingOrPartial: string[];
  reasons: string[];
  isTwoWayMatch: boolean;
  reverseScore: number;
  reverseReasons: string[];
}

export type ConnectionStatus = 'pending' | 'accepted' | 'rejected';

export interface ConnectionRequest {
  id: string;
  senderUserId: string;
  senderCompanyId: string;
  senderCompanyName: string;
  targetUserId: string;
  targetCompanyId: string;
  targetCompanyName: string;
  targetIsDemo: boolean;
  direction: 'supplier' | 'opportunity';
  matchScore: number;
  matchReasons: string[];
  message: string;
  status: ConnectionStatus;
  createdAt: string;
  updatedAt: string;
}

export type ActivityType =
  | 'requirement_extracted'
  | 'profile_updated'
  | 'connection_sent'
  | 'connection_accepted'
  | 'connection_rejected';

export interface ActivityLog {
  id: string;
  ownerId: string;
  type: ActivityType;
  title: string;
  detail: string;
  createdAt: string;
}

export interface ExtractionResponse {
  engine: 'gemini' | 'rule-based-fallback';
  model?: string;
  notice?: string;
  extracted: StructuredRequirement;
}

export interface IntroGenerationResponse {
  engine: 'gemini' | 'rule-based-fallback';
  model?: string;
  message: string;
}

export const INDUSTRIES: IndustryCategory[] = [
  'Food Manufacturing',
  'Packaging',
  'Logistics',
  'Agriculture',
  'Software Development',
  'Textile Manufacturing',
  'Raw Material Suppliers',
  'Marketing Agencies',
  'Distribution',
];

export const COMPANY_SIZES: CompanySize[] = [
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '500+',
];

export const COMMON_CERTIFICATIONS = [
  'FSSAI',
  'ISO 9001',
  'ISO 22000',
  'GMP',
  'HACCP',
  'BRCGS',
  'FSC',
  'GOTS',
  'BIS',
  'ISO 27001',
  'CE',
];
