// [TechGuild Update: 13-10-2026] Join Party — discover & inspect parties
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Cards, DashboardLayout, Loader, PrimaryButton, SecondaryButton } from "@/Components";
import BrowseParties from "./screens/BrowseParties";
import PartyDetail from "./screens/PartyDetail";
import RequestJoin from "./screens/RequestJoin";
import { BrowseRail, DetailRail, RequestRail } from "./JoinRail";
import { normalizePartyRecord, normalizeSkillNames } from "./partyData";
import { partyApi, getPartyApiError, isPartyUuid } from "@/services/api/modules/partyApi";
import { APP_STRINGS } from "@/constants/string";
import { showSnackbar } from "@/store";
import { ScrollArea, BackLink } from "@/flows/shared/party/PartyUi";
import "./joinparty.css";

const { HEADER } = APP_STRINGS.JOIN_PARTY;

const EMPTY_REQUEST = {
  role: null,
  intro: "",
  links: { portfolio: "", behance: "", github: "", linkedin: "" },
  availability: null,
  startDate: "",
};

export default function JoinParty() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { partyId, step } = useParams();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [form, setForm] = useState(EMPTY_REQUEST);
  const [errors, setErrors] = useState({});
  const [party, setParty] = useState(null);
  const [loadingParty, setLoadingParty] = useState(false);
  const [partyError, setPartyError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [matchedCount, setMatchedCount] = useState(0);

  const update = useCallback((key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }, []);

  useEffect(() => {
    if (!partyId) {
      setParty(null);
      setPartyError("");
      setLoadingParty(false);
      return;
    }

    if (!isPartyUuid(partyId)) {
      setParty(null);
      setLoadingParty(false);
      setPartyError("Invalid party ID. Please select a valid party from the directory.");
      return;
    }

    let active = true;
    setLoadingParty(true);
    setPartyError("");

    Promise.allSettled([
      partyApi.getPartyById(partyId),
      partyApi.getPartyMembers(partyId),
      partyApi.getPartyPortfolio(partyId),
      partyApi.getPartySkills(partyId),
    ])
      .then(([detailRes, membersRes, portfolioRes, skillsRes]) => {
        if (!active) return;
        if (detailRes.status === "rejected") {
          const msg = getPartyApiError(detailRes.reason, "Failed to load party details.");
          setParty(null);
          setPartyError(msg);
          dispatch(showSnackbar({ message: msg, type: "error" }));
          return;
        }

        const base = normalizePartyRecord(detailRes.value);
        if (!base || !base.id) {
          setParty(null);
          setPartyError("Party not found.");
          return;
        }

        if (membersRes.status === "fulfilled") {
          const mList =
            membersRes.value?.data?.members ??
            membersRes.value?.members ??
            membersRes.value?.data ??
            [];
          if (Array.isArray(mList) && mList.length > 0) {
            const normalizedMembers = normalizePartyRecord({ ...base, members: mList });
            if (normalizedMembers?.roster?.length) {
              base.roster = normalizedMembers.roster;
              base.members = base.members || normalizedMembers.roster.length;
            }
          }
        }

        if (portfolioRes.status === "fulfilled") {
          const pList =
            portfolioRes.value?.data?.portfolio ??
            portfolioRes.value?.portfolio ??
            portfolioRes.value?.data ??
            [];
          if (Array.isArray(pList)) {
            base.portfolio = pList;
          }
        }

        if (skillsRes.status === "fulfilled") {
          const sList =
            skillsRes.value?.data?.skills ??
            skillsRes.value?.skills ??
            skillsRes.value?.data ??
            [];
          const names = normalizeSkillNames(sList);
          if (names.length > 0) {
            base.skills = names;
          }
        }

        setParty(base);
      })
      .finally(() => {
        if (active) setLoadingParty(false);
      });

    return () => {
      active = false;
    };
  }, [partyId, reloadTick, dispatch]);

  // No join-request submission API exists yet, so never allow a fake /success step.
  useEffect(() => {
    if (step === "success" && partyId && isPartyUuid(partyId)) {
      navigate(`/party-formation/join/${partyId}`, { replace: true });
    }
  }, [step, partyId, navigate]);

  const goView = (p) => navigate(`/party-formation/join/${p.id}`);
  const goRequest = (p) => navigate(`/party-formation/join/${p.id}/request`);

  const handleSubmit = () => {
    dispatch(
      showSnackbar({
        message: "Join request submission is not available yet — backend API is not integrated.",
        type: "warning",
      }),
    );
  };

  /* ---------------- Step 1: browse ---------------- */
  if (!partyId) {
    return (
      <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="jp-page">
            <BackLink label={HEADER.BACK_TO_MANAGEMENT} onClick={() => navigate("/party-formation")} />
            <div className="jp-head">
              <h1 className="jp-title">{HEADER.BROWSE_TITLE}</h1>
              <p className="jp-sub">{HEADER.BROWSE_SUBTITLE}</p>
            </div>
            <div className="jp-layout">
              <div className="jp-main">
                <BrowseParties
                  onView={goView}
                  onRequest={goRequest}
                  initialSearch={initialSearch}
                  onCountChange={setMatchedCount}
                />
              </div>
              <aside className="jp-rail">
                <BrowseRail matchedCount={matchedCount} />
              </aside>
            </div>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  /* ---------------- Loading state for party lookup ---------------- */
  if (loadingParty) {
    return (
      <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="jp-page">
            <BackLink label={HEADER.BACK_TO_BROWSE} onClick={() => navigate("/party-formation/join")} />
            <div className="tg-s-18o2k5">
              <Loader size={68} />
            </div>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  /* ---------------- Error / Not Found state ---------------- */
  if (partyError || !party) {
    return (
      <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="jp-page jp-page--narrow">
            <BackLink label={HEADER.BACK_TO_BROWSE} onClick={() => navigate("/party-formation/join")} />
            <Cards
              variant="base"
              radius="md"
              bg="#ffffff"
              border="1px solid #e7edf8"
              padding="32px"
            >
              <h2 className="jd__title">Unable to load party</h2>
              <p className="jd__p">{partyError || "The requested party could not be found."}</p>
              <div className="jd-hero__actions" style={{ marginTop: "20px" }}>
                <SecondaryButton
                  text="Back to Browse Parties"
                  onClick={() => navigate("/party-formation/join")}
                />
                {isPartyUuid(partyId) && (
                  <PrimaryButton
                    text="Retry"
                    onClick={() => setReloadTick((t) => t + 1)}
                  />
                )}
              </div>
            </Cards>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  /* ---------------- Step 3: request ---------------- */
  if (step === "request") {
    return (
      <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="jp-page">
            <BackLink
              label={HEADER.BACK_TO_PARTY.replace("{party}", party.name)}
              onClick={() => navigate(`/party-formation/join/${party.id}`)}
            />
            <div className="jp-head">
              <h1 className="jp-title">{HEADER.REQUEST_TITLE}</h1>
              <p className="jp-sub">
                {HEADER.REQUEST_SUBTITLE.replace("{party}", party.name)}
              </p>
            </div>
            <div className="jp-layout">
              <div className="jp-main">
                <RequestJoin
                  party={party}
                  form={form}
                  update={update}
                  errors={errors}
                  onBack={() => navigate(`/party-formation/join/${party.id}`)}
                  onSubmit={handleSubmit}
                />
              </div>
              <aside className="jp-rail">
                <RequestRail party={party} />
              </aside>
            </div>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  /* ---------------- Step 2: detail ---------------- */
  return (
    <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
      <ScrollArea>
        <div className="jp-page">
          <BackLink label={HEADER.BACK_TO_BROWSE} onClick={() => navigate("/party-formation/join")} />
          <div className="jp-layout">
            <div className="jp-main">
              <PartyDetail
                party={party}
                onRequest={() => navigate(`/party-formation/join/${party.id}/request`)}
              />
            </div>
            <aside className="jp-rail">
              <DetailRail
                party={party}
                onRequest={() => navigate(`/party-formation/join/${party.id}/request`)}
              />
            </aside>
          </div>
        </div>
      </ScrollArea>
    </DashboardLayout>
  );
}
