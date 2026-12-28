
import { apiClient } from "@/services/api";
import { ENDPOINTS } from "@/services/api/endpoints";

/**
 * Convert supplied data into FormData.
 * If FormData is already provided, reuse it without modifying it.
 */
const toFormData = (data) => {
  if (data instanceof FormData) {
    return data;
  }

  const formData = new FormData();

  if (!data || typeof data !== "object") {
    return formData;
  }

  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    if (value instanceof Blob) {
      formData.append(key, value);
    } else if (typeof value === "object") {
      formData.append(key, JSON.stringify(value));
    } else {
      formData.append(key, String(value));
    }
  });

  return formData;
};

/**
 * Save verification record ID when returned by backend.
 */
const saveVerificationRecordId = (response, type) => {
  const recordId = response?.verification_record_id;

  if (!recordId) {
    return;
  }

  try {
    sessionStorage.setItem(
      "techguild_verification_record_id",
      recordId
    );

    sessionStorage.setItem(
      `techguild_${type}_record_id`,
      recordId
    );

    localStorage.setItem(
      "techguild_verification_record_id",
      recordId
    );
  } catch (error) {
    console.warn(
      "Unable to save verification record ID:",
      error
    );
  }
};

export const verificationApi = {
  // ============================================
  // 1. Overall verification status
  // ============================================
  getStatus: async () => {
    try {
      return await apiClient.get(ENDPOINTS.VERIFICATION.STATUS);
    } catch (err) {
      const status = err?.status ?? err?.response?.status;
      const rawDetail = [
        err?.message,
        err?.data?.detail,
        err?.data?.message,
        err?.response?.data?.detail,
        err?.response?.data?.message,
      ]
        .filter((v) => typeof v === "string")
        .join(" ")
        .toLowerCase();

      if (
        (status === 400 || status === 404) &&
        rawDetail.includes("verification record not found")
      ) {
        return {
          status: "not_started",
          verification_status: "not_started",
          is_verified: false,
          verified: false,
        };
      }
      throw err;
    }
  },

  // ============================================
  // 2. Identity verification status
  // ============================================
  getIdentityStatus: async () => {
    return apiClient.get(
      ENDPOINTS.VERIFICATION.IDENTITY_STATUS
    );
  },

  // ============================================
  // 3. Submit identity verification
  // ============================================
  submitIdentity: async (data) => {
    const formData = toFormData(data);

    const response = await apiClient.upload(
      ENDPOINTS.VERIFICATION.IDENTITY_SUBMIT,
      formData
    );

    saveVerificationRecordId(
      response,
      "identity"
    );

    return response;
  },

  // ============================================
  // 4. Submit business verification
  // ============================================
  submitBusiness: async (data) => {
    // FIX: formData is declared locally.
    const formData = toFormData(data);

    const response = await apiClient.upload(
      ENDPOINTS.VERIFICATION.BUSINESS_SUBMIT,
      formData
    );

    saveVerificationRecordId(
      response,
      "business"
    );

    return response;
  },

  // ============================================
  // 5. Resubmit verification
  // ============================================
  resubmit: async (recordId, data) => {
    if (!recordId) {
      throw new Error(
        "Verification record ID is required."
      );
    }

    const formData = toFormData(data);

    return apiClient.upload(
      ENDPOINTS.VERIFICATION.RESUBMIT(recordId),
      formData
    );
  },
};

export default verificationApi;
