import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  open: false,
  message: "",
  title: null,
  type: "info", // "success" | "error" | "warning" | "info"
  duration: 4000,
};

export const snackbarSlice = createSlice({
  name: "snackbar",
  initialState,
  reducers: {
    showSnackbar: (state, action) => {
      const payload = action.payload;
      const isObj = payload !== null && typeof payload === "object";
      state.open = true;
      state.message = typeof payload === "string" ? payload : (isObj && payload.message) || "";
      state.title = (isObj && payload.title) || null;
      state.type = (isObj && payload.type) || "info";
      state.duration = (isObj && payload.duration) || 4000;
    },
    hideSnackbar: (state) => {
      state.open = false;
    },
  },
});

export const { showSnackbar, hideSnackbar } = snackbarSlice.actions;
export default snackbarSlice.reducer;
