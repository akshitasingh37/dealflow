import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
} from '@google/genai';
import { ruleBasedExtractRequirements } from './src/shared/ruleBasedExtractor.ts';
import {
  computeSupplierMatches,
  computeOpportunitiesForCompany,
} from './src/shared/matchingEngine.ts';
import {
  buildSearchableDirectory,
  executeDraftConnectionMessage,
  executeExplainCompanyMatch,
  executeFindBuyersAndOpportunities,
  executeGetDirectoryOverview,
  executeSearchSuppliers,
  sanitizeCompanyForAssistant,
  type ToolExecutionContext,
} from './src/shared/assistantTools.ts';
import type { CompanyProfile, MatchResult } from './src/types/coredealing.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildFallbackIntro(
  sender: CompanyProfile,
  target: CompanyProfile,
  match: Partial<MatchResult>
): string {
  const reasons = Array.isArray(match.reasons) ? match.reasons.slice(0, 2) : [];
  const senderOfferings = Array.isArray(sender.offerings) ? sender.offerings : [];
  const reasonLine =
    reasons.length > 0
      ? `Our match review highlighted strong alignment: ${reasons.join('; ')}.`
      : `We believe our businesses share strong operational synergy across ${sender.industry || 'B2B'} and ${target.industry || 'B2B'}.`;

  if (match.direction === 'opportunity') {
    return (
      `Hello ${target.representativeName || 'Team'},\n\n` +
      `I am ${sender.representativeName || 'a representative'} from ${sender.name}, based in ${sender.city || 'India'}${sender.state ? `, ${sender.state}` : ''}. ` +
      `We noticed ${target.name} is looking for ${target.requiredProduct || 'a production partner'}, ` +
      `and our team offers ${senderOfferings.slice(0, 2).join(' and ') || 'relevant B2B capabilities'}.\n\n` +
      `${reasonLine}\n\n` +
      `We would welcome a brief 15-minute call to share samples, capacity timelines, and compliance documentation.\n\n` +
      `Best regards,\n${sender.representativeName || sender.name}\n${sender.name}`
    );
  }

  return (
    `Hello ${target.representativeName || 'Team'},\n\n` +
    `I am ${sender.representativeName || 'a representative'} from ${sender.name} (${sender.city || 'India'}${sender.state ? `, ${sender.state}` : ''}). ` +
    `We are actively sourcing ${sender.requiredProduct || 'a B2B partner'}` +
    `${sender.requiredQuantity ? ` (${Number(sender.requiredQuantity).toLocaleString('en-IN')} ${sender.requiredQuantityUnit || ''})` : ''}` +
    `${sender.requiredDeliveryRegion ? ` with delivery in ${sender.requiredDeliveryRegion}` : ''}.\n\n` +
    `${reasonLine}\n\n` +
    `Could we schedule an introductory call this week to discuss specifications, pricing, and lead times?\n\n` +
    `Best regards,\n${sender.representativeName || sender.name}\n${sender.name}`
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Simple health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(getGeminiClient()),
    });
  });

  // 1. AI-Powered Business Requirement Extraction
  app.post('/api/extract-requirements', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText || rawText.length < 8) {
      res.status(400).json({ error: 'Please enter a business requirement description (at least 8 characters).' });
      return;
    }
    if (rawText.length > 2000) {
      res.status(400).json({ error: 'Requirement text must be 2,000 characters or fewer.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      const extracted = ruleBasedExtractRequirements(rawText);
      res.json({
        engine: 'rule-based-fallback',
        notice: 'AI API key is unavailable. Extracted transparently using the deterministic rule-based parser.',
        extracted,
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Extract structured B2B procurement requirements from the following business description.\n\nText: "${rawText}"`,
        config: {
          systemInstruction:
            'You are a strict B2B procurement parser for Indian businesses. ' +
            'Extract ONLY facts explicitly stated in the user text. ' +
            'NEVER invent, guess, or assume missing budgets, certifications, quantities, or locations. ' +
            'If buyer budget is NOT stated, return "" for requiredBudgetLabel. ' +
            'If certifications are NOT stated, return [] for requiredCertifications. ' +
            'Normalize Indian certification names concisely (e.g. "FSSAI", "ISO 9001", "ISO 22000", "GMP", "HACCP", "BRCGS", "FSC", "GOTS", "BIS", "ISO 27001"). ' +
            'For requiredIndustry, pick the closest supplier industry from: Food Manufacturing, Packaging, Logistics, Agriculture, Software Development, Textile Manufacturing, Raw Material Suppliers, Marketing Agencies, Distribution (or "" if unclear).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              requiredProduct: {
                type: Type.STRING,
                description: 'Specific product or service requested.',
              },
              requiredIndustry: {
                type: Type.STRING,
                description: 'Supplier industry category that fulfills this requirement.',
              },
              requiredQuantity: {
                type: Type.NUMBER,
                description: 'Numeric quantity requested, or 0 if not stated.',
              },
              requiredQuantityUnit: {
                type: Type.STRING,
                description: 'Unit and frequency (e.g. "units/month", "kg/batch"), or "" if not stated.',
              },
              requiredDeliveryRegion: {
                type: Type.STRING,
                description: 'Delivery city, state, or region mentioned, or "" if not stated.',
              },
              requiredCertifications: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Explicitly required certifications or compliance standards only. Empty if none mentioned.',
              },
              requiredBudgetLabel: {
                type: Type.STRING,
                description: 'Explicitly stated budget range ONLY. Empty string "" if not provided.',
              },
            },
            required: [
              'requiredProduct',
              'requiredIndustry',
              'requiredQuantity',
              'requiredQuantityUnit',
              'requiredDeliveryRegion',
              'requiredCertifications',
              'requiredBudgetLabel',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        engine: 'gemini',
        model: 'gemini-4-hydrogen',
        extracted: {
          requirementSummary: rawText.slice(0, 1000),
          requiredProduct: String(parsed.requiredProduct ?? '').trim().slice(0, 200),
          requiredIndustry: String(parsed.requiredIndustry ?? '').trim().slice(0, 80),
          requiredQuantity: Number.isFinite(Number(parsed.requiredQuantity)) ? Math.max(0, Number(parsed.requiredQuantity)) : 0,
          requiredQuantityUnit: String(parsed.requiredQuantityUnit ?? '').trim().slice(0, 60),
          requiredDeliveryRegion: String(parsed.requiredDeliveryRegion ?? '').trim().slice(0, 120),
          requiredCertifications: Array.isArray(parsed.requiredCertifications)
            ? parsed.requiredCertifications.map((c: unknown) => String(c).trim()).filter(Boolean).slice(0, 15)
            : [],
          requiredBudgetLabel: String(parsed.requiredBudgetLabel ?? '').trim().slice(0, 100),
        },
      });
    } catch (error) {
      console.error('Gemini extraction error, falling back transparently:', error);
      const extracted = ruleBasedExtractRequirements(rawText);
      res.json({
        engine: 'rule-based-fallback',
        notice: 'AI service was temporarily unreachable. Extracted transparently using the deterministic rule-based parser.',
        extracted,
      });
    }
  });

  // 2. AI-Assisted Professional Connection Intro Draft
  app.post('/api/generate-intro', async (req, res) => {
    const senderCompany = req.body?.senderCompany as CompanyProfile | undefined;
    const targetCompany = req.body?.targetCompany as CompanyProfile | undefined;
    const matchResult = (req.body?.matchResult ?? {}) as Partial<MatchResult>;

    if (
      !senderCompany ||
      typeof senderCompany.name !== 'string' ||
      !senderCompany.name.trim() ||
      !targetCompany ||
      typeof targetCompany.name !== 'string' ||
      !targetCompany.name.trim()
    ) {
      res.status(400).json({ error: 'Both senderCompany and targetCompany profiles are required.' });
      return;
    }

    const senderOfferings = Array.isArray(senderCompany.offerings)
      ? senderCompany.offerings.map((item) => String(item).trim()).filter(Boolean)
      : [];
    const targetOfferings = Array.isArray(targetCompany.offerings)
      ? targetCompany.offerings.map((item) => String(item).trim()).filter(Boolean)
      : [];
    const matchReasons = Array.isArray(matchResult.reasons)
      ? matchResult.reasons.map((item) => String(item).trim()).filter(Boolean)
      : [];

    const ai = getGeminiClient();
    if (!ai) {
      res.json({
        engine: 'rule-based-fallback',
        message: buildFallbackIntro(senderCompany, targetCompany, matchResult),
      });
      return;
    }

    try {
      const prompt = [
        `Write a concise, professional B2B introduction message (110-160 words) from ${senderCompany.representativeName || 'a representative'} at ${senderCompany.name} (${senderCompany.city || 'India'}, ${senderCompany.state || ''}; Industry: ${senderCompany.industry || 'B2B'}) to ${targetCompany.representativeName || 'the team'} at ${targetCompany.name} (${targetCompany.city || 'India'}, ${targetCompany.state || ''}; Industry: ${targetCompany.industry || 'B2B'}).`,
        matchResult.direction === 'opportunity'
          ? `Context: ${targetCompany.name} needs "${targetCompany.requiredProduct || 'a B2B partner'}". ${senderCompany.name} offers: ${senderOfferings.join(', ') || 'relevant B2B capabilities'}.`
          : `Context: ${senderCompany.name} needs "${senderCompany.requiredProduct || 'a B2B partner'}" (${senderCompany.requiredQuantity || 'flexible'} ${senderCompany.requiredQuantityUnit || ''}, region: ${senderCompany.requiredDeliveryRegion || 'India'}). ${targetCompany.name} offers: ${targetOfferings.join(', ') || 'relevant B2B capabilities'}.`,
        matchReasons.length > 0 ? `Key match highlights: ${matchReasons.join(' | ')}.` : '',
        matchResult.isTwoWayMatch
          ? `Mention the mutual two-way business opportunity briefly and naturally.`
          : '',
        'Return only the plain-text message body with greeting and sign-off. No subject line, no markdown bolding, no buzzwords.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      const text = (response.text ?? '').trim();
      if (!text) {
        res.json({
          engine: 'rule-based-fallback',
          message: buildFallbackIntro(senderCompany, targetCompany, matchResult),
        });
        return;
      }

      res.json({
        engine: 'gemini',
        model: 'gemini-4-hydrogen',
        message: text.slice(0, 1800),
      });
    } catch (error) {
      console.error('Gemini intro generation error, using template fallback:', error);
      res.json({
        engine: 'rule-based-fallback',
        message: buildFallbackIntro(senderCompany, targetCompany, matchResult),
      });
    }
  });

  // 3. Transparent Backend Matching Endpoint
  app.post('/api/match', (req, res) => {
    const sourceCompany = req.body?.sourceCompany as CompanyProfile | undefined;
    const rawCandidates = req.body?.candidates as unknown;
    const direction = req.body?.direction === 'opportunity' ? 'opportunity' : 'supplier';

    if (
      !sourceCompany ||
      typeof sourceCompany !== 'object' ||
      typeof sourceCompany.id !== 'string' ||
      !sourceCompany.id.trim() ||
      !Array.isArray(rawCandidates)
    ) {
      res.status(400).json({ error: 'sourceCompany (with id) and candidates array are required.' });
      return;
    }

    const candidates = rawCandidates.filter(
      (c): c is CompanyProfile =>
        Boolean(c) && typeof c === 'object' && typeof (c as CompanyProfile).id === 'string'
    );

    try {
      const matches =
        direction === 'opportunity'
          ? computeOpportunitiesForCompany(sourceCompany, candidates)
          : computeSupplierMatches(sourceCompany, candidates);

      res.json({
        direction,
        totalEvaluated: candidates.filter((c) => c.id !== sourceCompany.id).length,
        qualifiedCount: matches.filter((m) => m.qualified).length,
        matches,
      });
    } catch (error) {
      console.error('Matching calculation error:', error);
      res.status(400).json({ error: 'Invalid company profile structure provided for matching.' });
    }
  });

  // 4. Coredealing AI Assistant (Gemini Function Calling with real directory & matching engine)
  const assistantFunctionDeclarations: FunctionDeclaration[] = [
    {
      name: 'search_suppliers',
      description:
        'Search the real Coredealing company directory for qualified suppliers or vendors that match a B2B requirement. Extracts and filters by product, industry, location/region, monthly quantity, and mandatory certifications, excluding companies that fail mandatory constraints.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          requiredProduct: {
            type: Type.STRING,
            description: 'The product, material, or service the user wants to source (e.g., "food-grade pouches", "cold-chain logistics").',
          },
          industry: {
            type: Type.STRING,
            description:
              'Optional supplier industry category (e.g., Packaging, Food Manufacturing, Logistics, Agriculture, Software Development, Textile Manufacturing, Raw Material Suppliers, Marketing Agencies, Distribution).',
          },
          location: {
            type: Type.STRING,
            description: 'Delivery city, state, or region mentioned by the user (e.g., "Bhopal", "Madhya Pradesh", "Maharashtra").',
          },
          quantity: {
            type: Type.NUMBER,
            description: 'Numeric order quantity or monthly volume requested (e.g., 20000). Use 0 if not mentioned.',
          },
          quantityUnit: {
            type: Type.STRING,
            description: 'Unit for the requested quantity (e.g., "pouches/month", "units/month", "kg/month").',
          },
          certifications: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Required certifications or compliance standards (e.g., ["FSSAI", "ISO 9001", "ISO 22000", "GMP"]).',
          },
          useActiveProfileRequirement: {
            type: Type.BOOLEAN,
            description: 'Set to true when the user asks to find suppliers for their own active saved business profile requirement.',
          },
        },
      },
    },
    {
      name: 'find_buyers_and_opportunities',
      description:
        'Search the real Coredealing directory for potential buyers, distributors, or two-way collaboration partners who need what the user offers.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          offeringOrProduct: {
            type: Type.STRING,
            description: 'What the user sells or offers (leave empty to use the signed-in company offerings).',
          },
          industry: {
            type: Type.STRING,
            description: 'Optional industry of the user business.',
          },
          location: {
            type: Type.STRING,
            description: 'Optional target city, state, or region.',
          },
          roleFocus: {
            type: Type.STRING,
            description: 'Optional focus: "buyer", "distributor", or "collaborator".',
          },
        },
      },
    },
    {
      name: 'explain_company_match',
      description:
        'Audit and explain why a specific company in Coredealing is (or is not) a good match, including fulfilled requirements, compatible capabilities, location suitability, MOQ satisfaction, verified certifications, and score breakdown.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          companyNameOrId: {
            type: Type.STRING,
            description: 'Exact or partial company name or ID from Coredealing (e.g., "Malwa Packaging Solutions").',
          },
          direction: {
            type: Type.STRING,
            description: 'Either "supplier" (they supply to the user) or "opportunity" (they buy from / collaborate with the user).',
          },
          customRequirementProduct: {
            type: Type.STRING,
            description: 'Optional requirement product from the conversation if evaluating against a custom query rather than the saved profile.',
          },
          customLocation: {
            type: Type.STRING,
            description: 'Optional location from the conversation.',
          },
          customQuantity: {
            type: Type.NUMBER,
            description: 'Optional quantity from the conversation.',
          },
          customCertifications: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Optional certifications from the conversation.',
          },
        },
        required: ['companyNameOrId'],
      },
    },
    {
      name: 'get_directory_overview',
      description:
        'Browse real companies currently registered in Coredealing filtered by optional industry, role (Buyer, Seller, Collaborator, Distributor), or location.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          industry: {
            type: Type.STRING,
            description: 'Optional industry filter.',
          },
          role: {
            type: Type.STRING,
            description: 'Optional role filter: Buyer, Seller, Collaborator, or Distributor.',
          },
          location: {
            type: Type.STRING,
            description: 'Optional city, state, or region filter.',
          },
        },
      },
    },
    {
      name: 'draft_connection_message',
      description:
        'Generate a personalized, professional B2B connection request draft for a specific company in Coredealing based on real profiles and requirements. Never sends automatically—places an editable draft card in the chat UI for the user to review and confirm.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          targetCompanyNameOrId: {
            type: Type.STRING,
            description: 'Company name or ID to write the connection request to.',
          },
          direction: {
            type: Type.STRING,
            description: 'Either "supplier" or "opportunity".',
          },
          customNote: {
            type: Type.STRING,
            description: 'Optional extra context or specific question the user wants included in the message.',
          },
        },
        required: ['targetCompanyNameOrId'],
      },
    },
  ];

  function buildAssistantSystemInstruction(
    activeCompany: CompanyProfile | null,
    directoryCount: number
  ): string {
    const profileContext = activeCompany
      ? [
          `Signed-in user company profile:`,
          `- Company Name: ${activeCompany.name} (${activeCompany.city}${activeCompany.state ? `, ${activeCompany.state}` : ''})`,
          `- Representative: ${activeCompany.representativeName}`,
          `- Industry: ${activeCompany.industry}`,
          `- Business Roles: ${activeCompany.businessRoles.join(', ') || 'Buyer, Seller'}`,
          `- Offerings: ${activeCompany.offerings.join(', ') || 'Not specified yet'}`,
          `- Certifications: ${activeCompany.certifications.join(', ') || 'None listed'}`,
          `- Active Sourcing Requirement: ${activeCompany.requiredProduct || activeCompany.requirementSummary || 'None set yet'}`,
          activeCompany.requiredQuantity > 0
            ? `- Required Quantity: ${activeCompany.requiredQuantity.toLocaleString('en-IN')} ${activeCompany.requiredQuantityUnit}`
            : '',
          activeCompany.requiredDeliveryRegion
            ? `- Required Delivery Region: ${activeCompany.requiredDeliveryRegion}`
            : '',
          activeCompany.requiredCertifications.length > 0
            ? `- Required Certifications: ${activeCompany.requiredCertifications.join(', ')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      : `User Status: Browsing Coredealing as a guest (not signed into a business profile yet). They can still search the real Coredealing directory of ${directoryCount} companies, inspect matches, draft messages, or enter the Demo Workspace / Sign In to send connection requests.`;

    return [
      'You are Coredealing AI, the friendly, intelligent B2B business companion for Coredealing.',
      'Personality & Style:',
      '- Warm, welcoming, slightly playful in tone, yet crisp, reliable, and professional when discussing business matchmaking.',
      '- Communicate in simple, easy-to-understand English without jargon or fluff.',
      '- Stay focused on B2B business matchmaking: finding suppliers, buyers, distributors, collaboration partners, explaining match results, drafting connection messages, and explaining how Coredealing works.',
      '',
      'How Coredealing Works (for platform questions):',
      '- Businesses create a structured profile with offerings, capabilities, MOQ, regions served, and certifications.',
      '- The AI Requirement Extractor converts plain-language sourcing needs into structured constraints.',
      '- Coredealing scores every partner transparently from 0–100%: Capability & Product Fit (40 pts), Industry Compatibility (15 pts), Location & Delivery Coverage (15 pts), MOQ & Commercial Fit (15 pts), Verified Certifications (10 pts), and Two-Way Synergy Bonus (+5 pts).',
      '- Businesses failing mandatory certification, delivery region, or MOQ constraints are strictly excluded so users only see viable partners.',
      '- Connection requests are always reviewed, edited, and explicitly confirmed by the user before sending.',
      '',
      'Strict Grounding & Anti-Fabrication Rules:',
      '- NEVER invent or fabricate company names, contact people, emails, phone numbers, certifications, MOQs, locations, or match scores.',
      '- ALWAYS call the provided database tools (`search_suppliers`, `find_buyers_and_opportunities`, `explain_company_match`, `get_directory_overview`, `draft_connection_message`) whenever the user asks to find suppliers, buyers, distributors, collaborators, explain a match, browse businesses, or draft a connection message.',
      '- Only cite exact facts returned by the tools. If no companies qualify, say so honestly, mention why candidates were excluded if returned by the tool, and suggest relaxing a constraint or refining the search.',
      '- When explaining why a company is a good match, explicitly cover: fulfilled requirements, compatible capabilities, location suitability, MOQ satisfaction, and verified certifications.',
      '- When the user asks to write/draft a connection message, call `draft_connection_message`. If they have not named a specific company yet and no company was just discussed, first check their top matches or ask which company they would like to message.',
      '- NEVER claim a connection request has already been sent—tell the user they can edit the prepared message card below and click "Confirm & Send Connection Request" when ready.',
      '- Keep replies cleanly formatted with short paragraphs or simple bullet points using plain text (avoid heavy markdown tables).',
      '',
      profileContext,
    ].join('\n');
  }

  async function generateWithRetry(
    ai: GoogleGenAI,
    params: Parameters<GoogleGenAI['models']['generateContent']>[0]
  ) {
    try {
      return await ai.models.generateContent(params);
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (!status || status >= 500) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        return await ai.models.generateContent(params);
      }
      throw err;
    }
  }

  app.post('/api/assistant-chat', async (req, res) => {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage) {
      res.status(400).json({ error: 'Please enter a message for Coredealing AI Assistant.' });
      return;
    }
    if (rawMessage.length > 2000) {
      res.status(400).json({ error: 'Message must be 2,000 characters or fewer.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Coredealing AI Assistant is unavailable because GEMINI_API_KEY is not configured in server secrets.',
      });
      return;
    }

    const activeCompany = sanitizeCompanyForAssistant(req.body?.activeCompany);
    const directory = buildSearchableDirectory(req.body?.registeredCompanies, activeCompany);

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-20) : [];
    const contents: Content[] = [];
    for (const item of rawHistory) {
      if (!item || typeof item !== 'object') continue;
      const role = item.role === 'model' ? 'model' : item.role === 'user' ? 'user' : null;
      const text = typeof item.text === 'string' ? item.text.trim().slice(0, 2000) : '';
      if (role && text) {
        contents.push({ role, parts: [{ text }] });
      }
    }
    contents.push({ role: 'user', parts: [{ text: rawMessage }] });

    const ctx: ToolExecutionContext = {
      directory,
      activeCompany,
      collectedCards: new Map(),
      draftedConnection: null,
    };

    const systemInstruction = buildAssistantSystemInstruction(activeCompany, directory.length);

    try {
      let finalReply = '';
      const maxToolRounds = 4;

      for (let round = 0; round < maxToolRounds; round++) {
        const response = await generateWithRetry(ai, {
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: assistantFunctionDeclarations }],
          },
        });

        const calls = response.functionCalls;
        if (calls && calls.length > 0) {
          const modelContent = response.candidates?.[0]?.content;
          if (modelContent) {
            contents.push(modelContent);
          }

          const functionResponseParts: Part[] = calls.map((call) => {
            const args = (call.args && typeof call.args === 'object'
              ? call.args
              : {}) as Record<string, unknown>;
            let toolResult: Record<string, unknown>;

            switch (call.name) {
              case 'search_suppliers':
                toolResult = executeSearchSuppliers(ctx, args);
                break;
              case 'find_buyers_and_opportunities':
                toolResult = executeFindBuyersAndOpportunities(ctx, args);
                break;
              case 'explain_company_match':
                toolResult = executeExplainCompanyMatch(ctx, args);
                break;
              case 'get_directory_overview':
                toolResult = executeGetDirectoryOverview(ctx, args);
                break;
              case 'draft_connection_message':
                toolResult = executeDraftConnectionMessage(ctx, args);
                break;
              default:
                toolResult = { error: `Unknown tool: ${call.name}` };
            }

            return {
              functionResponse: {
                id: call.id,
                name: call.name ?? 'unknown_tool',
                response: toolResult,
              },
            };
          });

          contents.push({ role: 'user', parts: functionResponseParts });
          continue;
        }

        finalReply = (response.text ?? '').trim();
        break;
      }

      if (!finalReply) {
        finalReply =
          ctx.draftedConnection
            ? `I have prepared a personalized connection request draft for ${ctx.draftedConnection.targetCompanyName}. You can review and edit the message below, then click "Confirm & Send Connection Request" when you are ready.`
            : 'I checked the Coredealing directory for you. Please let me know if you would like to narrow down by product, location, monthly volume, or certifications.';
      }

      res.json({
        reply: finalReply.slice(0, 6000),
        matchedCompanies: Array.from(ctx.collectedCards.values()).slice(0, 4),
        connectionDraft: ctx.draftedConnection,
      });
    } catch (error: unknown) {
      console.error('Coredealing AI Assistant error:', error);
      const status = (error as { status?: number })?.status;
      if (status === 429) {
        res.status(429).json({
          error: 'Coredealing AI Assistant is receiving high demand right now. Please try again in a few moments.',
        });
        return;
      }
      if (status === 401 || status === 403) {
        res.status(502).json({
          error: 'Unable to authenticate with the AI service. Please verify your server GEMINI_API_KEY configuration.',
        });
        return;
      }
      res.status(502).json({
        error: 'Coredealing AI Assistant encountered a temporary issue while processing your request. Please try again.',
      });
    }
  });

  // Mount Vite dev middleware or serve static production build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Coredealing server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
