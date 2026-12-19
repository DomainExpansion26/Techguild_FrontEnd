import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import Home from "@/flows/landing/pages/Home/Home";
import About from "@/flows/landing/pages/About/About";
import Features from "@/flows/landing/pages/Features/Features";
import Pricing from "@/flows/landing/pages/Pricing/pricing";
import PrivacyPolicy from "@/flows/landing/pages/Privacy/privacy";
import TermsOfService from "@/flows/landing/pages/Terms/terms";
import SecurityPage from "@/flows/landing/pages/Security/security";
import ComingSoon from "@/flows/auth/pages/ComingSoon/ComingSoon";
import { GUIDE_TOPICS, findGuideTopicBySlug } from "@/flows/landing/pages/Guides/guideTopics";

function renderLanding(ui) {
  const store = configureStore({ reducer: { snackbar: snackbarReducer } });
  return render(
    <Provider store={store}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </Provider>
  );
}

describe("Landing module pages & guide topics", () => {
  test("guideTopics exports valid topics and lookup helper", () => {
    expect(Array.isArray(GUIDE_TOPICS)).toBe(true);
    expect(GUIDE_TOPICS.length).toBeGreaterThan(0);
    const first = GUIDE_TOPICS[0];
    if (typeof findGuideTopicBySlug === "function") {
      expect(findGuideTopicBySlug(first.slug)).toBeTruthy();
      expect(findGuideTopicBySlug("non-existent-slug-xyz")).toBeFalsy();
    }
  });

  test("renders Home, About, Features, Pricing, Legal, and ComingSoon pages", () => {
    const { unmount } = renderLanding(<Home />);
    expect(document.body.textContent.length).toBeGreaterThan(0);
    unmount();

    const r1 = renderLanding(<About />);
    expect(document.body.textContent.length).toBeGreaterThan(0);
    r1.unmount();

    const r2 = renderLanding(<Features />);
    expect(document.body.textContent.length).toBeGreaterThan(0);
    r2.unmount();

    const r3 = renderLanding(<Pricing />);
    expect(document.body.textContent.length).toBeGreaterThan(0);
    r3.unmount();

    const r4 = renderLanding(
      <>
        <PrivacyPolicy />
        <TermsOfService />
        <SecurityPage />
        <ComingSoon title="Soon" subtitle="Stay tuned" />
      </>
    );
    expect(screen.getByText(/Soon is coming soon/i)).toBeInTheDocument();
    expect(screen.getByText("Stay tuned")).toBeInTheDocument();
    r4.unmount();
  });
});
