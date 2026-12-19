import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ClientProfile from "@/flows/client/pages/Profile/Profile";
import { profileApi } from "@/services/api";

jest.mock("@/Components", () => ({
  DashboardLayout: ({ children }) => <div data-testid="layout">{children}</div>,
  Cards: ({ children, className }) => <div className={className}>{children}</div>,
  PrimaryButton: ({ text, children, onClick, disabled, type = "button" }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {text || children}
    </button>
  ),
  SecondaryButton: ({ text, children, onClick, disabled, type = "button" }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {text || children}
    </button>
  ),
  TextInput: ({ label, value, onChange, placeholder, id, name, error }) => (
    <div>
      {label && <label htmlFor={id || name}>{label}</label>}
      <input id={id || name} name={name} value={value} onChange={onChange} placeholder={placeholder} />
      {error && <span>{error}</span>}
    </div>
  ),
  Stepper: ({ steps }) => <div>{steps.length} steps</div>,
  Loader: () => <div data-testid="loader">Loading profile...</div>,
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { name: "Acme Client", email: "client@acme.test", role: "client" },
    updateUser: jest.fn(),
  }),
}));

jest.mock("@/services/api", () => ({
  profileApi: {
    getMyProfile: jest.fn(),
    saveClientProfile: jest.fn(),
    uploadLogo: jest.fn(),
    deleteLogo: jest.fn(),
  },
}));

describe("Client Profile regression tests", () => {
  test("loads profile without TDZ ReferenceError and cleans up phone picker listener properly", async () => {
    const user = userEvent.setup();
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    profileApi.getMyProfile.mockResolvedValueOnce({
      account_type: "client",
      client: {
        company_name: "Acme Corp",
        country: "India",
        city: "Pune",
        phone: "+919876543210",
      },
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={["/client-profile/company-info"]}>
        <Routes>
          <Route path="/client-profile/:step" element={<ClientProfile />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId("loader")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByTestId("loader")).not.toBeInTheDocument();
    });

    // Toggle country dial picker to trigger useEffect + country filtering path
    const dialBtn = document.querySelector(".phone-country-trigger");
    if (dialBtn) {
      await user.click(dialBtn);
      const searchInput = document.querySelector(".phone-country-search");
      if (searchInput) {
        await user.type(searchInput, "uni");
      }
    }

    unmount();

    // Verify no React cleanup error ("destroy is not a function") was logged
    const calls = errorSpy.mock.calls.flat().join(" ");
    expect(calls).not.toMatch(/destroy is not a function/i);
    expect(calls).not.toMatch(/Cannot access.*before initialization/i);
    errorSpy.mockRestore();
  });
});
