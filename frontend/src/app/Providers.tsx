import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import ChatProvider from "../contexts/ChatContext";
import { AuthProvider } from "@/contexts/AuthProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 3,
            staleTime: 1 * 60 * 60 * 1000,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ChatProvider>
          {children}
        </ChatProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
