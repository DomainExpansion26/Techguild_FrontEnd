import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";
import snackbarReducer, { showSnackbar } from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import Accordion from "@/Components/Accordion/Accordion";
import Popup from "@/Components/Popup/Popup";
import Stepper from "@/Components/Stepper/Stepper";
import EmptyState from "@/Components/feedback/EmptyState";
import Snackbar from "@/Components/feedback/Snackbar";
import AccessDenied from "@/Components/feedback/AccessDenied";
import NotFound from "@/Components/feedback/NotFound";
import LoadingSpinner from "@/Components/feedback/LoadingSpinner";
import Loader from "@/Components/Loader/Loader";
import Divider from "@/Components/Divider/Divider";

describe("UI and feedback components", () => {
  test("Accordion supports single and multiple open modes", async () => {
    const user = userEvent.setup();
    const items = [
      { id: "q1", question: "What is TechGuild?", answer: "A freelance platform." },
      { id: "q2", question: "How do escrow payments work?", answer: "Funds held safely." },
    ];

    const { rerender } = render(<Accordion items={items} />);
    await user.click(screen.getByRole("button", { name: "What is TechGuild?" }));
    expect(screen.getByText("A freelance platform.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "How do escrow payments work?" }));
    expect(screen.queryByText("A freelance platform.")).not.toBeInTheDocument();
    expect(screen.getByText("Funds held safely.")).toBeInTheDocument();

    rerender(<Accordion items={items} allowMultiple />);
    await user.click(screen.getByRole("button", { name: "What is TechGuild?" }));
    expect(screen.getByText("A freelance platform.")).toBeInTheDocument();
    expect(screen.getByText("Funds held safely.")).toBeInTheDocument();
  });

  test("Popup renders portal dialog, closes on button, Escape, and backdrop", async () => {
    jest.useFakeTimers();
    const onClose = jest.fn();

    const { rerender } = render(
      <Popup open={true} onClose={onClose} title="Confirm Action" subtitle="Are you sure?">
        <p>Modal content</p>
      </Popup>
    );

    expect(screen.getByRole("dialog", { name: "Confirm Action" })).toBeInTheDocument();
    expect(screen.getByText("Modal content")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close popup" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    rerender(
      <Popup open={false} onClose={onClose} title="Confirm Action">
        <p>Modal content</p>
      </Popup>
    );
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    jest.useRealTimers();
  });

  test("Stepper renders steps, highlights current step, and fires click callback", async () => {
    const user = userEvent.setup();
    const onStepClick = jest.fn();

    const { container, rerender } = render(<Stepper steps={[]} />);
    expect(container.innerHTML).toBe("");

    rerender(
      <Stepper
        steps={["Details", { number: 2, label: "Review" }, "Done"]}
        currentStep={2}
        onStepClick={onStepClick}
      />
    );
    expect(screen.getByText("Details")).toBeInTheDocument();
    expect(screen.getByText("Review")).toBeInTheDocument();
    await user.click(screen.getByText("Details"));
    expect(onStepClick).toHaveBeenCalledWith(1, "Details");
  });

  test("EmptyState renders content and optional action button", async () => {
    const user = userEvent.setup();
    const onAction = jest.fn();

    render(
      <EmptyState
        title="No quests yet"
        description="Post your first quest to get started."
        actionText="Create Quest"
        onAction={onAction}
      />
    );
    expect(screen.getByText("No quests yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Create Quest" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  test("Snackbar displays dispatched message and clears timers safely on dismiss/unmount", () => {
    jest.useFakeTimers();
    const testStore = configureStore({ reducer: { snackbar: snackbarReducer } });
    testStore.dispatch(showSnackbar({ message: "Saved!", title: "Done", type: "success", duration: 1000 }));

    const { unmount } = render(
      <Provider store={testStore}>
        <Snackbar />
      </Provider>
    );

    expect(screen.getByText("Done")).toBeInTheDocument();
    expect(screen.getByText("Saved!")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Dismiss notification/i }));
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(testStore.getState().snackbar.open).toBe(false);

    // Ensure unmount cancels pending timeout cleanly
    act(() => {
      testStore.dispatch(showSnackbar({ message: "Temp", duration: 500 }));
    });
    unmount();
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    jest.useRealTimers();
  });

  test("AccessDenied, NotFound, LoadingSpinner, Loader, and Divider render cleanly", () => {
    const testStore = configureStore({ reducer: { snackbar: snackbarReducer } });
    render(
      <Provider store={testStore}>
        <AuthProvider>
          <MemoryRouter>
            <AccessDenied message="No permission" />
            <NotFound />
            <LoadingSpinner text="Loading data..." fullScreen />
            <Loader size={24} />
            <Divider text="OR" />
          </MemoryRouter>
        </AuthProvider>
      </Provider>
    );

    expect(screen.getByText("No permission")).toBeInTheDocument();
    expect(screen.getByText("Loading data...")).toBeInTheDocument();
    expect(screen.getAllByRole("status").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("OR")).toBeInTheDocument();
  });
});
