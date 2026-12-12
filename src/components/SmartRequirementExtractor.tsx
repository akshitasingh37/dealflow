import React, { useEffect, useState } from 'react';
import { Check, Loader2, Sparkles, RotateCcw, AlertCircle } from 'lucide-react';
import {
  COMMON_CERTIFICATIONS,
  ExtractionResponse,
  INDUSTRIES,
  StructuredRequirement,
} from '../types/coredealing';

interface SmartRequirementExtractorProps {
  initialRequirement: StructuredRequirement;
  onSaveRequirement: (req: StructuredRequirement) => Promise<void> | void;
  saving?: boolean;
}

const SHARMA_EXAMPLE =
  'We are a food manufacturing company in Bhopal looking for food-grade printed packaging pouches. We need 20,000 units every month, delivery within Madhya Pradesh, and FSSAI-compliant materials.';

export const SmartRequirementExtractor: React.FC<SmartRequirementExtractorProps> = ({
  initialRequirement,
  onSaveRequirement,
  saving = false,
}) => {
  const [rawText, setRawText] = useState(
    initialRequirement.requirementSummary || ''
  );
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [engineMeta, setEngineMeta] = useState<{
    engine: 'gemini' | 'rule-based-fallback';
    model?: string;
    notice?: string;
  } | null>(null);

  const [draft, setDraft] = useState<StructuredRequirement>({
    requirementSummary: initialRequirement.requirementSummary || '',
    requiredProduct: initialRequirement.requiredProduct || '',
    requiredIndustry: initialRequirement.requiredIndustry || '',
    requiredQuantity: initialRequirement.requiredQuantity || 0,
    requiredQuantityUnit: initialRequirement.requiredQuantityUnit || '',
    requiredDeliveryRegion: initialRequirement.requiredDeliveryRegion || '',
    requiredCertifications: [...(initialRequirement.requiredCertifications || [])],
    requiredBudgetLabel: initialRequirement.requiredBudgetLabel || '',
  });

  const [customCert, setCustomCert] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const initialCertsKey = (initialRequirement.requiredCertifications || []).join('|');
  useEffect(() => {
    setRawText(initialRequirement.requirementSummary || '');
    setDraft({
      requirementSummary: initialRequirement.requirementSummary || '',
      requiredProduct: initialRequirement.requiredProduct || '',
      requiredIndustry: initialRequirement.requiredIndustry || '',
      requiredQuantity: initialRequirement.requiredQuantity || 0,
      requiredQuantityUnit: initialRequirement.requiredQuantityUnit || '',
      requiredDeliveryRegion: initialRequirement.requiredDeliveryRegion || '',
      requiredCertifications: [...(initialRequirement.requiredCertifications || [])],
      requiredBudgetLabel: initialRequirement.requiredBudgetLabel || '',
    });
  }, [
    initialRequirement.requirementSummary,
    initialRequirement.requiredProduct,
    initialRequirement.requiredIndustry,
    initialRequirement.requiredQuantity,
    initialRequirement.requiredQuantityUnit,
    initialRequirement.requiredDeliveryRegion,
    initialCertsKey,
    initialRequirement.requiredBudgetLabel,
  ]);

  const handleExtract = async () => {
    const trimmed = rawText.trim();
    if (trimmed.length < 8) {
      setExtractError('Describe your requirement in at least a short sentence before extracting.');
      return;
    }

    setExtracting(true);
    setExtractError(null);
    setSavedFeedback(false);

    try {
      const res = await fetch('/api/extract-requirements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = (await res.json()) as ExtractionResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not extract requirements.');
      }

      setDraft(data.extracted);
      setEngineMeta({
        engine: data.engine,
        model: data.model,
        notice: data.notice,
      });
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const toggleCertification = (cert: string) => {
    setDraft((prev) => {
      const exists = prev.requiredCertifications.includes(cert);
      return {
        ...prev,
        requiredCertifications: exists
          ? prev.requiredCertifications.filter((c) => c !== cert)
          : [...prev.requiredCertifications, cert].slice(0, 15),
      };
    });
  };

  const addCustomCert = () => {
    const trimmed = customCert.trim();
    if (!trimmed) return;
    if (!draft.requiredCertifications.includes(trimmed)) {
      setDraft((prev) => ({
        ...prev,
        requiredCertifications: [...prev.requiredCertifications, trimmed].slice(0, 15),
      }));
    }
    setCustomCert('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedFeedback(false);
    setExtractError(null);
    try {
      await onSaveRequirement({
        ...draft,
        requirementSummary: rawText.trim() || draft.requirementSummary,
      });
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 3500);
    } catch (err) {
      setExtractError(
        err instanceof Error ? err.message : 'Unable to save requirement. Please try again.'
      );
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm bg-[#F7F5F0] text-[#0E2240] placeholder:text-[#64748B] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40 focus:border-[#0E2240]';

  return (
    <div className="space-y-6">
      {/* Natural Language Input Card */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0E2240]">
              AI-Powered Requirement Extraction
            </h2>
            <p className="text-sm text-[#3B4D66] mt-0.5">
              Describe what your business needs in plain language. Missing budgets or certifications
              are never invented.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRawText(SHARMA_EXAMPLE);
              setExtractError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0E2240] bg-[#F7F5F0] hover:bg-[#EFECE4] border border-[#CFC7B8] hover:border-[#B98B32] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#996E1E]" />
            Load Bhopal Example
          </button>
        </div>

        <textarea
          rows={4}
          maxLength={2000}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={SHARMA_EXAMPLE}
          className="w-full px-4 py-3 text-sm bg-[#F7F5F0] text-[#0E2240] placeholder:text-[#64748B] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40 focus:border-[#0E2240] resize-y"
        />

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#64748B]">
            {engineMeta ? (
              <span className="font-medium text-[#0E2240]">
                {engineMeta.engine === 'gemini'
                  ? `Extracted with Gemini AI (${engineMeta.model || 'gemini-4-hydrogen'})`
                  : 'Extracted with Deterministic Rule-Based Parser (AI API unavailable)'}
              </span>
            ) : (
              <span>Review and edit all extracted fields below before saving.</span>
            )}
          </div>
          <button
            type="button"
            onClick={handleExtract}
            disabled={extracting}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {extracting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#DFC070]" />
                Extracting Fields...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#DFC070]" />
                Extract Structured Requirement
              </>
            )}
          </button>
        </div>

        {engineMeta?.notice && (
          <p className="mt-3 text-xs text-[#8A5A10] bg-[#FDF7EA] border border-[#EBD6A7] rounded-lg px-3.5 py-2">
            {engineMeta.notice}
          </p>
        )}

        {extractError && (
          <div className="mt-3 flex items-center gap-2 text-xs text-[#B42332] bg-[#FDF0F1] border border-[#F2C6CB] rounded-lg px-3.5 py-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#B42332]" />
            <span>{extractError}</span>
          </div>
        )}
      </div>

      {/* Editable Structured Requirement Fields */}
      <form onSubmit={handleSave} className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-[#E2DDD2] pb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#0E2240]">
              Structured Requirement Parameters
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Delivery region, MOQ volume, and mandatory certifications act as strict hard
              constraints during partner matching.
            </p>
          </div>
          {savedFeedback && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6E4A] whitespace-nowrap shrink-0">
              <Check className="w-4 h-4" />
              Saved &amp; matches updated
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
              Required Product or Service
            </label>
            <input
              type="text"
              maxLength={200}
              value={draft.requiredProduct}
              onChange={(e) => setDraft({ ...draft, requiredProduct: e.target.value })}
              placeholder="e.g., Food-grade printed packaging pouches"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
              Target Supplier Industry
            </label>
            <select
              value={draft.requiredIndustry}
              onChange={(e) => setDraft({ ...draft, requiredIndustry: e.target.value })}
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
              Required Quantity (Numeric)
            </label>
            <input
              type="number"
              min={0}
              max={100000000}
              value={draft.requiredQuantity || ''}
              onChange={(e) =>
                setDraft({ ...draft, requiredQuantity: Math.max(0, Number(e.target.value) || 0) })
              }
              placeholder="e.g., 20000"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
              Quantity Unit &amp; Frequency
            </label>
            <input
              type="text"
              maxLength={60}
              value={draft.requiredQuantityUnit}
              onChange={(e) => setDraft({ ...draft, requiredQuantityUnit: e.target.value })}
              placeholder="e.g., units/month or kg/batch"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
              Mandatory Delivery Region
            </label>
            <input
              type="text"
              maxLength={120}
              value={draft.requiredDeliveryRegion}
              onChange={(e) => setDraft({ ...draft, requiredDeliveryRegion: e.target.value })}
              placeholder="e.g., Madhya Pradesh, Bhopal, or Pan-India"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
              Buyer Budget (Optional — Extracted only if stated)
            </label>
            <input
              type="text"
              maxLength={100}
              value={draft.requiredBudgetLabel}
              onChange={(e) => setDraft({ ...draft, requiredBudgetLabel: e.target.value })}
              placeholder="Not specified"
              className={inputClass}
            />
          </div>
        </div>

        {/* Mandatory Certifications Selector */}
        <div>
          <label className="block text-xs font-medium text-[#3B4D66] mb-2">
            Mandatory Certifications &amp; Compliance
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {COMMON_CERTIFICATIONS.map((cert) => {
              const selected = draft.requiredCertifications.includes(cert);
              return (
                <button
                  key={cert}
                  type="button"
                  onClick={() => toggleCertification(cert)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#0E2240] text-[#FFFFFF] border-[#0E2240] font-semibold'
                      : 'bg-[#F7F5F0] text-[#3B4D66] border-[#CFC7B8] hover:border-[#B98B32] hover:text-[#0E2240]'
                  }`}
                >
                  {cert}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 max-w-sm">
            <input
              type="text"
              maxLength={60}
              value={customCert}
              onChange={(e) => setCustomCert(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomCert();
                }
              }}
              placeholder="Add custom compliance standard"
              className="flex-1 px-3 py-1.5 text-xs bg-[#F7F5F0] text-[#0E2240] placeholder:text-[#64748B] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40"
            />
            <button
              type="button"
              onClick={addCustomCert}
              className="px-3 py-1.5 text-xs font-semibold text-[#0E2240] bg-[#EFECE4] hover:bg-[#E2DDD2] border border-[#CFC7B8] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              Add
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E2DDD2] flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {saving ? 'Saving...' : 'Save Requirement & Recalculate Matches'}
          </button>
        </div>
      </form>
    </div>
  );
};
