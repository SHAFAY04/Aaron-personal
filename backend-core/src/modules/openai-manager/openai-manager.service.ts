import { Injectable, Logger } from '@nestjs/common';
import {
  OpenAICallerForWebSearchRequest,
  OpenAICallerV2Request,
} from './openai-manager.dto';
import OpenAI from 'openai';
import { AppEnv } from 'src/helpers/env.helper';
import { getReportConclusionPrompt } from './prompts/report-conclusion.prompt';
import { getWebDataFormatterPrompt } from './prompts/web-data-formatter.prompt';
import { getWebDataFormatterPromptV2 } from './prompts/web-data-formatter-v2.prompt';
import { getOcrDataFormatterPrompt } from './prompts/ocr-data-formatter.prompt';
import { OcrPropertyContext } from './openai-manager.dto';
import { getPropertySwotAnalysisPrompt } from './prompts/swot-analysis.prompt';
import { SwotDataDTO } from '../property-swot/dtos/property-swot.request.dto';
import {
  getWebSearchPhase1Prompt,
  getWebSearchPhase23Prompt,
  REQUIRED_PROPERTY_RESEARCH_SOURCES,
} from './prompts/web-search.prompt';
import { getWebSearchJsonConverterPrompt } from './prompts/web-search-json-converter.prompt';
import {
  getPropertyResearchPrompt,
  PropertyResearchContext,
} from './prompts/web-search-chat.prompt';
import { getFreeFormWebSearchRetrievalPrompt } from './prompts/web-search-free-chat-retrieval.prompt';
import { getFreeFormWebSearchJsonConverterPrompt } from './prompts/web-search-free-chat-json.prompt';
import { PropertyDetailCoreResponse } from '../property/property.response';
import { getCoreValuesCleanedPrompt } from './prompts/core-values-cleaner.prompt';
import axios from 'axios';

/** Strip ```json fences often returned despite response_format — shared OpenAI text cleanup. */
function stripMarkdownJsonFence(raw: string): string {
  let s = raw.trim();
  if (s.startsWith('```')) {
    s = s
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```\s*$/m, '')
      .trim();
  }
  return s;
}

export type FreeFormWebSearchSource = {
  title: string;
  url: string;
  snippet?: string;
};

export type FreeFormWebSearchChatResult = {
  answer: string;
  sources: FreeFormWebSearchSource[];
};

/** Room for long research notes + many SOURCES: lines before JSON conversion. */
const FREE_FORM_WEB_RETRIEVAL_MAX_OUTPUT_TOKENS = 16_384;
const FREE_FORM_WEB_CONVERTER_MAX_OUTPUT_TOKENS = 8_192;
/** Cap merged sources after union (retrieval block + JSON). */
const FREE_FORM_WEB_SOURCES_CAP = 28;

@Injectable()
export class OpenaiManagerService {
  private readonly logger = new Logger(OpenaiManagerService.name);
  private client: OpenAI;

  constructor() {
    const openAIKey = AppEnv('OPENAI_API_KEY', 'OPENAI_API_KEY');
    this.client = new OpenAI({
      apiKey: openAIKey,
    });
  }

  async getReportConclusion(propertyDetails: object) {
    const msgs = getReportConclusionPrompt(propertyDetails);
    const result = await this.openAICallerV2({
      messages: msgs,
      temperature: 0.1,
    });
    return result;
  }

  async formatScrapedWebData(
    rawScrapedData: string,
    existingPropertyData: object,
  ): Promise<Record<string, any>> {
    const msgs = getWebDataFormatterPrompt(
      rawScrapedData,
      existingPropertyData,
    );
    const result = await this.openAICallerV2({
      messages: msgs,
      temperature: 0.1,
    });
    return result as Record<string, any>;
  }

  async formatScrapedWebDataV2(
    rawCleanedDataStr: string,
  ): Promise<Record<string, any>> {
    const msgs = getWebDataFormatterPromptV2(rawCleanedDataStr);
    const result = await this.openAICallerV2({
      messages: msgs,
      temperature: 0.1,
    });
    return result as Record<string, any>;
  }

  async formatScrapedOcrData(
    scrapedOcrData: string,
    propertyContext?: OcrPropertyContext,
  ) {
    const msgs = getOcrDataFormatterPrompt(scrapedOcrData, propertyContext);

    const result = await this.openAICallerV2({
      messages: msgs,
      temperature: 0.1,
    });
    return result as Record<string, any>;
  }

  async getPropertyDetailsByWebSearch(propertyAddress: {
    address: string;
    county: string;
    city?: string;
  }) {
    const webSearchModel = AppEnv('OPENAI_WEB_SEARCH_MODEL', 'gpt-5-search-preview');
    const converterModel = AppEnv('OPENAI_MODEL', 'gpt-5.4');
   
    // --- Agent 1: Retrieval — 3 focused phases ---
   
    console.log('[Agent 1] Phase 1a: domains 1-5');
    const phase1a = await this.openAICallerTextWithWebSearch({
      model: webSearchModel,
      messages: getWebSearchPhase1Prompt(propertyAddress, REQUIRED_PROPERTY_RESEARCH_SOURCES.slice(0, 5)),
    });
   
    await new Promise<void>((resolve) => setTimeout(resolve, 10_000));

    console.log('[Agent 1] Phase 1b: domains 6-10');
    const phase1b = await this.openAICallerTextWithWebSearch({
      model: webSearchModel,
      messages: getWebSearchPhase1Prompt(propertyAddress, REQUIRED_PROPERTY_RESEARCH_SOURCES.slice(5)),
    });
   
    await new Promise<void>((resolve) => setTimeout(resolve, 10_000));

    console.log('[Agent 1] Phase 2/3: discovery + external sources');
    const phase23 = await this.openAICallerTextWithWebSearch({
      model: webSearchModel,
      messages: getWebSearchPhase23Prompt(propertyAddress),
    });
   
    const rawResearchText = [phase1a, phase1b, phase23].join('\n\n');
   
    console.log('[Agent 1] Raw research text:', rawResearchText);
   
    // --- Agent 2: JSON Conversion (unchanged) ---
    const converterMsgs = getWebSearchJsonConverterPrompt(rawResearchText);
    const converterResponse = await this.client.chat.completions.create({
      model: converterModel,
      messages: converterMsgs,
      response_format: { type: 'json_object' },
      temperature: 0.0,
    });
    const jsonText = converterResponse.choices[0].message?.content?.trim() || '{}';
   
    try {
      return JSON.parse(jsonText) as Record<string, any>;
    } catch (err) {
      console.error('[Agent 2] JSON parse error:', err);
      return {
        error: 'Failed to parse JSON from converter agent',
        raw_response: jsonText,
      };
    }
  }
  private normalizeSpokenPunctuation(text: string): string {
    return text
      .replace(/\u2014/g, ', ') // em dash
      .replace(/\u2013/g, ' - '); // en dash
  }

  /** Narrative part only (strip trailing SOURCES: block). */
  private researchBodyWithoutSources(text: string): string {
    const idx = text.search(/\nSOURCES:\s*/i);
    if (idx === -1) return text.trim();
    return text.slice(0, idx).trim();
  }

  /**
   * Parse `SOURCES:` bullets: `- Title | https://...` or
   * `- Title | https://... | excerpt` (excerpt optional; supports multiple `|` in title).
   */
  private parseSourcesFromResearchBlock(raw: string): FreeFormWebSearchSource[] {
    const idx = raw.search(/\nSOURCES:\s*/i);
    if (idx === -1) return [];
    const block = raw.slice(idx);
    const lines = block.split(/\r?\n/).slice(1);
    const out: FreeFormWebSearchSource[] = [];
    const seen = new Set<string>();
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('-')) continue;
      const rest = trimmed.slice(1).trim();
      if (/^n\/a\b/i.test(rest)) continue;
      const urlMatch = rest.match(/https?:\/\/[^\s|\])>]+/i);
      if (!urlMatch) continue;
      let url = urlMatch[0].replace(/[)\].,]+$/, '');
      if (!/^https?:\/\//i.test(url)) continue;
      if (seen.has(url)) continue;
      const leftPart = rest.slice(0, urlMatch.index ?? 0);
      const title =
        leftPart
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean)
          .join(' - ') || url;
      const snippetTail = rest
        .slice((urlMatch.index ?? 0) + url.length)
        .replace(/^\s*\|\s*/, '')
        .trim();
      const snippet: string | undefined = snippetTail || undefined;
      seen.add(url);
      out.push({
        title,
        url,
        snippet,
      });
    }
    return out;
  }

  /** Union JSON `sources` with URLs parsed from the raw SOURCES: block (converter often drops some). */
  private mergeWebSourcesWithResearchBlock(
    rawResearchText: string,
    sources: FreeFormWebSearchSource[],
  ): FreeFormWebSearchSource[] {
    const fromBlock = this.parseSourcesFromResearchBlock(rawResearchText);
    if (fromBlock.length === 0) {
      return sources.slice(0, FREE_FORM_WEB_SOURCES_CAP);
    }
    const byUrl = new Map<string, FreeFormWebSearchSource>();
    for (const s of sources) {
      if (s.url) byUrl.set(s.url, s);
    }
    for (const s of fromBlock) {
      const existing = byUrl.get(s.url);
      if (!existing) {
        byUrl.set(s.url, s);
        continue;
      }
      const mergedSnippet =
        (existing.snippet && existing.snippet.trim()) ||
        (s.snippet && s.snippet.trim());
      const mergedTitle =
        existing.title && existing.title !== existing.url
          ? existing.title
          : s.title;
      byUrl.set(s.url, {
        title: mergedTitle || s.title,
        url: s.url,
        snippet: mergedSnippet || undefined,
      });
    }
    return [...byUrl.values()].slice(0, FREE_FORM_WEB_SOURCES_CAP);
  }

  private static readonly CONVERTER_REFUSAL_HINTS = new Set([
    'research notes to convert',
    'send me the research',
    'send me the research text',
    'ideally with a trailing sources',
    'trailing sources:',
    'i do not have any research',
    'no research notes',
    'paste research',
    'nothing to convert',
  ]);

  /** Second-pass model sometimes refuses when retrieval was short / no URLs. */
  private looksLikeConverterRefusal(answer: string): boolean {
    const a = answer.toLowerCase();
    for (const n of OpenaiManagerService.CONVERTER_REFUSAL_HINTS) {
      if (a.includes(n)) return true;
    }
    return false;
  }

  /**
   * ChatGPT-style open web Q&A: retrieval model browses the web, then a
   * structured JSON pass returns markdown answer + source links.
   */
  async freeFormWebSearchChat(
    userQuery: string,
    conversationContext?: string,
  ): Promise<FreeFormWebSearchChatResult> {
    const q = userQuery?.trim() ?? '';
    if (!q) {
      return {
        answer:
          'Please enter a question to search the web. I need a non-empty query.',
        sources: [],
      };
    }

    const webSearchModel = AppEnv(
      'OPENAI_WEB_SEARCH_MODEL',
      'gpt-5-search-api',
    );
    const converterModel = AppEnv('OPENAI_MODEL', 'gpt-5.4');

    const retrievalMsgs = getFreeFormWebSearchRetrievalPrompt(
      q,
      conversationContext?.trim(),
    );
    const retrievalResponse = await this.client.chat.completions.create({
      model: webSearchModel,
      messages: retrievalMsgs,
      max_completion_tokens: FREE_FORM_WEB_RETRIEVAL_MAX_OUTPUT_TOKENS,
    });
    const rawResearchText =
      retrievalResponse.choices[0].message?.content?.trim() || '';

    const converterMsgs =
      getFreeFormWebSearchJsonConverterPrompt(rawResearchText);
    const converterResponse = await this.client.chat.completions.create({
      model: converterModel,
      messages: converterMsgs,
      response_format: { type: 'json_object' },
      temperature: 0.28,
      max_completion_tokens: FREE_FORM_WEB_CONVERTER_MAX_OUTPUT_TOKENS,
    });
    let jsonText = stripMarkdownJsonFence(
      converterResponse.choices[0].message?.content?.trim() || '{}',
    );

    try {
      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      const answerRaw =
        typeof parsed.answer === 'string' ? parsed.answer : rawResearchText;
      let answer = this.normalizeSpokenPunctuation(answerRaw);
      const sourcesRaw = parsed.sources;
      let sources: FreeFormWebSearchSource[] = [];
      if (Array.isArray(sourcesRaw)) {
        for (const row of sourcesRaw) {
          if (!row || typeof row !== 'object') continue;
          const o = row as Record<string, unknown>;
          const url = typeof o.url === 'string' ? o.url.trim() : '';
          if (!url || !/^https?:\/\//i.test(url)) continue;
          sources.push({
            title:
              typeof o.title === 'string' && o.title.trim()
                ? o.title.trim()
                : url,
            url,
            snippet:
              typeof o.snippet === 'string' ? o.snippet.trim() : undefined,
          });
        }
      }

      if (
        this.looksLikeConverterRefusal(answer) &&
        rawResearchText.trim().length > 0
      ) {
        let body = this.researchBodyWithoutSources(rawResearchText);
        if (!body) body = rawResearchText.trim();
        answer = this.normalizeSpokenPunctuation(body);
        const fromBlock = this.parseSourcesFromResearchBlock(rawResearchText);
        sources = fromBlock.length > 0 ? fromBlock : sources;
      }

      sources = this.mergeWebSourcesWithResearchBlock(rawResearchText, sources);

      return { answer, sources };
    } catch (err) {
      this.logger.warn(
        'freeFormWebSearchChat JSON parse or merge failed; falling back to raw retrieval',
        err as Error,
      );
      return {
        answer: this.normalizeSpokenPunctuation(
          rawResearchText || 'Unable to structure web search results.',
        ),
        sources: [],
      };
    }
  }

  async getPropertyDetailsLaymenSummary(
    propertyContext: PropertyResearchContext,
  ) {
    const msgs = getPropertyResearchPrompt(propertyContext);
    const webSearchModel = AppEnv(
      'OPENAI_WEB_SEARCH_MODEL',
      'gpt-5-search-api',
    );
    const result = await this.openAICallerForWebSearchByChat({
      messages: msgs,
      model: webSearchModel,
    });
    return result as Record<string, any>;
  }

  async getPropertySwotAnalysis(
    propertyData: string,
    instructions?: string,
    existingSwotData?: SwotDataDTO,
  ): Promise<Record<string, any>> {
    const msgs = getPropertySwotAnalysisPrompt(
      propertyData,
      instructions,
      existingSwotData,
    );
    const result = await this.openAICallerV2({
      messages: msgs,
      temperature: 0.1,
    });
    return result as Record<string, any>;
  }

  private async openAICallerV2(
    payload: OpenAICallerV2Request,
  ): Promise<object> {
    const model = payload.model
      ? payload.model
      : AppEnv('OPENAI_MODEL', 'gpt-5.4');
    const temperature = payload.temperature ?? 0.2;

    try {
      const response = await this.client.chat.completions.create({
        model,
        messages: payload.messages,
        temperature,
      });

      const raw = stripMarkdownJsonFence(
        response.choices[0].message?.content?.trim() || '',
      );

      try {
        return JSON.parse(raw);
      } catch (err) {
        this.logger.warn('openAICallerV2 JSON parse failed', err as Error);
        return {
          error: 'Failed to parse JSON',
          raw_response: raw,
        };
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.warn(`OpenAI API error: ${msg}`);
      return {
        error: 'OpenAI API call failed',
        details: msg,
      };
    }
  }
  // //had to create this because we want to return markdown from prompt and dont want to parse markdown because
  // //the tables werent rendering correctly
  // private async openAICallerForWebSearchByChat(
  //   payload: OpenAICallerForWebSearchRequest,
  // ): Promise<object> {
  //   const model = payload.model
  //     ? payload.model
  //     : AppEnv('OPENAI_MODEL', 'gpt-5.4');

  //   try {
  //     const response = await this.client.chat.completions.create({
  //       model,
  //       messages: payload.messages,
  //       response_format: { type: 'json_object' },
  //     });

  //     const raw = stripMarkdownJsonFence(
  //       response.choices[0].message?.content?.trim() || '',
  //     );

  //     return { response: raw };
  //   } catch (e) {
  //     throw new Error(e instanceof Error ? e.message : String(e));
  //   }
  // }

  private async openAICallerTextWithWebSearch(
    payload: OpenAICallerV2Request,
  ): Promise<string> {
    const model = payload.model
      ? payload.model
      : AppEnv('OPENAI_WEB_SEARCH_MODEL', 'gpt-5-search-api');

    const makeRequest = (withTool: boolean) => {
      const req: any = {
        model,
        messages: payload.messages,
      };
      if (withTool) {
        req.tools = [{ type: 'web_search_preview' }];
        req.tool_choice = 'auto';
      }
      return req;
    };

    let response: any;
    try {
      response = await this.client.chat.completions.create(makeRequest(true));
    } catch {
      response = await this.client.chat.completions.create(makeRequest(false));
    }

    let raw = response.choices?.[0]?.message?.content?.trim() || '';
    if (raw.startsWith('```')) {
      raw = raw
        .replace(/^```(json)?/i, '')
        .replace(/```$/, '')
        .trim();
    }
    return raw;
  }
  //had to create this because we want to return markdown from prompt and dont want to parse markdown because
  //the tables werent rendering correctly
  private async openAICallerForWebSearchByChat(
    payload: OpenAICallerForWebSearchRequest,
  ): Promise<object> {
    const model = payload.model
      ? payload.model
      : AppEnv('OPENAI_MODEL', 'gpt-5.4');

    try {
      const response = await this.client.chat.completions.create({
        model,
        messages: payload.messages,
        response_format: { type: 'json_object' },
      });

      let raw = response.choices[0].message?.content?.trim() || '';

      // Strip ``` fences if any
      if (raw.startsWith('```')) {
        raw = raw
          .replace(/^```(json)?/i, '')
          .replace(/```$/, '')
          .trim();
      }

      // Just return it as-is, no JSON.parse needed
      return { response: raw };
    } catch (e) {
      throw new Error(e instanceof Error ? e.message : String(e));
    }
  }

  async getCoreValuesCleaned(core:PropertyDetailCoreResponse) {
    const model =  AppEnv('OPENAI_MODEL', 'gpt-5.4');
    const temperature = 0.2;
    const msgs = getCoreValuesCleanedPrompt(
      core
    );

  try {
    const response = await this.client.chat.completions.create({
      model,
      messages: msgs,
      temperature,
    });

    let raw = response.choices[0].message?.content?.trim() || '';

    // ---- Strip ``` or ```json fences ----
    if (raw.startsWith('```')) {
      raw = raw
        .replace(/^```(json)?/i, '')
        .replace(/```$/, '')
        .trim();
    }

    // ---- Try to parse JSON ----
    try {
      return JSON.parse(raw);
    } catch (err) {
      console.error('JSON parse error:', err);
      return {
        error: 'Failed to parse JSON',
        raw_response: raw,
      };
    }
  } catch (error: any) {
    console.error('OpenAI API error:', error);
    return {
      error: 'OpenAI API call failed',
      details: error?.message || String(error),
    };
  }
  }
}
