"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { useRouter } from "next/navigation";
import type { Locale } from "@/types";
import { usePreferencesStore } from "@/stores/preferences.store";
import enMessages from "../../messages/en.json";
import arMessages from "../../messages/ar.json";

const MESSAGES_MAP: Record<Locale, AbstractIntlMessages> = {
  en: enMessages,
  ar: arMessages,
};

interface LocaleContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  switchLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  dir: "ltr",
  switchLocale: () => {},
});

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const setStoreLocale = usePreferencesStore((s) => s.setLocale);

  useEffect(() => {
    setStoreLocale(locale);
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
      document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    }
  }, [locale, setStoreLocale]);

  const switchLocale = (next: Locale) => {
    setLocaleState(next);
    setStoreLocale(next);
    if (typeof document !== "undefined") {
      document.cookie = `pharmez_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    }
    router.refresh();
  };

  return (
    <LocaleContext.Provider
      value={{
        locale,
        dir: locale === "ar" ? "rtl" : "ltr",
        switchLocale,
      }}
    >
      <NextIntlClientProvider
        locale={locale}
        messages={MESSAGES_MAP[locale]}
        timeZone="Africa/Cairo"
      >
        {children}
      </NextIntlClientProvider>
    </LocaleContext.Provider>
  );
}

export function useAppLocale() {
  return useContext(LocaleContext);
}
