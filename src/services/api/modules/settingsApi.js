import { apiClient } from "@/services/api/apiClient";
import { ENDPOINTS } from "@/services/api/endpoints";

function hasValidToken() {
  const token = localStorage.getItem("techguild_token");
  return Boolean(token && token !== "mock-jwt-token");
}

/**
 * Common Settings & Locations API client (matching OpenAPI Common / Settings & Webhooks).
 */
export const settingsApi = {
  hasValidToken,

  // Account Settings (/v1/settings/account)
  getAccountSettings: () => apiClient.get(ENDPOINTS.SETTINGS.ACCOUNT),

  updateAccountPassword: ({ password, new_password, confirm_password }) =>
    apiClient.patch(
      ENDPOINTS.SETTINGS.ACCOUNT,
      {
        password,
        new_password,
        confirm_password,
      },
      {
        validateStatus: (status) => status < 500,
      }
    ),

  deactivateAccount: ({ password, confirmation = true }) =>
    apiClient.post(
      ENDPOINTS.SETTINGS.ACCOUNT_DEACTIVATE,
      {
        password,
        confirmation: Boolean(confirmation),
      },
      {
        validateStatus: (status) => status < 500,
      }
    ),

  deleteAccount: ({ password }) =>
    apiClient.delete(ENDPOINTS.SETTINGS.ACCOUNT, {
      body: { password },
      validateStatus: (status) => status < 500,
    }),

  // Billing Settings (GET /v1/settings/billing)
  getBillingSettings: () => apiClient.get(ENDPOINTS.BILLING.SETTINGS),

  // Privacy Settings (/v1/settings/privacy)
  getPrivacySettings: () => apiClient.get(ENDPOINTS.SETTINGS.PRIVACY),

  updatePrivacySettings: ({ profile_visibility }) =>
    apiClient.patch(ENDPOINTS.SETTINGS.PRIVACY, { profile_visibility }),

  // Session Management (/v1/settings/sessions*)
  getSessions: () => apiClient.get(ENDPOINTS.SETTINGS.SESSIONS),

  signOutOtherSessions: () => apiClient.delete(ENDPOINTS.SETTINGS.SESSIONS_OTHERS),

  revokeSession: (id) => apiClient.delete(ENDPOINTS.SETTINGS.SESSION_DETAIL(id)),

  // Locations (/v1/locations/*)
  getCountries: () => apiClient.get(ENDPOINTS.LOCATIONS.COUNTRIES),

  searchCities: ({ country, q, limit = 10 }) =>
    apiClient.get(ENDPOINTS.LOCATIONS.CITIES, {
      params: { country, q, limit },
    }),
};

export default settingsApi;
