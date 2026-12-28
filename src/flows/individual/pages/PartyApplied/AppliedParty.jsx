// [TechGuild Update: 23-10-2026] Party Management — applicant state (honest empty state until applications API exists)
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout, Cards, Loader } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { ScrollArea } from "@/flows/shared/party/PartyUi";
import PartyCard from "@/flows/individual/pages/JoinParty/PartyCard";
import { normalizePartyRecord } from "@/flows/individual/pages/JoinParty/partyData";
import { partyApi } from "@/services/api/modules/partyApi";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import "./appliedparty.css";
import { COLORS } from "@/constants";

const { HEADER, HERO, APPLICATIONS: A, EXPLORE, TIP } =
  APP_STRINGS.PARTY_APPLIED;

export default function AppliedParty() {
  const navigate = useNavigate();
  const [explore, setExplore] = useState([]);
  const [loadingExplore, setLoadingExplore] = useState(true);

  useEffect(() => {
    let active = true;
    partyApi
      .getAvailableParties({ page: 1, limit: 2 })
      .then((res) => {
        if (!active) return;
        const list = res?.data?.parties ?? res?.parties ?? res?.data ?? [];
        const normalized = Array.isArray(list)
          ? list.map(normalizePartyRecord).filter(Boolean)
          : [];
        setExplore(normalized.slice(0, 2));
      })
      .catch(() => {
        if (active) setExplore([]);
      })
      .finally(() => {
        if (active) setLoadingExplore(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
      <ScrollArea>
        <div className="pa-page">
          {/* ---------------- Page head ---------------- */}
          <div className="pa-head">
            <h1 className="pa-title">{HEADER.TITLE}</h1>
            <p className="pa-sub">{HEADER.SUBTITLE}</p>
          </div>

          {/* ---------------- Blue hero card ---------------- */}
          <Cards
            variant="base"
            className="pa-hero"
            radius="md"
            bg="#eaf2ff"
            border="1px solid #dbe7f8"
            padding="28px 32px"
          >
            <div className="pa-hero__row">
              <div className="pa-hero__text">
                <button
                  type="button"
                  className="pa-hero__switch"
                  onClick={() => navigate("/party-formation")}
                  aria-label={HERO.SWITCH}
                >
                  {HERO.SWITCH}
                  <Icon
                    name="ChevronDown"
                    size={ICON_SIZES["2XS"]}
                    color="#075bff"
                    stroke="#075bff"
                    strokeWidth={2}
                  />
                </button>
                <h2 className="pa-hero__title">
                  {HERO.TITLE.replace("{n}", "0")}
                </h2>
                <p className="pa-hero__body">{HERO.BODY}</p>
              </div>

              {/* Decoration — matches the frame's chat-card + hourglass cluster */}
              <div className="pa-hero__art" aria-hidden="true">
                <span className="pa-hero__arrow">
                  <Icon name="ArrowRight" size={16} color="#93b4f0" stroke="#93b4f0" />
                </span>
                <span className="pa-hero__tile">
                  <Icon name="Send" size={26} color="#075bff" stroke="#075bff" />
                  <span className="pa-hero__chat">
                    <span className="tg-s-1mpdnf" />
                    <span className="tg-s-fhzcl6" />
                    <span className="tg-s-7rjmng" />
                  </span>
                </span>
                <span className="pa-hero__bell">
                  <Icon name="Clock" size={22} color="#93b4f0" stroke="#93b4f0" />
                </span>
              </div>
            </div>
          </Cards>

          {/* ---------------- Your Applications ---------------- */}
          <Cards
            variant="base"
            className="pa-panel"
            radius="md"
            bg="#ffffff"
            border="1px solid #e2e9f4"
            padding="28px 28px"
          >
            <div className="pa-panel__head">
              <h3 className="pa-panel__title">
                {A.TITLE}
                <span className="pa-badge">0</span>
              </h3>
            </div>

            <div className="pa-strip" style={{ marginTop: "14px" }}>
              <Icon
                name="CircleQuestionMark"
                size={ICON_SIZES.SM}
                color="#075bff"
                stroke="#075bff"
              />
              <p>
                Party application and invitee inbox tracking is not available in the backend API yet. Ask a Party Lead to invite you using your User ID.
              </p>
            </div>
            <div className="pa-strip" style={{ marginTop: "10px" }}>
              <Icon
                name="Clock"
                size={ICON_SIZES.SM}
                color="#075bff"
                stroke="#075bff"
              />
              <p>{A.NOTE}</p>
            </div>
          </Cards>

          {/* ---------------- Explore More Parties ---------------- */}
          <Cards
            variant="base"
            className="pa-panel"
            radius="md"
            bg="#ffffff"
            border="1px solid #e2e9f4"
            padding="28px 28px"
          >
            <div className="pa-panel__head pa-panel__head--split">
              <div>
                <h3 className="pa-panel__title">{EXPLORE.TITLE}</h3>
                <p className="pa-panel__sub">{EXPLORE.SUB}</p>
              </div>
              <button
                type="button"
                className="pa-linkout"
                onClick={() => navigate("/party-formation/join")}
              >
                {EXPLORE.VIEW_ALL}
                <Icon
                  name="ArrowRight"
                  size={ICON_SIZES.SM}
                  color="#075bff"
                  stroke="#075bff"
                />
              </button>
            </div>

            {loadingExplore ? (
              <div style={{ padding: "24px 0", display: "flex", justifyContent: "center" }}>
                <Loader size={48} />
              </div>
            ) : explore.length === 0 ? (
              <p className="pa-panel__sub" style={{ marginTop: "12px" }}>
                No available parties to display right now.
              </p>
            ) : (
              <div className="pa-explore">
                {explore.map((p) => (
                  <PartyCard
                    key={p.id}
                    party={p}
                    onView={() => navigate(`/party-formation/join/${p.id}`)}
                    onRequest={() => navigate(`/party-formation/join/${p.id}/request`)}
                  />
                ))}
              </div>
            )}

            <div className="pa-strip">
              <Icon
                name="Lightbulb"
                size={ICON_SIZES.SM}
                color={COLORS.amber}
                stroke={COLORS.amber}
              />
              <p>{TIP.TEXT}</p>
              <button
                type="button"
                className="pa-strip__cta"
                onClick={() => navigate("/profile")}
              >
                {TIP.CTA}
                <Icon
                  name="ArrowRight"
                  size={ICON_SIZES.SM}
                  color="#075bff"
                  stroke="#075bff"
                />
              </button>
            </div>
          </Cards>
        </div>
      </ScrollArea>
    </DashboardLayout>
  );
}
