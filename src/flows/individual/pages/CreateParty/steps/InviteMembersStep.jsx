// [TechGuild Update: 13-10-2026] Create Party wizard — Step 2 "Invite Members" (Figma "Party 2", node 193:3335)
import React, { useState } from "react";
import { Cards, TextInput, PrimaryButton, SecondaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { MemberAvatar } from "@/flows/shared/party/PartyUi";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { showSnackbar } from "@/store";
import { useDispatch } from "react-redux";
import "./invitemembers.css";
import { COLORS } from "@/constants";

const { MEMBERS, LIMITS } = APP_STRINGS.CREATE_PARTY;

const AVATAR_COLORS = ["#e7000b", "#0ea5e9", "#00a63e", "#db2777", "#f54900"];
const SEARCH_UNAVAILABLE_MSG =
  "User search is not available yet — the backend API isn't integrated.";

export default function InviteMembersStep({
  draft,
  update,
  leadName = "You",
}) {
  const dispatch = useDispatch();
  const [tab, setTab] = useState("search");
  const [query, setQuery] = useState("");

  const remaining = Math.max(0, LIMITS.MEMBERS_MIN - (1 + draft.invited.length));

  const notifySearchUnavailable = () => {
    dispatch(showSnackbar({ message: SEARCH_UNAVAILABLE_MSG, type: "warning" }));
  };

  const handleSearchChange = (e) => {
    setQuery(e.target.value);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    notifySearchUnavailable();
  };

  const removeInvite = (id) => {
    update("invited", (prev) => prev.filter((m) => m.id !== id));
  };

  const slug = String(draft.tag || "party").trim().replace(/^@/, "") || "party";
  const inviteLinkUrl = `${window.location.origin}/party-formation/join/${slug}`;

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLinkUrl);
      dispatch(showSnackbar({ message: MEMBERS.LINK_COPIED, type: "success" }));
    } catch {
      dispatch(showSnackbar({ message: inviteLinkUrl, type: "info" }));
    }
  };

  return (
    <div className="cp-fields">
      {/* ---------------- Tabs ---------------- */}
      <div className="cp-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "search"}
          className={`cp-tab ${tab === "search" ? "is-active" : ""}`}
          onClick={() => setTab("search")}
        >
          {MEMBERS.TAB_SEARCH}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "link"}
          className={`cp-tab ${tab === "link" ? "is-active" : ""}`}
          onClick={() => setTab("link")}
        >
          {MEMBERS.TAB_LINK}
        </button>
      </div>

      {/* ---------------- Search Users tab ---------------- */}
      {tab === "search" && (
        <>
          <form className="cp-searchbar" onSubmit={handleSearchSubmit}>
            <TextInput
              name="member-search"
              placeholder={MEMBERS.SEARCH_PLACEHOLDER}
              value={query}
              onChange={handleSearchChange}
              leftIcon={
                <Icon name="Search" size={ICON_SIZES.MD} color={COLORS.gray400} stroke={COLORS.gray400} />
              }
              containerClassName="cp-grow"
            />
            <SecondaryButton
              className="cp-filters-btn"
              text={MEMBERS.FILTERS}
              icon={<Icon name="Settings" size={ICON_SIZES.MD} color={COLORS.gray700} stroke={COLORS.gray700} />}
              iconPosition="left"
              onClick={notifySearchUnavailable}
            />
          </form>

          <div className="cp-userlist">
            <p className="cp-empty">
              {query.trim()
                ? "User search is not available yet — backend API is not integrated."
                : "Search by name, username, or email to find collaborators, or share your invite link."}
            </p>
          </div>

          <button type="button" className="cp-linkbtn" onClick={notifySearchUnavailable}>
            {MEMBERS.VIEW_MORE}
            <Icon name="ChevronDown" size={ICON_SIZES.SM} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
          </button>

          {/* ---------------- Invited list ---------------- */}
          <div className="cp-invited">
            <div className="cp-invited__head">
              <h4 className="cp-invited__title">
                {MEMBERS.INVITED_TITLE}{" "}
                <span className="cp-invited__count">
                  ({1 + draft.invited.length} / {LIMITS.MEMBERS_MIN} minimum required)
                </span>
              </h4>
              {draft.invited.length > 0 && (
                <button
                  type="button"
                  className="cp-linkbtn cp-linkbtn--danger"
                  onClick={() => update("invited", [])}
                >
                  {MEMBERS.CLEAR_ALL}
                </button>
              )}
            </div>

            <div className="cp-invited__list">
              <div className="cp-user cp-user--invited">
                <MemberAvatar name={leadName} size={40} color={COLORS.brandBlue} />
                <div className="cp-user__who">
                  <p className="cp-user__name">
                    {leadName === "You" ? "You" : `You (${leadName})`}{" "}
                    <span className="cp-role-pill">{MEMBERS.ROLE_LEAD}</span>
                  </p>
                </div>
                <span className="cp-lead-tag">
                  {MEMBERS.STATUS_LEAD}
                  <Icon name="Star" size={ICON_SIZES["2XS"]} color="#f54900" stroke="#f54900" />
                </span>
              </div>

              {draft.invited.map((m, i) => (
                <div key={m.id} className="cp-user cp-user--invited">
                  <MemberAvatar
                    name={m.name}
                    size={40}
                    color={AVATAR_COLORS[i % AVATAR_COLORS.length]}
                  />
                  <div className="cp-user__who">
                    <p className="cp-user__name">{m.name}</p>
                    <p className="cp-user__handle">{m.handle}</p>
                  </div>
                  <span className="cp-pending-tag">{MEMBERS.STATUS_PENDING}</span>
                  <button
                    type="button"
                    className="cp-iconbtn"
                    onClick={() => removeInvite(m.id)}
                    aria-label={`Remove ${m.name}`}
                  >
                    <Icon name="Trash" size={ICON_SIZES.MD} color={COLORS.gray400} stroke={COLORS.gray400} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {remaining > 0 ? (
            <div className="cp-minhint">
              <span className="cp-minhint__icon">
                <Icon name="Users" size={ICON_SIZES.LG} color={COLORS.gray400} stroke={COLORS.gray400} />
              </span>
              <p className="cp-minhint__title">
                {MEMBERS.MIN_HINT_TITLE.replace("{n}", String(remaining))}
              </p>
              <p className="cp-minhint__body">
                {MEMBERS.MIN_HINT_BODY.replace("{n}", LIMITS.MEMBERS_MIN)}
              </p>
            </div>
          ) : (
            <div className="cp-minhint cp-minhint--done">
              <span className="cp-minhint__icon">
                <Icon name="CircleCheck" size={ICON_SIZES.LG} color={COLORS.greenBright} stroke={COLORS.greenBright} />
              </span>
              <p className="cp-minhint__title">
                {LIMITS.MEMBERS_MIN} members queued — you can continue.
              </p>
            </div>
          )}
        </>
      )}

      {/* ---------------- Invite-link tab ---------------- */}
      {tab === "link" && (
        <Cards
          variant="base"
          className="cp-linkcard"
          radius="md"
          bg="rgba(255,255,255,0.6)"
          border="1px solid #e7edf8"
          padding="28px"
        >
          <h4 className="cp-linkcard__title">{MEMBERS.INVITE_LINK_TITLE}</h4>
          <p className="cp-linkcard__body">{MEMBERS.INVITE_LINK_BODY}</p>
          <div className="cp-linkcard__row">
            <code className="cp-linkcard__url">{inviteLinkUrl}</code>
            <PrimaryButton
              className="cp-linkcard__copy"
              text={MEMBERS.COPY_LINK}
              icon={<Icon name="Files" size={ICON_SIZES.SM} color={COLORS.white} stroke={COLORS.white} />}
              iconPosition="left"
              onClick={copyInviteLink}
            />
          </div>
        </Cards>
      )}
    </div>
  );
}
