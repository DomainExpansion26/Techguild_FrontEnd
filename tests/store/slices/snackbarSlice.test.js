import store from "@/store";
import snackbarReducer, {
  showSnackbar,
  hideSnackbar,
} from "@/store/slices/snackbarSlice";

describe("snackbarSlice & store", () => {
  test("has expected initial state", () => {
    expect(snackbarReducer(undefined, { type: "unknown" })).toEqual({
      open: false,
      message: "",
      title: null,
      type: "info",
      duration: 4000,
    });
  });

  test("showSnackbar accepts string payload", () => {
    const next = snackbarReducer(undefined, showSnackbar("Saved!"));
    expect(next).toEqual({
      open: true,
      message: "Saved!",
      title: null,
      type: "info",
      duration: 4000,
    });
  });

  test("showSnackbar accepts full object payload", () => {
    const next = snackbarReducer(
      undefined,
      showSnackbar({
        message: "Payment complete",
        title: "Success",
        type: "success",
        duration: 2500,
      })
    );
    expect(next).toEqual({
      open: true,
      message: "Payment complete",
      title: "Success",
      type: "success",
      duration: 2500,
    });
  });

  test("showSnackbar safely handles null or undefined payload without crashing", () => {
    const fromNull = snackbarReducer(undefined, showSnackbar(null));
    expect(fromNull.open).toBe(true);
    expect(fromNull.message).toBe("");
    expect(fromNull.title).toBeNull();
    expect(fromNull.type).toBe("info");
    expect(fromNull.duration).toBe(4000);

    const fromUndefined = snackbarReducer(undefined, showSnackbar(undefined));
    expect(fromUndefined.open).toBe(true);
    expect(fromUndefined.message).toBe("");
  });

  test("hideSnackbar sets open to false and store dispatches correctly", () => {
    store.dispatch(showSnackbar({ message: "Hello", type: "warning" }));
    expect(store.getState().snackbar.open).toBe(true);
    expect(store.getState().snackbar.message).toBe("Hello");

    store.dispatch(hideSnackbar());
    expect(store.getState().snackbar.open).toBe(false);
  });
});
