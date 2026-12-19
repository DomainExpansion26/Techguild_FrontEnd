import axios from "axios";

const adapterState = {
  handler: async (config) => ({
    data: { ok: true },
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  }),
};

// Configure global adapter BEFORE apiClient calls axios.create()
axios.defaults.adapter = (config) => adapterState.handler(config);

// Require apiClient & ENDPOINTS after setting default adapter so axiosInstance inherits it
const { apiClient, ApiError, extractErrorMessage, BASE_URL } = require("@/services/api/apiClient");
const { ENDPOINTS } = require("@/services/api/endpoints");

describe("apiClient", () => {
  beforeEach(() => {
    adapterState.handler = async (config) => ({
      data: { ok: true },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    });
  });

  test("ApiError preserves name, message, status, and data", () => {
    const err = new ApiError("Bad input", 422, { field: "email" });
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("ApiError");
    expect(err.message).toBe("Bad input");
    expect(err.status).toBe(422);
    expect(err.data).toEqual({ field: "email" });
  });

  test("extractErrorMessage handles arrays, FastAPI detail, strings, and status fallbacks", () => {
    expect(
      extractErrorMessage({ errors: [{ message: "Email invalid" }, { msg: "Too short" }] }, 400)
    ).toBe("Email invalid. Too short");

    expect(
      extractErrorMessage({ detail: [{ msg: "Field required" }, "Extra error"] }, 422)
    ).toBe("Field required. Extra error");

    expect(extractErrorMessage({ message: "Custom msg" }, 400)).toBe("Custom msg");
    expect(extractErrorMessage({ error: "Error msg" }, 400)).toBe("Error msg");
    expect(extractErrorMessage({ detail: "Detail msg" }, 400)).toBe("Detail msg");
    expect(extractErrorMessage("  Plain string error  ", 500)).toBe("Plain string error");
    expect(
      extractErrorMessage(
        "<!DOCTYPE html><html><head><title>Service Suspended</title></head><body>This service has been suspended.</body></html>",
        503
      )
    ).toBe("This service has been suspended.");
    expect(
      extractErrorMessage("<html><body><script>alert(1)</script></body></html>", 502)
    ).toMatch(/Server error/i);

    expect(extractErrorMessage(null, 400)).toMatch(/Bad request/i);
    expect(extractErrorMessage(null, 401)).toMatch(/Unauthorized/i);
    expect(extractErrorMessage(null, 403)).toMatch(/Forbidden/i);
    expect(extractErrorMessage(null, 404)).toMatch(/not found/i);
    expect(extractErrorMessage(null, 409)).toMatch(/conflict/i);
    expect(extractErrorMessage(null, 422)).toMatch(/Validation failed/i);
    expect(extractErrorMessage(null, 429)).toMatch(/Too many requests/i);
    expect(extractErrorMessage(null, 500)).toMatch(/Server error/i);
    expect(extractErrorMessage(null, 503)).toMatch(/Server error/i);
    expect(extractErrorMessage(null, 418)).toBe("Request failed with status 418");
    expect(extractErrorMessage(null, 0)).toMatch(/Network error/i);
  });

  test("BASE_URL respects VITE_API_BASE_URL in non-dev mode", () => {
    expect(BASE_URL).toBe("https://api.test.local");
  });

  test("injects Bearer token and filters empty query params", async () => {
    localStorage.setItem("techguild_token", "jwt-abc");
    const captured = [];
    adapterState.handler = async (config) => {
      captured.push(config);
      return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
    };

    const res = await apiClient.get("/v1/quests", {
      params: { page: 1, empty: "", skipNull: null, skipUndef: undefined, zero: 0, flag: false },
    });
    expect(res).toEqual({ ok: true });
    expect(captured[0].headers.Authorization).toBe("Bearer jwt-abc");
    expect(captured[0].params.get("page")).toBe("1");
    expect(captured[0].params.get("zero")).toBe("0");
    expect(captured[0].params.get("flag")).toBe("false");
    expect(captured[0].params.has("empty")).toBe(false);
    expect(captured[0].params.has("skipNull")).toBe(false);
    expect(captured[0].params.has("skipUndef")).toBe(false);
  });

  test("does not inject legacy mock-jwt-token and respects explicit Authorization header", async () => {
    localStorage.setItem("techguild_token", "mock-jwt-token");
    const captured = [];
    adapterState.handler = async (config) => {
      captured.push(config);
      return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
    };

    await apiClient.get("/v1/profile");
    expect(captured[0].headers.Authorization).toBeUndefined();

    await apiClient.get("/v1/profile", {
      headers: { Authorization: "Bearer probe-token" },
    });
    expect(captured[1].headers.Authorization).toBe("Bearer probe-token");
  });

  test("supports FormData upload by removing Content-Type and maps DELETE body to data", async () => {
    const captured = [];
    adapterState.handler = async (config) => {
      captured.push(config);
      return { data: { uploaded: true }, status: 200, statusText: "OK", headers: {}, config };
    };

    const fd = new FormData();
    fd.append("file", "hello");
    await apiClient.upload("/v1/profile/avatar", fd);
    expect(captured[0].method).toBe("post");
    expect(captured[0].data).toBe(fd);
    expect(captured[0].headers["Content-Type"]).toBe(false);

    await apiClient.delete("/v1/settings/account", { body: { password: "secret" } });
    expect(captured[1].method).toBe("delete");
    expect(JSON.parse(captured[1].data)).toEqual({ password: "secret" });
  });

  test("normalizes HTTP error, timeout (408), and network error (0) into ApiError", async () => {
    adapterState.handler = async (config) => {
      const err = new Error("Forbidden");
      err.config = config;
      err.response = { status: 403, data: { detail: "Not allowed" } };
      throw err;
    };
    await expect(apiClient.get("/v1/admin/secret")).rejects.toMatchObject({
      name: "ApiError",
      status: 403,
      message: "Not allowed",
    });

    adapterState.handler = async (config) => {
      const err = new Error("timeout of 5000ms exceeded");
      err.code = "ECONNABORTED";
      err.config = config;
      throw err;
    };
    await expect(apiClient.get("/v1/slow")).rejects.toMatchObject({
      name: "ApiError",
      status: 408,
    });

    adapterState.handler = async (config) => {
      const err = new Error("Network Error");
      err.config = config;
      throw err;
    };
    await expect(apiClient.get("/v1/offline")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
    });
  });

  test("401 without refresh token clears auth session and dispatches auth_expired", async () => {
    localStorage.setItem("techguild_token", "expired-token");
    localStorage.setItem("techguild_user", JSON.stringify({ name: "Test" }));
    const expiredListener = jest.fn();
    window.addEventListener("techguild:auth_expired", expiredListener);

    adapterState.handler = async (config) => {
      const err = new Error("Unauthorized");
      err.config = config;
      err.response = { status: 401, data: { message: "Token expired" } };
      throw err;
    };

    try {
      await expect(apiClient.get("/v1/profile")).rejects.toMatchObject({
        name: "ApiError",
        status: 401,
      });
      expect(localStorage.getItem("techguild_token")).toBeNull();
      expect(localStorage.getItem("techguild_user")).toBeNull();
      expect(expiredListener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener("techguild:auth_expired", expiredListener);
    }
  });

  test("401 with refresh token refreshes once, queues concurrent requests, and retries", async () => {
    localStorage.setItem("techguild_token", "expired-token");
    localStorage.setItem("techguild_refresh_token", "refresh-123");
    const refreshSpy = jest.spyOn(axios, "post").mockResolvedValue({
      data: { access_token: "fresh-token", expires_in: 3600 },
    });

    let callCount = 0;
    adapterState.handler = async (config) => {
      callCount += 1;
      if (config.headers.Authorization === "Bearer expired-token") {
        const err = new Error("Unauthorized");
        err.config = config;
        err.response = { status: 401, data: { message: "Expired" } };
        throw err;
      }
      return {
        data: { url: config.url, auth: config.headers.Authorization },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    try {
      const [r1, r2] = await Promise.all([
        apiClient.get("/v1/profile"),
        apiClient.get("/v1/quests"),
      ]);
      expect(refreshSpy).toHaveBeenCalledTimes(1);
      expect(refreshSpy).toHaveBeenCalledWith(
        `${BASE_URL}${ENDPOINTS.AUTH.REFRESH_TOKEN}`,
        { refresh_token: "refresh-123" },
        expect.objectContaining({ withCredentials: true })
      );
      expect(localStorage.getItem("techguild_token")).toBe("fresh-token");
      expect(r1.auth).toBe("Bearer fresh-token");
      expect(r2.auth).toBe("Bearer fresh-token");
      expect(callCount).toBe(4);
    } finally {
      refreshSpy.mockRestore();
    }
  });

  test("401 when refresh endpoint fails clears session and rejects queued requests", async () => {
    localStorage.setItem("techguild_token", "expired-token");
    localStorage.setItem("techguild_refresh_token", "bad-refresh");
    const expiredListener = jest.fn();
    window.addEventListener("techguild:auth_expired", expiredListener);

    const refreshSpy = jest.spyOn(axios, "post").mockRejectedValue(new Error("Refresh rejected"));
    adapterState.handler = async (config) => {
      const err = new Error("Unauthorized");
      err.config = config;
      err.response = { status: 401, data: { message: "Expired" } };
      throw err;
    };

    try {
      await expect(apiClient.get("/v1/profile")).rejects.toMatchObject({
        name: "ApiError",
        status: 401,
        message: "Session expired. Please sign in again.",
      });
      expect(localStorage.getItem("techguild_token")).toBeNull();
      expect(localStorage.getItem("techguild_refresh_token")).toBeNull();
      expect(expiredListener).toHaveBeenCalledTimes(1);
    } finally {
      refreshSpy.mockRestore();
      window.removeEventListener("techguild:auth_expired", expiredListener);
    }
  });
});
