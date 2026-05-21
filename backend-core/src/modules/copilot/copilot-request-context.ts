import { AsyncLocalStorage } from 'async_hooks';

export type CopilotRequestContext = {
  /** When true, server skips knowledge-base document tool unless query implies documents. */
  webSearchOnly: boolean;
};

export const copilotRequestAls = new AsyncLocalStorage<CopilotRequestContext>();
