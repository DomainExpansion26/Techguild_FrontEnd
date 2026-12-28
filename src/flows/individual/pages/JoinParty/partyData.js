// [TechGuild Update: 13-10-2026] Join Party — shared formatting helpers & normalizers (no mock data).

/**
 * "Pune, Maharashtra, India" -> "Pune, India"
 */
export function shortLocation(location = "") {
  const parts = String(location || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length < 2) return location || "";
  return `${parts[0]}, ${parts[parts.length - 1]}`;
}

/** Rank pill tone, keyed by rank letter. */
export const RANK_TONES = {
  S: { bg: "#fef3c7", fg: "#b45309" },
  A: { bg: "#fef3c7", fg: "#b45309" },
  B: { bg: "#dbeafe", fg: "#1d4ed8" },
  C: { bg: "#dcfce7", fg: "#15803d" },
  D: { bg: "#e0e7ff", fg: "#4338ca" },
  E: { bg: "#fef3c7", fg: "#d97706" },
  F: { bg: "#f1f5f9", fg: "#64748b" },
};

export function getInitials(name = "", fallback = "PT") {
  const letters = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return letters || fallback;
}

const PARTY_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LEADER_ROLES = new Set(["leader", "lead", "team_lead", "owner", "party_lead"]);

function looksLikeUuid(value) {
  return PARTY_UUID_RE.test(String(value || "").trim());
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function isLeaderRole(role, memberObj = null) {
  if (memberObj && (memberObj.isLead || memberObj.lead || memberObj.is_lead)) {
    return true;
  }
  const normalized = String(role || "").trim().toLowerCase();
  return LEADER_ROLES.has(normalized);
}

export function formatPartyRole(role) {
  const raw = cleanString(role);
  if (!raw) return "Member";
  const lower = raw.toLowerCase();
  if (LEADER_ROLES.has(lower)) return "Party Lead";
  if (lower === "member") return "Member";
  return raw
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getJwtUserId(token) {
  try {
    const raw = cleanString(token) || (typeof window !== "undefined" ? localStorage.getItem("techguild_token") : "");
    if (!raw || raw === "mock-jwt-token") return "";
    const parts = raw.split(".");
    if (parts.length < 2) return "";
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded));
    return cleanString(payload?.user_id || payload?.sub || payload?.id || "");
  } catch {
    return "";
  }
}

export function extractSelfIdentity({ user, token, profileResponse } = {}) {
  const raw = profileResponse?.data &&
    typeof profileResponse.data === "object" &&
    ("account_type" in profileResponse.data ||
      "individual" in profileResponse.data ||
      "client" in profileResponse.data ||
      "agency" in profileResponse.data)
    ? profileResponse.data
    : (profileResponse?.data ?? profileResponse ?? {});

  const individual = raw?.individual && typeof raw.individual === "object" ? raw.individual : null;
  const nestedUser = raw?.user && typeof raw.user === "object" ? raw.user : null;
  const jwtUserId = getJwtUserId(token);

  const userId =
    cleanString(user?.user_id) ||
    cleanString(user?.id) ||
    cleanString(raw?.user_id) ||
    cleanString(nestedUser?.user_id) ||
    cleanString(nestedUser?.id) ||
    cleanString(individual?.user_id) ||
    jwtUserId ||
    cleanString(raw?.id) ||
    cleanString(individual?.id);

  const selfIds = Array.from(
    new Set(
      [
        user?.user_id,
        user?.id,
        raw?.user_id,
        nestedUser?.user_id,
        nestedUser?.id,
        individual?.user_id,
        jwtUserId,
        raw?.id,
        individual?.id,
      ]
        .map(cleanString)
        .filter(Boolean),
    ),
  );

  const email = cleanString(nestedUser?.email || raw?.email || user?.email).toLowerCase();

  const name =
    cleanString(individual?.full_name) ||
    cleanString(individual?.display_name) ||
    cleanString(individual?.name) ||
    cleanString(nestedUser?.full_name) ||
    cleanString(nestedUser?.display_name) ||
    cleanString(nestedUser?.name) ||
    cleanString(raw?.full_name) ||
    cleanString(raw?.display_name) ||
    cleanString(raw?.name) ||
    cleanString(user?.full_name) ||
    cleanString(user?.display_name) ||
    cleanString(user?.name) ||
    (email ? email.split("@")[0] : "");

  const rawSlug =
    cleanString(individual?.public_url_slug) ||
    cleanString(individual?.slug) ||
    cleanString(individual?.username) ||
    cleanString(nestedUser?.public_url_slug) ||
    cleanString(nestedUser?.slug) ||
    cleanString(nestedUser?.username) ||
    cleanString(raw?.public_url_slug) ||
    cleanString(raw?.slug) ||
    cleanString(raw?.username) ||
    cleanString(user?.public_url_slug) ||
    cleanString(user?.slug) ||
    cleanString(user?.username);

  const safeSlug = rawSlug && !looksLikeUuid(rawSlug) && !rawSlug.includes("@") ? rawSlug.replace(/^@/, "") : "";
  const handle = safeSlug ? `@${safeSlug}` : cleanString(nestedUser?.email || raw?.email || user?.email);

  const title =
    cleanString(individual?.title) ||
    cleanString(individual?.headline) ||
    cleanString(nestedUser?.title) ||
    cleanString(nestedUser?.headline) ||
    cleanString(raw?.title) ||
    cleanString(raw?.headline) ||
    cleanString(user?.title) ||
    cleanString(user?.headline);

  const avatarUrl =
    cleanString(individual?.avatar_url) ||
    cleanString(nestedUser?.avatar_url) ||
    cleanString(raw?.avatar_url) ||
    cleanString(user?.avatar_url) ||
    cleanString(user?.avatar);

  return {
    userId,
    selfIds,
    email,
    name,
    slug: safeSlug,
    handle,
    title,
    avatarUrl,
  };
}

function extractRawMemberFields(m) {
  const userObj = m?.user && typeof m.user === "object" ? m.user : null;
  const profileObj = m?.profile && typeof m.profile === "object" ? m.profile : null;

  const uid = cleanString(m?.user_id || userObj?.id || userObj?.user_id || m?.id);
  const rawRole = cleanString(m?.role || "member") || "member";
  const isLead = isLeaderRole(rawRole, m);

  const rawNameCandidates = [
    m?.full_name,
    m?.display_name,
    m?.name,
    userObj?.full_name,
    userObj?.display_name,
    userObj?.name,
    profileObj?.full_name,
    profileObj?.display_name,
    profileObj?.name,
  ];
  const rawName = rawNameCandidates.map(cleanString).find((val) => val && !looksLikeUuid(val)) || "";

  const slugCandidates = [
    m?.public_url_slug,
    m?.slug,
    m?.username,
    userObj?.public_url_slug,
    userObj?.slug,
    userObj?.username,
    profileObj?.public_url_slug,
    profileObj?.slug,
    profileObj?.username,
  ];
  const rawSlug =
    slugCandidates
      .map(cleanString)
      .find((val) => val && !looksLikeUuid(val) && !val.includes("@")) || "";

  const rawHandleField = cleanString(m?.handle);
  const safeHandleField =
    rawHandleField && !looksLikeUuid(rawHandleField) ? rawHandleField : "";

  const rawEmail = cleanString(m?.email || userObj?.email || profileObj?.email);
  const rawHandle =
    safeHandleField ||
    (rawSlug ? `@${rawSlug.replace(/^@/, "")}` : rawEmail && !looksLikeUuid(rawEmail) ? rawEmail : "");

  const rawPosition =
    cleanString(
      m?.position ||
        m?.title ||
        m?.headline ||
        userObj?.title ||
        userObj?.headline ||
        profileObj?.title ||
        profileObj?.headline,
    ) || "";

  const rawAvatar =
    cleanString(
      m?.avatar_url ||
        m?.avatar ||
        userObj?.avatar_url ||
        profileObj?.avatar_url,
    ) || "";

  return {
    id: cleanString(m?.id) || uid,
    user_id: uid,
    rawEmail: rawEmail.toLowerCase(),
    rawRole,
    isLead,
    rawName,
    rawSlug: rawSlug.replace(/^@/, ""),
    rawHandle,
    rawPosition,
    rawAvatar,
    questsCount:
      typeof m?.quests_count === "number"
        ? m.quests_count
        : typeof m?.active_quests === "number"
          ? m.active_quests
          : null,
    joined_at: m?.joined_at || "",
  };
}

/**
 * Resolves party members with self profile data, optional GET /v1/u/{slug}
 * enrichment (only when a real slug is returned), and clean non-UUID fallbacks.
 */
export async function resolvePartyMembers({ rawMembers = [], selfIdentity = null, fetchPublicProfile = null } = {}) {
  const list = Array.isArray(rawMembers) ? rawMembers : [];
  const selfIdSet = new Set(
    Array.isArray(selfIdentity?.selfIds)
      ? selfIdentity.selfIds.map(String)
      : selfIdentity?.userId
        ? [String(selfIdentity.userId)]
        : [],
  );
  const extracted = list.map((m) => {
    const fields = extractRawMemberFields(m);
    const matchedById = Boolean(fields.user_id && selfIdSet.has(String(fields.user_id)));
    const matchedByEmail = Boolean(
      selfIdentity?.email && fields.rawEmail && fields.rawEmail === selfIdentity.email,
    );
    const isYou = matchedById || matchedByEmail;
    return { ...fields, isYou };
  });

  const enrichedBySlug = new Map();
  if (typeof fetchPublicProfile === "function") {
    const slugsToFetch = Array.from(
      new Set(
        extracted
          .filter((item) => !item.isYou && item.rawSlug && (!item.rawName || !item.rawPosition))
          .map((item) => item.rawSlug),
      ),
    );

    if (slugsToFetch.length > 0) {
      const results = await Promise.allSettled(slugsToFetch.map((slug) => fetchPublicProfile(slug)));
      results.forEach((res, idx) => {
        if (res.status === "fulfilled" && res.value) {
          const payload = res.value?.data ?? res.value;
          if (payload && typeof payload === "object") {
            enrichedBySlug.set(slugsToFetch[idx], payload);
          }
        }
      });
    }
  }

  return extracted.map((item) => {
    const pub = item.rawSlug ? enrichedBySlug.get(item.rawSlug) : null;
    const pubName = cleanString(pub?.full_name || pub?.display_name || pub?.name);
    const pubPosition = cleanString(pub?.title || pub?.headline);
    const pubAvatar = cleanString(pub?.avatar_url);
    const pubSlug = cleanString(pub?.public_url_slug || pub?.slug || pub?.username).replace(/^@/, "");

    const formattedRole = formatPartyRole(item.rawRole);
    const defaultLabel = item.isLead ? "Party Lead" : "Party Member";

    const name = item.isYou
      ? selfIdentity?.name || item.rawName || defaultLabel
      : item.rawName || pubName || defaultLabel;

    const handle = item.isYou
      ? selfIdentity?.handle || item.rawHandle || ""
      : item.rawHandle || (pubSlug ? `@${pubSlug}` : "");

    const position = item.isYou
      ? item.rawPosition || selfIdentity?.title || formattedRole
      : item.rawPosition || pubPosition || formattedRole;

    const avatarUrl = item.isYou
      ? selfIdentity?.avatarUrl || item.rawAvatar || ""
      : item.rawAvatar || pubAvatar || "";

    return {
      id: item.id,
      user_id: item.user_id,
      name,
      initials: getInitials(name, item.isLead ? "PL" : "PM"),
      handle,
      role: formattedRole,
      position,
      avatarUrl,
      isLead: item.isLead,
      isYou: item.isYou,
      questsCount: item.questsCount,
      joined_at: item.joined_at,
    };
  });
}

export function normalizeSkillNames(skills) {
  if (!Array.isArray(skills)) return [];
  return skills
    .map((s) => (typeof s === "string" ? s : s?.skill_name || s?.name || ""))
    .filter(Boolean);
}

export function normalizePartyRecord(raw) {
  if (!raw || typeof raw !== "object") return null;
  const partyObj = raw.party && typeof raw.party === "object" ? raw.party : raw;
  const id = partyObj.id || partyObj._id || "";
  const name = partyObj.name || "Untitled Party";
  const slug = partyObj.slug || "";
  const rawMembers = Array.isArray(raw.members)
    ? raw.members
    : Array.isArray(partyObj.members)
      ? partyObj.members
      : [];
  const rawPortfolio = Array.isArray(raw.portfolio)
    ? raw.portfolio
    : Array.isArray(partyObj.portfolio)
      ? partyObj.portfolio
      : [];
  const rawSkills = Array.isArray(raw.skills)
    ? raw.skills
    : Array.isArray(partyObj.skills)
      ? partyObj.skills
      : [];

  const roster = rawMembers.map((m) => {
    const fields = extractRawMemberFields(m);
    const formattedRole = formatPartyRole(fields.rawRole);
    const memberName = fields.rawName || (fields.isLead ? "Party Lead" : "Party Member");
    return {
      id: fields.id || memberName,
      user_id: fields.user_id,
      name: memberName,
      handle: fields.rawHandle,
      slug: fields.rawSlug,
      role: formattedRole,
      position: fields.rawPosition || formattedRole,
      avatarUrl: fields.rawAvatar,
      lead: fields.isLead,
      isLead: fields.isLead,
      joined_at: fields.joined_at,
      color: "#103ca4",
    };
  });

  const membersCount =
    partyObj.members_count ??
    partyObj.member_count ??
    raw.members_count ??
    raw.member_count ??
    (roster.length > 0 ? roster.length : 0);

  return {
    id,
    name,
    initials: getInitials(name),
    slug,
    tag: partyObj.tag || (slug ? `@${String(slug).replace(/^@/, "")}` : ""),
    category: partyObj.category || "",
    location: partyObj.location || "",
    rank: partyObj.rank || "",
    verified: Boolean(partyObj.verified),
    active: partyObj.is_active !== undefined ? Boolean(partyObj.is_active) : partyObj.active !== undefined ? Boolean(partyObj.active) : true,
    isHiring: Boolean(partyObj.is_hiring ?? partyObj.isHiring),
    rating: partyObj.rating ?? null,
    reviewCount: partyObj.review_count ?? 0,
    members: membersCount,
    memberLimit: partyObj.member_limit ?? 5,
    projects: partyObj.projects_count ?? 0,
    success: partyObj.success_rate ?? null,
    activeQuests: partyObj.active_quests ?? 0,
    trustPoints: partyObj.trust_points ?? null,
    guildId: partyObj.guild_id || id || "",
    since: partyObj.created_at
      ? new Date(partyObj.created_at).toLocaleDateString(undefined, { month: "short", year: "numeric" })
      : "",
    createdDate: partyObj.created_at
      ? new Date(partyObj.created_at).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "",
    lookingFor: Array.isArray(partyObj.looking_for) ? partyObj.looking_for : [],
    skills: normalizeSkillNames(rawSkills),
    portfolio: rawPortfolio,
    roster,
    reviews: Array.isArray(partyObj.reviews) ? partyObj.reviews : [],
    about: partyObj.description || "",
    aboutMore: "",
    visibility: partyObj.visibility || "Public",
    communication: partyObj.communication || "In-app Chat",
    availability: partyObj.is_hiring ? "Hiring / Open to Quests" : "Open to Quests",
    avatarColor: "#103ca4",
    logoUrl: partyObj.logo_url || "",
    bannerUrl: partyObj.banner_url || "",
  };
}
