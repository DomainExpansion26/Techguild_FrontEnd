// TODO: Import { apiClient, ENDPOINTS } from "@/services/api" once billing/payout endpoints are added.

export const payoutMethodApi = {
  // Initiate Card OTP / UPI ₹1 collect / Bank IFSC verification
  initiateVerification: async ({ method, card, upi, bank }) => {
    // TODO: Replace with apiClient.post(ENDPOINTS..., payload)
    void card;
    void upi;
    void bank;
    return { initiated: true, method };
  },

  // Confirm verification (OTP "000000", "fail@...", acct ending "0000" trigger simulated failure)
  verifyMethod: async ({ method, card, upi, bank, otpCode, upiSecondsLeft }) => {
    // TODO: Replace with apiClient.post(ENDPOINTS..., payload)
    await new Promise((resolve) => setTimeout(resolve, 400));

    if (method === "card") {
      if (otpCode === "000000") return { verified: false };
      const last4 = card.cardNumber.replace(/\D/g, "").slice(-4);
      return {
        verified: true,
        methodRecord: {
          id: `card-${last4}-${Date.now()}`,
          category: "card",
          badge: "Card",
          title: `Card •••• ${last4}`,
          displayValue: `Card — ••••${last4}`,
          subtitle: `${card.cardName.trim()} · Exp ${card.expiry}`,
          primary: true,
          verified: true,
          rememberCard: card.rememberCard,
        },
      };
    }

    if (method === "upi") {
      const cleanUpi = upi.upiId.trim();
      if (upiSecondsLeft <= 0 || cleanUpi.toLowerCase().startsWith("fail@")) {
        return { verified: false };
      }
      return {
        verified: true,
        methodRecord: {
          id: `upi-${cleanUpi}-${Date.now()}`,
          category: "upi",
          badge: "UPI",
          title: cleanUpi,
          displayValue: cleanUpi,
          subtitle: `UPI · ${cleanUpi}`,
          primary: true,
          verified: true,
        },
      };
    }

    const accDigits = bank.accountNumber.replace(/\D/g, "");
    if (accDigits.endsWith("0000")) return { verified: false };

    const last4 = accDigits.slice(-4);
    const cleanIfsc = bank.ifscCode.trim().toUpperCase();
    const bankPrefix = cleanIfsc.slice(0, 4);

    return {
      verified: true,
      methodRecord: {
        id: `${bankPrefix.toLowerCase()}-${last4}-${Date.now()}`,
        category: "bank",
        badge: "Bank",
        title: `${bankPrefix} Bank`,
        displayValue: `${bankPrefix} — ••••••${last4}`,
        subtitle: `A/C ••${last4} · IFSC ${cleanIfsc} · ${bank.accountHolder.trim()}`,
        primary: true,
        verified: true,
      },
    };
  },
};

export default payoutMethodApi;