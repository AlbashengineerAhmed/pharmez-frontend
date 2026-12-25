import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "../../../messages/en.json";
import { AiChatWindow } from "./components/AiChatWindow";
import { PrescriptionExtractionPanel } from "./components/AiPrescriptionWorkspace";
import { AiErrorState, AiEmptyState } from "./components/AiStatusPrimitives";
import type { AiPrescriptionAnalysisRecord } from "@/types/ai.types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/ai/chat",
}));

function renderWithIntl(ui: React.ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("Pharmez AI Center Components", () => {
  it("renders empty state and sends a chat message in mock mode", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithIntl(<AiChatWindow />);

    expect(screen.getByText("Start an AI Conversation")).toBeInTheDocument();
    const input = screen.getByPlaceholderText("Ask Pharmez AI...");
    fireEvent.change(input, { target: { value: "Where is my order?" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Where is my order?")).toBeInTheDocument();
    });
  });

  it("renders prescription draft extraction with mandatory pharmacist warning", () => {
    const analysis: AiPrescriptionAnalysisRecord = {
      _id: "rx_1",
      prescriptionId: "p_1",
      pharmacyId: "ph_1",
      fileKey: "private/prescriptions/test.png",
      processingStatus: "needs_review",
      extractedData: {
        documentLanguage: "en",
        extractedText: "Amoxicillin 500mg",
        prescriberName: null,
        patientName: null,
        prescriptionDate: null,
        items: [
          {
            rawText: "Amoxicillin 500mg",
            possibleCatalogMatches: [],
            strengthText: "500mg",
            formText: "Capsule",
            quantityText: "21",
            directionsText: null,
            confidence: 0.72,
            uncertainty: ["Handwritten quantity"],
            requiresManualReview: true,
          },
        ],
        unreadableSections: ["Signature"],
        overallStatus: "needs_review",
      },
      reviewHistory: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    renderWithIntl(<PrescriptionExtractionPanel analysis={analysis} />);
    expect(
      screen.getByText(
        /AI extraction is a draft only\. A qualified pharmacist must verify/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Amoxicillin 500mg")).toBeInTheDocument();
    expect(screen.getByText("Legibility: 72%")).toBeInTheDocument();
  });

  it("renders error and empty states cleanly", () => {
    renderWithIntl(<AiErrorState message="Network timeout" />);
    expect(screen.getByText("Network timeout")).toBeInTheDocument();

    renderWithIntl(
      <AiEmptyState title="Nothing here" description="Try another query" />,
    );
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });
});
