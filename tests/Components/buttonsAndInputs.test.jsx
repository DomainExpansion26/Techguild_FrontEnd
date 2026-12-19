import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PrimaryButton from "@/Components/Button/Primarybutton";
import SecondaryButton from "@/Components/SecondaryButton/SecondaryButton";
import TextInput from "@/Components/Textinput/Textinput";
import PasswordInput from "@/Components/PasswordInput/PasswordInput";
import Dropdown from "@/Components/Dropdown/Dropdown";
import Toggle from "@/Components/Toggle/Toggle";
import TermsCheckbox from "@/Components/TermsCheckbox/TermsCheckbox";
import SearchBar from "@/Components/SearchBar/SearchBar";
import OtpInput from "@/Components/OTPInput/OtpInput";

describe("Buttons and form input components", () => {
  test("PrimaryButton and SecondaryButton handle click, disabled, and loading states", async () => {
    const user = userEvent.setup();
    const onPrimary = jest.fn();
    const onSecondary = jest.fn();

    const { rerender } = render(
      <>
        <PrimaryButton text="Save" onClick={onPrimary} icon={<span>*</span>} iconPosition="left" />
        <SecondaryButton text="Cancel" onClick={onSecondary} icon={<span>x</span>} iconPosition="right" />
      </>
    );

    await user.click(screen.getByRole("button", { name: /Save/i }));
    await user.click(screen.getByRole("button", { name: /Cancel/i }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    expect(onSecondary).toHaveBeenCalledTimes(1);

    rerender(<PrimaryButton text="Saving" loading onClick={onPrimary} />);
    const loadingBtn = screen.getByRole("button", { name: /Saving/i });
    expect(loadingBtn).toBeDisabled();
    await user.click(loadingBtn);
    expect(onPrimary).toHaveBeenCalledTimes(1);
  });

  test("TextInput renders label, required star, error message, and accepts input", async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();

    render(
      <TextInput
        name="email"
        label="Email Address"
        required
        placeholder="you@example.com"
        value=""
        onChange={handleChange}
        error="Invalid email"
      />
    );

    const input = screen.getByLabelText(/Email Address/i);
    expect(input).toBeRequired();
    expect(screen.getByText("Invalid email")).toBeInTheDocument();
    await user.type(input, "a");
    expect(handleChange).toHaveBeenCalled();
  });

  test("PasswordInput toggles password visibility and links label to input", async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();

    render(
      <PasswordInput
        label="Password"
        placeholder="Enter password"
        value="secret"
        onChange={handleChange}
      />
    );

    const input = screen.getByPlaceholderText("Enter password");
    expect(input).toHaveAttribute("type", "password");

    const toggleBtn = screen.getByRole("button", { name: /Show password/i });
    await user.click(toggleBtn);
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: /Hide password/i })).toBeInTheDocument();

    // Label accessibility check
    expect(screen.getByLabelText("Password")).toBe(input);
  });

  test("Dropdown normalizes string/object options, handles selection and errors", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Dropdown
        name="category"
        label="Category"
        placeholder="Choose category"
        value=""
        onChange={onChange}
        options={["Design", { value: "dev", label: "Development" }]}
        error="Required field"
      />
    );

    const select = screen.getByLabelText("Category");
    expect(screen.getByText("Required field")).toBeInTheDocument();
    await user.selectOptions(select, "dev");
    expect(onChange).toHaveBeenCalled();
  });

  test("Toggle invokes callback only when enabled and reflects aria-checked", async () => {
    const user = userEvent.setup();
    const onToggle = jest.fn();

    const { rerender } = render(
      <Toggle active={false} onChange={onToggle} ariaLabel="Email alerts" />
    );

    const sw = screen.getByRole("switch", { name: "Email alerts" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    await user.click(sw);
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(<Toggle active={true} disabled onChange={onToggle} ariaLabel="Email alerts" />);
    const disabledSw = screen.getByRole("switch", { name: "Email alerts" });
    expect(disabledSw).toHaveAttribute("aria-checked", "true");
    expect(disabledSw).toBeDisabled();
    await user.click(disabledSw);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  test("TermsCheckbox renders links and handles checkbox change", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <TermsCheckbox
        checked={false}
        onChange={onChange}
        userAgreementLink="/terms"
        privacyPolicyLink="/privacy-policy"
      />
    );

    expect(screen.getByRole("link", { name: /User Agreement/i })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: /Privacy Policy/i })).toHaveAttribute("href", "/privacy-policy");
    await user.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("SearchBar calls onSearch on Enter", () => {
    const onSearch = jest.fn();
    render(<SearchBar value="React" onChange={() => {}} onSearch={onSearch} />);

    const input = screen.getByRole("textbox");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSearch).toHaveBeenCalledWith("React");
  });

  test("OtpInput supports digit entry, rejecting non-digits, paste, and Enter", () => {
    const onChange = jest.fn();
    const onEnter = jest.fn();

    render(
      <OtpInput
        values={["", "", "", "", "", ""]}
        onChange={onChange}
        onEnter={onEnter}
      />
    );

    const digits = screen.getAllByRole("textbox");
    expect(digits).toHaveLength(6);

    fireEvent.change(digits[0], { target: { value: "a" } });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(digits[0], { target: { value: "5" } });
    expect(onChange).toHaveBeenCalledWith(["5", "", "", "", "", ""]);

    fireEvent.paste(digits[0], {
      clipboardData: { getData: () => "12-3456" },
    });
    expect(onChange).toHaveBeenCalledWith(["1", "2", "3", "4", "5", "6"]);

    fireEvent.keyDown(digits[5], { key: "Enter" });
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
});
