// 25-11-2026
import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout, Loader } from "@/Components";
import { taskManagementApi } from "@/services/api";

const getQuestList = (response) => {
  if (Array.isArray(response)) return response;
  const quests = response?.quests || response?.active_quests;
  if (Array.isArray(quests)) return quests;
  throw new Error("The active quests API returned an invalid response.");
};

const getMilestoneList = (response) => {
  if (Array.isArray(response?.milestones)) return response.milestones;
  throw new Error("The milestone API returned an invalid response.");
};

export default function ActiveQuests() {
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchActiveQuests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await taskManagementApi.getClientActiveQuests();
      const activeQuests = getQuestList(response);
      const questsWithMilestones = await Promise.all(
        activeQuests.map(async (quest) => {
          const questId = quest.id || quest.quest_id || quest._id;
          if (!questId) {
            throw new Error(`Quest "${quest.title || "Untitled"}" is missing its ID.`);
          }

          const milestoneResponse = await taskManagementApi.getClientQuestMilestones(questId);
          return {
            ...quest,
            id: questId,
            milestones: getMilestoneList(milestoneResponse),
          };
        }),
      );
      setQuests(questsWithMilestones);
    } catch (err) {
      console.error("Error fetching client task management data:", err);
      setError(err?.message || "Failed to load active quests.");
      setQuests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActiveQuests();
  }, [fetchActiveQuests]);

  return (
    <DashboardLayout>
      <div
        className="client-contracts-page"
        style={{
          padding: "32px 40px",
          maxWidth: "1380px",
          margin: "0 auto",
          width: "100%",
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
        }}
      >
        <header className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h1 className="fs-3 fw-bold mb-1">Active Quests</h1>
            <p className="text-secondary mb-0">
              Track the quests you have hired for and monitor their progress.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={fetchActiveQuests}
            disabled={loading}
            style={{ position: "relative" }}
          >
            <span style={{ visibility: loading ? "hidden" : "visible" }}>Refresh</span>
            {loading && (
              <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                <Loader size={16} />
              </span>
            )}
          </button>
        </header>

        {error && (
          <div className="alert alert-danger mb-4" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div role="status" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", minHeight: "calc(100vh - 200px)", width: "100%" }}>
            <Loader />
          </div>
        ) : quests.length === 0 ? (
          <div className="text-center py-5 bg-white rounded-3 border p-5">
            <h2 className="fs-4 fw-bold mb-2">No Active Quests</h2>
            <p className="text-secondary mb-3">
              Once you hire a freelancer for a quest, it will appear here.
            </p>
            <Link to="/client-quest-board" className="btn btn-primary">
              View Quest Board
            </Link>
          </div>
        ) : (
          <div className="row g-4">
            {quests.map((quest) => {
              const freelancer =
                quest.freelancer?.full_name ||
                quest.freelancer?.name ||
                quest.freelancer_name ||
                quest.assignee_name;
              const milestones = quest.milestones;

              return (
                <div className="col-12" key={quest.id}>
                  <article className="card p-4 border rounded-3 shadow-sm bg-white">
                    <div className="d-flex justify-content-between align-items-start gap-3 mb-4">
                      <div>
                        <h2 className="fs-5 fw-bold mb-1">
                          {quest.title || quest.quest_title || "Active Quest"}
                        </h2>
                        {freelancer && (
                          <p className="text-secondary mb-1">
                            Freelancer: <strong>{freelancer}</strong>
                          </p>
                        )}
                        {(quest.accepted_at || quest.started_at) && (
                          <p className="text-secondary small mb-0">
                            Started{" "}
                            {new Date(quest.accepted_at || quest.started_at).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <span className="badge bg-success-subtle text-success border border-success-subtle text-capitalize">
                        {String(quest.status || "Active").replaceAll("_", " ")}
                      </span>
                    </div>

                    <section>
                      <h3 className="fw-bold text-secondary text-uppercase fs-7 mb-3">
                        Milestones
                      </h3>
                      {milestones.length === 0 ? (
                        <p className="text-muted fs-6 mb-0">
                          No milestones configured for this quest.
                        </p>
                      ) : (
                        <div className="d-flex flex-column gap-3">
                          {milestones.map((milestone, index) => (
                            <div
                              key={milestone.id || `${quest.id}-${index}`}
                              className="milestone-row p-3 bg-light rounded-3 border d-flex justify-content-between align-items-center"
                            >
                              <div>
                                <div className="fw-bold fs-6">
                                  {milestone.name || milestone.title || `Milestone ${index + 1}`}
                                </div>
                                {milestone.amount != null && (
                                  <div className="text-success fw-semibold fs-7">
                                    {milestone.currency || quest.currency || "INR"}{" "}
                                    {Number(milestone.amount).toLocaleString("en-IN")}
                                  </div>
                                )}
                              </div>
                              <span className="badge bg-white text-dark border text-capitalize">
                                {String(milestone.status || "Pending").replaceAll("_", " ")}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </article>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}