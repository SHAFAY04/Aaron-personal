// // openai_helper.ts
// import OpenAI from 'openai';

// const client = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY,
// });

// export interface ChatMessage {
//   role: 'system' | 'user' | 'assistant';
//   content: string;
// }

// export interface OpenAICallerV2Request {
//   model?: string; // default gpt-4o
//   messages: ChatMessage[];
//   temperature?: number; // default 0.2
// }

// export async function openAICallerV2(payload: OpenAICallerV2Request) {
//   const model = payload.model || 'gpt-4o';
//   const temperature = payload.temperature ?? 0.2;

//   try {
//     const response = await client.chat.completions.create({
//       model,
//       messages: payload.messages,
//       temperature,
//     });

//     let raw = response.choices[0].message?.content?.trim() || '';

//     // ---- Strip ``` or ```json fences ----
//     if (raw.startsWith('```')) {
//       raw = raw
//         .replace(/^```(json)?/i, '')
//         .replace(/```$/, '')
//         .trim();
//     }

//     // ---- Try to parse JSON ----
//     try {
//       return JSON.parse(raw);
//     } catch (err) {
//       console.error('JSON parse error:', err);
//       return {
//         error: 'Failed to parse JSON',
//         raw_response: raw,
//       };
//     }
//   } catch (error: any) {
//     console.error('OpenAI API error:', error);
//     return {
//       error: 'OpenAI API call failed',
//       details: error?.message || String(error),
//     };
//   }
// }
