const requireEnv = (key: string): string => {
  const value = import.meta.env[key];
  if (!value) {
    console.warn(`Missing environment variable: ${key}`);
  }
  return (value as string) ?? '';
};

export const env = {
  VITE_API_URL: requireEnv('VITE_API_URL'),
  VITE_APP_NAME: (import.meta.env.VITE_APP_NAME as string) ?? 'Aaron Real Estate',
  VITE_MAPILLARY_TOKEN: (import.meta.env.VITE_MAPILLARY_TOKEN as string) ?? '',
  VITE_S3_BUCKET_NAME: requireEnv('VITE_S3_BUCKET_NAME'),
  /** Self-hosted CopilotKit runtime URL — points to NestJS /copilot/copilotkit. */
  VITE_COPILOTKIT_RUNTIME_URL: requireEnv('VITE_COPILOTKIT_RUNTIME_URL'),
  // VITE_LOGROCKET_APP_ID: requireEnv('VITE_LOGROCKET_APP_ID'),
} as const;
