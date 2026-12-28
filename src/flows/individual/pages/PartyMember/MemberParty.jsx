// [TechGuild Update: 23-10-2026] Party Management — member state aligned to documented /v1/parties/* APIs
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { DashboardLayout, Cards, Loader, PrimaryButton, SecondaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { ScrollArea } from "@/flows/shared/party/PartyUi";
import {
  extractSelfIdentity,
  getInitials,
  normalizePartyRecord,
  resolvePartyMembers,
} from "@/flows/individual/pages/JoinParty/partyData";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { showSnackbar } from "@/store";
import { partyApi, getPartyApiError, isPartyUuid } from "@/services/api/modules/partyApi";
import { profileApi } from "@/services/api/modules/profileApi";
import { MEMBER_QUICK_ACTIONS } from "./memberData";
import "./memberparty.css";
import { COLORS } from "@/constants";

const { HEADER, HERO, TABS, QUESTS: Q, MEMBERS: M, ACTIVITY: ACT, PROFILE, RANK_PROGRESS, LEAD, INFO, QUICK_ACTIONS } =
  APP_STRINGS.PARTY_MEMBER;

export default function MemberParty() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, token } = useAuth();
  const [searchParams] = useSearchParams();
  const queryPartyId = searchParams.get("partyId") || "";

  const [loading, setLoading] = useState(true);
  const [party, setParty] = useState(null);
  const [members, setMembers] = useState([]);
  const [selfInfo, setSelfInfo] = useState(null);
  const [apiQuests, setApiQuests] = useState([]);
  const [questDashboard, setQuestDashboard] = useState(null);
  const [userPoints, setUserPoints] = useState(null);
  const [tab, setTab] = useState("overview");
  const [reloadTick, setReloadTick] = useState(0);

  const handleRefresh = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);

    async function load() {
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

        if (!active) return;

        if (!isPartyUuid(targetId)) {
          setParty(null);
          setMembers([]);
          setApiQuests([]);
          setLoading(false);
          return;
        }

        const [detailRes, membersRes, questsRes, pointsRes, profileRes] = await Promise.allSettled([
          partyApi.getPartyById(targetId),
          partyApi.getPartyMembers(targetId),
          partyApi.getActiveQuests(),
          profileApi.getPoints(),
          profileApi.getProfile(),
        ]);

        if (!active) return;

        if (pointsRes.status === "fulfilled") {
          const pts = pointsRes.value?.data ?? pointsRes.value ?? null;
          setUserPoints(pts);
        }

        const selfIdentity = extractSelfIdentity({
          user,
          token,
          profileResponse: profileRes.status === "fulfilled" ? profileRes.value : null,
        });
        setSelfInfo(selfIdentity);

        const rawParty = detailRes.status === "fulfilled" ? detailRes.value : initialRecord;
        const normalized = normalizePartyRecord(rawParty);
        setParty(normalized);

        const mList =
          membersRes.status === "fulfilled"
            ? (membersRes.value?.data?.members ?? membersRes.value?.members ?? membersRes.value?.data ?? [])
            : [];
        const sourceMembers = Array.isArray(mList) && mList.length > 0 ? mList : normalized?.roster || [];
        const resolvedMembers = await resolvePartyMembers({
          rawMembers: sourceMembers,
          selfIdentity,
          fetchPublicProfile: (slug) => profileApi.getPublicProfile(slug),
        });
        if (!active) return;
        setMembers(
          resolvedMembers.map((m) => ({
            ...m,
            color: COLORS.brandBlue,
            joinedAt: m.joined_at ? new Date(m.joined_at).toLocaleDateString() : "",
          })),
        );

        if (questsRes.status === "fulfilled") {
          const qList =
            questsRes.value?.data?.quests ??
            questsRes.value?.quests ??
            questsRes.value?.data ??
            [];
          const questsArr = Array.isArray(qList) ? qList : [];
          setApiQuests(questsArr);

          const firstId = questsArr[0]?.quest_id || questsArr[0]?.id;
          if (firstId && isPartyUuid(firstId)) {
            const [dashRes] = await Promise.allSettled([
              partyApi.getQuestDashboard(firstId),
              partyApi.getQuestMembers(firstId),
            ]);
            if (active && dashRes.status === "fulfilled") {
              setQuestDashboard(dashRes.value?.data ?? dashRes.value ?? null);
            }
          }
        }
      } catch (err) {
        if (!active) return;
        dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to load party."), type: "error" }));
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [queryPartyId, user, token, reloadTick, dispatch]);

  const youMember =
    members.find((m) => m.isYou) ||
    {
      name: selfInfo?.name || user?.full_name || user?.name || "You",
      initials: getInitials(selfInfo?.name || user?.full_name || user?.name || "You", "YO"),
      color: COLORS.brandBlue,
      role: "Member",
      position: selfInfo?.title || "Member",
      handle: selfInfo?.handle || "",
      avatarUrl: selfInfo?.avatarUrl || "",
      joinedAt: "—",
    };

  const leadMember = members.find((m) => m.isLead) || null;
  const questCount = apiQuests.length;
  const memberCount = members.length;

  const quickAction = {
    chat: () => navigate("/communication"),
    quests: () => navigate("/quest-board"),
    leaderboard: () => navigate("/reputation-rank"),
    leave: () =>
      navigate(
        party?.id
          ? `/party-formation/leave?partyId=${encodeURIComponent(party.id)}`
          : "/party-formation/leave",
      ),
  };

  if (loading) {
    return (
      <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="pmb-page">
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
      <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="pmb-page">
            <Cards
              variant="base"
              className="pmb-panel"
              radius="md"
              bg="#ffffff"
              border="1px solid #e6ecf5"
              padding="32px"
            >
              <h2 className="pmb-title">No active party membership</h2>
              <p className="pmb-sub">
                You are not a member of any party yet. Create a party or explore available parties to join.
              </p>
              <div className="pmb-headactions" style={{ marginTop: "20px" }}>
                <PrimaryButton text="Browse Parties" onClick={() => navigate("/party-formation/join")} />
                <SecondaryButton text="Create a Party" onClick={() => navigate("/party-formation/create")} />
              </div>
            </Cards>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  const stats = [
    { key: "members", value: String(party.members || memberCount) },
    { key: "quests", value: String(questCount) },
    {
      key: "rating",
      value: party.rating !== null && party.rating !== undefined ? `${party.rating}★` : "—",
    },
    {
      key: "success",
      value: party.success !== null && party.success !== undefined ? `${party.success}%` : "—",
    },
  ];

  const trustPoints = userPoints?.points ?? 0;
  const rankGoals = [
    {
      key: "quests",
      label: "Complete 5 Quests",
      note: `${questCount} / 5`,
      done: questCount >= 5,
    },
    {
      key: "points",
      label: "Earn 200 Trust Points",
      note: `${trustPoints} / 200`,
      done: trustPoints >= 200,
    },
    {
      key: "rating",
      label: "Maintain 4.5+ Rating",
      note: party.rating !== null && party.rating !== undefined ? `${party.rating} ★` : "—",
      done: typeof party.rating === "number" && party.rating >= 4.5,
    },
    {
      key: "party",
      label: "Join a Party",
      note: "",
      done: true,
    },
  ];

  const panels = {
    quests: (
      <Cards
        variant="base"
        className="pmb-panel"
        radius="md"
        bg="#ffffff"
        border="1px solid #e6ecf5"
        padding="24px"
      >
        <div className="pmb-panel__head">
          <h3 className="pmb-panel__title">{Q.TITLE}</h3>
          <button type="button" className="pmb-solid" onClick={() => navigate("/quest-board")}>
            <Icon name="Plus" size={ICON_SIZES.SM} color={COLORS.white} stroke={COLORS.white} strokeWidth={2.2} />
            {Q.NEW}
          </button>
        </div>

        {apiQuests.length === 0 ? (
          <p className="pmb-sub" style={{ marginTop: "12px" }}>
            No active party quests right now.
          </p>
        ) : (
          <ul className="pmb-quests">
            {apiQuests.map((q) => {
              const qId = q.id || q.quest_id || q.title;
              const qSkills = Array.isArray(q.skills) ? q.skills : [];
              const progress = Number(q.progress ?? questDashboard?.progress ?? 0);
              const clientLabel = q.client || q.client_name || "Client";
              const budgetLabel = q.budget || q.budget_inr || "—";
              const statusText = q.status || "Active";
              return (
                <li key={qId} className="pmb-quest">
                  <div className="pmb-quest__head">
                    <span className="pmb-quest__tile">
                      <Icon name="Briefcase" size={ICON_SIZES.MD} color="#075bff" stroke="#075bff" />
                    </span>
                    <div>
                      <div className="pmb-quest__title">{q.title || "Party Quest"}</div>
                      <div className="pmb-quest__client">
                        {Q.META.replace("{client}", clientLabel).replace("{budget}", budgetLabel)}
                      </div>
                    </div>
                    <div className="pmb-quest__end">
                      <span className="pmb-status pmb-status--amber">{statusText}</span>
                      {q.due && (
                        <span className="pmb-quest__due">
                          <Icon name="Clock" size={ICON_SIZES["2XS"]} color={COLORS.slate400} stroke={COLORS.slate400} />
                          {Q.DUE.replace("{date}", q.due)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pmb-quest__chips">
                    {qSkills.map((s) => (
                      <span key={typeof s === "string" ? s : s?.name} className="pmb-tag">
                        {typeof s === "string" ? s : s?.skill_name || s?.name}
                      </span>
                    ))}
                    {q.role && (
                      <span className="pmb-tag pmb-tag--you">
                        {Q.YOUR_ROLE.replace("{role}", q.role)}
                      </span>
                    )}
                  </div>

                  <div className="pmb-quest__progress">
                    <span className="pmb-quest__progress-label">{Q.PROGRESS}</span>
                    <div className="pmb-bar">
                      <span className="pmb-bar__fill" style={{ width: `${progress}%` }} />
                    </div>
                    <span className="pmb-quest__pct">{progress}%</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Cards>
    ),
    members: (
      <Cards
        variant="base"
        className="pmb-panel"
        radius="md"
        bg="#ffffff"
        border="1px solid #e6ecf5"
        padding="24px"
      >
        <div className="pmb-panel__head">
          <h3 className="pmb-panel__title">{M.TITLE}</h3>
          {tab === "overview" && (
            <button type="button" className="pmb-viewall" onClick={() => setTab("members")}>
              {M.VIEW_ALL}
              <Icon name="ChevronRight" size={ICON_SIZES.XS} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
            </button>
          )}
        </div>

        {members.length === 0 ? (
          <p className="pmb-sub" style={{ marginTop: "12px" }}>
            No party members returned.
          </p>
        ) : (
          <ul className="pmb-members">
            {members.map((m) => (
              <li
                key={m.id}
                className={`pmb-member ${m.isYou ? "pmb-member--you" : ""}`}
              >
                <span
                  className="pmb-avatar"
                  style={{ backgroundColor: m.avatarUrl ? "transparent" : m.color }}
                >
                  {m.avatarUrl ? (
                    <img src={m.avatarUrl} alt={m.name} className="tg-s-b6ey1h" />
                  ) : (
                    m.initials
                  )}
                </span>
                <div className="pmb-member__ident">
                  <div className="pmb-member__name">
                    {m.name}
                    {m.isLead && <span className="pmb-chip pmb-chip--lead">{M.LEAD_CHIP}</span>}
                    {m.isYou && <span className="pmb-you">{M.YOU}</span>}
                  </div>
                  <div className="pmb-member__role">
                    {[m.position || m.role, m.handle].filter(Boolean).join(" · ")}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Cards>
    ),
    activity: (
      <Cards
        variant="base"
        className="pmb-panel"
        radius="md"
        bg="#ffffff"
        border="1px solid #e6ecf5"
        padding="24px"
      >
        <div className="pmb-panel__head">
          <h3 className="pmb-panel__title">{ACT.TITLE}</h3>
        </div>
        <p className="pmb-sub" style={{ marginTop: "4px" }}>
          Party activity feed is not integrated in the backend yet.
        </p>
      </Cards>
    ),
  };

  return (
    <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
      <ScrollArea>
        <div className="pmb-page">
          {/* ---------------- Page head ---------------- */}
          <div className="pmb-headrow">
            <div className="pmb-head">
              <h1 className="pmb-title">{HEADER.TITLE}</h1>
              <p className="pmb-sub">
                {HEADER.SUBTITLE.replace("{party}", party.name)}
              </p>
            </div>
            <div className="pmb-headactions">
              <button
                type="button"
                className="pmb-iconbtn"
                aria-label="Refresh"
                onClick={handleRefresh}
              >
                <Icon name="RefreshCw" size={ICON_SIZES.SM} color={COLORS.slate900} stroke={COLORS.slate900} />
              </button>
              <button
                type="button"
                className="pmb-how"
                onClick={() => navigate("/party-formation")}
              >
                <span className="pmb-how__dot" aria-hidden="true" />
                {HEADER.HOW_IT_WORKS}
              </button>
            </div>
          </div>

          {/* ---------------- Hero ---------------- */}
          <Cards
            variant="base"
            className="pmb-hero"
            radius="md"
            bg="#f2f7ff"
            border="1px solid #dbe7f8"
            padding="24px 28px"
          >
            <div className="pmb-hero__row">
              <div className="pmb-hero__ident">
                <span className="pmb-hero__logo" style={{ backgroundColor: party.avatarColor || COLORS.brandBlue }}>
                  {party.initials}
                </span>
                <div>
                  <div className="pmb-hero__name">
                    {party.name}
                    {party.rank && <span className="pmb-chip pmb-chip--rank">Rank {party.rank}</span>}
                    <span className="pmb-chip pmb-chip--live">
                      <Icon name="CircleCheck" size={ICON_SIZES["2XS"]} color={COLORS.green} stroke={COLORS.green} />
                      {party.active ? HERO.ACTIVE : "Inactive"}
                    </span>
                  </div>
                  <div className="pmb-hero__meta">
                    {[party.tag, party.category, party.location].filter(Boolean).join(" · ") || "Party"}
                  </div>
                  <div className="pmb-pill">
                    {HERO.ROLE_YOU.replace("{role}", youMember.position || youMember.role || "Member")}
                    {youMember.joinedAt && youMember.joinedAt !== "—" && (
                      <>
                        <span className="pmb-pill__dot" aria-hidden="true" />
                        {HERO.JOINED.replace("{when}", youMember.joinedAt)}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="pmb-hero__stats">
                {stats.map((s) => (
                  <div key={s.key} className="pmb-stat">
                    <span className="pmb-stat__value">{s.value}</span>
                    <span className="pmb-stat__label">
                      {HERO.STATS[s.key.toUpperCase()]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Cards>

          {/* ---------------- Tabs ---------------- */}
          <nav className="pmb-tabs" role="tablist">
            {[
              ["overview", TABS.OVERVIEW],
              ["quests", TABS.QUESTS.replace("{n}", String(questCount))],
              ["members", TABS.MEMBERS.replace("{n}", String(memberCount))],
              ["activity", TABS.ACTIVITY],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`pmb-tab ${tab === key ? "is-active" : ""}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* ---------------- Main + rail ---------------- */}
          <div className="pmb-layout">
            <div className="pmb-main">
              {tab === "overview" && (
                <>
                  {panels.quests}
                  {panels.members}
                  {panels.activity}
                </>
              )}
              {tab === "quests" && panels.quests}
              {tab === "members" && panels.members}
              {tab === "activity" && panels.activity}
            </div>

            <aside className="pmb-rail">
              {/* Your Party Profile */}
              <Cards
                variant="base"
                className="pmb-card"
                radius="md"
                bg="#ffffff"
                border="1px solid #e6ecf5"
                padding="20px"
              >
                <h3 className="pmb-card__title">{PROFILE.TITLE}</h3>
                <div className="pmb-card__me">
                  <span
                    className="pmb-avatar"
                    style={{ backgroundColor: youMember.avatarUrl ? "transparent" : youMember.color }}
                  >
                    {youMember.avatarUrl ? (
                      <img src={youMember.avatarUrl} alt={youMember.name} className="tg-s-b6ey1h" />
                    ) : (
                      youMember.initials
                    )}
                  </span>
                  <div>
                    <div className="pmb-card__name">{youMember.name}</div>
                    <div className="pmb-card__handle">
                      {PROFILE.ROLE}: {youMember.position || youMember.role}
                    </div>
                    {youMember.handle && <div className="pmb-card__handle">{youMember.handle}</div>}
                  </div>
                </div>
                <dl className="pmb-rows">
                  <div className="pmb-row"><dt>{PROFILE.ROLE}</dt><dd>{youMember.position || youMember.role}</dd></div>
                  <div className="pmb-row"><dt>{PROFILE.TRUST_POINTS}</dt><dd>{trustPoints} pts</dd></div>
                  <div className="pmb-row"><dt>{PROFILE.JOINED}</dt><dd>{youMember.joinedAt || "—"}</dd></div>
                  <div className="pmb-row"><dt>{PROFILE.CURRENT_RANK}</dt><dd>{party.rank ? `Rank ${party.rank}` : PROFILE.IN_PROGRESS}</dd></div>
                </dl>
              </Cards>

              {/* Rank Progress */}
              <Cards
                variant="base"
                className="pmb-card"
                radius="md"
                bg="#ffffff"
                border="1px solid #e6ecf5"
                padding="20px"
              >
                <div className="pmb-card__headrow">
                  <h3 className="pmb-card__title">{RANK_PROGRESS.TITLE}</h3>
                  <span className="pmb-chip pmb-chip--rank">{RANK_PROGRESS.BADGE}</span>
                </div>
                <p className="pmb-card__sub">{RANK_PROGRESS.SUB}</p>
                <ul className="pmb-goals">
                  {rankGoals.map((g) => (
                    <li key={g.key} className="pmb-goal">
                      <Icon
                        name={g.done ? "CircleCheck" : "Circle"}
                        size={ICON_SIZES.XS}
                        color={g.done ? COLORS.greenBright : COLORS.slate300}
                        stroke={g.done ? COLORS.greenBright : COLORS.slate300}
                      />
                      <span>{g.label}</span>
                      {g.note && <b>{g.note}</b>}
                    </li>
                  ))}
                </ul>
              </Cards>

              {/* Party Lead */}
              {leadMember && (
                <Cards
                  variant="base"
                  className="pmb-card"
                  radius="md"
                  bg="#ffffff"
                  border="1px solid #e6ecf5"
                  padding="20px"
                >
                  <h3 className="pmb-card__title">{LEAD.TITLE}</h3>
                  <div className="pmb-card__me">
                    <span
                      className="pmb-avatar pmb-avatar--sm"
                      style={{ backgroundColor: leadMember.avatarUrl ? "transparent" : leadMember.color }}
                    >
                      {leadMember.avatarUrl ? (
                        <img src={leadMember.avatarUrl} alt={leadMember.name} className="tg-s-b6ey1h" />
                      ) : (
                        leadMember.initials
                      )}
                    </span>
                    <div>
                      <div className="pmb-card__name">{leadMember.name}</div>
                      <div className="pmb-card__handle">{leadMember.position || leadMember.role}</div>
                      {leadMember.handle && <div className="pmb-card__handle">{leadMember.handle}</div>}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="pmb-message"
                    onClick={() => navigate("/communication")}
                  >
                    <Icon name="Mail" size={ICON_SIZES.SM} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
                    {LEAD.MESSAGE}
                  </button>
                </Cards>
              )}

              {/* Party Info */}
              <Cards
                variant="base"
                className="pmb-card"
                radius="md"
                bg="#ffffff"
                border="1px solid #e6ecf5"
                padding="20px"
              >
                <h3 className="pmb-card__title">{INFO.TITLE}</h3>
                <dl className="pmb-rows">
                  <div className="pmb-row"><dt>{INFO.VISIBILITY}</dt><dd>{party.visibility || "Public"}</dd></div>
                  <div className="pmb-row"><dt>{INFO.CHAT}</dt><dd>{party.communication || "In-app Chat"}</dd></div>
                  <div className="pmb-row"><dt>{INFO.AVAILABILITY}</dt><dd>{party.availability || "—"}</dd></div>
                  <div className="pmb-row">
                    <dt>{INFO.GUILD_ID}</dt>
                    <dd className="pmb-row__code">
                      {party.guildId || party.id}
                      <button
                        type="button"
                        className="pmb-copy"
                        aria-label={INFO.COPY_ID}
                        onClick={() => {
                          navigator.clipboard?.writeText(party.guildId || party.id).catch(() => {});
                          dispatch(showSnackbar({ message: INFO.COPIED, type: "success" }));
                        }}
                      >
                        <Icon name="Copy" size={ICON_SIZES.XS} color={COLORS.slate500} stroke={COLORS.slate500} />
                      </button>
                    </dd>
                  </div>
                </dl>
              </Cards>

              {/* Quick actions */}
              <Cards
                variant="base"
                className="pmb-card"
                radius="md"
                bg="#ffffff"
                border="1px solid #e6ecf5"
                padding="20px"
              >
                <h3 className="pmb-card__title">{QUICK_ACTIONS.TITLE}</h3>
                <ul className="pmb-qa">
                  {MEMBER_QUICK_ACTIONS.map((a) => (
                    <li key={a.key}>
                      <button
                        type="button"
                        className={`pmb-qa__btn ${a.key === "leave" ? "pmb-qa__btn--leave" : ""}`}
                        onClick={quickAction[a.key]}
                      >
                        <Icon
                          name={a.icon}
                          size={ICON_SIZES.SM}
                          color={a.color}
                          stroke={a.color}
                        />
                        <span>{a.label}</span>
                        <Icon
                          name="ChevronRight"
                          size={ICON_SIZES["2XS"]}
                          color={COLORS.slate400}
                          stroke={COLORS.slate400}
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </Cards>
            </aside>
          </div>
        </div>
      </ScrollArea>
    </DashboardLayout>
  );
}
