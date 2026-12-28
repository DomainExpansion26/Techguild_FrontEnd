// [TechGuild Update: 13-10-2026] Join Party — party card used in the browse grid/list
import React from "react";
import { Cards, PrimaryButton, SecondaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { Stars } from "@/flows/shared/party/PartyUi";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { RANK_TONES, getInitials } from "./partyData";
import "./partycard.css";
import { COLORS } from "@/constants";

const { BROWSE } = APP_STRINGS.JOIN_PARTY;

export default function PartyCard({ party, onView, onRequest }) {
  const tone = party.rank ? (RANK_TONES[party.rank] || RANK_TONES.F) : null;
  const skills = Array.isArray(party.skills) ? party.skills : [];
  const lookingFor = Array.isArray(party.lookingFor) ? party.lookingFor : [];

  return (
    <Cards
      variant="base"
      className="jc"
      radius="md"
      bg="rgba(255,255,255,0.6)"
      border="1px solid #e7edf8"
      padding="22px"
    >
      <div className="jc__head">
        <span className="jc__avatar" style={{ backgroundColor: party.avatarColor || COLORS.brandBlue }}>
          {party.logoUrl ? (
            <img src={party.logoUrl} alt={party.name} className="tg-s-b6ey1h" />
          ) : (
            getInitials(party.name)
          )}
        </span>
        <div className="jc__ident">
          <div className="jc__name">
            {party.name}
            {party.verified && (
              <span className="jc__verified" aria-label="Verified">
                <Icon name="CircleCheck" size={ICON_SIZES.SM} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
              </span>
            )}
          </div>
          <div className="jc__meta">
            {party.category || party.tag || "Party"}
            <span className="jc__sep">·</span>
            <Icon name="Users" size={ICON_SIZES["2XS"]} color={COLORS.slate400} stroke={COLORS.slate400} />
            {party.members ?? 0} Members
          </div>
        </div>
        {tone && (
          <span
            className="jc__rank"
            style={{ backgroundColor: tone.bg, color: tone.fg }}
          >
            Rank {party.rank}
          </span>
        )}
      </div>

      {party.rating !== null && party.rating !== undefined && (
        <div className="jc__rating">
          <Stars value={party.rating} size={ICON_SIZES.SM} />
          <span className="jc__rating-value">
            {party.rating} ({party.reviewCount ?? 0})
          </span>
        </div>
      )}

      {lookingFor.length > 0 && (
        <>
          <p className="jc__label">{BROWSE.LOOKING_FOR}</p>
          <div className="jc__chips">
            {lookingFor.map((r) => (
              <span key={r} className="jc__chip jc__chip--role">
                {r}
              </span>
            ))}
          </div>
        </>
      )}

      {skills.length > 0 && (
        <>
          <p className="jc__label">{BROWSE.SKILLS}</p>
          <div className="jc__chips">
            {skills.slice(0, 4).map((s) => (
              <span key={s} className="jc__chip">
                {s}
              </span>
            ))}
          </div>
        </>
      )}

      <p className="jc__about">{party.about || "No description provided."}</p>

      <div className="jc__stats">
        <span>
          <Icon name="Files" size={ICON_SIZES.XS} color={COLORS.slate400} stroke={COLORS.slate400} />
          {party.activeQuests ?? 0} Active Quests
        </span>
        {party.success !== null && party.success !== undefined && (
          <span>
            <Icon name="TrendingUp" size={ICON_SIZES.XS} color={COLORS.slate400} stroke={COLORS.slate400} />
            {party.success}% Success Rate
          </span>
        )}
      </div>

      <div className="jc__actions">
        <SecondaryButton
          className="jc__view"
          text={BROWSE.VIEW_PARTY}
          onClick={() => onView(party)}
        />
        <PrimaryButton
          className="jc__join"
          text={BROWSE.REQUEST_TO_JOIN}
          onClick={() => onRequest(party)}
        />
      </div>
    </Cards>
  );
}
