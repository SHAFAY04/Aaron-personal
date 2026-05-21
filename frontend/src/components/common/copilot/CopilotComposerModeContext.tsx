import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type CopilotComposerModeContextValue = {
  webSearchEnabled: boolean;
  setWebSearchEnabled: (enabled: boolean) => void;
};

const CopilotComposerModeContext =
  createContext<CopilotComposerModeContextValue | null>(null);

export function CopilotComposerModeProvider({ children }: { children: ReactNode }) {
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const value = useMemo(
    () => ({ webSearchEnabled, setWebSearchEnabled }),
    [webSearchEnabled],
  );
  return (
    <CopilotComposerModeContext.Provider value={value}>
      {children}
    </CopilotComposerModeContext.Provider>
  );
}

export function useCopilotComposerMode(): CopilotComposerModeContextValue {
  const ctx = useContext(CopilotComposerModeContext);
  if (!ctx) {
    throw new Error(
      'useCopilotComposerMode must be used within CopilotComposerModeProvider',
    );
  }
  return ctx;
}

/** For optional integration when provider is absent (defaults to assistant path). */
export function useCopilotComposerModeOptional(): CopilotComposerModeContextValue | null {
  return useContext(CopilotComposerModeContext);
}

export function useResetCopilotComposerMode() {
  const ctx = useContext(CopilotComposerModeContext);
  return useCallback(() => {
    ctx?.setWebSearchEnabled(false);
  }, [ctx]);
}
