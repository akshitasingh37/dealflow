import React, { useEffect, useRef, useState } from 'react';
import { Check, Save } from 'lucide-react';
import {
  BusinessRole,
  COMMON_CERTIFICATIONS,
  COMPANY_SIZES,
  CompanyProfile,
  CompanySize,
  INDUSTRIES,
} from '../types/coredealing';

interface CompanyProfileViewProps {
  company: CompanyProfile;
  isOnboarding?: boolean;
  saving?: boolean;
  onSave: (updated: CompanyProfile) => Promise<void>;
  onOpenExtractor: () => void;
}

const ALL_ROLES: BusinessRole[] = ['Buyer', 'Seller', 'Collaborator'];

export const CompanyProfileView: React.FC<CompanyProfileViewProps> = ({
  company,
  isOnboarding = false,
  saving = false,
  onSave,
  onOpenExtractor,
}) => {
  const [form, setForm] = useState<CompanyProfile>(company);
  const [offeringsText, setOfferingsText] = useState(company.offerings.join(', '));
  const [capabilitiesText, setCapabilitiesText] = useState(company.capabilities.join(', '));
  const [regionsText, setRegionsText] = useState(company.regionsServed.join(', '));
  const [savedNotice, setSavedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setForm(company);
    setOfferingsText(company.offerings.join(', '));
    setCapabilitiesText(company.capabilities.join(', '));
    setRegionsText(company.regionsServed.join(', '));
  }, [company.id, company.updatedAt]);

  const toggleRole = (role: BusinessRole) => {
    setForm((prev) => {
      const exists = prev.businessRoles.includes(role);
      const next = exists
        ? prev.businessRoles.filter((r) => r !== role)
        : [...prev.businessRoles, role];
      return { ...prev, businessRoles: next.length > 0 ? next : [role] };
    });
  };

  const toggleCertification = (cert: string) => {
    setForm((prev) => {
      const exists = prev.certifications.includes(cert);
      return {
        ...prev,
        certifications: exists
          ? prev.certifications.filter((c) => c !== cert)
          : [...prev.certifications, cert].slice(0, 15),
      };
    });
  };

  const toggleRequiredCertification = (cert: string) => {
    setForm((prev) => {
      const exists = prev.requiredCertifications.includes(cert);
      return {
        ...prev,
        requiredCertifications: exists
          ? prev.requiredCertifications.filter((c) => c !== cert)
          : [...prev.requiredCertifications, cert].slice(0, 15),
      };
    });
  };

  const parseCommaList = (text: string, max: number) =>
    text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, max);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSavedNotice(false);

    if (form.name.trim().length < 2) {
      setValidationError('Company name must be at least 2 characters.');
      return;
    }
    if (form.representativeName.trim().length < 1) {
      setValidationError('Please enter the owner or representative name.');
      return;
    }
    if (form.city.trim().length < 2) {
      setValidationError('City must be at least 2 characters.');
      return;
    }
    if (form.state.trim().length < 2) {
      setValidationError('State or region must be at least 2 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setValidationError('Please provide a brief business description (at least 10 characters).');
      return;
    }

    const parsedOfferings = parseCommaList(offeringsText, 20);
    const parsedCapabilities = parseCommaList(capabilitiesText, 20);
    const parsedRegions = parseCommaList(regionsText, 20);

    if (parsedOfferings.length === 0) {
      setValidationError('Please enter at least one product or service offered.');
      return;
    }
    if (parsedRegions.length === 0) {
      setValidationError('Please enter at least one region served (e.g., Madhya Pradesh or Pan-India).');
      return;
    }
    if (form.budgetMaxInr > 0 && form.budgetMinInr > form.budgetMaxInr) {
      setValidationError('Minimum budget cannot exceed maximum budget.');
      return;
    }

    const nextReqProduct = form.requiredProduct.trim().slice(0, 200);
    const nextReqIndustry = nextReqProduct ? form.requiredIndustry.trim().slice(0, 80) : '';
    const nextReqQuantity = nextReqProduct ? form.requiredQuantity : 0;
    const nextReqUnit = nextReqProduct ? form.requiredQuantityUnit.trim().slice(0, 60) : '';
    const nextReqRegion = form.requiredDeliveryRegion.trim().slice(0, 120);
    const nextReqCerts = nextReqProduct ? form.requiredCertifications : [];
    const nextReqBudget = nextReqProduct ? form.requiredBudgetLabel : '';

    const prevCertsKey = [...company.requiredCertifications].sort().join('|');
    const nextCertsKey = [...nextReqCerts].sort().join('|');

    const requirementChanged =
      nextReqProduct !== company.requiredProduct ||
      nextReqIndustry !== company.requiredIndustry ||
      nextReqQuantity !== company.requiredQuantity ||
      nextReqUnit !== company.requiredQuantityUnit ||
      nextReqRegion !== company.requiredDeliveryRegion ||
      nextCertsKey !== prevCertsKey;

    const syncedSummary = requirementChanged
      ? nextReqProduct
        ? [
            `Looking for ${nextReqProduct}`,
            nextReqQuantity > 0
              ? `(${nextReqQuantity.toLocaleString('en-IN')}${nextReqUnit ? ` ${nextReqUnit}` : ''})`
              : '',
            nextReqRegion ? `with delivery in ${nextReqRegion}` : '',
            nextReqCerts.length > 0
              ? `and ${nextReqCerts.join(', ')} compliance`
              : '',
          ]
            .filter(Boolean)
            .join(' ') + '.'
        : ''
      : form.requirementSummary;

    const updated: CompanyProfile = {
      ...form,
      name: form.name.trim().slice(0, 140),
      representativeName: form.representativeName.trim().slice(0, 120),
      description: form.description.trim().slice(0, 1500),
      city: form.city.trim().slice(0, 80),
      state: form.state.trim().slice(0, 80),
      offerings: parsedOfferings,
      capabilities: parsedCapabilities,
      regionsServed: parsedRegions,
      requiredProduct: nextReqProduct,
      requiredIndustry: nextReqIndustry,
      requiredQuantity: nextReqQuantity,
      requiredQuantityUnit: nextReqUnit,
      requiredDeliveryRegion: nextReqRegion,
      requiredCertifications: nextReqCerts,
      requiredBudgetLabel: nextReqBudget,
      requirementSummary: syncedSummary.slice(0, 1000),
    };

    try {
      await onSave(updated);
      setSavedNotice(true);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSavedNotice(false), 3500);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to save company profile. Please try again.'
      );
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm bg-[#F7F5F0] text-[#0E2240] placeholder:text-[#64748B] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40 focus:border-[#0E2240]';

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#64748B] mb-1">
            {company.isDemo ? 'Demo Workspace Profile (Editable Locally)' : 'Verified Firestore Business Profile'}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0E2240] tracking-tight">
            {isOnboarding ? 'Complete Your Company Profile Setup' : 'Company Profile & Capabilities'}
          </h1>
          <p className="text-sm text-[#3B4D66] mt-1">
            Keep your offerings, certifications, MOQ, and active sourcing requirements up to date
            for accurate two-way matching.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenExtractor}
          className="px-4 py-2 text-xs font-semibold text-[#0E2240] bg-[#F7F5F0] hover:bg-[#EFECE4] border border-[#CFC7B8] hover:border-[#B98B32] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Use AI Requirement Extractor
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6 lg:p-8 space-y-8">
        {validationError && (
          <div className="p-3.5 rounded-lg bg-[#FDF0F1] border border-[#F2C6CB] text-xs text-[#B42332]">
            {validationError}
          </div>
        )}

        {/* 1. Core Identity */}
        <section className="space-y-4">
          <h2 className="font-display text-base font-semibold text-[#0E2240] border-b border-[#E2DDD2] pb-2">
            1. Company Identity &amp; Role
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Company Name
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Owner or Representative Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.representativeName}
                onChange={(e) => setForm({ ...form, representativeName: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">Industry</label>
              <select
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className={inputClass}
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Company Size
              </label>
              <select
                value={form.companySize}
                onChange={(e) => setForm({ ...form, companySize: e.target.value as CompanySize })}
                className={inputClass}
              >
                {COMPANY_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} employees
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">City</label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                State / Region
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
              Business Roles (Select one or multiple)
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_ROLES.map((role) => {
                const active = form.businessRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleRole(role)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0E2240] text-[#FFFFFF] border-[#0E2240]'
                        : 'bg-[#F7F5F0] text-[#3B4D66] border-[#CFC7B8] hover:border-[#B98B32] hover:text-[#0E2240]'
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
              Company Description
            </label>
            <textarea
              rows={3}
              required
              maxLength={1500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
            />
          </div>
        </section>

        {/* 2. Offerings, Capabilities & Commercial Terms */}
        <section className="space-y-4">
          <h2 className="font-display text-base font-semibold text-[#0E2240] border-b border-[#E2DDD2] pb-2">
            2. Products, Capabilities &amp; Commercial Terms
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Products &amp; Services Offered (comma-separated)
              </label>
              <textarea
                rows={3}
                value={offeringsText}
                onChange={(e) => setOfferingsText(e.target.value)}
                placeholder="e.g., Food manufacturing, Contract manufacturing, Spare production capacity"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Operational Capabilities (comma-separated)
              </label>
              <textarea
                rows={3}
                value={capabilitiesText}
                onChange={(e) => setCapabilitiesText(e.target.value)}
                placeholder="e.g., 40 tons/month spare line, Hygienic QA lab, 48-hour dispatch"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Minimum Order Quantity (MOQ)
              </label>
              <input
                type="number"
                min={0}
                value={form.moq || ''}
                onChange={(e) => setForm({ ...form, moq: Math.max(0, Number(e.target.value) || 0) })}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">MOQ Unit</label>
              <input
                type="text"
                maxLength={60}
                value={form.moqUnit}
                onChange={(e) => setForm({ ...form, moqUnit: e.target.value })}
                placeholder="units/month or kg/batch"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Budget Range Min (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.budgetMinInr || ''}
                onChange={(e) =>
                  setForm({ ...form, budgetMinInr: Math.max(0, Number(e.target.value) || 0) })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Budget Range Max (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.budgetMaxInr || ''}
                onChange={(e) =>
                  setForm({ ...form, budgetMaxInr: Math.max(0, Number(e.target.value) || 0) })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
              Regions Served (comma-separated cities, states, or Pan-India)
            </label>
            <input
              type="text"
              value={regionsText}
              onChange={(e) => setRegionsText(e.target.value)}
              placeholder="Madhya Pradesh, Central India, Maharashtra, Pan-India"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-2">
              Company Certifications
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_CERTIFICATIONS.map((cert) => {
                const active = form.certifications.includes(cert);
                return (
                  <button
                    key={cert}
                    type="button"
                    onClick={() => toggleCertification(cert)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0E2240] text-[#F4DC9A] border-[#0E2240] font-semibold'
                        : 'bg-[#F7F5F0] text-[#3B4D66] border-[#CFC7B8] hover:border-[#B98B32] hover:text-[#0E2240]'
                    }`}
                  >
                    {cert}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Current Requirement Snapshot */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2DDD2] pb-2">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              3. Active Sourcing Requirement Summary
            </h2>
            <button
              type="button"
              onClick={onOpenExtractor}
              className="text-xs font-semibold text-[#996E1E] hover:text-[#0E2240] cursor-pointer"
            >
              Extract with AI →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Required Product / Need
              </label>
              <input
                type="text"
                maxLength={200}
                value={form.requiredProduct}
                onChange={(e) => setForm({ ...form, requiredProduct: e.target.value })}
                placeholder="e.g., Food-grade printed packaging pouches"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Target Supplier Industry
              </label>
              <select
                value={form.requiredIndustry}
                onChange={(e) => setForm({ ...form, requiredIndustry: e.target.value })}
                className={inputClass}
              >
                <option value="">Any compatible industry</option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Quantity Needed
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  value={form.requiredQuantity || ''}
                  onChange={(e) =>
                    setForm({ ...form, requiredQuantity: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-28 px-3 py-2 text-sm font-mono tabular-nums bg-[#F7F5F0] text-[#0E2240] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40"
                />
                <input
                  type="text"
                  maxLength={60}
                  value={form.requiredQuantityUnit}
                  onChange={(e) => setForm({ ...form, requiredQuantityUnit: e.target.value })}
                  placeholder="units/month"
                  className="flex-1 px-3 py-2 text-sm bg-[#F7F5F0] text-[#0E2240] placeholder:text-[#64748B] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                Delivery Region
              </label>
              <input
                type="text"
                maxLength={120}
                value={form.requiredDeliveryRegion}
                onChange={(e) => setForm({ ...form, requiredDeliveryRegion: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-2">
              Required Supplier Certifications (Hard Constraint)
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_CERTIFICATIONS.map((cert) => {
                const active = form.requiredCertifications.includes(cert);
                return (
                  <button
                    key={cert}
                    type="button"
                    onClick={() => toggleRequiredCertification(cert)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0E2240] text-[#FFFFFF] border-[#0E2240] font-semibold'
                        : 'bg-[#F7F5F0] text-[#3B4D66] border-[#CFC7B8] hover:border-[#B98B32] hover:text-[#0E2240]'
                    }`}
                  >
                    {cert}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="pt-4 border-t border-[#E2DDD2] flex items-center justify-between gap-4">
          <div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6E4A]">
                <Check className="w-4 h-4" />
                Company profile saved and match rankings recalculated.
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4 text-[#DFC070]" />
            {saving
              ? 'Saving Profile...'
              : isOnboarding
              ? 'Save Profile & Go to Dashboard'
              : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};
