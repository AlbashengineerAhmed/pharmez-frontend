"use client";

import React, { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import type { Locale } from "@/types";
import { LocaleProvider, useAppLocale } from "./LocaleContext";
import { NotificationSocketBridge } from "./NotificationSocketBridge";
import { authApi, cartApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { CartConflictModal } from "@/features/cart/components/CartConflictModal";

function SessionAndCartHydrator() {
  const setUser = useAuthStore((s) => s.setUser);
  const setCartItems = useCartStore((s) => s.setCartItems);

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const { user } = await authApi.getSession();
        if (!mounted) return;
        setUser(user);
        if (user) {
          try {
            const cartItems = await cartApi.getCart();
            if (mounted) setCartItems(cartItems);
          } catch {
            // Keep existing cart on transient errors
          }
        } else if (isMockApiMode()) {
          const cartItems = await cartApi.getCart();
          if (mounted) setCartItems(cartItems);
        }
      } catch {
        if (mounted) setUser(null);
      }
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, [setUser, setCartItems]);

  return null;
}

function ThemedToaster() {
  const { dir } = useAppLocale();
  return (
    <Toaster
      position={dir === "rtl" ? "top-left" : "top-right"}
      richColors
      closeButton
      dir={dir}
    />
  );
}

export function AppProviders({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider initialLocale={initialLocale}>
        <SessionAndCartHydrator />
        <NotificationSocketBridge />
        {children}
        <CartConflictModal />
        <ThemedToaster />
      </LocaleProvider>
    </QueryClientProvider>
  );
}
