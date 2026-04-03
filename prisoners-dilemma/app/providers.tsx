"use client";

import { AbstractWalletProvider } from "@abstract-foundation/agw-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { abstractTestnet } from "@/src/constants/chain";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <AbstractWalletProvider chain={abstractTestnet} queryClient={queryClient}>
      {children}
    </AbstractWalletProvider>
  );
}
