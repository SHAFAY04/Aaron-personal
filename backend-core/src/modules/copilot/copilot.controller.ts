import {
  All,
  Controller,
  HttpException,
  Logger,
  OnModuleInit,
  Req,
  Res,
} from '@nestjs/common';
import {
  CopilotRuntime,
  copilotRuntimeNestEndpoint,
  OpenAIAdapter,
} from '@copilotkit/runtime';
import type { Request, Response } from 'express';
import OpenAI from 'openai';
import { BuiltInAgent, defineTool } from '@copilotkitnext/agent';
import { z } from 'zod';
import { AppEnv } from 'src/helpers/env.helper';
import {
  buildKnowledgeBaseAskApiResponse,
  formatKnowledgeBaseCopilotToolMarkdown,
} from './knowledge-base-ask-api';
import { copilotRequestAls } from './copilot-request-context';
import {
  COPILOT_RUNTIME_ENDPOINT_PATH,
  COPILOT_RUNTIME_FULL_PATH,
} from './copilot.constants';
import { PropertyMarketContextDocumentService } from 'src/modules/market-context-document/property-market-context-document.service';

/** User explicitly wants uploaded / internal docs while Web Search UI mode is on. */
function questionImpliesDocumentLookup(question: string): boolean {
  return /document|upload|pdf|docx?\b|word\b|offering|(?:^|\s)om\b|memo|deck|attachment|knowledge\s*base|internal\s+file|from\s+(?:the\s+)?(?:upload|files?)|property\s+documents?/i.test(
    question,
  );
}

function toolErrorMessage(e: unknown): string {
  if (e instanceof HttpException) {
    const r = e.getResponse();
    if (typeof r === 'string' && r.trim()) return r.trim();
    if (r && typeof r === 'object') {
      const o = r as Record<string, unknown>;
      if (typeof o.message === 'string' && o.message.trim()) {
        return o.message.trim();
      }
      if (typeof o.error === 'string' && o.error.trim()) {
        return o.error.trim();
      }
      if (o.detail !== undefined) {
        return typeof o.detail === 'string'
          ? o.detail
          : JSON.stringify(o.detail);
      }
    }
  }
  if (e instanceof Error && e.message.trim()) return e.message.trim();
  return 'Document lookup failed.';
}

/**
 * Self-hosted CopilotKit runtime endpoint.
 *
 * IMPORTANT: Do not register server tools via `CopilotRuntime({ actions })`.
 * In @copilotkit/runtime, `getToolsFromActions` wires tools with a no-op
 * `execute`, which breaks the AI SDK tool loop and causes
 * `AI_MissingToolResultsError`. Register tools on `BuiltInAgent` with real
 * `execute` handlers instead (see defineTool below).
 */
@Controller('copilot')
export class CopilotController implements OnModuleInit {
  private readonly logger = new Logger(CopilotController.name);

  private readonly serviceAdapter = new OpenAIAdapter({
    model: AppEnv('OPENAI_MODEL', ''),
    openai: new OpenAI({
      apiKey: AppEnv('OPENAI_API_KEY', ''),
    }),
  });

  private readonly runtime: CopilotRuntime;

  private readonly handler: ReturnType<typeof copilotRuntimeNestEndpoint>;

  constructor(
    private readonly propertyMarketContextDocumentService: PropertyMarketContextDocumentService,
  ) {
    const languageModel = this.serviceAdapter.getLanguageModel?.();
    if (!languageModel) {
      throw new Error(
        'OpenAIAdapter must expose getLanguageModel(); check @copilotkit/runtime version.',
      );
    }

    const lookupMarketContextDocuments = defineTool({
      name: 'lookupMarketContextDocuments',
      description:
        'Search the organization’s uploaded market-context / knowledge-base PDFs and docs (semantic retrieval). ' +
        'Questions may be about **any** geography, deal, or topic those files cover—not only the property open in the UI. ' +
        'Call when the user wants research from **files** (market reports, OMs, brochures, memos, listings, “market context”, pricing in a city, etc.), unless it is a pure greeting/thanks or trivial UI chat. ' +
        'Pass the user question or a concise search query—**never** require an address or listing link before calling; search first. After results: synthesize and cite document names. Raw citations are already relevance-filtered.',
      parameters: z.object({
        question: z
          .string()
          .describe('Natural-language query for semantic document search.'),
      }),
      execute: async ({ question }) => {
        const q = typeof question === 'string' ? question.trim() : '';
        if (!q) {
          return 'No question provided for document lookup.';
        }
        const store = copilotRequestAls.getStore();
        if (
          store?.webSearchOnly &&
          !questionImpliesDocumentLookup(q)
        ) {
          return (
            'Skipped document lookup: **Web Search** is on—answers use the live web and property readables only. ' +
            'Turn off Web Search in the composer to search uploaded documents, or ask explicitly about documents/PDFs/uploads.'
          );
        }
        try {
          const data =
            await this.propertyMarketContextDocumentService.answerQuery(q);
          const built = buildKnowledgeBaseAskApiResponse(data, { userQuery: q });
          return formatKnowledgeBaseCopilotToolMarkdown(built.answer, built.sources);
        } catch (e: unknown) {
          const msg = toolErrorMessage(e);
          return `Could not retrieve from knowledge base: ${msg}`;
        }
      },
    });

    this.runtime = new CopilotRuntime({
      agents: {
        default: new BuiltInAgent({
          model: languageModel,
          tools: [lookupMarketContextDocuments],
          /** Allow tool call → result → assistant reply in one run (default was effectively too tight for multi-tool chats). */
          maxSteps: 25,
        }),
      },
    });

    this.handler = copilotRuntimeNestEndpoint({
      runtime: this.runtime,
      serviceAdapter: this.serviceAdapter,
      endpoint: COPILOT_RUNTIME_FULL_PATH,
    });
  }

  onModuleInit() {
    const model = AppEnv('OPENAI_MODEL', '');
    const key = AppEnv('OPENAI_API_KEY', '');
    if (!key?.trim()) {
      this.logger.warn(
        'OPENAI_API_KEY is missing — CopilotKit /chat requests will fail until it is set.',
      );
    }
    if (!model?.trim()) {
      this.logger.warn(
        'OPENAI_MODEL is missing — OpenAIAdapter has no model; set OPENAI_MODEL in .env.',
      );
    }
  }

  /** CopilotKit writes directly to Express `res`; do not delegate Nest serialization. */
  @All(COPILOT_RUNTIME_ENDPOINT_PATH)
  async copilotkit(
    @Req() req: Request,
    @Res({ passthrough: false }) res: Response,
  ): Promise<void> {
    const headerRaw = req.headers['x-landwise-copilot-mode'];
    const headerVal = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw;
    const webSearchOnly =
      typeof headerVal === 'string' && /^web-only$/i.test(headerVal.trim());

    try {
      await copilotRequestAls.run({ webSearchOnly }, () =>
        this.handler(req, res),
      );
    } catch (err) {
      this.logger.error('CopilotKit runtime handler failed', err as Error);
      if (!res.headersSent) {
        res.status(500).json({
          message:
            err instanceof Error ? err.message : 'CopilotKit runtime error',
        });
      }
    }
  }
}
