import React, { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardLayout, Cards, PrimaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { taskManagementApi } from "@/services/api";
import "./messages.css";

function getQuestId(quest) {
  return quest?.quest_id || quest?.id || quest?._id;
}

function getDisplayText(value, fallback = "") {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => getDisplayText(item)).filter(Boolean).join(", ") || fallback;
  }
  if (value && typeof value === "object") {
    for (const key of ["name", "title", "label", "value", "company_name", "display_name"]) {
      const text = getDisplayText(value[key]);
      if (text) return text;
    }
  }
  return fallback;
}

function formatBudget(quest) {
  const budget = quest?.budget_inr ?? quest?.budget;
  if (budget == null) return "Not specified";
  const amount = typeof budget === "object"
    ? budget.amount ?? budget.value
    : budget;
  const numericAmount = Number(String(amount).replace(/[₹,\s]/g, ""));
  return Number.isFinite(numericAmount)
    ? `₹${numericAmount.toLocaleString("en-IN")}`
    : getDisplayText(budget, "Not specified");
}

function formatDuration(quest) {
  if (quest?.timeline_days != null) {
    const days = Number(quest.timeline_days);
    if (Number.isFinite(days)) {
      return days % 7 === 0 ? `${days / 7} weeks` : `${days} days`;
    }
  }
  return getDisplayText(quest?.timeline, "Not specified");
}

export default function Messages() {
  const [quests, setQuests] = useState([]);
  const [selectedQuestId, setSelectedQuestId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [questDetails, setQuestDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const fetchQuests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await taskManagementApi.getMyWork();
      if (!Array.isArray(response?.quests)) {
        throw new Error("The active quests API returned an invalid response.");
      }

      const activeQuests = await Promise.all(response.quests.map(async (quest) => {
        const questId = getQuestId(quest);
        if (!questId) {
          throw new Error(`The active quest "${quest.title || "Untitled"}" is missing its quest ID.`);
        }

        const milestoneResponse = await taskManagementApi.getQuestMilestones(questId);
        if (!Array.isArray(milestoneResponse?.milestones)) {
          throw new Error(`Milestones for quest "${quest.title || questId}" could not be loaded.`);
        }

        return {
          ...quest,
          id: questId,
          milestones: milestoneResponse.milestones,
          milestone_count: quest.milestone_count ?? milestoneResponse.milestones.length,
        };
      }));

      setQuests(activeQuests);
      setSelectedQuestId((current) =>
        activeQuests.some((quest) => String(getQuestId(quest)) === String(current))
          ? current
          : getQuestId(activeQuests[0]) || null,
      );
    } catch (requestError) {
      console.error("Error fetching active quests for communication:", requestError);
      setError(requestError?.message || "Unable to load quests. Please try again.");
      setQuests([]);
      setSelectedQuestId(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuests();
  }, [fetchQuests]);

  useEffect(() => {
    if (!selectedQuestId) {
      setQuestDetails(null);
      setDetailsError("");
      setDetailsLoading(false);
      return undefined;
    }

    let active = true;
    setDetailsLoading(true);
    setDetailsError("");

    taskManagementApi.getQuest(selectedQuestId)
      .then((response) => {
        if (!active) return;
        const details = response?.quest || response;
        if (!details || typeof details !== "object") {
          throw new Error("The quest details API returned an invalid response.");
        }
        setQuestDetails({ id: String(selectedQuestId), details });
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Error fetching quest details for communication:", requestError);
        setDetailsError(requestError?.message || "Unable to load full quest details.");
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedQuestId]);

  const filteredQuests = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return quests;
    return quests.filter((quest) =>
      [quest.title, quest.client_name, quest.category, ...(Array.isArray(quest.skills) ? quest.skills : [])]
        .filter(Boolean)
        .some((value) => getDisplayText(value).toLowerCase().includes(query))
    );
  }, [quests, search]);

  const listedQuest = quests.find(
    (quest) => String(getQuestId(quest)) === String(selectedQuestId)
  ) || filteredQuests[0] || null;
  const selectedQuest = listedQuest && questDetails?.id === String(selectedQuestId)
    ? { ...listedQuest, ...questDetails.details }
    : listedQuest;
  const selectedQuestTitle = getDisplayText(selectedQuest?.title, "Untitled quest");
  const selectedClientName = getDisplayText(selectedQuest?.client_name, "Not specified");
  const selectedCategory = getDisplayText(selectedQuest?.category);
  const selectedSkills = Array.isArray(selectedQuest?.skills)
    ? selectedQuest.skills.map((skill) => getDisplayText(skill)).filter(Boolean)
    : [];

  return (
    <DashboardLayout>
      <div className="communication-app">
        <aside className="communication-browser">
          <div className="communication-browser-heading">
            <h1>Communication</h1>
            <span className="communication-heading-icon" aria-hidden="true">
              <Icon name="MessageSquareMore" size={18} color="#ffffff" />
            </span>
          </div>

          <label className="communication-search">
            <Icon name="Search" size={15} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search channels or quests..."
              aria-label="Search quest channels"
            />
          </label>

          <div className="communication-channel-section">
            <div className="communication-section-heading">
              <span>Quest Channels</span>
              <span className="communication-count">{quests.length}</span>
            </div>

            {loading && quests.length === 0 && (
              <div className="communication-list-state" role="status">Loading quests...</div>
            )}
            {error && quests.length === 0 && (
              <div className="communication-list-error" role="alert">
                <p>{error}</p>
                <button type="button" onClick={() => fetchQuests()}>Try again</button>
              </div>
            )}
            {!loading && !error && filteredQuests.length === 0 && (
              <div className="communication-list-state">
                {search ? "No quests match your search." : "No quests available yet."}
              </div>
            )}

            <div className="communication-quest-list">
              {filteredQuests.map((quest) => {
                const questId = getQuestId(quest);
                const active = String(questId) === String(selectedQuestId);
                const questTitle = getDisplayText(quest.title, "Untitled quest");
                return (
                  <button
                    className={`communication-quest-row${active ? " is-active" : ""}`}
                    key={questId || quest.title}
                    type="button"
                    onClick={() => setSelectedQuestId(questId)}
                  >
                    <span className="communication-quest-avatar">
                      {getDisplayText(quest.client_name || questTitle, "Q").charAt(0).toUpperCase()}
                    </span>
                    <span className="communication-quest-copy">
                      <strong>{questTitle}</strong>
                      <small>{getDisplayText(quest.client_name || quest.category, "Quest channel")}</small>
                    </span>
                    {quest.status && <span className="communication-quest-status">{getDisplayText(quest.status)}</span>}
                  </button>
                );
              })}
            </div>
            {error && quests.length > 0 && <p className="communication-inline-error" role="alert">{error}</p>}
          </div>

          <div className="communication-channel-section communication-empty-section">
            <div className="communication-section-heading"><span>Party Channels</span></div>
            <Cards className="communication-placeholder-card" padding="md" shadow="none">
              <strong>No party channels yet</strong>
              <p>Party conversations will appear here when the chat service is connected.</p>
            </Cards>
          </div>
          <div className="communication-channel-section communication-empty-section">
            <div className="communication-section-heading"><span>Direct Messages</span></div>
            <Cards className="communication-placeholder-card" padding="md" shadow="none">
              <strong>No direct messages yet</strong>
              <p>Private conversations will appear here when messaging is available.</p>
            </Cards>
          </div>
        </aside>

        <section className="communication-conversation" aria-label="Quest channel details">
          {selectedQuest ? (
            <>
              <header className="communication-conversation-header">
                <span className="communication-quest-avatar communication-quest-avatar-large">
                  {getDisplayText(selectedQuest.client_name || selectedQuestTitle, "Q").charAt(0).toUpperCase()}
                </span>
                <div className="communication-conversation-title">
                  <div className="communication-title-line">
                    <h2>{selectedQuestTitle}</h2>
                    <span className="communication-channel-badge">Quest Channel</span>
                  </div>
                  <p>{selectedClientName}{selectedCategory ? ` · ${selectedCategory}` : ""}</p>
                </div>
                <span className="communication-detail-icon" title="Quest details">
                  <Icon name="FileText" size={18} />
                </span>
              </header>

              <div className="communication-date-divider"><span>Quest details</span></div>
              <div className="communication-conversation-content">
                <div className="communication-system-event">
                  <span className="communication-system-icon"><Icon name="NotebookText" size={16} color="#1d5bc4" /></span>
                  <div>
                    <strong>Quest channel preview</strong>
                    <p>Quest information is loaded from the quests API.</p>
                  </div>
                </div>

                {detailsLoading && (
                  <p className="communication-detail-status" role="status">Loading full quest details...</p>
                )}
                {detailsError && (
                  <p className="communication-detail-error" role="alert">
                    {detailsError} Showing the details available in the quest list.
                  </p>
                )}

                <Cards className="communication-quest-details" padding="md" shadow="none">
                  <h3>{selectedQuestTitle}</h3>
                  {selectedQuest.description && (
                    <p className="communication-quest-description">
                      {getDisplayText(selectedQuest.description)}
                    </p>
                  )}
                  <div className="communication-detail-grid">
                    <div><span>Client</span><strong>{selectedClientName}</strong></div>
                    <div><span>Budget</span><strong>{formatBudget(selectedQuest)}</strong></div>
                    <div><span>Duration</span><strong>{formatDuration(selectedQuest)}</strong></div>
                    <div><span>Milestones</span><strong>{getDisplayText(selectedQuest.milestone_count, "Not specified")}</strong></div>
                    {selectedQuest.required_min_rank && (
                      <div><span>Minimum rank</span><strong>{getDisplayText(selectedQuest.required_min_rank)}</strong></div>
                    )}
                    {selectedQuest.status && (
                      <div><span>Status</span><strong>{getDisplayText(selectedQuest.status)}</strong></div>
                    )}
                  </div>
                  {selectedSkills.length > 0 && (
                    <div className="communication-skills">
                      <span>Skills</span>
                      <div>{selectedSkills.map((skill) => <span key={skill}>{skill}</span>)}</div>
                    </div>
                  )}
                </Cards>

                <div className="communication-chat-unavailable" role="status">
                  <Icon name="CircleQuestionMark" size={17} color="#6880a6" />
                  <p>Quest information is available, but this API does not include chat creation or message endpoints. Messages cannot be sent or saved yet.</p>
                </div>
              </div>

              <form className="communication-composer" onSubmit={(event) => event.preventDefault()}>
                <input
                  type="text"
                  placeholder="Messaging isn't available yet"
                  aria-label="Message"
                  disabled
                />
                <button type="button" disabled aria-label="Send message">
                  <Icon name="Send" size={17} color="#ffffff" />
                </button>
              </form>
            </>
          ) : (
            <div className="communication-no-selection">
              <span><Icon name="MessageSquareMore" size={30} color="#4777c3" /></span>
              <h2>{loading ? "Loading quests..." : error ? "Couldn't load quests" : "No quest channels yet"}</h2>
              <p>{error || "When quests are returned by the API, select one to see its details here."}</p>
              {error && <PrimaryButton className="communication-retry-button" onClick={() => fetchQuests()}>Retry</PrimaryButton>}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
