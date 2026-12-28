import { useEffect, useState } from "react";
import { profileApi } from "@/services/api/modules/profileApi";
import { verificationApi } from "@/services/api/modules/verificationApi";
import { settingsApi } from "@/services/api/modules/settingsApi";

/**
 * Shared real-data loader for Join Party eligibility, user skills, and points.
 * Treats HTTP 400 "verification record not found" from GET /v1/verification/status
 * cleanly as unverified/not started.
 */
export function useEligibilityData() {
  const [mySkills, setMySkills] = useState([]);
  const [pointsData, setPointsData] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState("not_started");
  const [reqStatus, setReqStatus] = useState({
    email: false,
    identity: false,
    profile: false,
    portfolio: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const [profileRes, pointsRes, verificationRes] = await Promise.allSettled([
        profileApi.getProfile(),
        profileApi.getPoints(),
        verificationApi.getStatus(),
      ]);

      if (!active) return;

      const rawProfileRes = profileRes.status === "fulfilled" ? profileRes.value : null;
      const root =
        rawProfileRes?.data &&
        typeof rawProfileRes.data === "object" &&
        ("account_type" in rawProfileRes.data ||
          "individual" in rawProfileRes.data ||
          "client" in rawProfileRes.data ||
          "agency" in rawProfileRes.data)
          ? rawProfileRes.data
          : (rawProfileRes?.data ?? rawProfileRes ?? {});

      const individual =
        root?.individual && typeof root.individual === "object" ? root.individual : null;

      if (Array.isArray(individual?.skills)) {
        setMySkills(individual.skills.filter(Boolean));
      }

      const rawPoints = pointsRes.status === "fulfilled" ? (pointsRes.value?.data ?? pointsRes.value ?? null) : null;
      if (rawPoints && typeof rawPoints === "object") {
        setPointsData(rawPoints);
      }

      const profileEmailVerified =
        root?.email_verified ??
        root?.user?.email_verified ??
        root?.profile?.email_verified ??
        individual?.email_verified;

      let emailVerified = typeof profileEmailVerified === "boolean" ? profileEmailVerified : null;

      if (emailVerified === null && settingsApi.hasValidToken()) {
        try {
          const accountRes = await settingsApi.getAccountSettings();
          if (!active) return;
          const rawAccount = accountRes?.data ?? accountRes;
          if (typeof rawAccount?.email_verified === "boolean") {
            emailVerified = rawAccount.email_verified;
          }
        } catch {
          // Leave unverified when settings endpoint fails
        }
      }

      // 400 / 404 "verification record not found" is treated cleanly as unverified/not started
      let identityVerified = false;
      let resolvedVerificationStatus = "not_started";
      if (verificationRes.status === "fulfilled") {
        const rawVerification = verificationRes.value;
        const verificationData = rawVerification?.data ?? rawVerification ?? {};
        const verificationState = String(
          verificationData?.status ??
            verificationData?.verification_status ??
            "",
        ).toLowerCase();
        resolvedVerificationStatus = verificationState || "not_started";
        identityVerified = Boolean(
          verificationData?.is_verified === true ||
            verificationData?.verified === true ||
            verificationState === "approved" ||
            verificationState === "verified",
        );
      } else if (verificationRes.status === "rejected") {
        const err = verificationRes.reason;
        const errStatus = err?.status ?? err?.response?.status;
        const errDetail = [
          err?.message,
          err?.data?.detail,
          err?.data?.message,
        ]
          .filter((v) => typeof v === "string")
          .join(" ")
          .toLowerCase();
        if (
          (errStatus === 400 || errStatus === 404) &&
          errDetail.includes("verification record not found")
        ) {
          resolvedVerificationStatus = "not_started";
          identityVerified = false;
        }
      }
      setVerificationStatus(resolvedVerificationStatus);

      let profileCompleted = false;
      const pointsProfileComplete = rawPoints?.profile_complete;
      if (typeof root?.profile_complete === "boolean") {
        profileCompleted = root.profile_complete;
      } else if (typeof individual?.profile_complete === "boolean") {
        profileCompleted = individual.profile_complete;
      } else if (typeof pointsProfileComplete === "boolean") {
        profileCompleted = pointsProfileComplete;
      } else if (typeof pointsProfileComplete === "number") {
        profileCompleted = pointsProfileComplete >= 100;
      } else if (typeof root?.profile_complete === "number") {
        profileCompleted = root.profile_complete >= 100;
      } else if (individual) {
        profileCompleted = Boolean(
          individual.headline ||
            individual.bio ||
            (Array.isArray(individual.skills) && individual.skills.length > 0) ||
            individual.terms_confirmed,
        );
      }

      const portfolioAdded = Boolean(
        individual?.portfolio_url && String(individual.portfolio_url).trim(),
      );

      setReqStatus({
        email: Boolean(emailVerified),
        identity: identityVerified,
        profile: profileCompleted,
        portfolio: portfolioAdded,
      });
      setLoading(false);
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  return { reqStatus, verificationStatus, mySkills, pointsData, loading };
}
