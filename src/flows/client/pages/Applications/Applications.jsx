// 08-12-2026
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { DashboardLayout, Cards, Loader } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { ICON_SIZES } from "@/constants/sizes";
import { questsApi } from "@/services/api";
import { showSnackbar } from "@/store";
import {
  USE_MOCK_APPLICATIONS_DATA,
  MOCK_CLIENT_APPLICATIONS_QUESTS,
  ROWS_PER_PAGE_OPTIONS,
  extractQuestsList,
  extractApplicationsList,
  buildQuestApplicationGroups,
  filterAndSortApplications,
  paginateApplications,
  normalizeApplicationRecord,
  formatBudgetInr,
  getAvailabilityVariant,
  getRankVariant,
} from "./applicationsData";
import "./Applications.css";
import { COLORS } from "@/constants";

const PENDING_STATUSES = new Set(["submitted", "pending", "shortlisted", "under_review"]);

export default function Applications() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const questBoardBase = location.pathname.startsWith("/client/")
    ? "/client/quest-board"
    : "/client-quest-board";

  const [questGroups, setQuestGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [coldStart, setColdStart] = useState(false);
  const [error, setError] = useState(null);
  const [usingMockData, setUsingMockData] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrderByQuest, setSortOrderByQuest] = useState({});
  const [pageByQuest, setPageByQuest] = useState({});
  const [rowsPerPageByQuest, setRowsPerPageByQuest] = useState({});
  const [selectedByQuest, setSelectedByQuest] = useState({});
  const [expandedRowKey, setExpandedRowKey] = useState(null);

  const [confirmState, setConfirmState] = useState(null);
  const [actionNote, setActionNote] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const requestIdRef = useRef(0);
  const modalRef = useRef(null);
  const modalTriggerRef = useRef(null);

  const fetchApplicationsData = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setColdStart(false);

    const coldStartTimer = setTimeout(() => {
      if (requestIdRef.current === reqId) {
        setColdStart(true);
      }
    }, 5000);

    try {
      const questsRes = await questsApi.getClientQuests({ status: "all", sort: "default" });
      if (requestIdRef.current !== reqId) return;

      const rawQuests = extractQuestsList(questsRes).filter((q) => {
        const st = String(q.status || "").toLowerCase();
        return st !== "cancelled" && st !== "closed";
      });

      if (rawQuests.length === 0) {
        if (USE_MOCK_APPLICATIONS_DATA) {
          setQuestGroups(MOCK_CLIENT_APPLICATIONS_QUESTS);
          setUsingMockData(true);
        } else {
          setQuestGroups([]);
          setUsingMockData(false);
        }
        return;
      }

      const appResponses = await Promise.allSettled(
        rawQuests.map((q) => {
          const qId = q.quest_id || q.id || q._id;
          return qId ? questsApi.getQuestApplications(qId) : Promise.resolve([]);
        })
      );

      if (requestIdRef.current !== reqId) return;

      const normalizedGroups = buildQuestApplicationGroups(rawQuests, appResponses);
      setQuestGroups(normalizedGroups);
      setUsingMockData(false);
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      console.error("Failed to load client quest applications:", err);
      setError(err?.message || "Failed to load quest applications.");
      setQuestGroups([]);
      setUsingMockData(false);
    } finally {
      clearTimeout(coldStartTimer);
      if (requestIdRef.current === reqId) {
        setColdStart(false);
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchApplicationsData();
  }, [fetchApplicationsData]);

  const closeConfirmModal = useCallback(() => {
    setConfirmState(null);
    setActionNote("");
    requestAnimationFrame(() => {
      modalTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!confirmState) return;
    const modalEl = modalRef.current;
    const getFocusable = () =>
      modalEl
        ? Array.from(
            modalEl.querySelectorAll(
              'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    const firstFocusable = getFocusable()[0];
    requestAnimationFrame(() => firstFocusable?.focus());

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (!actionLoadingId) closeConfirmModal();
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = getFocusable();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [confirmState, actionLoadingId, closeConfirmModal]);

  const [retryingQuestId, setRetryingQuestId] = useState(null);

  const handleRetryQuestApplications = async (quest) => {
    if (!quest?.id || quest.isMock) return;
    setRetryingQuestId(quest.id);
    try {
      const res = await questsApi.getQuestApplications(quest.id);
      const normalizedApps = extractApplicationsList(res).map((app, idx) =>
        normalizeApplicationRecord(app, idx)
      );
      setQuestGroups((prev) =>
        prev.map((q) =>
          q.id === quest.id
            ? { ...q, applications: normalizedApps, applicationsError: null }
            : q
        )
      );
    } catch (err) {
      setQuestGroups((prev) =>
        prev.map((q) =>
          q.id === quest.id
            ? {
                ...q,
                applicationsError: err?.message || "Failed to load applications for this quest.",
              }
            : q
        )
      );
    } finally {
      setRetryingQuestId(null);
    }
  };

  const hasQuestFetchErrors = useMemo(
    () => questGroups.some((q) => Boolean(q.applicationsError)),
    [questGroups]
  );

  const totalApplicationsCount = useMemo(
    () => questGroups.reduce((sum, q) => sum + q.applications.length, 0),
    [questGroups]
  );

  const processedGroups = useMemo(() => {
    return questGroups.map((quest) => {
      const sortDir = sortOrderByQuest[quest.id] || "desc";
      const filteredApplications = filterAndSortApplications(
        quest.applications,
        searchQuery,
        sortDir
      );

      return {
        ...quest,
        sortDir,
        filteredApplications,
      };
    });
  }, [questGroups, searchQuery, sortOrderByQuest]);

  const visibleApplicationsCount = useMemo(
    () => processedGroups.reduce((sum, q) => sum + q.filteredApplications.length, 0),
    [processedGroups]
  );

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setPageByQuest({});
  };

  const handleToggleSort = (questId) => {
    setSortOrderByQuest((prev) => ({
      ...prev,
      [questId]: prev[questId] === "asc" ? "desc" : "asc",
    }));
    setPageByQuest((prev) => ({ ...prev, [questId]: 1 }));
  };

  const handleRowsPerPageChange = (questId, value) => {
    const nextRows = Number(value) || 5;
    setRowsPerPageByQuest((prev) => ({ ...prev, [questId]: nextRows }));
    setPageByQuest((prev) => ({ ...prev, [questId]: 1 }));
  };

  const handlePageChange = (questId, nextPage) => {
    setPageByQuest((prev) => ({ ...prev, [questId]: nextPage }));
  };

  const handleToggleRowSelect = (questId, appId) => {
    setSelectedByQuest((prev) => {
      const current = new Set(prev[questId] || []);
      if (current.has(appId)) current.delete(appId);
      else current.add(appId);
      return { ...prev, [questId]: Array.from(current) };
    });
  };

  const handleToggleSelectAll = (questId, visibleApps) => {
    const visibleIds = visibleApps.map((a) => a.id);
    setSelectedByQuest((prev) => {
      const current = new Set(prev[questId] || []);
      const allSelected = visibleIds.length > 0 && visibleIds.every((id) => current.has(id));
      if (allSelected) {
        visibleIds.forEach((id) => current.delete(id));
      } else {
        visibleIds.forEach((id) => current.add(id));
      }
      return { ...prev, [questId]: Array.from(current) };
    });
  };

  const handleQuestAction = (quest) => {
    if (quest.status === "draft") {
      if (quest.isMock) {
        navigate(`${questBoardBase}/create/basic-info`);
        return;
      }
      navigate(`${questBoardBase}/view/${quest.id}`);
      return;
    }

    if (quest.isMock) {
      dispatch(
        showSnackbar({
          message: "Sample preview quest — create a real quest to view live details.",
          type: "info",
        })
      );
      return;
    }

    navigate(`${questBoardBase}/view/${quest.id}`);
  };

  const openConfirmModal = (type, quest, app, triggerEl) => {
    modalTriggerRef.current = triggerEl || null;
    setActionNote("");
    setConfirmState({ type, quest, app });
  };

  const updateApplicationStatusInState = (questId, appId, nextStatus) => {
    setQuestGroups((prev) =>
      prev.map((q) =>
        q.id !== questId
          ? q
          : {
              ...q,
              applications: q.applications.map((a) =>
                a.id === appId ? { ...a, status: nextStatus } : a
              ),
            }
      )
    );
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    const { type, quest, app } = confirmState;
    const nextStatus = type === "accept" ? "accepted" : "rejected";
    const isMockRecord = Boolean(quest.isMock || app.isMock);

    setActionLoadingId(app.id);
    try {
      if (!isMockRecord) {
        if (type === "accept") {
          await questsApi.acceptApplication(quest.id, app.id);
        } else {
          await questsApi.rejectApplication(
            quest.id,
            app.id,
            actionNote.trim() ? { reason: actionNote.trim() } : {}
          );
        }
      }

      updateApplicationStatusInState(quest.id, app.id, nextStatus);
      dispatch(
        showSnackbar({
          message:
            type === "accept"
              ? `${app.freelancerName}'s application accepted${isMockRecord ? " (preview)" : "!"}`
              : `${app.freelancerName}'s application rejected${isMockRecord ? " (preview)" : "."}`,
          type: "success",
        })
      );
      closeConfirmModal();
    } catch (err) {
      console.error(`Failed to ${type} application:`, err);
      dispatch(
        showSnackbar({
          message:
            err?.message ||
            `Could not ${type} application. Please try again.`,
          type: "error",
        })
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="qa-page-container">
        <div className="qa-content-wrap">
          {/* Back Navigation */}
          <button
            type="button"
            className="qa-back-link"
            onClick={() => navigate(questBoardBase)}
          >
            <Icon name="ArrowLeft" size={ICON_SIZES.XS} color={COLORS.brandBlue} strokeWidth={2.2} />
            <span>Back to Quest Board</span>
          </button>

          {/* Page Header + Total Applications Summary Card */}
          <header className="qa-header-row">
            <div className="qa-header-text">
              <h1 className="qa-header-title">Quest Applications</h1>
              <p className="qa-header-subtitle">
                Review and manage all applications received for your quests. Compare profiles,
                skills, and experience to find the best fit.
              </p>
            </div>

            <Cards shadow="none" className="qa-total-card" aria-label="Total Applications">
              <div className="qa-total-icon-wrap">
                <Icon name="Users" size={ICON_SIZES.MD} color={COLORS.brandBlue} />
              </div>
              <div className="qa-total-meta">
                <span className="qa-total-label">Total Applications</span>
                <span className="qa-total-value">
                  {loading
                    ? "…"
                    : error
                      ? "—"
                      : hasQuestFetchErrors && totalApplicationsCount === 0
                        ? "—"
                        : totalApplicationsCount}
                </span>
              </div>
            </Cards>
          </header>

          {/* Filter / Search Bar */}
          <Cards shadow="none" className="qa-toolbar-card">
            <div className="qa-toolbar-left">
              <Icon name="FileText" size={ICON_SIZES.SM} color={COLORS.brandBlue} />
              <span className="qa-toolbar-title">
                All Applications ({loading ? "…" : visibleApplicationsCount})
              </span>
              {usingMockData && !loading && (
                <span className="qa-preview-badge">Preview Data</span>
              )}
            </div>

            <div className="qa-search-wrap">
              <Icon name="Search" size={ICON_SIZES.SM} color={COLORS.slate400} className="qa-search-icon" />
              <input
                type="search"
                className="qa-search-input"
                placeholder="Search applicants..."
                aria-label="Search applicants"
                value={searchQuery}
                onChange={handleSearchChange}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="qa-search-clear"
                  aria-label="Clear applicant search"
                  onClick={() => {
                    setSearchQuery("");
                    setPageByQuest({});
                  }}
                >
                  <Icon name="X" size={ICON_SIZES.XS} color={COLORS.slate500} />
                </button>
              )}
            </div>
          </Cards>

          {/* Main Content Body */}
          {loading ? (
            <Cards shadow="none" role="status" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "calc(100vh - 220px)", width: "100%", background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
              <Loader />
            </Cards>
          ) : error ? (
            <Cards shadow="none" className="qa-state-card" role="alert">
              <h2 className="qa-state-title">Unable to load applications</h2>
              <p className="qa-state-sub">{error}</p>
              <button
                type="button"
                className="qa-retry-btn"
                onClick={fetchApplicationsData}
              >
                Retry
              </button>
            </Cards>
          ) : processedGroups.length === 0 ? (
            <Cards shadow="none" className="qa-state-card">
              <div className="qa-empty-icon-circle">
                <Icon name="FileText" size={ICON_SIZES.MD} color={COLORS.slate400} />
              </div>
              <h2 className="qa-state-title">No quests posted yet</h2>
              <p className="qa-state-sub">
                Create and publish a quest on your Quest Board to start receiving applications.
              </p>
              <button
                type="button"
                className="qa-primary-btn"
                onClick={() => navigate(questBoardBase)}
              >
                Go to Quest Board
              </button>
            </Cards>
          ) : (
            <div className="qa-quests-stack">
              {processedGroups.map((quest) => {
                const allApps = quest.applications;
                const filteredApps = quest.filteredApplications;
                const rowsPerPage = rowsPerPageByQuest[quest.id] || 5;
                const requestedPage = pageByQuest[quest.id] || 1;
                const {
                  items: paginatedApps,
                  currentPage,
                  totalPages,
                  startIndex,
                  endIndex,
                } = paginateApplications(filteredApps, requestedPage, rowsPerPage);

                const selectedIds = new Set(selectedByQuest[quest.id] || []);
                const allVisibleSelected =
                  paginatedApps.length > 0 && paginatedApps.every((a) => selectedIds.has(a.id));

                const isDraft = quest.status === "draft";

                return (
                  <Cards key={quest.id} shadow="none" className="qa-quest-card">
                    {/* Quest Summary Header */}
                    <div className="qa-quest-head">
                      <div className="qa-quest-info">
                        <h2 className="qa-quest-title">{quest.title}</h2>
                        <p className="qa-quest-meta">
                          <span>{quest.category}</span>
                          {quest.subCategory && (
                            <>
                              <span className="qa-dot" aria-hidden="true">•</span>
                              <span>{quest.subCategory}</span>
                            </>
                          )}
                          {quest.dateLabel && (
                            <>
                              <span className="qa-dot" aria-hidden="true">•</span>
                              <span>{quest.dateLabel}</span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="qa-quest-right">
                        <div className="qa-quest-metrics">
                          <div className="qa-metric-item">
                            <Icon name="IndianRupee" size={ICON_SIZES.SM} color={COLORS.slate500} />
                            <div>
                              <span className="qa-metric-val">{formatBudgetInr(quest.budgetInr)}</span>
                              <span className="qa-metric-lbl">Budget</span>
                            </div>
                          </div>

                          <div className="qa-metric-item">
                            <Icon name="Clock" size={ICON_SIZES.SM} color={COLORS.slate500} />
                            <div>
                              <span className="qa-metric-val">{quest.timelineLabel}</span>
                              <span className="qa-metric-lbl">Timeline</span>
                            </div>
                          </div>

                          <div className="qa-metric-item">
                            <Icon name="Users" size={ICON_SIZES.SM} color={COLORS.slate500} />
                            <div>
                              <span className="qa-metric-val">
                                {quest.applicationsError ? "—" : allApps.length}
                              </span>
                              <span className="qa-metric-lbl">Applications</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="qa-quest-action-btn"
                          onClick={() => handleQuestAction(quest)}
                        >
                          <span>{isDraft ? "Edit Quest" : "View Quest Details"}</span>
                          <Icon name="ArrowRight" size={ICON_SIZES.XS} color={COLORS.slate700} />
                        </button>
                      </div>
                    </div>

                    {/* Applicant Table Box */}
                    <div className="qa-table-shell">
                      <div className="qa-table-scroll">
                        <table className="qa-table">
                          <thead>
                            <tr>
                              <th className="qa-col-check">
                                {allApps.length > 0 && (
                                  <input
                                    type="checkbox"
                                    className="qa-checkbox"
                                    aria-label={`Select all visible applicants for ${quest.title}`}
                                    checked={allVisibleSelected}
                                    onChange={() => handleToggleSelectAll(quest.id, paginatedApps)}
                                  />
                                )}
                              </th>
                              <th className="qa-col-index">#</th>
                              <th className="qa-col-applicant">Applicant</th>
                              <th className="qa-col-applied">
                                <button
                                  type="button"
                                  className="qa-sort-btn"
                                  onClick={() => handleToggleSort(quest.id)}
                                  aria-label={`Sort by Applied On (${quest.sortDir === "asc" ? "oldest first" : "newest first"})`}
                                >
                                  <span>Applied On</span>
                                  <span className="qa-sort-arrow" aria-hidden="true">
                                    {quest.sortDir === "asc" ? "↑" : "↓"}
                                  </span>
                                </button>
                              </th>
                              <th className="qa-col-availability">Availability</th>
                              <th className="qa-col-skills">Relevant Skills</th>
                              <th className="qa-col-experience">Experience</th>
                              <th className="qa-col-actions">Actions</th>
                            </tr>
                          </thead>

                          {paginatedApps.length > 0 && (
                            <tbody>
                              {paginatedApps.map((app, rowIdx) => {
                                const rowNumber = startIndex + rowIdx + 1;
                                const isChecked = selectedIds.has(app.id);
                                const rowKey = `${quest.id}:${app.id}`;
                                const isExpanded = expandedRowKey === rowKey;
                                const visibleSkills = app.skills.slice(0, 3);
                                const extraSkillsCount = Math.max(0, app.skills.length - 3);
                                const isPending = PENDING_STATUSES.has(app.status);
                                const trustParts = [];
                                if (app.trustScore != null) {
                                  trustParts.push(`${app.trustScore}% Trust`);
                                }
                                if (app.completedQuests != null) {
                                  trustParts.push(
                                    `${app.completedQuests} ${app.completedQuests === 1 ? "Quest" : "Quests"}`
                                  );
                                }

                                return (
                                  <React.Fragment key={app.id}>
                                    <tr className={`qa-row ${isChecked ? "selected" : ""}`}>
                                      <td className="qa-col-check qa-cell-check" data-label="Select">
                                        <input
                                          type="checkbox"
                                          className="qa-checkbox"
                                          aria-label={`Select ${app.freelancerName}`}
                                          checked={isChecked}
                                          onChange={() => handleToggleRowSelect(quest.id, app.id)}
                                        />
                                      </td>

                                      <td className="qa-col-index qa-cell-index" data-label="#">
                                        {rowNumber}
                                      </td>

                                      <td className="qa-col-applicant" data-label="Applicant">
                                        <div className="qa-applicant-cell">
                                          {app.avatarUrl ? (
                                            <img
                                              src={app.avatarUrl}
                                              alt={app.freelancerName}
                                              className="qa-avatar-img"
                                            />
                                          ) : (
                                            <span
                                              className="qa-avatar-circle"
                                              style={{
                                                backgroundColor: app.avatarBg,
                                                color: app.avatarColor,
                                              }}
                                              aria-hidden="true"
                                            >
                                              {app.initials}
                                            </span>
                                          )}

                                          <div className="qa-applicant-details">
                                            <div className="qa-applicant-name-line">
                                              <span className="qa-applicant-name">
                                                {app.freelancerName}
                                              </span>
                                              {app.isVerified && (
                                                <Icon
                                                  name="BadgeCheckFill"
                                                  size={ICON_SIZES.XS}
                                                  color={COLORS.blue}
                                                  fill={COLORS.blue}
                                                  className="qa-verified-icon"
                                                />
                                              )}
                                              {app.rank && (
                                                <span
                                                  className={`qa-rank-pill ${getRankVariant(app.rank)}`}
                                                >
                                                  {app.rank}
                                                </span>
                                              )}
                                            </div>
                                            {trustParts.length > 0 && (
                                              <div className="qa-applicant-trust">
                                                {trustParts.join("  |  ")}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </td>

                                      <td className="qa-col-applied" data-label="Applied On">
                                        <span className="qa-applied-text">{app.appliedLabel}</span>
                                      </td>

                                      <td className="qa-col-availability" data-label="Availability">
                                        <span
                                          className={`qa-avail-pill ${getAvailabilityVariant(app.availability)}`}
                                        >
                                          {app.availability}
                                        </span>
                                      </td>

                                      <td className="qa-col-skills" data-label="Relevant Skills">
                                        {visibleSkills.length === 0 ? (
                                          <span className="qa-muted-dash">—</span>
                                        ) : (
                                          <div className="qa-skills-list">
                                            {visibleSkills.map((skill) => (
                                              <span key={skill} className="qa-skill-chip">
                                                {skill}
                                              </span>
                                            ))}
                                            {extraSkillsCount > 0 && (
                                              <span className="qa-skill-overflow">
                                                +{extraSkillsCount}
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </td>

                                      <td className="qa-col-experience" data-label="Experience">
                                        <span className="qa-exp-text">{app.experience}</span>
                                      </td>

                                      <td className="qa-col-actions" data-label="Actions">
                                        <div className="qa-actions-group">
                                          {isPending ? (
                                            <>
                                              <button
                                                type="button"
                                                className="qa-btn-accept"
                                                disabled={actionLoadingId === app.id}
                                                style={{ position: "relative" }}
                                                onClick={(e) =>
                                                  openConfirmModal("accept", quest, app, e.currentTarget)
                                                }
                                              >
                                                <span style={{ visibility: actionLoadingId === app.id ? "hidden" : "visible" }}>Accept</span>
                                                {actionLoadingId === app.id && (
                                                  <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                                                    <Loader size={14} />
                                                  </span>
                                                )}
                                              </button>
                                              <button
                                                type="button"
                                                className="qa-btn-reject"
                                                disabled={actionLoadingId === app.id}
                                                style={{ position: "relative" }}
                                                onClick={(e) =>
                                                  openConfirmModal("reject", quest, app, e.currentTarget)
                                                }
                                              >
                                                <span style={{ visibility: actionLoadingId === app.id ? "hidden" : "visible" }}>Reject</span>
                                                {actionLoadingId === app.id && (
                                                  <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                                                    <Loader size={14} />
                                                  </span>
                                                )}
                                              </button>
                                            </>
                                          ) : (
                                            <span className={`qa-status-badge ${app.status}`}>
                                              {app.status === "accepted"
                                                ? "Accepted"
                                                : app.status === "rejected"
                                                  ? "Rejected"
                                                  : app.status.replace(/_/g, " ")}
                                            </span>
                                          )}

                                          <button
                                            type="button"
                                            className={`qa-expand-btn ${isExpanded ? "open" : ""}`}
                                            aria-expanded={isExpanded}
                                            aria-label={`View proposal details for ${app.freelancerName}`}
                                            onClick={() =>
                                              setExpandedRowKey(isExpanded ? null : rowKey)
                                            }
                                          >
                                            <Icon
                                              name="ChevronRight"
                                              size={ICON_SIZES.SM}
                                              color={COLORS.slate500}
                                            />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>

                                    {isExpanded && (
                                      <tr className="qa-detail-row">
                                        <td colSpan={8}>
                                          <div className="qa-detail-drawer">
                                            <div className="qa-detail-block">
                                              <span className="qa-detail-label">
                                                Proposal &amp; Cover Letter
                                              </span>
                                              <p className="qa-detail-copy">
                                                {app.coverLetter || "No cover letter provided."}
                                              </p>
                                            </div>
                                            <div className="qa-detail-side">
                                              <div className="qa-detail-stat">
                                                <span className="qa-detail-label">
                                                  Proposed Budget
                                                </span>
                                                <span className="qa-detail-val">
                                                  {app.proposedBudget != null
                                                    ? formatBudgetInr(app.proposedBudget)
                                                    : "Matches quest budget"}
                                                </span>
                                              </div>
                                              <div className="qa-detail-stat">
                                                <span className="qa-detail-label">
                                                  Estimated Duration
                                                </span>
                                                <span className="qa-detail-val">
                                                  {app.estimatedDuration || quest.timelineLabel}
                                                </span>
                                              </div>
                                              {app.skills.length > 3 && (
                                                <div className="qa-detail-stat">
                                                  <span className="qa-detail-label">All Skills</span>
                                                  <div className="qa-skills-list">
                                                    {app.skills.map((sk) => (
                                                      <span key={sk} className="qa-skill-chip">
                                                        {sk}
                                                      </span>
                                                    ))}
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </tbody>
                          )}
                        </table>
                      </div>

                      {/* Empty / Per-quest Error State inside Table Shell */}
                      {quest.applicationsError ? (
                        <div className="qa-table-empty" role="alert">
                          <div>
                            <p className="qa-table-empty-title">
                              Unable to load applications for this quest
                            </p>
                            <p className="qa-table-empty-sub">{quest.applicationsError}</p>
                          </div>
                          <button
                            type="button"
                            className="qa-retry-btn"
                            disabled={retryingQuestId === quest.id}
                            style={{ position: "relative" }}
                            onClick={() => handleRetryQuestApplications(quest)}
                          >
                            <span style={{ visibility: retryingQuestId === quest.id ? "hidden" : "visible" }}>Retry</span>
                            {retryingQuestId === quest.id && (
                              <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                                <Loader size={16} />
                              </span>
                            )}
                          </button>
                        </div>
                      ) : allApps.length === 0 ? (
                        <div className="qa-table-empty">
                          <div className="qa-empty-icon-circle">
                            <Icon name="FileText" size={ICON_SIZES.SM} color={COLORS.slate400} />
                          </div>
                          <div>
                            <p className="qa-table-empty-title">No applications yet</p>
                            <p className="qa-table-empty-sub">
                              {isDraft
                                ? "Share your draft to start receiving applications."
                                : "Share your quest to start receiving applications."}
                            </p>
                          </div>
                        </div>
                      ) : (
                        filteredApps.length === 0 && (
                          <div className="qa-table-empty">
                            <div>
                              <p className="qa-table-empty-title">No matching applicants</p>
                              <p className="qa-table-empty-sub">
                                No applicants matched &ldquo;{searchQuery}&rdquo; for this quest.
                              </p>
                            </div>
                            <button
                              type="button"
                              className="qa-quest-action-btn"
                              onClick={() => {
                                setSearchQuery("");
                                setPageByQuest({});
                              }}
                            >
                              Clear Search
                            </button>
                          </div>
                        )
                      )}
                    </div>

                    {/* Pagination Footer */}
                    {filteredApps.length > 0 && (
                      <div className="qa-pagination-bar">
                        <label className="qa-rows-label">
                          <span>Rows per page:</span>
                          <select
                            className="qa-rows-select"
                            value={rowsPerPage}
                            onChange={(e) => handleRowsPerPageChange(quest.id, e.target.value)}
                            aria-label={`Rows per page for ${quest.title}`}
                          >
                            {ROWS_PER_PAGE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </label>

                        <span className="qa-page-range">
                          {startIndex + 1}–{endIndex} of {filteredApps.length}
                        </span>

                        <div className="qa-page-nav">
                          <button
                            type="button"
                            className="qa-page-btn"
                            disabled={currentPage <= 1}
                            aria-label="Previous page"
                            onClick={() => handlePageChange(quest.id, currentPage - 1)}
                          >
                            <Icon name="ChevronLeft" size={ICON_SIZES.XS} color="currentColor" />
                          </button>
                          <button
                            type="button"
                            className="qa-page-btn"
                            disabled={currentPage >= totalPages}
                            aria-label="Next page"
                            onClick={() => handlePageChange(quest.id, currentPage + 1)}
                          >
                            <Icon name="ChevronRight" size={ICON_SIZES.XS} color="currentColor" />
                          </button>
                        </div>
                      </div>
                    )}
                  </Cards>
                );
              })}
            </div>
          )}
        </div>

        {/* Accept / Reject Confirmation Modal */}
        {confirmState && (
          <div
            className="qa-modal-backdrop"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget && !actionLoadingId) {
                closeConfirmModal();
              }
            }}
          >
            <div
              ref={modalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="qa-modal-title"
              aria-describedby="qa-modal-desc"
              className="qa-modal-card"
            >
              <h3 id="qa-modal-title" className="qa-modal-title">
                {confirmState.type === "accept"
                  ? "Accept Application"
                  : "Reject Application"}
              </h3>
              <p id="qa-modal-desc" className="qa-modal-desc">
                {confirmState.type === "accept"
                  ? `Are you sure you want to accept ${confirmState.app.freelancerName}'s application for "${confirmState.quest.title}"?`
                  : `Are you sure you want to reject ${confirmState.app.freelancerName}'s application for "${confirmState.quest.title}"?`}
              </p>

              {confirmState.type === "reject" && (
                <input
                  type="text"
                  className="qa-modal-input"
                  aria-label="Rejection reason (optional)"
                  placeholder="Reason for declining (optional)"
                  maxLength={500}
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  disabled={Boolean(actionLoadingId)}
                />
              )}

              <div className="qa-modal-actions">
                <button
                  type="button"
                  className="qa-modal-btn"
                  disabled={Boolean(actionLoadingId)}
                  onClick={closeConfirmModal}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={`qa-modal-btn ${
                    confirmState.type === "reject" ? "danger" : "primary"
                  }`}
                  disabled={Boolean(actionLoadingId)}
                  style={{ position: "relative" }}
                  onClick={handleConfirmAction}
                >
                  <span style={{ visibility: Boolean(actionLoadingId) ? "hidden" : "visible" }}>
                    {confirmState.type === "accept" ? "Confirm Accept" : "Confirm Reject"}
                  </span>
                  {Boolean(actionLoadingId) && (
                    <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                      <Loader size={16} />
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
