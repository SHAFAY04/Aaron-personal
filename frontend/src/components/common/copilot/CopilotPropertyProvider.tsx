import { CopilotKit } from '@copilotkit/react-core';
import '@copilotkit/react-ui/styles.css';
import Cookies from 'js-cookie';
import { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { env } from '@/lib/env';
import { useCopilotComposerModeOptional } from './CopilotComposerModeContext';

interface CopilotPropertyProviderProps {
  children: React.ReactNode;
}

/**
 * Wraps the Property Detail page with the CopilotKit provider scoped to
 * this route only. CopilotKit (and its CSS bundle) are NOT loaded on any
 * other route.
 *
 * Place this as the outermost wrapper inside `PropertyDetailPage`'s render
 * tree, before calling any useCopilot* hooks or rendering `PropertyCopilotPopup`.
 */
export function CopilotPropertyProvider({ children }: CopilotPropertyProviderProps) {
  const token = Cookies.get('accessToken');
  const composerMode = useCopilotComposerModeOptional();

  const runtimeHeadersRef = useRef<Record<string, string>>({
    'X-Landwise-Copilot-Mode': composerMode?.webSearchEnabled ? 'web-only' : 'assistant',
  });

  const runtimeHeaders = runtimeHeadersRef.current;

  useEffect(() => {
    if (typeof token === 'string' && token.trim()) {
      runtimeHeaders.Authorization = `Bearer ${token.trim()}`;
    } else {
      delete runtimeHeaders.Authorization;
    }
  }, [token, runtimeHeaders]);

  useEffect(() => {
    runtimeHeaders['X-Landwise-Copilot-Mode'] = composerMode?.webSearchEnabled
      ? 'web-only'
      : 'assistant';
  }, [composerMode?.webSearchEnabled, runtimeHeaders]);

  return (
    <CopilotKit
      runtimeUrl={`${env.VITE_API_URL}${env.VITE_COPILOTKIT_RUNTIME_URL}`}
      headers={runtimeHeaders}
      showDevConsole={true}
      onError={({ error }) => {
        const message = String(
          error && typeof error === 'object' && 'message' in error
            ? (error as { message?: string }).message
            : error
        );
        const isRuntimeUnreachable =
          /failed to fetch|network error|load failed|connection refused|net::err/i.test(
            message
          ) ||
          (error instanceof TypeError && message === 'Failed to fetch');

        if (isRuntimeUnreachable) {
          console.warn(
            '[CopilotKit] Runtime unreachable — start backend-core and align VITE_API_URL with APP_PORT (Nest defaults to 3000).',
            error
          );
          if (!import.meta.env.DEV) {
            toast.error('Assistant is temporarily unavailable. Please try again.');
          }
          return;
        }

        console.error('[CopilotKit]', error);
        toast.error(message || 'Assistant request failed.');
      }}
    >
      {children}
    </CopilotKit>
  );
}
