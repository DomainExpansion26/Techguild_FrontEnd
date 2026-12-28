// [TechGuild Update: 14-10-2026] Party Lead dashboard — aligned to documented /v1/parties/* APIs
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  DashboardLayout,
  Cards,
  Dropdown,
  PrimaryButton,
  SecondaryButton,
  Popup,
  TextInput,
  Loader,
} from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { ScrollArea, PartyTextarea } from "@/flows/shared/party/PartyUi";
import {
  extractSelfIdentity,
  getInitials,
  normalizePartyRecord,
  resolvePartyMembers,
} from "@/flows/individual/pages/JoinParty/partyData";
import { showSnackbar } from "@/store";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { partyApi, getPartyApiError, isPartyUuid } from "@/services/api/modules/partyApi";
import { profileApi } from "@/services/api/modules/profileApi";
import { QUICK_ACTIONS, LEAD_TIPS } from "./partyLeadData";
import "./partylead.css";
import { COLORS } from "@/constants";

const { HEADER, HERO, TABS, MEMBERS: M, INVITES, REQUESTS, ACTIVITY, CHECKLIST: C, BREAKDOWN, INFO, QUICK_ACTIONS: QA, TIPS } =
  APP_STRINGS.PARTY_LEAD;

const TONE = {
  green: "#16a34a",
  blue: "#2563eb",
  amber: "#d97706",
  purple: "#7c3aed",
  red: "#ef4444",
};

const SKILL_EXPERIENCE_OPTIONS = [
  { value: "beginner", label: "Beginner" },
  { value: "mid", label: "Mid" },
  { value: "expert", label: "Expert" },
];

/** Member-slot strip in the hero: filled avatars then dashed placeholders. */
function SlotStack({ confirmed, max }) {
  const limit = max > 0 ? max : 5;
  const empty = Math.max(0, limit - confirmed.length);

  return (
    <div className="pl-slots">
      {confirmed.map((m) => (
        <span
          key={m.id}
          className="pl-slot pl-slot--filled"
          style={{ backgroundColor: m.avatarUrl ? "transparent" : m.color }}
          title={m.name}
        >
          {m.avatarUrl ? <img src={m.avatarUrl} alt={m.name} className="tg-s-b6ey1h" /> : m.initials}
        </span>
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <span key={`empty-${i}`} className="pl-slot pl-slot--empty" aria-hidden="true">
          <Icon name="Plus" size={ICON_SIZES.XS} color={COLORS.slate400} stroke={COLORS.slate400} strokeWidth={2.4} />
        </span>
      ))}
    </div>
  );
}

/** One confirmed member. The lead row has no remove control. */
function MemberRow({ member, onRemove, removingId }) {
  const roleSubtitle = [member.position || member.role, member.handle].filter(Boolean).join(" · ") || "Member";

  return (
    <li className="pl-member">
      <span
        className="pl-avatar"
        style={{ backgroundColor: member.avatarUrl ? "transparent" : member.color }}
      >
        {member.avatarUrl ? (
          <img src={member.avatarUrl} alt={member.name} className="tg-s-b6ey1h" />
        ) : (
          member.initials
        )}
      </span>

      <div className="pl-member__id">
        <div className="pl-member__name">
          {member.name}
          {member.isLead && <span className="pl-chip pl-chip--lead">{M.LEAD_CHIP}</span>}
          {member.isYou && <span className="pl-you">{M.YOU}</span>}
        </div>
        <div className="pl-member__role">{roleSubtitle}</div>
      </div>

      <span className="pl-member__end">
        {member.meta && <span className="pl-member__meta">{member.meta}</span>}
        <span className="pl-chip pl-chip--confirmed">
          <Icon name="Check" size={ICON_SIZES["2XS"]} color={COLORS.green} stroke={COLORS.green} strokeWidth={3} />
          {M.CONFIRMED_CHIP}
        </span>
        {!member.isLead && !member.isYou && (
          <button
            type="button"
            className="pl-iconbtn pl-iconbtn--danger"
            aria-label={M.REMOVE.replace("{name}", member.name)}
            disabled={removingId === member.id}
            onClick={() => onRemove(member)}
          >
            <Icon name="Trash" size={ICON_SIZES.XS} color={COLORS.redBright} stroke={COLORS.redBright} />
          </button>
        )}
      </span>
    </li>
  );
}

/** One outstanding invite (resend/cancel unavailable in backend API). */
function InviteRow({ invite, onResend, onCancel }) {
  return (
    <li className="pl-member">
      <span className="pl-avatar" style={{ backgroundColor: invite.color }}>
        {invite.initials}
      </span>

      <div className="pl-member__id">
        <div className="pl-member__name">
          {invite.name}
          <span className="pl-chip pl-chip--pending">{invite.statusLabel || INVITES.PENDING_CHIP}</span>
        </div>
        <div className="pl-member__role">
          {[invite.role, invite.handle].filter(Boolean).join(" · ")}
        </div>
      </div>

      <span className="pl-member__end">
        {invite.meta && <span className="pl-member__meta">{invite.meta}</span>}
        <SecondaryButton
          className="pl-btn--sm"
          text={INVITES.RESEND}
          onClick={() => onResend(invite)}
        />
        <SecondaryButton
          className="pl-btn--sm pl-btn--danger"
          text={INVITES.CANCEL}
          onClick={() => onCancel(invite)}
        />
      </span>
    </li>
  );
}

export default function PartyLead() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryPartyId = searchParams.get("partyId") || "";

  const [party, setParty] = useState(null);
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [skills, setSkills] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [activeQuests, setActiveQuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("members");
  const [reloadTick, setReloadTick] = useState(0);

  // Edit party modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", description: "", is_hiring: true });
  const [savingEdit, setSavingEdit] = useState(false);

  // Portfolio modal state
  const [portfolioModal, setPortfolioModal] = useState(null);
  const [portfolioForm, setPortfolioForm] = useState({ title: "", description: "", project_url: "", github_url: "" });
  const [savingPortfolio, setSavingPortfolio] = useState(false);

  // Skill add & edit state
  const [newSkill, setNewSkill] = useState("");
  const [addingSkill, setAddingSkill] = useState(false);
  const [skillModal, setSkillModal] = useState(null);
  const [skillForm, setSkillForm] = useState({ skill_name: "", experience_level: "mid" });
  const [savingSkill, setSavingSkill] = useState(false);

  // Remove member loading state
  const [removingId, setRemovingId] = useState("");

  const loadPartyData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      let targetId = isPartyUuid(queryPartyId) ? queryPartyId : "";
      let initialRecord = null;

      if (!targetId) {
        const myRes = await partyApi.getMyParties();
        const myList = myRes?.data?.parties ?? myRes?.parties ?? myRes?.data ?? [];
        if (Array.isArray(myList) && myList.length > 0) {
          initialRecord = myList[0];
          targetId = initialRecord?.id || initialRecord?._id || "";
        }
      }

      if (!isPartyUuid(targetId)) {
        setParty(null);
        setMembers([]);
        setInvites([]);
        setSkills([]);
        setActiveQuests([]);
        setLoading(false);
        return;
      }

      if (!queryPartyId && targetId) {
        setSearchParams({ partyId: targetId }, { replace: true });
      }

      const [detailRes, membersRes, invitesRes, skillsRes, portfolioRes, questsRes, profileRes] = await Promise.allSettled([
        partyApi.getPartyById(targetId),
        partyApi.getPartyMembers(targetId),
        partyApi.getPartyInvitations(targetId),
        partyApi.getPartySkills(targetId),
        partyApi.getPartyPortfolio(targetId),
        partyApi.getActiveQuests(),
        profileApi.getProfile(),
      ]);

      const rawParty =
        detailRes.status === "fulfilled"
          ? detailRes.value
          : initialRecord;

      const normalized = normalizePartyRecord(rawParty);
      if (!normalized) {
        setParty(null);
        setLoadError(
          detailRes.status === "rejected"
            ? getPartyApiError(detailRes.reason, "Failed to load party.")
            : "Party not found.",
        );
        setLoading(false);
        return;
      }

      setParty(normalized);
      setEditForm({
        name: normalized.name || "",
        description: normalized.about || "",
        is_hiring: Boolean(normalized.isHiring),
      });

      const selfIdentity = extractSelfIdentity({
        user,
        token,
        profileResponse: profileRes.status === "fulfilled" ? profileRes.value : null,
      });

      const mList =
        membersRes.status === "fulfilled"
          ? (membersRes.value?.data?.members ?? membersRes.value?.members ?? membersRes.value?.data ?? [])
          : [];
      const sourceMembers = Array.isArray(mList) && mList.length > 0 ? mList : normalized.roster;
      const resolvedMembers = await resolvePartyMembers({
        rawMembers: sourceMembers,
        selfIdentity,
        fetchPublicProfile: (slug) => profileApi.getPublicProfile(slug),
      });
      const mappedMembers = resolvedMembers.map((m) => ({
        ...m,
        meta: m.isLead ? M.LEAD_CHIP : m.joined_at ? new Date(m.joined_at).toLocaleDateString() : "",
        color: COLORS.brandBlue,
      }));
      setMembers(mappedMembers);

      if (invitesRes.status === "fulfilled") {
        const iList =
          invitesRes.value?.data?.invitations ??
          invitesRes.value?.invitations ??
          invitesRes.value?.data ??
          [];
        if (Array.isArray(iList)) {
          setInvites(
            iList.map((inv) => {
              const iName =
                inv.invited_user_name ||
                inv.user_name ||
                inv.full_name ||
                inv.username ||
                "Invited Member";
              return {
                id: inv.id,
                name: iName,
                initials: getInitials(iName, "IN"),
                handle:
                  inv.invited_user_email ||
                  (inv.username ? `@${String(inv.username).replace(/^@/, "")}` : ""),
                role: inv.role || "Member",
                statusLabel: inv.status || INVITES.PENDING_CHIP,
                meta: inv.created_at ? new Date(inv.created_at).toLocaleDateString() : "",
                color: COLORS.brandBlue,
              };
            }),
          );
        }
      }

      if (skillsRes.status === "fulfilled") {
        const sList =
          skillsRes.value?.data?.skills ??
          skillsRes.value?.skills ??
          skillsRes.value?.data ??
          [];
        if (Array.isArray(sList)) {
          setSkills(sList);
        }
      }

      if (portfolioRes.status === "fulfilled") {
        const pList =
          portfolioRes.value?.data?.portfolio ??
          portfolioRes.value?.portfolio ??
          portfolioRes.value?.data ??
          [];
        if (Array.isArray(pList)) {
          setPortfolio(pList);
        }
      }

      if (questsRes.status === "fulfilled") {
        const qList =
          questsRes.value?.data?.quests ??
          questsRes.value?.quests ??
          questsRes.value?.data ??
          [];
        setActiveQuests(Array.isArray(qList) ? qList : []);
      }
    } catch (err) {
      const msg = getPartyApiError(err, "Failed to load party management data.");
      setLoadError(msg);
      dispatch(showSnackbar({ message: msg, type: "error" }));
    } finally {
      setLoading(false);
    }
  }, [queryPartyId, user, token, dispatch, setSearchParams]);

  useEffect(() => {
    loadPartyData();
  }, [loadPartyData, reloadTick]);

  const handleQuickAction = {
    chat: () => navigate("/communication"),
    quests: () => navigate("/quest-board"),
    leaderboard: () => navigate("/reputation-rank"),
    leave: () => navigate(party?.id ? `/party-formation/leave-lead?partyId=${encodeURIComponent(party.id)}` : "/party-formation/leave-lead"),
    delete: () => navigate(party?.id ? `/party-formation/delete?partyId=${encodeURIComponent(party.id)}` : "/party-formation/delete"),
  };

  const removeMember = async (member) => {
    if (!party?.id || !member?.id) return;
    setRemovingId(member.id);
    try {
      await partyApi.removeMember(party.id, member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      dispatch(showSnackbar({ message: `${member.name} removed from the party.`, type: "success" }));
    } catch (err) {
      dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to remove member."), type: "error" }));
    } finally {
      setRemovingId("");
    }
  };

  const handleInviteClick = () => {
    dispatch(
      showSnackbar({
        message: "User search is not available yet — backend API is not integrated.",
        type: "warning",
      }),
    );
  };

  const handleResendInvite = () => {
    dispatch(
      showSnackbar({
        message: "Resending invitations is not integrated in the backend yet.",
        type: "warning",
      }),
    );
  };

  const handleCancelInvite = () => {
    dispatch(
      showSnackbar({
        message: "Cancelling invitations is not integrated in the backend yet.",
        type: "warning",
      }),
    );
  };

  const handleReviewRequestsClick = () => {
    document.getElementById("pl-join-requests")?.scrollIntoView({ behavior: "smooth" });
    dispatch(
      showSnackbar({
        message: "Incoming join requests are not integrated in the backend yet.",
        type: "info",
      }),
    );
  };

  const openAddPortfolio = () => {
    setPortfolioForm({ title: "", description: "", project_url: "", github_url: "" });
    setPortfolioModal({ mode: "add" });
  };

  const openEditPortfolio = (item) => {
    setPortfolioForm({
      title: item.title || "",
      description: item.description || "",
      project_url: item.project_url || "",
      github_url: item.github_url || "",
    });
    setPortfolioModal({ mode: "edit", id: item.id || item._id });
  };

  const handleSavePortfolio = async (e) => {
    e.preventDefault();
    if (!party?.id || !portfolioForm.title.trim()) return;
    setSavingPortfolio(true);
    try {
      const payload = {
        title: portfolioForm.title.trim(),
        description: portfolioForm.description.trim(),
        project_url: portfolioForm.project_url.trim() || null,
        github_url: portfolioForm.github_url.trim() || null,
        image_url: null,
      };
      if (portfolioModal?.mode === "edit" && portfolioModal.id) {
        await partyApi.updatePortfolio(portfolioModal.id, payload);
        dispatch(showSnackbar({ message: "Portfolio item updated.", type: "success" }));
      } else {
        await partyApi.addPortfolio(party.id, payload);
        dispatch(showSnackbar({ message: "Portfolio item added.", type: "success" }));
      }
      setPortfolioModal(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to save portfolio item."), type: "error" }));
    } finally {
      setSavingPortfolio(false);
    }
  };

  const handleDeletePortfolio = async (portfolioId) => {
    if (!portfolioId) return;
    try {
      await partyApi.deletePortfolio(portfolioId);
      setPortfolio((prev) => prev.filter((item) => (item.id || item._id) !== portfolioId));
      dispatch(showSnackbar({ message: "Portfolio item removed.", type: "success" }));
    } catch (err) {
      dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to remove portfolio item."), type: "error" }));
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!party?.id || !editForm.name.trim()) return;
    setSavingEdit(true);
    try {
      await partyApi.updateParty(party.id, {
        name: editForm.name.trim(),
        description: editForm.description.trim(),
        is_hiring: Boolean(editForm.is_hiring),
        logo_url: party.logoUrl || "",
        banner_url: party.bannerUrl || "",
      });
      dispatch(showSnackbar({ message: "Party details updated.", type: "success" }));
      setEditOpen(false);
      setReloadTick((t) => t + 1);
    } catch (err) {
      const apiMsg = getPartyApiError(err, "Failed to update party.");
      const rawText = [
        apiMsg,
        err?.message,
        err?.data?.detail,
        err?.data?.message,
        err?.data?.error,
      ]
        .filter((v) => typeof v === "string")
        .join(" ")
        .toLowerCase();
      const isForeignKeyError =
        rawText.includes("23503") ||
        rawText.includes("foreign key constraint") ||
        rawText.includes("fk_parties_leader");
      dispatch(
        showSnackbar({
          message: isForeignKeyError
            ? "Unable to save changes. Please try again later."
            : apiMsg,
          type: "error",
        }),
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    const label = newSkill.trim();
    if (!party?.id || !label) return;
    setAddingSkill(true);
    try {
      await partyApi.addSkill(party.id, { skill_name: label, experience_level: "mid" });
      setNewSkill("");
      dispatch(showSnackbar({ message: "Skill added.", type: "success" }));
      setReloadTick((t) => t + 1);
    } catch (err) {
      dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to add skill."), type: "error" }));
    } finally {
      setAddingSkill(false);
    }
  };

  const handleDeleteSkill = async (skillId) => {
    if (!skillId) return;
    try {
      await partyApi.deleteSkill(skillId);
      setSkills((prev) => prev.filter((s) => (s.id || s._id) !== skillId));
      dispatch(showSnackbar({ message: "Skill removed.", type: "success" }));
    } catch (err) {
      dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to remove skill."), type: "error" }));
    }
  };

  const openEditSkill = (skill) => {
    const sid = skill?.id || skill?._id;
    if (!sid) return;
    const rawLevel = String(skill?.experience_level || "mid").toLowerCase();
    const level = ["beginner", "mid", "expert"].includes(rawLevel) ? rawLevel : "mid";
    setSkillForm({
      skill_name: skill?.skill_name || skill?.name || "",
      experience_level: level,
    });
    setSkillModal({ id: sid });
  };

  const handleSaveSkill = async (e) => {
    e?.preventDefault?.();
    const trimmedName = skillForm.skill_name.trim();
    if (!skillModal?.id || !trimmedName) return;
    setSavingSkill(true);
    try {
      const res = await partyApi.updateSkill(skillModal.id, {
        skill_name: trimmedName,
        experience_level: skillForm.experience_level || "mid",
      });
      const updated = res?.data?.skill ?? res?.skill ?? res?.data ?? res;
      setSkills((prev) =>
        prev.map((s) => {
          const sid = s?.id || s?._id;
          if (sid !== skillModal.id) return s;
          return {
            ...s,
            ...(updated && typeof updated === "object" ? updated : {}),
            skill_name: updated?.skill_name || trimmedName,
            experience_level: updated?.experience_level || skillForm.experience_level || "mid",
          };
        }),
      );
      setSkillModal(null);
      dispatch(showSnackbar({ message: "Skill updated.", type: "success" }));
    } catch (err) {
      dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to update skill."), type: "error" }));
    } finally {
      setSavingSkill(false);
    }
  };

  const memberLimit = party?.memberLimit > 0 ? party.memberLimit : 5;
  const confirmedCount = members.length;
  const openSlots = Math.max(0, memberLimit - confirmedCount);
  const needed = Math.max(0, memberLimit - confirmedCount);
  const filled = memberLimit > 0 ? Math.min(100, Math.round((confirmedCount / memberLimit) * 100)) : 0;

  const warnText = useMemo(
    () =>
      needed > 0
        ? `You need ${needed} more confirmed member${needed === 1 ? "" : "s"} to reach the recommended ${memberLimit}-member squad.`
        : "Your party meets the recommended member count.",
    [needed, memberLimit],
  );

  const checklist = useMemo(
    () => [
      { key: "details", text: "Party details added", done: Boolean(party?.name) },
      {
        key: "invite",
        text: `Invite ${memberLimit} members`,
        done: confirmedCount >= memberLimit,
        note: `${confirmedCount} / ${memberLimit} confirmed`,
      },
      { key: "skills", text: "Add skills & expertise", done: skills.length > 0 },
      { key: "submit", text: "Review & submit", done: false },
    ],
    [party?.name, memberLimit, confirmedCount, skills.length],
  );

  if (loading) {
    return (
      <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="pl-page">
            <div className="tg-s-1kti60">
              <Loader size={68} />
            </div>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  if (!party) {
    return (
      <DashboardLayout searchPlaceholder={APP_STRINGS.PARTY.PAGE.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="pl-page">
            <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="32px">
              <h2 className="pl-head__title">{loadError ? "Unable to load party" : "No party found"}</h2>
              <p className="pl-head__sub">
                {loadError || "You don't lead or belong to a party yet. Create a new party or browse open parties to join."}
              </p>
              <div className="pl-head__actions" style={{ marginTop: "20px" }}>
                <PrimaryButton
                  className="pl-btn--sm"
                  text="Create a Party"
                  onClick={() => navigate("/party-formation/create")}
                />
                <SecondaryButton
                  className="pl-btn--sm"
                  text="Browse Parties"
                  onClick={() => navigate("/party-formation/join")}
                />
              </div>
            </Cards>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  const copyGuildId = async () => {
    try {
      await navigator.clipboard.writeText(party.guildId || party.id);
      dispatch(showSnackbar({ message: INFO.COPIED, type: "success" }));
    } catch {
      dispatch(showSnackbar({ message: "Could not copy Guild ID.", type: "info" }));
    }
  };

  const tabItems = [
    { key: "members", label: TABS.MEMBERS, badge: invites.length },
    { key: "overview", label: TABS.OVERVIEW },
    { key: "activity", label: TABS.ACTIVITY },
    { key: "settings", label: TABS.SETTINGS },
  ];

  return (
    <DashboardLayout searchPlaceholder={APP_STRINGS.PARTY.PAGE.SEARCH_PLACEHOLDER}>
      <ScrollArea>
        <div className="pl-page">
          {/* ---------------- Header ---------------- */}
          <header className="pl-head">
            <div>
              <h1 className="pl-head__title">{HEADER.TITLE}</h1>
              <p className="pl-head__sub">
                {HEADER.SUBTITLE_LEAD.replace("{party}", party.name)}
              </p>
            </div>

            <div className="pl-head__actions">
              <button
                type="button"
                className="pl-iconbtn"
                aria-label="Party notifications"
                onClick={() =>
                  dispatch(
                    showSnackbar({
                      message: "Party notifications are not integrated in the backend yet.",
                      type: "info",
                    }),
                  )
                }
              >
                <Icon name="Bell" size={ICON_SIZES.SM} color={COLORS.slate700} stroke={COLORS.slate700} />
              </button>
              <button
                type="button"
                className="pl-iconbtn"
                aria-label={HEADER.REFRESH}
                onClick={() => setReloadTick((t) => t + 1)}
              >
                <Icon name="RefreshCw" size={ICON_SIZES.SM} color={COLORS.slate700} stroke={COLORS.slate700} />
              </button>
              <SecondaryButton
                className="pl-btn--sm"
                text={HEADER.HOW_IT_WORKS}
                icon={<Icon name="CircleQuestionMark" size={ICON_SIZES.XS} color={COLORS.slate700} stroke={COLORS.slate700} />}
                iconPosition="left"
                onClick={() => navigate("/party-formation")}
              />
              <SecondaryButton
                className="pl-btn--sm"
                text={HEADER.SETTINGS}
                icon={<Icon name="Settings" size={ICON_SIZES.XS} color={COLORS.slate700} stroke={COLORS.slate700} />}
                iconPosition="left"
                onClick={() => setTab("settings")}
              />
            </div>
          </header>

          {/* ---------------- Hero ---------------- */}
          <Cards variant="base" className="pl-hero" radius="md" bg="#e1ebff" border="1.5px solid #bfdbfe" padding="28px 32px">
            <div className="pl-hero__top">
              <div className="pl-hero__id">
                <span className="pl-hero__logo">
                  {party.logoUrl ? (
                    <img src={party.logoUrl} alt={party.name} className="tg-s-b6ey1h" />
                  ) : (
                    party.initials
                  )}
                </span>
                <div>
                  <div className="pl-hero__nameline">
                    <h2 className="pl-hero__name">{party.name}</h2>
                    {party.rank && (
                      <span className="pl-badge pl-badge--rank">
                        <Icon name="Star" size={ICON_SIZES["2XS"]} color="#92400e" stroke="#92400e" />
                        Rank {party.rank}
                      </span>
                    )}
                    <span className="pl-badge">{party.active ? "Active" : "Inactive"}</span>
                  </div>
                  <p className="pl-hero__meta">
                    {[party.tag, party.category, party.location].filter(Boolean).join(" · ") || "Party"}
                  </p>
                  <span className="pl-chip pl-chip--hero">
                    <Icon name="BadgeCheck" size={ICON_SIZES.XS} color="#92400e" stroke="#92400e" />
                    {HERO.LEAD_CHIP}
                  </span>
                </div>
              </div>

              <div className="pl-hero__slots">
                <span className="pl-hero__slotslabel">{HERO.SLOTS_LABEL}</span>
                <SlotStack confirmed={members} max={memberLimit} />
                <span className="pl-hero__count">
                  {HERO.CONFIRMED.replace("{n}", String(confirmedCount)).replace("{max}", String(memberLimit))}
                </span>
              </div>
            </div>

            <div className="pl-warn">
              <Icon name="TriangleAlert" size={ICON_SIZES.SM} color={COLORS.amberDark} stroke={COLORS.amberDark} />
              <p>{warnText}</p>
              <PrimaryButton
                className="pl-btn--sm"
                text={HERO.REVIEW_REQUESTS}
                onClick={handleReviewRequestsClick}
              />
            </div>
          </Cards>

          {/* ---------------- Tabs ---------------- */}
          <nav className="pl-tabs" role="tablist">
            {tabItems.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={`pl-tab ${tab === t.key ? "is-active" : ""}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
                {t.badge ? <span className="pl-tab__badge">{t.badge}</span> : null}
              </button>
            ))}
          </nav>

          <div className="pl-layout">
            {/* ================= Main ================= */}
            <div className="pl-main">
              {tab === "members" && (
                <>
                  {/* Confirmed members */}
                  <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                    <header className="pl-card__head">
                      <h3 className="pl-card__title">
                        {M.TITLE}
                        <span className="pl-card__count">
                          {M.COUNT.replace("{n}", String(confirmedCount)).replace("{max}", String(memberLimit))}
                        </span>
                      </h3>
                      <SecondaryButton
                        className="pl-btn--sm"
                        text={M.INVITE}
                        icon={<Icon name="UserPlus" size={ICON_SIZES.XS} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
                        iconPosition="left"
                        onClick={handleInviteClick}
                      />
                    </header>

                    {members.length === 0 ? (
                      <p className="pl-empty">No confirmed members yet.</p>
                    ) : (
                      <ul className="pl-list">
                        {members.map((m) => (
                          <MemberRow
                            key={m.id}
                            member={m}
                            onRemove={removeMember}
                            removingId={removingId}
                          />
                        ))}
                      </ul>
                    )}
                  </Cards>

                  {/* Pending invites */}
                  <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                    <header className="pl-card__head">
                      <h3 className="pl-card__title">
                        {INVITES.TITLE}
                        <span className="pl-badge pl-badge--warn">{INVITES.AWAITING.replace("{n}", String(invites.length))}</span>
                      </h3>
                    </header>

                    {invites.length === 0 ? (
                      <p className="pl-empty">No pending invites.</p>
                    ) : (
                      <ul className="pl-list">
                        {invites.map((i) => (
                          <InviteRow
                            key={i.id}
                            invite={i}
                            onResend={handleResendInvite}
                            onCancel={handleCancelInvite}
                          />
                        ))}
                      </ul>
                    )}

                    {invites.length > 0 && (
                      <div className="pl-note">
                        <Icon name="Clock" size={ICON_SIZES.XS} color={COLORS.amberDark} stroke={COLORS.amberDark} />
                        <span>{INVITES.EXPIRY} Resending or cancelling sent invites is not available in the backend API yet.</span>
                      </div>
                    )}
                  </Cards>

                  {/* Join requests */}
                  <Cards
                    id="pl-join-requests"
                    variant="base"
                    className="pl-card"
                    radius="lg"
                    bg="#ffffff"
                    border="1px solid #e6ecf5"
                    padding="22px 24px"
                  >
                    <header className="pl-card__head">
                      <h3 className="pl-card__title">{REQUESTS.TITLE}</h3>
                    </header>
                    <p className="pl-empty">
                      Incoming join requests are not available in the backend API yet. Use &ldquo;Invite Member&rdquo; or share your invite link to add members.
                    </p>
                  </Cards>

                  {/* Recent Activity */}
                  <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                    <header className="pl-card__head">
                      <h3 className="pl-card__title">{ACTIVITY.TITLE}</h3>
                    </header>
                    <p className="pl-empty">
                      Recent party activity feed is not integrated in the backend yet.
                    </p>
                  </Cards>
                </>
              )}

              {tab === "overview" && (
                <>
                  <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                    <header className="pl-card__head">
                      <h3 className="pl-card__title">About {party.name}</h3>
                    </header>
                    <p className="pl-card__hint">{party.about || "No description provided."}</p>
                  </Cards>

                  <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                    <header className="pl-card__head">
                      <h3 className="pl-card__title">Party Skills ({skills.length})</h3>
                    </header>
                    <form onSubmit={handleAddSkill} style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
                      <TextInput
                        name="new-party-skill"
                        placeholder="Add a skill (e.g. React, Figma)"
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        containerClassName="cp-grow"
                      />
                      <PrimaryButton
                        type="submit"
                        className="pl-btn--sm"
                        text="Add Skill"
                        loading={addingSkill}
                      />
                    </form>
                    {skills.length === 0 ? (
                      <p className="pl-empty">No skills added yet.</p>
                    ) : (
                      <div className="pl-req__skills" style={{ marginTop: "14px" }}>
                        {skills.map((s) => {
                          const sid = s.id || s._id;
                          const label = typeof s === "string" ? s : s.skill_name || s.name;
                          const level = typeof s === "object" && s?.experience_level ? String(s.experience_level) : "";
                          return (
                            <span key={sid || label} className="pl-chip pl-chip--skill">
                              {label}
                              {level && <span style={{ opacity: 0.72 }}>· {level}</span>}
                              {sid && (
                                <>
                                  <button
                                    type="button"
                                    className="pl-iconbtn pl-iconbtn--sm"
                                    aria-label={`Edit ${label}`}
                                    onClick={() => openEditSkill(s)}
                                  >
                                    <Icon name="Pencil" size={10} color={COLORS.slate500} stroke={COLORS.slate500} />
                                  </button>
                                  <button
                                    type="button"
                                    className="pl-iconbtn pl-iconbtn--sm"
                                    aria-label={`Remove ${label}`}
                                    onClick={() => handleDeleteSkill(sid)}
                                  >
                                    <Icon name="X" size={10} color={COLORS.slate500} stroke={COLORS.slate500} />
                                  </button>
                                </>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </Cards>

                  <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                    <header className="pl-card__head">
                      <h3 className="pl-card__title">Party Portfolio ({portfolio.length})</h3>
                      <SecondaryButton
                        className="pl-btn--sm"
                        text="Add Portfolio Item"
                        icon={<Icon name="Plus" size={ICON_SIZES.XS} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
                        iconPosition="left"
                        onClick={openAddPortfolio}
                      />
                    </header>
                    {portfolio.length === 0 ? (
                      <p className="pl-empty">No portfolio items added yet.</p>
                    ) : (
                      <ul className="pl-list">
                        {portfolio.map((item) => {
                          const pid = item.id || item._id;
                          return (
                            <li key={pid || item.title} className="pl-member">
                              <div className="pl-member__id">
                                <div className="pl-member__name">{item.title}</div>
                                {item.description && (
                                  <div className="pl-member__role">{item.description}</div>
                                )}
                              </div>
                              <span className="pl-member__end">
                                <button
                                  type="button"
                                  className="pl-iconbtn pl-iconbtn--sm"
                                  aria-label={`Edit ${item.title}`}
                                  onClick={() => openEditPortfolio(item)}
                                >
                                  <Icon name="Pencil" size={ICON_SIZES.XS} color={COLORS.slate500} stroke={COLORS.slate500} />
                                </button>
                                <button
                                  type="button"
                                  className="pl-iconbtn pl-iconbtn--sm pl-iconbtn--danger"
                                  aria-label={`Delete ${item.title}`}
                                  onClick={() => handleDeletePortfolio(pid)}
                                >
                                  <Icon name="Trash" size={ICON_SIZES.XS} color={COLORS.redBright} stroke={COLORS.redBright} />
                                </button>
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </Cards>

                  <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                    <header className="pl-card__head">
                      <h3 className="pl-card__title">Active Party Quests ({activeQuests.length})</h3>
                    </header>
                    {activeQuests.length === 0 ? (
                      <p className="pl-empty">No active party quests yet.</p>
                    ) : (
                      <ul className="pl-list">
                        {activeQuests.map((q) => (
                          <li key={q.id || q.quest_id || q.title} className="pl-member">
                            <div className="pl-member__id">
                              <div className="pl-member__name">{q.title || "Quest"}</div>
                              {q.status && <div className="pl-member__role">{q.status}</div>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Cards>
                </>
              )}

              {tab === "activity" && (
                <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                  <header className="pl-card__head">
                    <h3 className="pl-card__title">{ACTIVITY.TITLE}</h3>
                  </header>
                  <p className="pl-empty">
                    Recent party activity feed is not integrated in the backend yet.
                  </p>
                </Cards>
              )}

              {tab === "settings" && (
                <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="22px 24px">
                  <header className="pl-card__head">
                    <h3 className="pl-card__title">{TABS.SETTINGS}</h3>
                    <SecondaryButton
                      className="pl-btn--sm"
                      text={INFO.EDIT}
                      icon={<Icon name="Pencil" size={ICON_SIZES.XS} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
                      iconPosition="left"
                      onClick={() => setEditOpen(true)}
                    />
                  </header>
                  <p className="pl-card__hint">
                    Update your party&apos;s name, description, and hiring availability.
                  </p>
                </Cards>
              )}
            </div>

            {/* ================= Rail ================= */}
            <aside className="pl-rail">
              {/* Submission checklist */}
              <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="20px">
                <h3 className="pl-rail__title">{C.TITLE}</h3>

                <ul className="pl-check">
                  {checklist.map((c) => (
                    <li key={c.key} className={`pl-check__row ${c.done ? "is-done" : ""}`}>
                      <span className="pl-check__mark">
                        {c.done ? (
                          <Icon name="CircleCheck" size={ICON_SIZES.SM} color={COLORS.green} stroke={COLORS.green} />
                        ) : (
                          <Icon name="Circle" size={ICON_SIZES.SM} color={COLORS.slate300} stroke={COLORS.slate300} />
                        )}
                      </span>
                      <span className="pl-check__text">
                        {c.text}
                        {c.note && <em className="pl-check__note">{c.note}</em>}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pl-progress">
                  <div className="pl-progress__row">
                    <span>{C.CONFIRMED_ROW}</span>
                    <span>
                      {confirmedCount} / {memberLimit}
                    </span>
                  </div>
                  <div
                    className="pl-progress__track"
                    role="progressbar"
                    aria-valuenow={confirmedCount}
                    aria-valuemin={0}
                    aria-valuemax={memberLimit}
                  >
                    <span className="pl-progress__fill" style={{ width: `${filled}%` }} />
                  </div>
                  <SecondaryButton
                    className="pl-btn--sm"
                    style={{ width: "100%", marginTop: "12px" }}
                    text={needed > 0 ? C.LOCKED.replace("{n}", String(needed)) : "Submit for Verification"}
                    icon={<Icon name="Lock" size={ICON_SIZES["2XS"]} color={COLORS.slate500} stroke={COLORS.slate500} />}
                    iconPosition="left"
                    onClick={() =>
                      dispatch(
                        showSnackbar({
                          message: "Party verification submission is not integrated in the backend yet.",
                          type: "warning",
                        }),
                      )
                    }
                  />
                  <p className="pl-rail__hint">{C.HINT}</p>
                </div>
              </Cards>

              {/* Member breakdown */}
              <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="20px">
                <h3 className="pl-rail__title">{BREAKDOWN.TITLE}</h3>
                <ul className="pl-break">
                  <li><span>{BREAKDOWN.CONFIRMED}</span><b className="t-green">{confirmedCount}</b></li>
                  <li><span>{BREAKDOWN.PENDING}</span><b className="t-amber">{invites.length}</b></li>
                  <li><span>{BREAKDOWN.REQUESTS}</span><b className="t-blue">0</b></li>
                  <li><span>{BREAKDOWN.OPEN}</span><b className="t-muted">{openSlots}</b></li>
                </ul>
              </Cards>

              {/* Party info */}
              <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="20px">
                <header className="pl-card__head">
                  <h3 className="pl-rail__title">{INFO.TITLE}</h3>
                  <button type="button" className="pl-linkbtn" onClick={() => setEditOpen(true)}>
                    <Icon name="Pencil" size={ICON_SIZES["2XS"]} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
                    {INFO.EDIT}
                  </button>
                </header>

                <ul className="pl-info">
                  <li><span>{INFO.CATEGORY}</span><b>{party.category || "—"}</b></li>
                  <li><span>{INFO.VISIBILITY}</span><b>{party.visibility || "Public"}</b></li>
                  <li><span>{INFO.CHAT}</span><b>{party.communication || "In-app Chat"}</b></li>
                  <li><span>{INFO.AVAILABILITY}</span><b>{party.availability || "—"}</b></li>
                </ul>

                <div className="pl-guild">
                  <span className="pl-guild__label">{INFO.GUILD_ID}</span>
                  <div className="pl-guild__row">
                    <code>{party.guildId || party.id}</code>
                    <button
                      type="button"
                      className="pl-iconbtn pl-iconbtn--sm"
                      aria-label={INFO.COPY_ID}
                      onClick={copyGuildId}
                    >
                      <Icon name="Copy" size={ICON_SIZES.XS} color={COLORS.slate500} stroke={COLORS.slate500} />
                    </button>
                  </div>
                </div>
              </Cards>

              {/* Quick actions */}
              <Cards variant="base" className="pl-card" radius="lg" bg="#ffffff" border="1px solid #e6ecf5" padding="16px">
                <h3 className="pl-rail__title pl-rail__title--pad">{QA.TITLE}</h3>
                <ul className="pl-qa">
                  {QUICK_ACTIONS.map((a) => (
                    <li key={a.key}>
                      <button
                        type="button"
                        className={`pl-qa__btn pl-qa__btn--${a.tone}`}
                        onClick={handleQuickAction[a.key]}
                      >
                        <Icon name={a.icon} size={ICON_SIZES.SM} color={TONE[a.tone]} stroke={TONE[a.tone]} />
                        <span>{a.label}</span>
                        <Icon name="ChevronRight" size={ICON_SIZES.XS} color={COLORS.slate400} stroke={COLORS.slate400} />
                      </button>
                    </li>
                  ))}
                </ul>
              </Cards>

              {/* Lead tips */}
              <Cards variant="base" className="pl-tips" radius="lg" bg="#eef4ff" border="1px solid #bfd2ff" padding="20px">
                <h3 className="pl-rail__title">
                  <Icon name="Lightbulb" size={ICON_SIZES.SM} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
                  {TIPS.TITLE}
                </h3>
                <ul className="pl-tips__list">
                  {LEAD_TIPS.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </Cards>
            </aside>
          </div>
        </div>
      </ScrollArea>

      {/* Edit Party Popup */}
      <Popup
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Party Details"
        footer={
          <>
            <SecondaryButton text="Cancel" onClick={() => setEditOpen(false)} />
            <PrimaryButton
              text="Save Changes"
              loading={savingEdit}
              onClick={handleSaveEdit}
            />
          </>
        }
      >
        <form onSubmit={handleSaveEdit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <TextInput
            label="Party Name"
            name="edit-party-name"
            required
            value={editForm.name}
            onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
          />
          <PartyTextarea
            label="Description"
            name="edit-party-description"
            rows={3}
            max={250}
            value={editForm.description}
            onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
          />
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
            <input
              type="checkbox"
              checked={editForm.is_hiring}
              onChange={(e) => setEditForm((f) => ({ ...f, is_hiring: e.target.checked }))}
            />
            Currently hiring / open for new members
          </label>
        </form>
      </Popup>

      {/* Party Portfolio Popup */}
      <Popup
        open={Boolean(portfolioModal)}
        onClose={() => setPortfolioModal(null)}
        title={portfolioModal?.mode === "edit" ? "Edit Portfolio Item" : "Add Portfolio Item"}
        footer={
          <>
            <SecondaryButton text="Cancel" onClick={() => setPortfolioModal(null)} />
            <PrimaryButton
              text="Save"
              loading={savingPortfolio}
              onClick={handleSavePortfolio}
            />
          </>
        }
      >
        <form onSubmit={handleSavePortfolio} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <TextInput
            label="Project Title"
            name="portfolio-title"
            required
            placeholder="e.g. SaaS Analytics Platform"
            value={portfolioForm.title}
            onChange={(e) => setPortfolioForm((f) => ({ ...f, title: e.target.value }))}
          />
          <PartyTextarea
            label="Description"
            name="portfolio-description"
            rows={3}
            max={300}
            value={portfolioForm.description}
            onChange={(e) => setPortfolioForm((f) => ({ ...f, description: e.target.value }))}
          />
          <TextInput
            label="Project URL"
            name="portfolio-project-url"
            placeholder="https://example.com"
            value={portfolioForm.project_url}
            onChange={(e) => setPortfolioForm((f) => ({ ...f, project_url: e.target.value }))}
          />
          <TextInput
            label="GitHub URL"
            name="portfolio-github-url"
            placeholder="https://github.com/org/repo"
            value={portfolioForm.github_url}
            onChange={(e) => setPortfolioForm((f) => ({ ...f, github_url: e.target.value }))}
          />
        </form>
      </Popup>

      {/* Edit Party Skill Popup */}
      <Popup
        open={Boolean(skillModal)}
        onClose={() => setSkillModal(null)}
        title="Edit Party Skill"
        footer={
          <>
            <SecondaryButton text="Cancel" onClick={() => setSkillModal(null)} />
            <PrimaryButton
              text="Save Skill"
              loading={savingSkill}
              disabled={!skillForm.skill_name.trim()}
              onClick={handleSaveSkill}
            />
          </>
        }
      >
        <form onSubmit={handleSaveSkill} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <TextInput
            label="Skill Name"
            name="edit-skill-name"
            required
            placeholder="e.g. Kubernetes"
            value={skillForm.skill_name}
            onChange={(e) => setSkillForm((f) => ({ ...f, skill_name: e.target.value }))}
          />
          <Dropdown
            label="Experience Level"
            name="edit-skill-level"
            required
            value={skillForm.experience_level}
            options={SKILL_EXPERIENCE_OPTIONS}
            onChange={(e) => setSkillForm((f) => ({ ...f, experience_level: e.target.value }))}
          />
        </form>
      </Popup>
    </DashboardLayout>
  );
}
