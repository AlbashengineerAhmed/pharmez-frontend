import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "../../../../messages/en.json";
import { LoginForm } from "./LoginForm";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: pushMock, refresh: vi.fn() }),
}));

function renderWithProviders(ui: React.ReactNode) {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="en" messages={enMessages} timeZone="Africa/Cairo">
        {ui}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

describe("LoginForm authentication flow", () => {
  it("validates invalid email input and logs in via demo quick access", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    const emailInput = screen.getByLabelText("Email Address");
    await user.clear(emailInput);
    await user.type(emailInput, "invalid-email");

    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(
      await screen.findByText("Please enter a valid email address.")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Pharmacy/i }));
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/pharmacy/dashboard");
    });
  });
});
