export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenAICallerV2Request {
  model?: string; // default gpt-4o
  messages: ChatMessage[];
  temperature?: number; // default 0.2
}
export interface OpenAICallerForWebSearchRequest {
  model: string;
  messages: ChatMessage[];
}

export interface OcrPropertyContext {
  parcelId?: string;
  latitude?: string;
  longitude?: string;
  address?: string;
  county?: string;
}

/** Disambiguation context for live web property research (same fields as OCR context). */
export interface WebSearchPropertyContext {
  parcelId?: string;
  latitude?: string;
  longitude?: string;
  address?: string;
  county?: string;
}
