import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useTranslations } from "next-intl";
import { LocaleProvider } from "@/providers/LocaleContext";
import { LanguageSwitcher } from "./LanguageSwitcher";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

function SampleTranslatedHeader() {
  const t = useTranslations("hero");
  return (
    <div>
      <h1>{t("title")}</h1>
      <LanguageSwitcher />
    </div>
  );
}

describe("Arabic RTL & English LTR Localization", () => {
  it("switches locale to Arabic and updates document dir to rtl", async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider initialLocale="en">
        <SampleTranslatedHeader />
      </LocaleProvider>
    );

    expect(document.documentElement.dir).toBe("ltr");
    expect(screen.getByText("Instant Pharmacy Access For You")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch language" }));

    await waitFor(() => {
      expect(document.documentElement.dir).toBe("rtl");
      expect(document.documentElement.lang).toBe("ar");
      expect(
        screen.getByText("وصول فوري إلى صيدليتك الموثوقة")
      ).toBeInTheDocument();
    });
  });
});
