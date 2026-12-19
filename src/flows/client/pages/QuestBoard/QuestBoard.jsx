// 03-11-2026
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { DashboardLayout, PrimaryButton, Stepper, Cards, Loader } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { questsApi, taskManagementApi } from "@/services/api";
import { showSnackbar } from "@/store";
import { useAuth } from "@/context/AuthContext";
import {
  CLIENT_QUEST_BOARD_TABS,
  CLIENT_QUEST_TIPS,
  buildClientQuestBoardState,
  summarizeQuestMilestones,
  normalizeQuestActivities,
  extractQuestDetail,
  normalizeDraftSkills,
} from "./questBoardData";
import "./QuestBoard.css";
import { COLORS } from "@/constants";

const questStepSlugMap = {
  1: "basic-info",
  2: "budget-timeline",
  3: "review",
  4: "published",
};

const questSlugStepMap = {
  create: 1,
  "basic-info": 1,
  details: 1,
  "1": 1,
  "budget-timeline": 2,
  budget: 2,
  "2": 2,
  review: 3,
  "3": 3,
  published: 4,
  completed: 4,
  success: 4,
  "4": 4,
};

const fetchClientQuestsList = (params) => questsApi.getClientQuests(params);

export default function QuestBoard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const { user } = useAuth();
  const rawFirstName =
    user?.first_name?.trim() ||
    (user?.name ? String(user.name).trim().split(/\s+/)[0] : "");
  const clientFirstName = (rawFirstName || "THERE").toUpperCase();
  const { questId, step } = useParams();
  const pageContainerRef = useRef(null);

  const basePath = location.pathname.startsWith("/client/quest-board")
    ? "/client/quest-board"
    : location.pathname.startsWith("/client/projects")
      ? "/client/projects"
      : "/client-quest-board";

  const isCreateRoute = location.pathname.includes("/create");
  const isViewRoute = location.pathname.includes("/view");
  const rawParam = step || questId;

  let isCreating = false;
  let isViewingQuest = false;
  let currentStep = 1;
  let viewedQuestId = null;

  if (isCreateRoute) {
    isCreating = true;
    currentStep = questSlugStepMap[rawParam] || 1;
  } else if (isViewRoute) {
    isViewingQuest = true;
    viewedQuestId = rawParam || null;
  } else if (rawParam) {
    if (questSlugStepMap[rawParam]) {
      isCreating = true;
      currentStep = questSlugStepMap[rawParam];
    } else {
      isViewingQuest = true;
      viewedQuestId = rawParam;
    }
  }

  const [showPublishedSnackbar, setShowPublishedSnackbar] = useState(false);
  const [isSnackbarClosing, setIsSnackbarClosing] = useState(false);

  const goToStep = (stepNum) => {
    const slug = questStepSlugMap[stepNum] || "basic-info";
    navigate(`${basePath}/create/${slug}`);
  };

  const goToOverview = () => {
    navigate(basePath);
  };

  const goToViewQuest = (id, state) => {
    if (!id) return;
    navigate(`${basePath}/view/${id}`, state ? { state } : undefined);
  };

  const handleCloseSnackbar = () => {
    setIsSnackbarClosing(true);
    setTimeout(() => {
      setShowPublishedSnackbar(false);
      setIsSnackbarClosing(false);
    }, 280);
  };

  // Step 1 Form State
  const [questTitle, setQuestTitle] = useState("Enterprise-Grade Multi-Tenant Dashboard");
  const [questDesc, setQuestDesc] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Full-Stack Web Development");
  const [selectedComplexity, setSelectedComplexity] = useState("intermediate");
  const [questSkills, setQuestSkills] = useState([]);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);

  // Step 2 Form State
  const [budgetVal, setBudgetVal] = useState("₹ 75,000");
  const [selectedRange, setSelectedRange] = useState("medium");
  const [timelineDays, setTimelineDays] = useState("20");
  const [selectedQuestType, setSelectedQuestType] = useState("standard");

  // Form Validation State & Refs
  const [touched, setTouched] = useState({});
  const [draftQuestId, setDraftQuestId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showColdStartMsg, setShowColdStartMsg] = useState(false);

  // Screen 3 (View Quest Detail) Fetch State
  const [viewedQuest, setViewedQuest] = useState(null);
  const [isLoadingQuest, setIsLoadingQuest] = useState(false);
  const [questLoadError, setQuestLoadError] = useState(null);
  const [showDetailColdStart, setShowDetailColdStart] = useState(false);
  const [questRetryCount, setQuestRetryCount] = useState(0);
  const [questActivities, setQuestActivities] = useState([]);
  const [isLoadingActivities, setIsLoadingActivities] = useState(false);
  const [activitiesError, setActivitiesError] = useState(null);
  const [activitiesRetryCount, setActivitiesRetryCount] = useState(0);

  // Screen 1 (Client Quests) State
  const [myQuests, setMyQuests] = useState([]);
  const [myQuestsLoading, setMyQuestsLoading] = useState(!isViewingQuest && !isCreating);
  const [hasLoadedMyQuests, setHasLoadedMyQuests] = useState(false);
  const [myQuestsError, setMyQuestsError] = useState(null);
  const [myQuestsColdStart, setMyQuestsColdStart] = useState(false);
  const [myQuestsRefreshKey, setMyQuestsRefreshKey] = useState(0);
  const [overviewTab, setOverviewTab] = useState("all");
  const [showOnboardingGuide, setShowOnboardingGuide] = useState(false);
  const [openCardMenuId, setOpenCardMenuId] = useState(null);
  const [loadingDraftId, setLoadingDraftId] = useState(null);
  const [draftEditError, setDraftEditError] = useState(null);
  const [cancelModalQuest, setCancelModalQuest] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancellingQuest, setIsCancellingQuest] = useState(false);
  const myQuestsRequestIdRef = useRef(0);
  const cancelModalRef = useRef(null);
  const cancelTriggerRef = useRef(null);
  const titleInputRef = useRef(null);
  const descInputRef = useRef(null);
  const categoryRef = useRef(null);
  const categoryContainerRef = useRef(null);
  const categoryOptionRefs = useRef([]);
  const complexityRef = useRef(null);
  const budgetInputRef = useRef(null);
  const timelineInputRef = useRef(null);
  const questTypeRef = useRef(null);

  const qbStrings = APP_STRINGS.QUEST_BOARD;
  const createStrings = qbStrings.CREATE_QUEST;
  const step2Strings = createStrings.STEP_2;
  const step3Strings = createStrings.STEP_3; // Review
  const step4Strings = createStrings.STEP_4; // Publish
  const viewQuestStrings = qbStrings.VIEW_QUEST_DETAIL;

  const complexityTitle =
    createStrings.ESSENTIALS_CARD.COMPLEXITIES.find((c) => c.ID === selectedComplexity)?.TITLE ||
    selectedComplexity;
  const questTypeTitle =
    step2Strings.QUEST_TYPE_SECTION.TYPES.find((t) => t.id === selectedQuestType)?.title ||
    selectedQuestType;
  const trimmedBudget = budgetVal.trim();
  const formattedBudget = trimmedBudget
    ? trimmedBudget.startsWith("₹")
      ? trimmedBudget
      : `₹${trimmedBudget}`
    : "";
  const trimmedTimeline = timelineDays.trim();
  const formattedTimeline = trimmedTimeline
    ? /days?/i.test(trimmedTimeline)
      ? trimmedTimeline
      : `${trimmedTimeline} Days`
    : "";

  const estimatedCompletionDate = (() => {
    const days = Number(timelineDays.replace(/[^\d]/g, ""));
    if (!trimmedTimeline || !Number.isInteger(days) || days < 1) {
      return step2Strings.TIMELINE_SECTION.DEFAULT_DATE;
    }
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);
    return targetDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  })();

  const validateStep1 = () => {
    const errors = {};
    const v = createStrings.ESSENTIALS_CARD.VALIDATION;
    const trimmedTitle = questTitle.trim();
    if (!trimmedTitle) {
      errors.title = v.TITLE_REQUIRED;
    } else if (trimmedTitle.length < 5) {
      errors.title = v.TITLE_MIN;
    } else if (trimmedTitle.length > 100) {
      errors.title = v.TITLE_MAX;
    }

    const trimmedDesc = questDesc.trim();
    if (!trimmedDesc) {
      errors.description = v.DESC_REQUIRED;
    } else if (trimmedDesc.length < 20) {
      errors.description = v.DESC_MIN;
    } else if (trimmedDesc.length > 2000) {
      errors.description = v.DESC_MAX;
    }

    if (!selectedCategory) {
      errors.category = v.CATEGORY_REQUIRED;
    }
    if (!selectedComplexity) {
      errors.complexity = v.COMPLEXITY_REQUIRED;
    }
    return errors;
  };

  const validateStep2 = () => {
    const errors = {};
    const v = step2Strings.VALIDATION;
    const budgetDigits = budgetVal.replace(/[^\d]/g, "");
    const numericBudget = Number(budgetDigits);
    if (!budgetDigits) {
      errors.budget = v.BUDGET_REQUIRED;
    } else if (numericBudget < 1000) {
      errors.budget = v.BUDGET_MIN;
    } else if (numericBudget > 10000000) {
      errors.budget = v.BUDGET_MAX;
    }

    const timelineDigits = timelineDays.replace(/[^\d]/g, "");
    const numericDays = Number(timelineDigits);
    if (!timelineDigits) {
      errors.timeline = v.TIMELINE_REQUIRED;
    } else if (!Number.isInteger(numericDays) || numericDays < 1) {
      errors.timeline = v.TIMELINE_MIN;
    } else if (numericDays > 365) {
      errors.timeline = v.TIMELINE_MAX;
    }

    if (!selectedQuestType) {
      errors.questType = v.QUEST_TYPE_REQUIRED;
    }
    return errors;
  };

  const step1Errors = validateStep1();
  const step2Errors = validateStep2();

  const titleError =
    typeof touched.title === "string" ? touched.title : touched.title ? step1Errors.title : "";
  const descError =
    typeof touched.description === "string"
      ? touched.description
      : touched.description
        ? step1Errors.description
        : "";
  const categoryError =
    typeof touched.category === "string"
      ? touched.category
      : touched.category
        ? step1Errors.category
        : "";
  const complexityError =
    typeof touched.complexity === "string"
      ? touched.complexity
      : touched.complexity
        ? step1Errors.complexity
        : "";
  const budgetError =
    typeof touched.budget === "string" ? touched.budget : touched.budget ? step2Errors.budget : "";
  const timelineError =
    typeof touched.timeline === "string"
      ? touched.timeline
      : touched.timeline
        ? step2Errors.timeline
        : "";
  const questTypeError =
    typeof touched.questType === "string"
      ? touched.questType
      : touched.questType
        ? step2Errors.questType
        : "";

  const markFieldTouched = (field) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const clearBackendFieldError = (field) => {
    setTouched((prev) => (typeof prev[field] === "string" ? { ...prev, [field]: true } : prev));
  };

  const focusFirstInvalidStep1 = (errs) => {
    if (errs.title) titleInputRef.current?.focus();
    else if (errs.description) descInputRef.current?.focus();
    else if (errs.category) categoryRef.current?.focus();
    else if (errs.complexity) complexityRef.current?.focus();
  };

  const focusFirstInvalidStep2 = (errs) => {
    if (errs.budget) budgetInputRef.current?.focus();
    else if (errs.timeline) timelineInputRef.current?.focus();
    else if (errs.questType) questTypeRef.current?.focus();
  };

  const buildQuestPayload = () => {
    const budgetRupees = Number(budgetVal.replace(/[^\d]/g, ""));
    const parsedDays = Number(timelineDays.replace(/[^\d]/g, ""));

    return {
      title: questTitle.trim(),
      description: questDesc.trim(),
      category: selectedCategory,
      complexity: selectedComplexity,
      budget_minor: Math.round(budgetRupees * 100),
      timeline_days: parsedDays,
      quest_type: selectedQuestType === "long-term" ? "long_term" : selectedQuestType,
      skills: normalizeDraftSkills(questSkills, selectedCategory, selectedComplexity),
    };
  };

  const buildUpdateQuestPayload = () => {
    const payload = {};
    const trimmedTitle = questTitle.trim();
    const trimmedDesc = questDesc.trim();
    const budgetDigits = budgetVal.replace(/[^\d]/g, "");
    const budgetRupees = Number(budgetDigits);
    const timelineDigits = timelineDays.replace(/[^\d]/g, "");
    const parsedDays = Number(timelineDigits);

    if (trimmedTitle) payload.title = trimmedTitle;
    if (trimmedDesc) payload.description = trimmedDesc;
    if (selectedCategory) {
      payload.category = selectedCategory;
      payload.skills = normalizeDraftSkills(questSkills, selectedCategory, selectedComplexity);
    }
    if (selectedComplexity) payload.complexity = selectedComplexity;
    if (budgetDigits && budgetRupees >= 1000) payload.budget_minor = Math.round(budgetRupees * 100);
    if (timelineDigits && Number.isInteger(parsedDays) && parsedDays >= 1) {
      payload.timeline_days = parsedDays;
    }
    if (selectedQuestType) {
      payload.quest_type = selectedQuestType === "long-term" ? "long_term" : selectedQuestType;
    }
    return payload;
  };

  const mapBackendFieldErrors = (err) => {
    const fieldMap = {
      title: "title",
      description: "description",
      category: "category",
      complexity: "complexity",
      budget: "budget",
      budget_minor: "budget",
      timeline_days: "timeline",
      timeline: "timeline",
      quest_type: "questType",
      questType: "questType",
    };
    const mapped = {};
    const detail = err?.data?.detail;
    if (Array.isArray(detail)) {
      detail.forEach((item) => {
        const rawField = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : item?.field;
        const targetField = fieldMap[rawField];
        if (targetField && item?.msg) {
          mapped[targetField] = item.msg;
        }
      });
    }
    const errorsObj = err?.data?.errors;
    if (errorsObj && typeof errorsObj === "object" && !Array.isArray(errorsObj)) {
      Object.entries(errorsObj).forEach(([key, msg]) => {
        const targetField = fieldMap[key];
        if (targetField && typeof msg === "string") {
          mapped[targetField] = msg;
        }
      });
    }
    return mapped;
  };

  const handleBackendError = (err, fallbackMsg) => {
    const mappedErrors = mapBackendFieldErrors(err);
    if (Object.keys(mappedErrors).length > 0) {
      setTouched((prev) => ({ ...prev, ...mappedErrors }));
      const hasStep1Err =
        mappedErrors.title ||
        mappedErrors.description ||
        mappedErrors.category ||
        mappedErrors.complexity;
      if (hasStep1Err) {
        goToStep(1);
        requestAnimationFrame(() => focusFirstInvalidStep1(mappedErrors));
      } else {
        goToStep(2);
        requestAnimationFrame(() => focusFirstInvalidStep2(mappedErrors));
      }
    }
    dispatch(
      showSnackbar({
        message: err?.message || fallbackMsg,
        type: "error",
      })
    );
  };

  const handleSaveDraft = async () => {
    if (!draftQuestId) {
      const errs1 = validateStep1();
      if (Object.keys(errs1).length > 0) {
        setTouched((prev) => ({
          ...prev,
          title: true,
          description: true,
          category: true,
          complexity: true,
        }));
        if (currentStep !== 1) goToStep(1);
        requestAnimationFrame(() => focusFirstInvalidStep1(errs1));
        return;
      }

      const errs2 = validateStep2();
      if (Object.keys(errs2).length > 0) {
        setTouched((prev) => ({
          ...prev,
          budget: true,
          timeline: true,
          questType: true,
        }));
        if (currentStep !== 2) goToStep(2);
        requestAnimationFrame(() => focusFirstInvalidStep2(errs2));
        return;
      }
    } else if (!questTitle.trim()) {
      markFieldTouched("title");
      if (currentStep !== 1) goToStep(1);
      requestAnimationFrame(() => titleInputRef.current?.focus());
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);
    setShowColdStartMsg(false);
    const coldStartTimer = setTimeout(() => setShowColdStartMsg(true), 5000);

    try {
      if (draftQuestId) {
        await questsApi.updateQuestDraft(draftQuestId, buildUpdateQuestPayload());
      } else {
        const created = await questsApi.createQuestDraft(buildQuestPayload());
        const createdId = created?.quest_id || created?.id || created?.data?.quest_id || created?.data?.id || null;
        if (createdId) {
          setDraftQuestId(createdId);
        }
      }
      setMyQuestsRefreshKey((k) => k + 1);
      dispatch(showSnackbar({ message: "Quest draft saved successfully!", type: "success" }));
    } catch (err) {
      handleBackendError(err, "Failed to save quest draft. Please try again.");
    } finally {
      clearTimeout(coldStartTimer);
      setShowColdStartMsg(false);
      setIsSubmitting(false);
    }
  };

  const handlePublish = async () => {
    const errs1 = validateStep1();
    if (Object.keys(errs1).length > 0) {
      setTouched((prev) => ({
        ...prev,
        title: true,
        description: true,
        category: true,
        complexity: true,
      }));
      goToStep(1);
      requestAnimationFrame(() => focusFirstInvalidStep1(errs1));
      return;
    }

    const errs2 = validateStep2();
    if (Object.keys(errs2).length > 0) {
      setTouched((prev) => ({
        ...prev,
        budget: true,
        timeline: true,
        questType: true,
      }));
      goToStep(2);
      requestAnimationFrame(() => focusFirstInvalidStep2(errs2));
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);
    setShowColdStartMsg(false);
    const coldStartTimer = setTimeout(() => setShowColdStartMsg(true), 5000);

    try {
      const payload = buildQuestPayload();
      let questIdToPublish = draftQuestId;

      if (questIdToPublish) {
        await questsApi.updateQuestDraft(questIdToPublish, buildUpdateQuestPayload());
      } else {
        const created = await questsApi.createQuestDraft(payload);
        questIdToPublish = created?.quest_id || created?.id || created?.data?.quest_id || created?.data?.id || null;
        if (questIdToPublish) {
          setDraftQuestId(questIdToPublish);
        }
      }

      if (questIdToPublish) {
        await questsApi.publishQuest(questIdToPublish);
      }

      dispatch(showSnackbar({ message: "Quest published successfully!", type: "success" }));
      setMyQuestsRefreshKey((k) => k + 1);
      goToStep(4);
    } catch (err) {
      handleBackendError(err, "Failed to publish quest. Please try again.");
    } finally {
      clearTimeout(coldStartTimer);
      setShowColdStartMsg(false);
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setQuestTitle("Enterprise-Grade Multi-Tenant Dashboard");
    setQuestDesc("");
    setSelectedCategory("Full-Stack Web Development");
    setSelectedComplexity("intermediate");
    setQuestSkills([]);
    setBudgetVal("₹ 75,000");
    setSelectedRange("medium");
    setTimelineDays("20");
    setSelectedQuestType("standard");
    setDraftQuestId(null);
    setTouched({});
  };

  const populateFormFromQuest = (questData, { keepId = false } = {}) => {
    if (!questData) {
      if (!keepId) setDraftQuestId(null);
      setQuestSkills([]);
      setTouched({});
      return;
    }

    const rupees =
      questData.budget_inr != null
        ? Number(questData.budget_inr)
        : questData.budget != null
          ? Number(questData.budget)
          : questData.budget_minor != null
            ? Number(questData.budget_minor) / 100
            : null;
    const complexityVal = String(questData.complexity || "").toLowerCase();
    const mappedComplexity = ["beginner", "intermediate", "advanced", "enterprise"].includes(complexityVal)
      ? complexityVal
      : "intermediate";
    const rawQuestType = String(questData.quest_type || "").toLowerCase();
    const mappedQuestType =
      rawQuestType === "long_term"
        ? "long-term"
        : ["standard", "emergency", "long-term"].includes(rawQuestType)
          ? rawQuestType
          : "standard";

    setQuestTitle(questData.title || "");
    setQuestDesc(questData.description || "");
    if (questData.category) setSelectedCategory(questData.category);
    setSelectedComplexity(mappedComplexity);
    setQuestSkills(
      normalizeDraftSkills(
        questData.skills,
        questData.category || selectedCategory,
        mappedComplexity
      )
    );
    if (rupees != null && Number.isFinite(rupees)) {
      setBudgetVal(`₹ ${Math.round(rupees).toLocaleString("en-IN")}`);
    }
    const resolvedDays = questData.timeline_days ?? questData.days_left;
    if (resolvedDays != null) {
      setTimelineDays(String(resolvedDays));
    }
    setSelectedQuestType(mappedQuestType);
    const resolvedId = questData.id || questData.quest_id || viewedQuestId || null;
    const isRealId = Boolean(resolvedId) && !String(resolvedId).startsWith("mock-");
    setDraftQuestId(keepId && isRealId ? resolvedId : null);
    setTouched({});
  };

  const handleContinueEditingDraft = async (draftItem) => {
    const targetDraftId = draftItem?.quest_id || draftItem?.id;
    if (!targetDraftId) {
      dispatch(showSnackbar({ message: "Unable to open draft: missing quest ID.", type: "error" }));
      return;
    }
    if (loadingDraftId) return;

    setLoadingDraftId(targetDraftId);
    setDraftEditError(null);
    setOpenCardMenuId(null);

    try {
      const res = await questsApi.getQuestById(targetDraftId);
      const fullQuest = extractQuestDetail(res);
      if (!fullQuest) {
        throw new Error("Quest details response was empty.");
      }
      populateFormFromQuest(
        {
          ...fullQuest,
          id: fullQuest.id || fullQuest.quest_id || targetDraftId,
        },
        { keepId: true }
      );
      goToStep(1);
    } catch (err) {
      const message = err?.message || "Failed to load draft details. Please try again.";
      setDraftEditError({
        draftId: targetDraftId,
        draft: draftItem,
        message,
      });
      dispatch(showSnackbar({ message, type: "error" }));
    } finally {
      setLoadingDraftId(null);
    }
  };

  const handleShareQuest = async (targetQuestId) => {
    const shareUrl = targetQuestId
      ? `${window.location.origin}${basePath}/view/${targetQuestId}`
      : window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      dispatch(showSnackbar({ message: "Quest link copied to clipboard!", type: "success" }));
    } catch {
      dispatch(showSnackbar({ message: "Could not copy quest link.", type: "error" }));
    }
  };

  const handleDuplicateQuest = (sourceQuest = null) => {
    populateFormFromQuest(sourceQuest, { keepId: false });
    goToStep(1);
  };

  const handleOpenQuestDetail = (questItem) => {
    if (!questItem) return;
    const isMock = Boolean(questItem.isMock || String(questItem.id || "").startsWith("mock-"));
    if (isMock) {
      dispatch(
        showSnackbar({
          message: "Sample preview quest — create a real quest to view live details.",
          type: "info",
        })
      );
      return;
    }
    goToViewQuest(questItem.id);
  };

  useEffect(() => {
    if (!isViewingQuest) return;

    let cancelled = false;
    setViewedQuest(null);
    setQuestLoadError(null);
    setShowDetailColdStart(false);

    if (!viewedQuestId || String(viewedQuestId).startsWith("mock-")) {
      setIsLoadingQuest(false);
      setQuestLoadError({ status: 404, message: "Quest not found." });
      return;
    }

    setIsLoadingQuest(true);
    const coldStartTimer = setTimeout(() => {
      if (!cancelled) setShowDetailColdStart(true);
    }, 5000);

    questsApi
      .getQuestById(viewedQuestId)
      .then((res) => {
        if (cancelled) return;
        const questData = res?.quest || res?.data || res;
        setViewedQuest(questData);
      })
      .catch((err) => {
        if (cancelled) return;
        setQuestLoadError({
          status: err?.status || 0,
          message: err?.message || "Failed to load quest details.",
        });
      })
      .finally(() => {
        clearTimeout(coldStartTimer);
        if (!cancelled) {
          setShowDetailColdStart(false);
          setIsLoadingQuest(false);
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(coldStartTimer);
    };
  }, [isViewingQuest, viewedQuestId, questRetryCount]);

  useEffect(() => {
    if (!isViewingQuest) return;

    let cancelled = false;
    setQuestActivities([]);
    setActivitiesError(null);

    if (!viewedQuestId || String(viewedQuestId).startsWith("mock-")) {
      setIsLoadingActivities(false);
      return;
    }

    setIsLoadingActivities(true);
    taskManagementApi
      .getClientQuestActivities(viewedQuestId, { limit: 10 })
      .then((res) => {
        if (cancelled) return;
        setQuestActivities(normalizeQuestActivities(res));
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.status === 404) {
          setQuestActivities([]);
          setActivitiesError(null);
        } else {
          setActivitiesError(err?.message || "Failed to load recent activity.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingActivities(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isViewingQuest, viewedQuestId, activitiesRetryCount]);

  useEffect(() => {
    if (!categoryDropdownOpen) return;
    const handleOutsideClick = (e) => {
      if (categoryContainerRef.current && !categoryContainerRef.current.contains(e.target)) {
        setCategoryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [categoryDropdownOpen]);

  useEffect(() => {
    if (!openCardMenuId) return;
    const handleCloseMenu = (e) => {
      if (e.type === "keydown" && e.key !== "Escape") return;
      if (e.type === "mousedown" && e.target.closest?.(".qb-ov-quest-actions")) return;
      setOpenCardMenuId(null);
    };
    document.addEventListener("mousedown", handleCloseMenu);
    document.addEventListener("keydown", handleCloseMenu);
    return () => {
      document.removeEventListener("mousedown", handleCloseMenu);
      document.removeEventListener("keydown", handleCloseMenu);
    };
  }, [openCardMenuId]);

  const fetchMyQuests = useCallback(async () => {
    const reqId = ++myQuestsRequestIdRef.current;
    setMyQuestsLoading(true);
    setMyQuestsError(null);
    setMyQuestsColdStart(false);

    const coldStartTimer = setTimeout(() => {
      if (myQuestsRequestIdRef.current === reqId) {
        setMyQuestsColdStart(true);
      }
    }, 5000);

    try {
      const res = await fetchClientQuestsList({ status: "all", sort: "default" });
      if (myQuestsRequestIdRef.current !== reqId) return;

      const list = Array.isArray(res?.quests)
        ? res.quests
        : Array.isArray(res?.items)
          ? res.items
          : Array.isArray(res?.data)
            ? res.data
            : [];

      setMyQuests(list);
    } catch (err) {
      if (myQuestsRequestIdRef.current !== reqId) return;
      setMyQuestsError(err?.message || "Failed to load quests.");
    } finally {
      clearTimeout(coldStartTimer);
      if (myQuestsRequestIdRef.current === reqId) {
        setMyQuestsColdStart(false);
        setMyQuestsLoading(false);
        setHasLoadedMyQuests(true);
      }
    }
  }, []);

  useEffect(() => {
    if (isViewingQuest || isCreating) return;
    fetchMyQuests();
  }, [isViewingQuest, isCreating, fetchMyQuests, myQuestsRefreshKey]);

  const closeCancelModal = () => {
    setCancelModalQuest(null);
    setCancelReason("");
    requestAnimationFrame(() => {
      cancelTriggerRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!cancelModalQuest) return;
    const modalEl = cancelModalRef.current;
    const getFocusable = () =>
      modalEl
        ? Array.from(
            modalEl.querySelectorAll(
              'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    requestAnimationFrame(() => {
      const focusable = getFocusable();
      focusable[0]?.focus();
    });

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isCancellingQuest) {
        e.preventDefault();
        closeCancelModal();
        return;
      }
      if (e.key === "Tab") {
        const focusable = getFocusable();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [cancelModalQuest, isCancellingQuest]);

  const handleConfirmCancelQuest = async () => {
    if (!cancelModalQuest || isCancellingQuest) return;
    setIsCancellingQuest(true);
    try {
      const targetId = cancelModalQuest.quest_id || cancelModalQuest.id;
      const payload = cancelReason.trim() ? { reason: cancelReason.trim() } : {};
      await questsApi.rejectQuest(targetId, payload);
      dispatch(showSnackbar({ message: "Quest cancelled successfully.", type: "success" }));
      closeCancelModal();
      setMyQuestsRefreshKey((k) => k + 1);
    } catch (err) {
      dispatch(showSnackbar({ message: err?.message || "Failed to cancel quest.", type: "error" }));
    } finally {
      setIsCancellingQuest(false);
    }
  };

  const openCategoryMenuAndFocus = (targetIndex) => {
    const opts = createStrings.ESSENTIALS_CARD.CATEGORY_OPTIONS;
    const currentIdx = opts.indexOf(selectedCategory);
    const idx =
      typeof targetIndex === "number"
        ? Math.max(0, Math.min(opts.length - 1, targetIndex))
        : currentIdx >= 0
          ? currentIdx
          : 0;
    setCategoryDropdownOpen(true);
    requestAnimationFrame(() => {
      categoryOptionRefs.current[idx]?.focus();
    });
  };

  const handleCategoryTriggerKeyDown = (e) => {
    const opts = createStrings.ESSENTIALS_CARD.CATEGORY_OPTIONS;
    const currentIdx = opts.indexOf(selectedCategory);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!categoryDropdownOpen) {
        openCategoryMenuAndFocus(currentIdx >= 0 ? currentIdx : 0);
      } else {
        categoryOptionRefs.current[(currentIdx + 1) % opts.length]?.focus();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!categoryDropdownOpen) {
        openCategoryMenuAndFocus(currentIdx >= 0 ? currentIdx : opts.length - 1);
      } else {
        categoryOptionRefs.current[(currentIdx - 1 + opts.length) % opts.length]?.focus();
      }
    } else if (e.key === "Home") {
      e.preventDefault();
      openCategoryMenuAndFocus(0);
    } else if (e.key === "End") {
      e.preventDefault();
      openCategoryMenuAndFocus(opts.length - 1);
    } else if (e.key === "Escape" && categoryDropdownOpen) {
      e.preventDefault();
      setCategoryDropdownOpen(false);
      categoryRef.current?.focus();
    }
  };

  const handleCategoryOptionKeyDown = (e, idx) => {
    const opts = createStrings.ESSENTIALS_CARD.CATEGORY_OPTIONS;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      categoryOptionRefs.current[(idx + 1) % opts.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      categoryOptionRefs.current[(idx - 1 + opts.length) % opts.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      categoryOptionRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      categoryOptionRefs.current[opts.length - 1]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setCategoryDropdownOpen(false);
      categoryRef.current?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSelectedCategory(opts[idx]);
      setCategoryDropdownOpen(false);
      categoryRef.current?.focus();
    }
  };

  const handleRadioGroupKeyDown = (e, items, currentIndex, onSelect) => {
    let nextIdx = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (currentIndex + 1) % items.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (currentIndex - 1 + items.length) % items.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = items.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    const radios = e.currentTarget.parentElement?.querySelectorAll('[role="radio"]');
    onSelect(items[nextIdx], nextIdx);
    radios?.[nextIdx]?.focus();
  };

  useEffect(() => {
    if (isViewingQuest && location.state?.justPublished) {
      setShowPublishedSnackbar(true);
      setIsSnackbarClosing(false);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [isViewingQuest, location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!showPublishedSnackbar) return;
    const timer = setTimeout(() => {
      handleCloseSnackbar();
    }, 5000);
    return () => clearTimeout(timer);
  }, [showPublishedSnackbar]);

  useEffect(() => {
    const scrollToTop = () => {
      if (pageContainerRef.current) {
        pageContainerRef.current.scrollTop = 0;
      }
      const workspace = document.querySelector(".main-workspace");
      if (workspace) {
        workspace.scrollTop = 0;
      }
      window.scrollTo(0, 0);
    };

    scrollToTop();
    const frameId = requestAnimationFrame(scrollToTop);
    return () => cancelAnimationFrame(frameId);
  }, [currentStep, isCreating, isViewingQuest, location.pathname]);

  const handleStartCreating = () => {
    goToStep(1);
  };

  const handleBack = () => {
    if (currentStep > 1) {
      goToStep(currentStep - 1);
    } else {
      goToOverview();
    }
  };

  const handleNextStep = () => {
    if (currentStep === 1) {
      const errs = validateStep1();
      if (Object.keys(errs).length > 0) {
        setTouched((prev) => ({
          ...prev,
          title: true,
          description: true,
          category: true,
          complexity: true,
        }));
        focusFirstInvalidStep1(errs);
        return;
      }
    } else if (currentStep === 2) {
      const errs = validateStep2();
      if (Object.keys(errs).length > 0) {
        setTouched((prev) => ({
          ...prev,
          budget: true,
          timeline: true,
          questType: true,
        }));
        focusFirstInvalidStep2(errs);
        return;
      }
    }

    if (currentStep < 4) {
      goToStep(currentStep + 1);
    }
  };

  return (
    <DashboardLayout>
      <div className="qb-page-container" ref={pageContainerRef}>
        {/* Floating Published Snackbar Notification */}
        {isViewingQuest && showPublishedSnackbar && (
          <div
            className={`vq-snackbar ${isSnackbarClosing ? "closing" : ""}`}
            role="status"
            aria-live="polite"
          >
            <div className="vq-snackbar-icon-box">
              <Icon name="ShieldCheck" size={ICON_SIZES.DEFAULT} color="#059669" />
            </div>
            <div className="vq-snackbar-content">
              <div className="vq-snackbar-title">{viewQuestStrings.ALERT_BANNER.TITLE}</div>
              <div className="vq-snackbar-desc">
                {viewQuestStrings.ALERT_BANNER.DESCRIPTION}{" "}
                <span className="vq-snackbar-escrow-tag">
                  {viewQuestStrings.ALERT_BANNER.ESCROW_FUNDED_TAG}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="vq-snackbar-close"
              onClick={handleCloseSnackbar}
              aria-label="Dismiss notification"
            >
              ✕
            </button>
            <div className="vq-snackbar-progress">
              <div className="vq-snackbar-progress-bar" />
            </div>
          </div>
        )}

        {isViewingQuest ? (
          /* ==========================================
             SCREEN 3: VIEW MY QUEST (LIVE DETAILS)
             ========================================== */
          <div className="vq-container">
            {isLoadingQuest ? (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", minHeight: "calc(100vh - 120px)", width: "100%" }}>
                <Loader />
              </div>
            ) : questLoadError ? (
              <div className="vq-state-card">
                <h2 className="vq-state-title">
                  {questLoadError.status === 404 ? "Quest Not Found" : "Unable to Load Quest"}
                </h2>
                <p className="vq-state-desc">{questLoadError.message}</p>
                <div className="vq-bottom-right">
                  {questLoadError.status !== 404 && (
                    <button
                      type="button"
                      className="vq-workspace-btn"
                      onClick={() => setQuestRetryCount((c) => c + 1)}
                    >
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    className="vq-edit-btn"
                    onClick={goToOverview}
                  >
                    Back to Quest Board
                  </button>
                </div>
              </div>
            ) : (() => {
              const q = viewedQuest || {};
              const questBudgetRupees =
                q.budget_inr != null
                  ? Number(q.budget_inr)
                  : q.budget_minor != null
                    ? Number(q.budget_minor) / 100
                    : null;
              const questBudgetText =
                questBudgetRupees != null && Number.isFinite(questBudgetRupees)
                  ? `₹${Math.round(questBudgetRupees).toLocaleString("en-IN")}`
                  : viewQuestStrings.ESCROW_CARD.AMOUNT;
              const questTimelineText =
                q.timeline_days != null ? `${q.timeline_days} Days` : viewQuestStrings.METRICS[2].value;
              const rawStatus = q.status ? String(q.status) : viewQuestStrings.HEADER.BADGE;
              const questStatusText = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).replace(/_/g, " ");
              const questDateSource = q.published_at || q.created_at;
              const questDateText = questDateSource
                ? new Date(questDateSource).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : viewQuestStrings.HEADER.BADGE_SUB;
              const questSkills =
                Array.isArray(q.skills) && q.skills.length > 0
                  ? q.skills.map((sk) => (typeof sk === "string" ? sk : sk?.name)).filter(Boolean)
                  : q.category
                    ? [q.category]
                    : viewQuestStrings.OVERVIEW_CARD.SKILLS;
              const milestoneSummary = summarizeQuestMilestones(q.milestones);
              const milestonesCount =
                milestoneSummary.total > 0
                  ? `${milestoneSummary.completed}/${milestoneSummary.total} Done`
                  : "0 Total";
              const escrowStatusText =
                typeof q.is_escrow_funded === "boolean"
                  ? q.is_escrow_funded
                    ? "Escrow Funded"
                    : "Escrow Pending"
                  : viewQuestStrings.ESCROW_CARD.STATUS;
              const dynamicMetrics = [
                { label: "QUEST STATUS", value: questStatusText, isLive: true, dot: true },
                { label: "ESCROW SECURED", value: questBudgetText, isBlue: true },
                { label: "TIMELINE", value: questTimelineText },
                { label: "MILESTONES", value: milestonesCount },
              ];

              return (
                <>
                  {/* Header Row: Title, Subtitle, and Published Pill */}
                  <div className="vq-header-row">
                    <div className="vq-header-left">
                      <h1 className="vq-title">{q.title || viewQuestStrings.HEADER.TITLE}</h1>
                      <p className="vq-subtitle">{viewQuestStrings.HEADER.SUBTITLE}</p>
                    </div>
                    <div className="vq-header-right">
                      <div className="vq-published-pill">
                        <span>{questStatusText}</span>
                        <Icon name="CircleCheck" size={ICON_SIZES.XS} strokeWidth={2.2} color={COLORS.green} stroke={COLORS.green} />
                      </div>
                      <span className="vq-published-time">
                        {questDateSource ? `Created ${questDateText}` : viewQuestStrings.HEADER.BADGE_SUB}
                      </span>
                    </div>
                  </div>

                  {/* 4 Metric Cards Row */}
                  <div className="vq-metrics-grid">
                    {dynamicMetrics.map((m, idx) => (
                      <Cards key={idx} shadow="none" className="vq-metric-card">
                        <span className="vq-metric-label">{m.label}</span>
                        <div className="vq-metric-value-row">
                          {m.dot && <span className="vq-metric-dot" />}
                          <span className={`vq-metric-value ${m.isBlue ? "blue" : ""}`}>{m.value}</span>
                        </div>
                      </Cards>
                    ))}
                  </div>

                  {/* 2-Column Main Content Grid */}
                  <div className="vq-main-grid">
                    {/* Left Column */}
                    <div className="vq-left-col">
                      {/* Card 1: Quest Overview */}
                      <Cards shadow="none" className="vq-card">
                        <div className="vq-card-header">
                          <h3 className="vq-card-title">{viewQuestStrings.OVERVIEW_CARD.TITLE}</h3>
                        </div>
                        <p className="vq-overview-desc">{q.description || viewQuestStrings.OVERVIEW_CARD.DESCRIPTION}</p>

                        <div className="vq-skills-section">
                          <span className="vq-section-caption">{viewQuestStrings.OVERVIEW_CARD.SKILLS_LABEL}</span>
                          <div className="vq-skills-wrap">
                            {questSkills.map((sk, idx) => (
                              <span key={idx} className="vq-skill-tag">{sk}</span>
                            ))}
                          </div>
                        </div>

                        <div className="vq-timeline-footer">
                          <Icon name="Calendar" size={ICON_SIZES.SM} color={COLORS.slate500} />
                          <span>
                            {q.timeline_days != null
                              ? `Expected Timeline: ${questTimelineText}${questDateSource ? ` (Created ${questDateText})` : ""}`
                              : viewQuestStrings.OVERVIEW_CARD.TIMELINE_LABEL}
                          </span>
                        </div>
                      </Cards>

                      {/* Card 2: Milestone Progress */}
                      <Cards shadow="none" className="vq-card">
                        <div className="vq-card-header">
                          <h3 className="vq-card-title">{viewQuestStrings.MILESTONE_PROGRESS_CARD.TITLE}</h3>
                          <span className="vq-completed-badge">
                            {milestoneSummary.total > 0
                              ? `${milestoneSummary.completed} of ${milestoneSummary.total} Completed`
                              : "0 Milestones"}
                          </span>
                        </div>

                        {milestoneSummary.total === 0 ? (
                          <div className="vq-milestones-empty-state">
                            <div className="vq-milestone-lock-circle">
                              <Icon name="ClipboardList" size={ICON_SIZES.MD} color={COLORS.slate600} strokeWidth={1.8} />
                            </div>
                            <div className="vq-milestones-empty-title">No milestones configured yet</div>
                            <div className="vq-milestones-empty-status">
                              Milestones added to this quest will appear here.
                            </div>
                          </div>
                        ) : (
                          <div className="vq-milestones-live-wrap">
                            <div className="vq-milestone-progress-head">
                              <span className="vq-milestone-progress-summary">
                                {milestoneSummary.completed} completed • {milestoneSummary.inProgress} active •{" "}
                                {milestoneSummary.pending} pending
                              </span>
                              <span className="vq-milestone-progress-pct">
                                {milestoneSummary.completionPercent}%
                              </span>
                            </div>
                            <div className="vq-milestone-progress-track" aria-hidden="true">
                              <div
                                className="vq-milestone-progress-fill"
                                style={{ width: `${milestoneSummary.completionPercent}%` }}
                              />
                            </div>
                            <ul className="vq-milestones-list">
                              {milestoneSummary.items.map((ms, idx) => (
                                <li key={ms.id} className="vq-milestone-row">
                                  <div className="vq-milestone-row-main">
                                    <span className="vq-milestone-idx">{idx + 1}.</span>
                                    <div className="vq-milestone-meta">
                                      <span className="vq-milestone-name">{ms.title}</span>
                                      <span className="vq-milestone-sub">
                                        {ms.amount != null
                                          ? `₹${Math.round(ms.amount).toLocaleString("en-IN")}`
                                          : "—"}
                                        {ms.dueDays != null ? ` • Due in ${ms.dueDays}d` : ""}
                                      </span>
                                    </div>
                                  </div>
                                  <span className={`vq-milestone-status-pill ${ms.bucket}`}>
                                    {ms.statusLabel}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="vq-milestone-breakdown-row">
                          <button
                            type="button"
                            className="vq-link-btn"
                            onClick={() => navigate("/client-task-management")}
                          >
                            <span>{viewQuestStrings.MILESTONE_PROGRESS_CARD.VIEW_BREAKDOWN}</span>
                            <Icon name="ArrowRight" size={ICON_SIZES.XS} color={COLORS.brandBlue} />
                          </button>
                        </div>
                      </Cards>

                      {/* Card 3: Recent Activity (GET /v1/client/task-management/quests/{quest_id}/activities) */}
                      <Cards shadow="none" className="vq-card">
                        <h3 className="vq-card-title" style={{ marginBottom: "16px" }}>
                          {viewQuestStrings.RECENT_ACTIVITY_CARD.TITLE}
                        </h3>
                        {isLoadingActivities ? (
                          <div className="vq-activity-state" role="status" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Loader size={36} />
                            <span>Loading recent activity...</span>
                          </div>
                        ) : activitiesError ? (
                          <div className="vq-activity-state" role="alert">
                            <p className="vq-activity-error-msg">{activitiesError}</p>
                            <button
                              type="button"
                              className="qb-ov-outline-btn"
                              onClick={() => setActivitiesRetryCount((c) => c + 1)}
                            >
                              Retry
                            </button>
                          </div>
                        ) : questActivities.length === 0 ? (
                          <div className="vq-activity-state">
                            No recent activity recorded yet for this quest.
                          </div>
                        ) : (
                          <div className="vq-activity-timeline">
                            {questActivities.map((act, idx) => (
                              <div key={act.id} className="vq-activity-item">
                                <div className="vq-activity-dot-col">
                                  <div className={`vq-activity-dot-disc ${act.tone}`}>
                                    <div className={`vq-activity-dot-inner ${act.tone}`} />
                                  </div>
                                  {idx < questActivities.length - 1 && (
                                    <div className="vq-activity-connector" />
                                  )}
                                </div>
                                <div className="vq-activity-text">
                                  <span className="vq-activity-title">{act.title}</span>
                                  {act.description && (
                                    <span className="vq-activity-desc">{act.description}</span>
                                  )}
                                  {act.timeLabel && (
                                    <span className="vq-activity-time">{act.timeLabel}</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </Cards>
                    </div>

                    {/* Right Column */}
                    <div className="vq-right-col">
                      {/* Card 1: Escrow & Payments */}
                      <Cards shadow="none" className="vq-card">
                        <div className="vq-card-header">
                          <h3 className="vq-card-title">{viewQuestStrings.ESCROW_CARD.TITLE}</h3>
                          <Icon name="Wallet" size={ICON_SIZES.DEFAULT} color={COLORS.slate400} />
                        </div>
                        <div className="vq-escrow-amount">{questBudgetText}</div>
                        <div className="vq-escrow-funded-row">
                          <Icon name="CircleCheckFill" size={ICON_SIZES.XS} color={COLORS.green} />
                          <span>{escrowStatusText}</span>
                        </div>
                        <div className="vq-escrow-callout">
                          <Icon name="CircleAlert" size={ICON_SIZES.SM} color="#3b82f6" style={{ flexShrink: 0, marginTop: "2px" }} />
                          <p className="vq-escrow-callout-text">{viewQuestStrings.ESCROW_CARD.INFO_TEXT}</p>
                        </div>
                        <button
                          type="button"
                          className="vq-link-btn"
                          onClick={() => navigate("/client-payouts")}
                        >
                          <span>{viewQuestStrings.ESCROW_CARD.VIEW_DETAILS}</span>
                          <Icon name="ArrowRight" size={ICON_SIZES.XS} color={COLORS.brandBlue} />
                        </button>
                      </Cards>

                      {/* Card 2: Status Checklist (static — no API source) */}
                      <Cards shadow="none" className="vq-card">
                        <h3 className="vq-card-title" style={{ marginBottom: "16px" }}>
                          {viewQuestStrings.STATUS_CHECKLIST_CARD.TITLE}
                        </h3>
                        <div className="vq-checklist">
                          {viewQuestStrings.STATUS_CHECKLIST_CARD.ITEMS.map((item, idx) => (
                            <div key={idx} className="vq-checklist-row">
                              <div className="vq-checklist-icon-col">
                                {item.status === "completed" && (
                                  <div className="vq-checklist-completed-circle">
                                    <Icon name="Check" size={ICON_SIZES.MICRO} strokeWidth={2.8} color={COLORS.white} stroke={COLORS.white} />
                                  </div>
                                )}
                                {item.status === "in_progress" && (
                                  <div className="vq-checklist-progress-ring">
                                    <div className="vq-checklist-progress-center" />
                                  </div>
                                )}
                                {item.status === "pending" && (
                                  <div className="vq-checklist-pending-circle" />
                                )}
                                {idx < viewQuestStrings.STATUS_CHECKLIST_CARD.ITEMS.length - 1 && (
                                  <div className={`vq-checklist-connector ${item.status === "completed" ? "completed" : ""}`} />
                                )}
                              </div>
                              <div className="vq-checklist-text">
                                <span className={`vq-checklist-name ${item.status}`}>
                                  {item.title}
                                </span>
                                {item.subtitle && (
                                  <span className="vq-checklist-sub">{item.subtitle}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </Cards>

                      {/* Card 3: Communication */}
                      <Cards shadow="none" className="vq-card">
                        <div className="vq-comm-header">
                          <div className="vq-comm-icon-box">
                            <Icon name="MessageSquare" size={ICON_SIZES.DEFAULT} color="#6B38D4" stroke="#6B38D4" />
                          </div>
                          <h3 className="vq-card-title">{viewQuestStrings.COMMUNICATION_CARD.TITLE}</h3>
                        </div>
                        <p className="vq-comm-sub">{viewQuestStrings.COMMUNICATION_CARD.SUBTITLE}</p>

                        <div className="vq-unread-box">
                          <span className="vq-unread-label">{viewQuestStrings.COMMUNICATION_CARD.UNREAD_LABEL}</span>
                          <span className="vq-unread-count">{viewQuestStrings.COMMUNICATION_CARD.UNREAD_COUNT}</span>
                        </div>

                        <button
                          type="button"
                          className="vq-open-chat-btn"
                          onClick={() => navigate("/client-communication")}
                        >
                          <span>{viewQuestStrings.COMMUNICATION_CARD.CHAT_BTN}</span>
                          <Icon name="ArrowRight" size={ICON_SIZES.XS} />
                        </button>
                      </Cards>
                    </div>
                  </div>

                  {/* Bottom Sticky Action Bar */}
                  <div className="vq-bottom-bar">
                    <div className="vq-bottom-left">
                      <span className="vq-bottom-title">{q.title || viewQuestStrings.BOTTOM_BAR.TITLE}</span>
                      <div className="vq-bottom-status">
                        <span className="vq-bottom-dot" />
                        <span>{questStatusText}</span>
                      </div>
                    </div>
                    <div className="vq-bottom-right">
                      {String(q.status || "").toLowerCase() === "draft" && (
                        <button
                          type="button"
                          className="vq-edit-btn"
                          onClick={() => {
                            populateFormFromQuest(q, { keepId: true });
                            goToStep(1);
                          }}
                        >
                          {viewQuestStrings.BOTTOM_BAR.EDIT_QUEST}
                        </button>
                      )}
                      <button
                        type="button"
                        className="vq-workspace-btn"
                        onClick={() => navigate("/client-active-quests")}
                      >
                        <span>{viewQuestStrings.BOTTOM_BAR.VIEW_WORKSPACE}</span>
                        <Icon name="ArrowRight" size={ICON_SIZES.XS} />
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        ) : !isCreating ? (
          /* ==========================================
             SCREEN 1: QUEST BOARD OVERVIEW
             ========================================== */
          <>
            {(() => {
              const isInitialLoading =
                !hasLoadedMyQuests || (myQuestsLoading && myQuests.length === 0);

              if (isInitialLoading && !myQuestsError) {
                return (
                  <div className="vq-container" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <div role="status" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", minHeight: "calc(100vh - 120px)", width: "100%" }}>
                      <Loader />
                    </div>
                  </div>
                );
              }

              if (myQuestsError && myQuests.length === 0) {
                return (
                  <div className="vq-container">
                    <div className="vq-state-card" role="alert">
                      <h2 className="vq-state-title">Unable to Load Quest Board</h2>
                      <p className="vq-state-desc">{myQuestsError}</p>
                      <div className="vq-bottom-right">
                        <button
                          type="button"
                          className="vq-workspace-btn"
                          onClick={() => setMyQuestsRefreshKey((k) => k + 1)}
                        >
                          Retry
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              const boardState = buildClientQuestBoardState(myQuests, {
                isLoading: myQuestsLoading,
                hasError: Boolean(myQuestsError),
              });
              const {
                hasAnyQuests,
                createdQuests,
                activeQuests,
                draftQuests,
                completedQuests,
                recentApplications,
                stats,
              } = boardState;

              const formatStat = (val) =>
                val != null ? val : myQuestsLoading ? "…" : "—";

              const tabCounts = {
                all: formatStat(stats.allCount),
                created: formatStat(stats.createdCount),
                active: formatStat(stats.activeCount),
                drafts: formatStat(stats.draftsCount),
                completed: formatStat(stats.completedCount),
              };

              if (hasAnyQuests && !showOnboardingGuide) {
                return (
                  <>
                    {/* Header Row */}
                    <header className="qb-ov-header">
                      <div>
                        <h1 className="qb-header-title">Quest Board</h1>
                        <p className="qb-header-subtitle">
                          Manage your quests, review applications, and collaborate with top talent.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="qb-ov-create-top-btn"
                        onClick={handleStartCreating}
                      >
                        <Icon name="Plus" size={ICON_SIZES.SM} color={COLORS.white} />
                        <span>Create New Quest</span>
                      </button>
                    </header>

                    {/* 2-Column Dashboard Grid */}
                    <div className="qb-main-grid">
                      {/* Left Column */}
                      <div className="qb-left-col">
                        {/* Welcome Hero Card */}
                        <Cards shadow="none" className="qb-ov-welcome-card">
                          <div className="qb-ov-welcome-content">
                            <span className="qb-ov-welcome-eyebrow">
                              WELCOME BACK, {clientFirstName}!
                            </span>
                            <h2 className="qb-ov-welcome-title">
                              {stats.createdCount == null
                                ? "Manage your quests"
                                : `You have ${stats.createdCount} ${stats.createdCount === 1 ? "quest" : "quests"} created`}
                            </h2>
                            <p className="qb-ov-welcome-desc">
                              {stats.createdCount == null
                                ? "Unable to verify open quest count right now."
                                : `${stats.createdCount} ${stats.createdCount === 1 ? "quest is" : "quests are"} currently open for applications.`}
                            </p>
                            <p className="qb-ov-welcome-desc">
                              {stats.draftsCount != null
                                ? `You also have ${stats.draftsCount} ${stats.draftsCount === 1 ? "draft" : "drafts"} saved.`
                                : "Saved draft listing requires backend API support."}
                            </p>
                            <p className="qb-ov-welcome-desc">
                              Track applications, edit your quests, or create a new one.
                            </p>
                            <button
                              type="button"
                              className="qb-ov-welcome-btn"
                              onClick={handleStartCreating}
                            >
                              <span>Create New Quest</span>
                              <Icon name="ArrowRight" size={ICON_SIZES.SM} color={COLORS.white} />
                            </button>
                          </div>

                          <div className="qb-ov-welcome-art" aria-hidden="true">
                            <div className="qb-ov-art-sheet-back" />
                            <div className="qb-ov-art-sheet-front">
                              <span className="qb-ov-art-line w-70" />
                              <span className="qb-ov-art-line w-90" />
                              <span className="qb-ov-art-line w-55" />
                            </div>
                            <div className="qb-ov-art-badge">
                              <Icon name="Briefcase" size={ICON_SIZES.DEFAULT} color={COLORS.white} />
                            </div>
                          </div>
                        </Cards>

                        {/* Status Filter Tabs */}
                        <div
                          className="qb-ov-tabs"
                          role="tablist"
                          aria-label="Client quest categories"
                        >
                          {CLIENT_QUEST_BOARD_TABS.map((tab) => {
                            const isActiveTab = overviewTab === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActiveTab}
                                className={`qb-ov-tab-btn ${isActiveTab ? "active" : ""}`}
                                onClick={() => setOverviewTab(tab.id)}
                              >
                                <Icon
                                  name={tab.icon}
                                  size={ICON_SIZES.XS}
                                  color={isActiveTab ? "#103ca4" : "#64748b"}
                                />
                                <span>
                                  {tab.label} ({tabCounts[tab.id] ?? 0})
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Quest Sections Stack */}
                        <div className="qb-ov-sections-stack">
                          {/* 1. Created Quests Section */}
                          {(overviewTab === "all" || overviewTab === "created") && (
                            <Cards shadow="none" className="qb-ov-section-card">
                              <div className="qb-ov-section-head">
                                <div>
                                  <h3 className="qb-ov-section-title">Created Quests</h3>
                                  <p className="qb-ov-section-sub">
                                    Quests you&apos;ve posted and are open for applications.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  className="qb-ov-view-all-btn"
                                  onClick={() => setOverviewTab("created")}
                                >
                                  View All
                                </button>
                              </div>

                              {myQuestsLoading ? (
                                <div className="qb-ov-empty-dashed" role="status">
                                  <div className="qb-ov-empty-icon">
                                    <Icon name="Clock" size={ICON_SIZES.SM} color={COLORS.slate400} />
                                  </div>
                                  <div>
                                    <p className="qb-ov-empty-title">Loading created quests...</p>
                                    <p className="qb-ov-empty-sub">
                                      {myQuestsColdStart
                                        ? createStrings.ACTIONS.COLD_START_NOTICE
                                        : "Fetching your posted quests."}
                                    </p>
                                  </div>
                                </div>
                              ) : myQuestsError ? (
                                <div className="qb-ov-empty-dashed" role="alert">
                                  <div>
                                    <p className="qb-ov-empty-title">Unable to load created quests</p>
                                    <p className="qb-ov-empty-sub">{myQuestsError}</p>
                                  </div>
                                  <button
                                    type="button"
                                    className="qb-ov-outline-btn"
                                    onClick={() => setMyQuestsRefreshKey((k) => k + 1)}
                                  >
                                    Retry
                                  </button>
                                </div>
                              ) : createdQuests.length === 0 ? (
                                <div className="qb-ov-empty-dashed">
                                  <div className="qb-ov-empty-icon">
                                    <Icon name="FileText" size={ICON_SIZES.SM} color={COLORS.slate400} />
                                  </div>
                                  <div>
                                    <p className="qb-ov-empty-title">No created quests yet</p>
                                    <p className="qb-ov-empty-sub">
                                      Published quests open for applications will appear here.
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <div className="qb-ov-quest-list">
                                  {createdQuests.map((q) => {
                                    const isMock = Boolean(
                                      q.isMock || String(q.id).startsWith("mock-")
                                    );
                                    const menuOpen = openCardMenuId === q.id;
                                    return (
                                      <div key={q.id} className="qb-ov-quest-card">
                                        <div className="qb-ov-quest-top">
                                          <div>
                                            <span className="qb-ov-status-pill open">
                                              {q.statusLabel || "Open for Applications"}
                                            </span>
                                            <button
                                              type="button"
                                              className="qb-ov-quest-title-btn"
                                              onClick={() => handleOpenQuestDetail(q)}
                                            >
                                              {q.title}
                                            </button>
                                            <p className="qb-ov-quest-meta-line">
                                              {q.displayCategory || q.category}
                                              {q.subCategory ? ` • ${q.subCategory}` : ""}
                                            </p>
                                            {q.postedLabel && (
                                              <p className="qb-ov-quest-posted">{q.postedLabel}</p>
                                            )}
                                          </div>

                                          {Array.isArray(q.applicantAvatars) &&
                                            q.applicantAvatars.length > 0 && (
                                              <div
                                                className="qb-ov-avatar-stack"
                                                aria-hidden="true"
                                              >
                                                {q.applicantAvatars.map((av, idx) => (
                                                  <span
                                                    key={idx}
                                                    className="qb-ov-mini-avatar"
                                                    style={{
                                                      backgroundColor: av.bg,
                                                      color: av.color,
                                                    }}
                                                  >
                                                    {av.initials}
                                                  </span>
                                                ))}
                                                {q.extraApplicantsCount > 0 && (
                                                  <span className="qb-ov-mini-avatar extra">
                                                    +{q.extraApplicantsCount}
                                                  </span>
                                                )}
                                              </div>
                                            )}
                                        </div>

                                        {q.description && (
                                          <p className="qb-ov-quest-desc">{q.description}</p>
                                        )}

                                        <div className="qb-ov-quest-footer">
                                          <div className="qb-ov-quest-metrics">
                                            <div className="qb-ov-metric-item">
                                              <Icon
                                                name="IndianRupee"
                                                size={ICON_SIZES.SM}
                                                color={COLORS.slate500}
                                              />
                                              <div>
                                                <span className="qb-ov-metric-val">
                                                  {q.budget_inr != null
                                                    ? `₹${Math.round(Number(q.budget_inr)).toLocaleString("en-IN")}`
                                                    : "—"}
                                                </span>
                                                <span className="qb-ov-metric-lbl">Budget</span>
                                              </div>
                                            </div>
                                            <div className="qb-ov-metric-item">
                                              <Icon
                                                name="Clock"
                                                size={ICON_SIZES.SM}
                                                color={COLORS.slate500}
                                              />
                                              <div>
                                                <span className="qb-ov-metric-val">
                                                  {q.timelineLabel || `${q.timeline_days} days`}
                                                </span>
                                                <span className="qb-ov-metric-lbl">Timeline</span>
                                              </div>
                                            </div>
                                            <div className="qb-ov-metric-item">
                                              <Icon
                                                name="Users"
                                                size={ICON_SIZES.SM}
                                                color={COLORS.slate500}
                                              />
                                              <div>
                                                <span className="qb-ov-metric-val">
                                                  {q.applicants_count != null
                                                    ? q.applicants_count
                                                    : "—"}
                                                </span>
                                                <span className="qb-ov-metric-lbl">
                                                  Applications
                                                </span>
                                              </div>
                                            </div>
                                          </div>

                                          <div className="qb-ov-quest-actions">
                                            <button
                                              type="button"
                                              className="qb-ov-outline-btn"
                                              onClick={() => navigate("/client-applications")}
                                            >
                                              View Applications
                                            </button>
                                            <button
                                              type="button"
                                              className="qb-ov-more-btn"
                                              aria-label="More quest actions"
                                              aria-expanded={menuOpen}
                                              onClick={() =>
                                                setOpenCardMenuId(menuOpen ? null : q.id)
                                              }
                                            >
                                              <Icon
                                                name="MoreHorizontal"
                                                size={ICON_SIZES.SM}
                                                color={COLORS.slate600}
                                              />
                                            </button>
                                            {menuOpen && (
                                              <div className="qb-ov-card-menu" role="menu">
                                                <button
                                                  type="button"
                                                  role="menuitem"
                                                  disabled={isMock}
                                                  className="qb-ov-card-menu-item"
                                                  onClick={() => {
                                                    setOpenCardMenuId(null);
                                                    handleOpenQuestDetail(q);
                                                  }}
                                                >
                                                  {isMock
                                                    ? "View Quest Details (Preview only)"
                                                    : "View Quest Details"}
                                                </button>
                                                <button
                                                  type="button"
                                                  role="menuitem"
                                                  className="qb-ov-card-menu-item"
                                                  onClick={() => {
                                                    setOpenCardMenuId(null);
                                                    navigate("/client-applications");
                                                  }}
                                                >
                                                  Manage Applications
                                                </button>
                                                {!isMock && (
                                                  <button
                                                    type="button"
                                                    role="menuitem"
                                                    className="qb-ov-card-menu-item danger"
                                                    onClick={(e) => {
                                                      setOpenCardMenuId(null);
                                                      cancelTriggerRef.current = e.currentTarget;
                                                      setCancelModalQuest(q);
                                                    }}
                                                  >
                                                    Cancel Quest
                                                  </button>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </Cards>
                          )}

                          {/* 2. Active Quests Section */}
                          {(overviewTab === "all" || overviewTab === "active") && (
                            <Cards shadow="none" className="qb-ov-section-card">
                              <div className="qb-ov-section-head">
                                <div>
                                  <h3 className="qb-ov-section-title">Active Quests</h3>
                                  <p className="qb-ov-section-sub">
                                    Quests currently in progress with hired talent.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  className="qb-ov-view-all-btn"
                                  onClick={() => setOverviewTab("active")}
                                >
                                  View All
                                </button>
                              </div>

                              {myQuestsLoading ? (
                                <div className="qb-ov-empty-dashed">
                                  <div className="qb-ov-empty-icon">
                                    <Icon name="Clock" size={ICON_SIZES.SM} color={COLORS.slate400} />
                                  </div>
                                  <div>
                                    <p className="qb-ov-empty-title">Loading active quests...</p>
                                    <p className="qb-ov-empty-sub">
                                      {myQuestsColdStart
                                        ? createStrings.ACTIONS.COLD_START_NOTICE
                                        : "Fetching your active quests."}
                                    </p>
                                  </div>
                                </div>
                              ) : myQuestsError ? (
                                <div className="qb-ov-empty-dashed">
                                  <div>
                                    <p className="qb-ov-empty-title">Unable to load active quests</p>
                                    <p className="qb-ov-empty-sub">{myQuestsError}</p>
                                  </div>
                                  <button
                                    type="button"
                                    className="qb-ov-outline-btn"
                                    onClick={() => setMyQuestsRefreshKey((k) => k + 1)}
                                  >
                                    Retry
                                  </button>
                                </div>
                              ) : activeQuests.length === 0 ? (
                                <div className="qb-ov-empty-dashed">
                                  <div className="qb-ov-empty-icon">
                                    <Icon name="Clock" size={ICON_SIZES.SM} color={COLORS.slate400} />
                                  </div>
                                  <div>
                                    <p className="qb-ov-empty-title">No active quests yet</p>
                                    <p className="qb-ov-empty-sub">
                                      Accepted quests in progress will appear here.
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <div className="qb-ov-quest-list">
                                  {activeQuests.map((q) => {
                                    const menuOpen = openCardMenuId === q.id;
                                    const canCancelActive = !["cancelled", "completed", "closed"].includes(
                                      String(q.status || "").toLowerCase()
                                    );
                                    return (
                                      <div key={q.id} className="qb-ov-quest-card">
                                        <div className="qb-ov-quest-top-main">
                                          <div>
                                            <span className="qb-ov-status-pill active">
                                              {q.statusLabel || "In Progress"}
                                            </span>
                                            <button
                                              type="button"
                                              className="qb-ov-quest-title-btn"
                                              onClick={() => goToViewQuest(q.id)}
                                            >
                                              {q.title}
                                            </button>
                                            <p className="qb-ov-quest-meta-line">
                                              {q.category}
                                              {q.assignee_name ? ` • Assigned to ${q.assignee_name}` : ""}
                                            </p>
                                            {q.postedLabel && (
                                              <p className="qb-ov-quest-posted">{q.postedLabel}</p>
                                            )}
                                          </div>

                                          <div className="qb-ov-quest-actions">
                                            <button
                                              type="button"
                                              className="qb-ov-outline-btn"
                                              onClick={() => goToViewQuest(q.id)}
                                            >
                                              View Quest
                                            </button>
                                            <button
                                              type="button"
                                              className="qb-ov-more-btn"
                                              aria-label="More active quest actions"
                                              aria-expanded={menuOpen}
                                              onClick={() =>
                                                setOpenCardMenuId(menuOpen ? null : q.id)
                                              }
                                            >
                                              <Icon
                                                name="MoreHorizontal"
                                                size={ICON_SIZES.SM}
                                                color={COLORS.slate600}
                                              />
                                            </button>
                                            {menuOpen && (
                                              <div className="qb-ov-card-menu" role="menu">
                                                <button
                                                  type="button"
                                                  role="menuitem"
                                                  className="qb-ov-card-menu-item"
                                                  onClick={() => {
                                                    setOpenCardMenuId(null);
                                                    goToViewQuest(q.id);
                                                  }}
                                                >
                                                  View Quest Details
                                                </button>
                                                {canCancelActive && (
                                                  <button
                                                    type="button"
                                                    role="menuitem"
                                                    className="qb-ov-card-menu-item danger"
                                                    onClick={(e) => {
                                                      setOpenCardMenuId(null);
                                                      cancelTriggerRef.current = e.currentTarget;
                                                      setCancelModalQuest(q);
                                                    }}
                                                  >
                                                    Cancel Quest
                                                  </button>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        <div className="qb-ov-quest-footer">
                                          <div className="qb-ov-quest-metrics">
                                            <div className="qb-ov-metric-item">
                                              <Icon
                                                name="IndianRupee"
                                                size={ICON_SIZES.SM}
                                                color={COLORS.slate500}
                                              />
                                              <div>
                                                <span className="qb-ov-metric-val">
                                                  {q.budget_inr != null
                                                    ? `₹${Math.round(Number(q.budget_inr)).toLocaleString("en-IN")}`
                                                    : "—"}
                                                </span>
                                                <span className="qb-ov-metric-lbl">Budget</span>
                                              </div>
                                            </div>
                                            <div className="qb-ov-metric-item">
                                              <Icon name="Clock" size={ICON_SIZES.SM} color={COLORS.slate500} />
                                              <div>
                                                <span className="qb-ov-metric-val">
                                                  {q.timelineLabel || "—"}
                                                </span>
                                                <span className="qb-ov-metric-lbl">Timeline</span>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </Cards>
                          )}

                          {/* 3. Drafts Section */}
                          {(overviewTab === "all" || overviewTab === "drafts") && (
                            <Cards shadow="none" className="qb-ov-section-card">
                              <div className="qb-ov-section-head">
                                <div>
                                  <h3 className="qb-ov-section-title">Drafts</h3>
                                  <p className="qb-ov-section-sub">
                                    Continue editing your saved drafts and publish when ready.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  className="qb-ov-view-all-btn"
                                  onClick={() => setOverviewTab("drafts")}
                                >
                                  View All
                                </button>
                              </div>

                              {myQuestsLoading ? (
                                <div className="qb-ov-empty-dashed" role="status">
                                  <div className="qb-ov-empty-icon">
                                    <Icon name="Clock" size={ICON_SIZES.SM} color={COLORS.slate400} />
                                  </div>
                                  <div>
                                    <p className="qb-ov-empty-title">Loading drafts...</p>
                                    <p className="qb-ov-empty-sub">
                                      {myQuestsColdStart
                                        ? createStrings.ACTIONS.COLD_START_NOTICE
                                        : "Checking for saved drafts."}
                                    </p>
                                  </div>
                                </div>
                              ) : myQuestsError ? (
                                <div className="qb-ov-empty-dashed" role="alert">
                                  <div>
                                    <p className="qb-ov-empty-title">Unable to load drafts</p>
                                    <p className="qb-ov-empty-sub">{myQuestsError}</p>
                                  </div>
                                  <button
                                    type="button"
                                    className="qb-ov-outline-btn"
                                    onClick={() => setMyQuestsRefreshKey((k) => k + 1)}
                                  >
                                    Retry
                                  </button>
                                </div>
                              ) : draftQuests.length === 0 ? (
                                <div className="qb-ov-empty-dashed">
                                  <div className="qb-ov-empty-icon">
                                    <Icon name="Pencil" size={ICON_SIZES.SM} color={COLORS.slate400} />
                                  </div>
                                  <div>
                                    <p className="qb-ov-empty-title">No draft quests available</p>
                                    <p className="qb-ov-empty-sub">
                                      Listing saved drafts requires backend support. You can create and save drafts using Create New Quest.
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <div className="qb-ov-quest-list">
                                  {draftEditError && (
                                    <div className="qb-ov-empty-dashed" role="alert">
                                      <div>
                                        <p className="qb-ov-empty-title">Unable to open draft for editing</p>
                                        <p className="qb-ov-empty-sub">{draftEditError.message}</p>
                                      </div>
                                      <div className="qb-ov-quest-actions">
                                        <button
                                          type="button"
                                          className="qb-ov-outline-btn"
                                          disabled={Boolean(loadingDraftId)}
                                          style={{ position: "relative" }}
                                          onClick={() => handleContinueEditingDraft(draftEditError.draft)}
                                        >
                                          <span style={{ visibility: loadingDraftId === draftEditError.draftId ? "hidden" : "visible" }}>Retry</span>
                                          {loadingDraftId === draftEditError.draftId && (
                                            <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                                              <Loader size={16} />
                                            </span>
                                          )}
                                        </button>
                                        <button
                                          type="button"
                                          className="qb-ov-outline-btn"
                                          onClick={() => setDraftEditError(null)}
                                        >
                                          Dismiss
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  {draftQuests.map((d) => {
                                    const isMock = Boolean(
                                      d.isMock || String(d.id).startsWith("mock-")
                                    );
                                    const isThisDraftLoading = loadingDraftId === d.id;
                                    const menuOpen = openCardMenuId === d.id;
                                    return (
                                      <div key={d.id} className="qb-ov-quest-card">
                                        <div className="qb-ov-quest-top-main">
                                          <div>
                                            <span className="qb-ov-status-pill draft">
                                              {d.statusLabel || "Draft"}
                                            </span>
                                            <button
                                              type="button"
                                              className="qb-ov-quest-title-btn"
                                              disabled={Boolean(loadingDraftId)}
                                              onClick={() => handleContinueEditingDraft(d)}
                                            >
                                              {d.title}
                                            </button>
                                            <p className="qb-ov-quest-meta-line">
                                              {d.displayCategory || d.category}
                                              {d.subCategory ? ` • ${d.subCategory}` : ""}
                                            </p>
                                            {d.postedLabel && (
                                              <p className="qb-ov-quest-posted">{d.postedLabel}</p>
                                            )}
                                          </div>

                                          <div className="qb-ov-quest-actions">
                                            <button
                                              type="button"
                                              className="qb-ov-outline-btn"
                                              disabled={Boolean(loadingDraftId)}
                                              onClick={() => handleContinueEditingDraft(d)}
                                            >
                                              {isThisDraftLoading ? "Loading draft..." : "Continue Editing"}
                                            </button>
                                            <button
                                              type="button"
                                              className="qb-ov-more-btn"
                                              aria-label="More draft actions"
                                              aria-expanded={menuOpen}
                                              disabled={Boolean(loadingDraftId)}
                                              onClick={() =>
                                                setOpenCardMenuId(menuOpen ? null : d.id)
                                              }
                                            >
                                              <Icon
                                                name="MoreHorizontal"
                                                size={ICON_SIZES.SM}
                                                color={COLORS.slate600}
                                              />
                                            </button>
                                            {menuOpen && (
                                              <div className="qb-ov-card-menu" role="menu">
                                                <button
                                                  type="button"
                                                  role="menuitem"
                                                  disabled={Boolean(loadingDraftId)}
                                                  className="qb-ov-card-menu-item"
                                                  onClick={() => handleContinueEditingDraft(d)}
                                                >
                                                  {isThisDraftLoading ? "Loading draft..." : "Continue Editing"}
                                                </button>
                                                <button
                                                  type="button"
                                                  role="menuitem"
                                                  disabled={isMock}
                                                  className="qb-ov-card-menu-item"
                                                  onClick={() => {
                                                    setOpenCardMenuId(null);
                                                    handleOpenQuestDetail(d);
                                                  }}
                                                >
                                                  {isMock ? "View Quest (Preview only)" : "View Quest"}
                                                </button>
                                                {!isMock && (
                                                  <button
                                                    type="button"
                                                    role="menuitem"
                                                    className="qb-ov-card-menu-item danger"
                                                    onClick={(e) => {
                                                      setOpenCardMenuId(null);
                                                      cancelTriggerRef.current = e.currentTarget;
                                                      setCancelModalQuest(d);
                                                    }}
                                                  >
                                                    Cancel Draft
                                                  </button>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        {d.description && (
                                          <p className="qb-ov-quest-desc">{d.description}</p>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </Cards>
                          )}

                          {/* 4. Completed Quests Section */}
                          {(overviewTab === "all" || overviewTab === "completed") && (
                            <Cards shadow="none" className="qb-ov-section-card">
                              <div className="qb-ov-section-head">
                                <div>
                                  <h3 className="qb-ov-section-title">Completed Quests</h3>
                                  <p className="qb-ov-section-sub">
                                    View your past quests and their status.
                                  </p>
                                </div>
                                {completedQuests.length > 0 && (
                                  <button
                                    type="button"
                                    className="qb-ov-view-all-btn"
                                    onClick={() => setOverviewTab("completed")}
                                  >
                                    View All
                                  </button>
                                )}
                              </div>

                              {myQuestsLoading ? (
                                <div className="qb-ov-empty-dashed">
                                  <div className="qb-ov-empty-icon">
                                    <Icon name="Clock" size={ICON_SIZES.SM} color={COLORS.slate400} />
                                  </div>
                                  <div>
                                    <p className="qb-ov-empty-title">Loading completed quests...</p>
                                    <p className="qb-ov-empty-sub">
                                      {myQuestsColdStart
                                        ? createStrings.ACTIONS.COLD_START_NOTICE
                                        : "Fetching your completed quests."}
                                    </p>
                                  </div>
                                </div>
                              ) : myQuestsError ? (
                                <div className="qb-ov-empty-dashed">
                                  <div>
                                    <p className="qb-ov-empty-title">Unable to load completed quests</p>
                                    <p className="qb-ov-empty-sub">{myQuestsError}</p>
                                  </div>
                                  <button
                                    type="button"
                                    className="qb-ov-outline-btn"
                                    onClick={() => setMyQuestsRefreshKey((k) => k + 1)}
                                  >
                                    Retry
                                  </button>
                                </div>
                              ) : completedQuests.length === 0 ? (
                                <div className="qb-ov-empty-dashed">
                                  <div className="qb-ov-empty-icon">
                                    <Icon name="Check" size={ICON_SIZES.SM} color={COLORS.slate400} />
                                  </div>
                                  <div>
                                    <p className="qb-ov-empty-title">No completed quests yet</p>
                                    <p className="qb-ov-empty-sub">
                                      Once a quest is completed, it will appear here.
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <div className="qb-ov-quest-list">
                                  {completedQuests.map((q) => (
                                    <div key={q.id} className="qb-ov-quest-card">
                                      <div className="qb-ov-quest-top-main">
                                        <div>
                                          <span className="qb-ov-status-pill completed">
                                            {q.statusLabel || "Completed"}
                                          </span>
                                          <button
                                            type="button"
                                            className="qb-ov-quest-title-btn"
                                            onClick={() => goToViewQuest(q.id)}
                                          >
                                            {q.title}
                                          </button>
                                          <p className="qb-ov-quest-meta-line">{q.category}</p>
                                        </div>
                                        <button
                                          type="button"
                                          className="qb-ov-outline-btn"
                                          onClick={() => goToViewQuest(q.id)}
                                        >
                                          View Quest
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </Cards>
                          )}
                        </div>
                      </div>

                      {/* Right Sidebar Column */}
                      <div className="qb-right-col">
                        {/* 1. Dashboard Statistics Card */}
                        <Cards shadow="none" className="qb-ov-side-card qb-ov-stats-card">
                          {[
                            {
                              label: "Active Quests",
                              count: formatStat(stats.activeCount),
                              icon: "Clock",
                              onClick: () => setOverviewTab("active"),
                            },
                            {
                              label: "Created Quests",
                              count: formatStat(stats.createdCount),
                              icon: "FileText",
                              onClick: () => setOverviewTab("created"),
                            },
                            {
                              label: "Drafts",
                              count: formatStat(stats.draftsCount),
                              icon: "Pencil",
                              onClick: () => setOverviewTab("drafts"),
                            },
                            {
                              label: "Completed Quests",
                              count: formatStat(stats.completedCount),
                              icon: "CheckCircle2",
                              onClick: () => setOverviewTab("completed"),
                            },
                            {
                              label: "Total Applications",
                              count: formatStat(stats.totalApplications),
                              icon: "Users",
                              onClick: () => navigate("/client-applications"),
                            },
                          ].map((stat) => (
                            <button
                              key={stat.label}
                              type="button"
                              className="qb-ov-stat-row"
                              onClick={stat.onClick}
                            >
                              <span className="qb-ov-stat-left">
                                <Icon name={stat.icon} size={ICON_SIZES.SM} color={COLORS.slate600} />
                                <span>{stat.label}</span>
                              </span>
                              <span className="qb-ov-stat-right">
                                <span>{stat.count}</span>
                                <Icon
                                  name="ChevronRight"
                                  size={ICON_SIZES.XS}
                                  color={COLORS.slate400}
                                />
                              </span>
                            </button>
                          ))}
                        </Cards>

                        {/* 2. Recent Applications Card */}
                        <Cards shadow="none" className="qb-ov-side-card">
                          <div className="qb-ov-side-head">
                            <h3 className="qb-ov-side-title">Recent Applications</h3>
                            <button
                              type="button"
                              className="qb-ov-view-all-btn"
                              onClick={() => navigate("/client-applications")}
                            >
                              View All
                            </button>
                          </div>

                          {recentApplications.length === 0 ? (
                            <div className="qb-ov-apps-empty">
                              <p className="qb-ov-empty-title">No recent applications</p>
                              <p className="qb-ov-empty-sub">
                                Open Quest Applications to review proposals received on your published quests.
                              </p>
                            </div>
                          ) : (
                            <div className="qb-ov-apps-list">
                              {recentApplications.map((app) => (
                                <button
                                  key={app.id}
                                  type="button"
                                  className="qb-ov-app-row"
                                  onClick={() => navigate("/client-applications")}
                                >
                                  <span className="qb-ov-app-left">
                                    <span
                                      className="qb-ov-app-avatar"
                                      style={{
                                        backgroundColor: app.avatarBg,
                                        color: app.avatarColor,
                                      }}
                                    >
                                      {app.initials}
                                    </span>
                                    <span>
                                      <span className="qb-ov-app-name">{app.name}</span>
                                      <span className="qb-ov-app-time">{app.timeAgo}</span>
                                    </span>
                                  </span>
                                  <Icon
                                    name="ChevronRight"
                                    size={ICON_SIZES.XS}
                                    color={COLORS.slate400}
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </Cards>

                        {/* 3. Need Help? Card */}
                        <Cards shadow="none" className="qb-need-help-card">
                          <div className="qb-need-help-header">
                            <Icon
                              name="CircleQuestionMark"
                              size={ICON_SIZES.DEFAULT}
                              color={COLORS.brandBlue}
                            />
                            <h4 className="qb-need-help-title">Need Help?</h4>
                          </div>
                          <p className="qb-need-help-desc">
                            Have questions about posting, applications, or managing your quests?
                            Check our guide or contact support.
                          </p>
                          <div className="qb-ov-help-links">
                            <button
                              type="button"
                              className="qb-ov-help-link-btn"
                              onClick={() => setShowOnboardingGuide(true)}
                            >
                              <span>Quest Posting Guide</span>
                              <Icon name="ArrowRight" size={ICON_SIZES.XS} color={COLORS.brandBlue} />
                            </button>
                            <button
                              type="button"
                              className="qb-ov-help-link-btn"
                              onClick={() => navigate("/client-help-support")}
                            >
                              <span>Contact Support</span>
                              <Icon name="ArrowRight" size={ICON_SIZES.XS} color={COLORS.brandBlue} />
                            </button>
                          </div>
                        </Cards>

                        {/* 4. Tips for Posting a Successful Quest Card */}
                        <Cards shadow="none" className="qb-ov-side-card">
                          <div className="qb-ov-tips-header">
                            <Icon name="Lightbulb" size={ICON_SIZES.SM} color={COLORS.slate500} />
                            <h3 className="qb-ov-side-title">Tips for Posting a Successful Quest</h3>
                          </div>
                          <ul className="qb-ov-tips-list">
                            {CLIENT_QUEST_TIPS.map((tip, idx) => (
                              <li key={idx} className="qb-ov-tip-item">
                                <span className="qb-ov-tip-check">
                                  <Icon
                                    name="Check"
                                    size={ICON_SIZES["3XS"]}
                                    color="#059669"
                                    strokeWidth={3}
                                  />
                                </span>
                                <span>{tip}</span>
                              </li>
                            ))}
                          </ul>
                        </Cards>
                      </div>
                    </div>
                  </>
                );
              }

              return (
                <>
                  {showOnboardingGuide && hasAnyQuests && (
                    <div className="qb-ov-guide-back-row">
                      <button
                        type="button"
                        className="qb-ov-outline-btn"
                        onClick={() => setShowOnboardingGuide(false)}
                      >
                        ← Back to Quest Board
                      </button>
                    </div>
                  )}

                  {/* Header Title & Subtitle */}
                  <header className="qb-header">
                    <h1 className="qb-header-title">{qbStrings.HEADER.TITLE}</h1>
                    <p className="qb-header-subtitle">{qbStrings.HEADER.SUBTITLE_LINE1}</p>
                    <p className="qb-header-subtitle">{qbStrings.HEADER.SUBTITLE_LINE2}</p>
                  </header>

                  {/* Top & Middle Main Grid */}
                  <div className="qb-main-grid">
                    {/* Left Column */}
                    <div className="qb-left-col">
                      {/* Welcome to Quest Creation Card */}
                      <Cards shadow="none" className="qb-welcome-card">
                        <span className="qb-pill-badge">{qbStrings.WELCOME_CARD.BADGE}</span>
                        <h2 className="qb-welcome-title">{qbStrings.WELCOME_CARD.TITLE}</h2>
                        <p className="qb-welcome-para">{qbStrings.WELCOME_CARD.PARAGRAPH_1}</p>
                        <p className="qb-welcome-para">{qbStrings.WELCOME_CARD.PARAGRAPH_2}</p>
                        <p className="qb-welcome-para">{qbStrings.WELCOME_CARD.PARAGRAPH_3}</p>

                        <div className="qb-trust-tags">
                          <div className="qb-trust-tag">
                            <Icon name="CircleCheck" size={ICON_SIZES.MD} color={COLORS.brandBlue} />
                            <span>{qbStrings.WELCOME_CARD.TAG_VERIFIED}</span>
                          </div>
                          <div className="qb-trust-tag">
                            <Icon name="ShieldCheck" size={ICON_SIZES.MD} color={COLORS.brandBlue} />
                            <span>{qbStrings.WELCOME_CARD.TAG_ESCROW}</span>
                          </div>
                        </div>
                      </Cards>

                      {/* How the Process Works Section */}
                      <section className="qb-process-section">
                        <h3 className="qb-section-title">{qbStrings.PROCESS.TITLE}</h3>
                        <div className="qb-steps-grid">
                          {qbStrings.PROCESS.STEPS.map((step) => (
                            <Cards key={step.STEP} shadow="none" className="qb-step-card">
                              <div className="qb-step-icon-box">
                                <Icon name={step.ICON} size={ICON_SIZES.DEFAULT} color="#E1EBFF" />
                              </div>
                              <h4 className="qb-step-title">{step.TITLE}</h4>
                              <p className="qb-step-desc">{step.DESCRIPTION}</p>
                            </Cards>
                          ))}
                        </div>
                      </section>

                      {/* Bottom Card: Why Post a Quest on TechGuild? */}
                      <Cards shadow="none" className="qb-why-post-card">
                        <h3 className="qb-why-title">{qbStrings.WHY_POST.TITLE}</h3>
                        <div className="qb-benefits-grid">
                          {qbStrings.WHY_POST.BENEFITS.map((benefit, idx) => (
                            <div key={idx} className="qb-benefit-item">
                              <div className="qb-check-badge">
                                <Icon
                                  name="Check"
                                  size={ICON_SIZES["2XS"]}
                                  color="#006A5F"
                                  strokeWidth={3}
                                />
                              </div>
                              <div>
                                <h4 className="qb-benefit-title">{benefit.TITLE}</h4>
                                <p className="qb-benefit-desc">{benefit.DESCRIPTION}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </Cards>
                    </div>

                    {/* Right Column */}
                    <div className="qb-right-col">
                      {/* Start Creating Quest Button */}
                      <PrimaryButton
                        text={qbStrings.ACTIONS.START_CREATING_QUEST}
                        onClick={handleStartCreating}
                        className="qb-start-btn"
                      />

                      {/* Before You Begin Make Sure : Card */}
                      <Cards shadow="none" className="qb-before-begin-card">
                        <h4 className="qb-before-begin-title">{qbStrings.BEFORE_YOU_BEGIN.TITLE}</h4>
                        <Cards shadow="none" className="qb-checklist-box">
                          {qbStrings.BEFORE_YOU_BEGIN.CHECKLIST.map((item, idx) => (
                            <div key={idx} className="qb-checklist-item">
                              {item}
                            </div>
                          ))}
                        </Cards>
                      </Cards>

                      {/* Need Help? Card */}
                      <Cards shadow="none" className="qb-need-help-card">
                        <div className="qb-need-help-header">
                          <Icon name="CircleQuestionMark" size={ICON_SIZES.DEFAULT} color={COLORS.brandBlue} />
                          <h4 className="qb-need-help-title">{qbStrings.HELP_CARD.TITLE}</h4>
                        </div>
                        <p className="qb-need-help-desc">{qbStrings.HELP_CARD.DESCRIPTION}</p>
                        <a
                          href="/client-help-support"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate("/client-help-support");
                          }}
                          className="qb-contact-link"
                        >
                          {qbStrings.HELP_CARD.LINK_TEXT}
                        </a>
                      </Cards>
                    </div>
                  </div>
                </>
              );
            })()}

            {cancelModalQuest && (
              <div className="qb-modal-backdrop" role="presentation">
                <div
                  ref={cancelModalRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="qb-cancel-modal-title"
                  aria-describedby="qb-cancel-modal-desc"
                  className="qb-modal-card"
                >
                  <h3 id="qb-cancel-modal-title" className="qb-modal-title">
                    Cancel Quest
                  </h3>
                  <p id="qb-cancel-modal-desc" className="qb-modal-desc">
                    Are you sure you want to cancel &ldquo;{cancelModalQuest.title}&rdquo;? Any refundable milestone escrow will be refunded.
                  </p>
                  <input
                    type="text"
                    className="qb-modal-input"
                    aria-label="Cancellation reason (optional)"
                    placeholder="Reason for cancellation (optional)"
                    maxLength={1000}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    disabled={isCancellingQuest}
                  />
                  <div className="qb-modal-actions">
                    <button
                      type="button"
                      className="qb-modal-btn"
                      disabled={isCancellingQuest}
                      onClick={closeCancelModal}
                    >
                      Keep Quest
                    </button>
                    <button
                      type="button"
                      className="qb-modal-btn danger"
                      disabled={isCancellingQuest}
                      style={{ position: "relative" }}
                      onClick={handleConfirmCancelQuest}
                    >
                      <span style={{ visibility: isCancellingQuest ? "hidden" : "visible" }}>Confirm Cancel</span>
                      {isCancellingQuest && (
                        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                          <Loader size={16} />
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          /* ==========================================
             SCREEN 2: QUEST CREATION FLOW
             ========================================== */
          <div className="qc-screen-container">
            {/* Top Back Button */}
            {/* Top Back Button (hidden on Step 6) */}
            {currentStep < 4 && (
              <button
                type="button"
                className="qc-back-btn"
                onClick={handleBack}
                aria-label="Go back"
              >
                <Icon name="ArrowLeft" size={ICON_SIZES.XL} color="#0C2F82" />
              </button>
            )}

            {/* Screen Title */}
            <h1 className="qc-page-title">
              {currentStep === 1
                ? createStrings.HEADER.TITLE
                : currentStep === 2
                  ? step2Strings.HEADER.TITLE
                  : currentStep === 3
                    ? step3Strings.HEADER.TITLE
                    : step4Strings.HEADER.TITLE}
            </h1>

            {/* Subtitle for Step 2 */}
            {currentStep === 2 && (
              <p className="qc-header-desc">{step2Strings.HEADER.SUBTITLE}</p>
            )}
            {/* Subtitle for Step 3 (Review) */}
            {currentStep === 3 && (
              <p className="qc-header-desc">{step3Strings.HEADER.SUBTITLE}</p>
            )}
            {/* Subtitle for Step 4 (Publish) */}
            {currentStep === 4 && (
              <p className="qc-header-desc">{step4Strings.HEADER.SUBTITLE}</p>
            )}

            {/* Stepper Component from Component Folder */}
            <div className="qc-stepper-wrapper">
              <Stepper
                steps={createStrings.STEPS}
                currentStep={currentStep}
                onStepClick={(s) => {
                  if (s < currentStep) goToStep(s);
                }}
              />
            </div>

            {/* STEP 1: BASIC INFORMATION */}
            {currentStep === 1 && (
              <div className="qc-main-grid">
                {/* Left Column: Quest Essentials Card */}
                <Cards shadow="none" className="qc-card">
                  <div className="qc-card-header">
                    <h2 className="qc-card-title">{createStrings.ESSENTIALS_CARD.TITLE}</h2>
                    <p className="qc-card-subtitle">{createStrings.ESSENTIALS_CARD.SUBTITLE}</p>
                  </div>

                  {/* Field 1: Quest Title */}
                  <div className="qc-field-group">
                    <div className="qc-label-row">
                      <label className="qc-label">{createStrings.ESSENTIALS_CARD.TITLE_LABEL}</label>
                      <span className="qc-char-counter">
                        {questTitle.length} / {createStrings.ESSENTIALS_CARD.TITLE_MAX_LEN}
                      </span>
                    </div>
                    <div className="qc-input-wrapper">
                      <input
                        ref={titleInputRef}
                        type="text"
                        aria-invalid={Boolean(titleError)}
                        aria-describedby={titleError ? "qc-title-error" : undefined}
                        className={`qc-text-input ${
                          titleError
                            ? "error"
                            : step1Errors.title
                              ? "neutral"
                              : ""
                        }`}
                        value={questTitle}
                        maxLength={createStrings.ESSENTIALS_CARD.TITLE_MAX_LEN}
                        onChange={(e) => {
                          clearBackendFieldError("title");
                          setQuestTitle(e.target.value);
                        }}
                        onBlur={() => markFieldTouched("title")}
                        placeholder={createStrings.ESSENTIALS_CARD.TITLE_PLACEHOLDER}
                      />
                      {!titleError && !step1Errors.title ? (
                        <div className="qc-input-icon">
                          <Icon name="Check" size={ICON_SIZES["2XS"]} color={COLORS.white} strokeWidth={3} />
                        </div>
                      ) : titleError ? (
                        <div className="qc-input-icon error">
                          <Icon name="CircleAlert" size={ICON_SIZES["2XS"]} color={COLORS.white} strokeWidth={2.5} />
                        </div>
                      ) : null}
                    </div>
                    {titleError ? (
                      <p id="qc-title-error" role="alert" className="qc-error-msg">{titleError}</p>
                    ) : !step1Errors.title ? (
                      <p className="qc-helper-msg">{createStrings.ESSENTIALS_CARD.TITLE_VALID_MSG}</p>
                    ) : null}
                  </div>

                  {/* Field 2: Quest Description */}
                  <div className="qc-field-group">
                    <div className="qc-label-row">
                      <label className="qc-label">{createStrings.ESSENTIALS_CARD.DESC_LABEL}</label>
                      <span className="qc-char-counter">
                        {questDesc.length} / {createStrings.ESSENTIALS_CARD.DESC_MAX_LEN}
                      </span>
                    </div>
                    <textarea
                      ref={descInputRef}
                      aria-invalid={Boolean(descError)}
                      aria-describedby={descError ? "qc-desc-error" : undefined}
                      className={`qc-textarea ${descError ? "error" : ""}`}
                      value={questDesc}
                      maxLength={createStrings.ESSENTIALS_CARD.DESC_MAX_LEN}
                      onChange={(e) => {
                        clearBackendFieldError("description");
                        setQuestDesc(e.target.value);
                      }}
                      onBlur={() => markFieldTouched("description")}
                      placeholder={createStrings.ESSENTIALS_CARD.DESC_PLACEHOLDER}
                    />
                    {descError ? (
                      <p id="qc-desc-error" role="alert" className="qc-error-msg">{descError}</p>
                    ) : (
                      <p className="qc-hint-msg">{createStrings.ESSENTIALS_CARD.DESC_HINT}</p>
                    )}
                  </div>

                  {/* Field 3: Category */}
                  <div ref={categoryContainerRef} className="qc-field-group" style={{ position: "relative" }}>
                    <label id="qc-category-label" className="qc-label" style={{ display: "block", marginBottom: "6px" }}>
                      {createStrings.ESSENTIALS_CARD.CATEGORY_LABEL}
                    </label>
                    <button
                      ref={categoryRef}
                      type="button"
                      className="qc-select-box"
                      aria-labelledby="qc-category-label"
                      aria-haspopup="listbox"
                      aria-expanded={categoryDropdownOpen}
                      aria-controls="qc-category-listbox"
                      aria-invalid={Boolean(categoryError)}
                      aria-describedby={categoryError ? "qc-category-error" : undefined}
                      onClick={() => {
                        markFieldTouched("category");
                        setCategoryDropdownOpen((prev) => !prev);
                      }}
                      onKeyDown={handleCategoryTriggerKeyDown}
                    >
                      <span className="qc-select-left">
                        <Icon name="Layers" size={ICON_SIZES.DEFAULT} color={COLORS.slate600} />
                        <span>{selectedCategory}</span>
                      </span>
                      <Icon name="ChevronDown" size={ICON_SIZES.MD} color={COLORS.slate500} />
                    </button>

                    {categoryDropdownOpen && (
                      <div
                        id="qc-category-listbox"
                        role="listbox"
                        aria-labelledby="qc-category-label"
                        style={{
                          position: "absolute",
                          top: "100%",
                          left: 0,
                          right: 0,
                          backgroundColor: COLORS.white,
                          border: "1px solid #cbd5e1",
                          borderRadius: "10px",
                          boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                          marginTop: "4px",
                          zIndex: 20,
                          maxHeight: "220px",
                          overflowY: "auto",
                        }}
                      >
                        {createStrings.ESSENTIALS_CARD.CATEGORY_OPTIONS.map((cat, idx) => {
                          const isCatSelected = selectedCategory === cat;
                          return (
                            <button
                              key={idx}
                              ref={(el) => {
                                categoryOptionRefs.current[idx] = el;
                              }}
                              type="button"
                              role="option"
                              aria-selected={isCatSelected}
                              className={`qc-category-option ${isCatSelected ? "selected" : ""}`}
                              onClick={() => {
                                setSelectedCategory(cat);
                                setCategoryDropdownOpen(false);
                                categoryRef.current?.focus();
                              }}
                              onKeyDown={(e) => handleCategoryOptionKeyDown(e, idx)}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {categoryError && (
                      <p id="qc-category-error" role="alert" className="qc-error-msg">{categoryError}</p>
                    )}
                  </div>

                  {/* Field 4: Project Complexity */}
                  <div className="qc-field-group" style={{ marginTop: "20px" }}>
                    <label id="qc-complexity-label" className="qc-label" style={{ display: "block", marginBottom: "12px" }}>
                      {createStrings.ESSENTIALS_CARD.COMPLEXITY_LABEL}
                    </label>
                    <div
                      ref={complexityRef}
                      tabIndex={-1}
                      role="radiogroup"
                      aria-labelledby="qc-complexity-label"
                      aria-invalid={Boolean(complexityError)}
                      aria-describedby={complexityError ? "qc-complexity-error" : undefined}
                      className="qc-complexity-grid"
                    >
                      {createStrings.ESSENTIALS_CARD.COMPLEXITIES.map((item, idx) => {
                        const isSelected = selectedComplexity === item.ID;
                        return (
                          <button
                            key={item.ID}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            tabIndex={isSelected ? 0 : -1}
                            className={`qc-complexity-card ${isSelected ? "selected" : ""}`}
                            onClick={() => {
                              setSelectedComplexity(item.ID);
                              setTouched((prev) => ({ ...prev, complexity: false }));
                            }}
                            onKeyDown={(e) =>
                              handleRadioGroupKeyDown(
                                e,
                                createStrings.ESSENTIALS_CARD.COMPLEXITIES,
                                idx,
                                (nextItem) => {
                                  setSelectedComplexity(nextItem.ID);
                                  setTouched((prev) => ({ ...prev, complexity: false }));
                                }
                              )
                            }
                          >
                            <div className="qc-complexity-icon">
                              <Icon
                                name={item.ICON}
                                size={ICON_SIZES.LG}
                                color={isSelected ? "#103CA4" : "#434655"}
                              />
                            </div>
                            <h4 className="qc-complexity-title">{item.TITLE}</h4>
                            <p className="qc-complexity-desc">{item.DESCRIPTION}</p>
                          </button>
                        );
                      })}
                    </div>
                    {complexityError && (
                      <p id="qc-complexity-error" role="alert" className="qc-error-msg">{complexityError}</p>
                    )}
                  </div>
                </Cards>

                {/* Right Column: Cards */}
                <div className="qc-side-col">
                  {/* Card 1: Completion */}
                  <Cards shadow="none" className="qc-side-card">
                    <div className="qc-completion-header">
                      <h4 className="qc-completion-title">{createStrings.COMPLETION_CARD.TITLE}</h4>
                      <span className="qc-completion-percent">
                        {createStrings.COMPLETION_CARD.PERCENT}
                      </span>
                    </div>
                    <div className="qc-progress-track">
                      <div className="qc-progress-bar" style={{ width: "0%" }} />
                    </div>
                    <p className="qc-step-info">{createStrings.COMPLETION_CARD.STEP_TEXT}</p>
                  </Cards>

                  {/* Card 2: Quest Summary */}
                  <Cards shadow="none" className="qc-side-card">
                    <h4 className="qc-summary-title">{createStrings.SUMMARY_CARD.TITLE}</h4>

                    <div className="qc-summary-group">
                      <div className="qc-summary-label">
                        {createStrings.SUMMARY_CARD.FIELDS.PROJECT_TITLE}
                      </div>
                      <div className="qc-summary-val">
                        {questTitle.trim() || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                      </div>
                    </div>

                    <div className="qc-summary-grid">
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {createStrings.SUMMARY_CARD.FIELDS.CATEGORY}
                        </div>
                        <div className="qc-summary-val">
                          {selectedCategory || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {createStrings.SUMMARY_CARD.FIELDS.BUDGET}
                        </div>
                        <div className="qc-summary-val">
                          {formattedBudget || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {createStrings.SUMMARY_CARD.FIELDS.TIMELINE}
                        </div>
                        <div className="qc-summary-val">
                          {formattedTimeline || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {createStrings.SUMMARY_CARD.FIELDS.TYPE}
                        </div>
                        <div className="qc-summary-val">
                          {questTypeTitle || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                    </div>
                  </Cards>

                  {/* Card 3: Techguild Suggestions */}
                  <Cards shadow="none" className="qc-suggestions-card">
                    <h4 className="qc-suggestions-title">{createStrings.SUGGESTIONS_CARD.TITLE}</h4>
                    <ul className="qc-suggestions-list">
                      {createStrings.SUGGESTIONS_CARD.SUGGESTIONS.map((sugg, idx) => (
                        <li key={idx} className="qc-suggestion-item">
                          {sugg}
                        </li>
                      ))}
                    </ul>
                  </Cards>
                </div>
              </div>
            )}

            {/* STEP 2: BUDGET & TIMELINE */}
            {currentStep === 2 && (
              <div className="qc-main-grid">
                {/* Left Column: Budget & Timeline Card */}
                <Cards shadow="none" className="qc-card">
                  {/* Section 1: Project Budget */}
                  <div>
                    <h3 className="qc-section-heading">
                      {step2Strings.BUDGET_SECTION.TITLE}
                    </h3>

                    <label className="qc-label" style={{ display: "block", marginBottom: "6px" }}>
                      {step2Strings.BUDGET_SECTION.LABEL}
                    </label>

                    <input
                      ref={budgetInputRef}
                      type="text"
                      inputMode="numeric"
                      aria-invalid={Boolean(budgetError)}
                      aria-describedby={budgetError ? "qc-budget-error" : undefined}
                      className={`qc-budget-input ${budgetError ? "error" : ""}`}
                      value={budgetVal}
                      onChange={(e) => {
                        clearBackendFieldError("budget");
                        const digits = e.target.value.replace(/[^\d]/g, "");
                        setBudgetVal(digits ? `₹ ${Number(digits).toLocaleString("en-IN")}` : "");
                      }}
                      onBlur={() => markFieldTouched("budget")}
                    />
                    {budgetError && (
                      <p id="qc-budget-error" role="alert" className="qc-error-msg">{budgetError}</p>
                    )}

                    {/* Estimated Budget Range Box */}
                    <div className="qc-range-box">
                      <div id="qc-range-label" className="qc-range-title">
                        {step2Strings.BUDGET_SECTION.RANGE_TITLE}
                      </div>
                      <div role="radiogroup" aria-labelledby="qc-range-label" className="qc-range-grid">
                        {step2Strings.BUDGET_SECTION.RANGES.map((item, idx) => {
                          const isSel = selectedRange === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="radio"
                              aria-checked={isSel}
                              tabIndex={isSel ? 0 : -1}
                              className={`qc-range-item ${isSel ? "selected" : ""}`}
                              onClick={() => {
                                setSelectedRange(item.id);
                                setTouched((prev) => ({ ...prev, budget: false }));
                              }}
                              onKeyDown={(e) =>
                                handleRadioGroupKeyDown(
                                  e,
                                  step2Strings.BUDGET_SECTION.RANGES,
                                  idx,
                                  (nextItem) => {
                                    setSelectedRange(nextItem.id);
                                    setTouched((prev) => ({ ...prev, budget: false }));
                                  }
                                )
                              }
                            >
                              <div className="qc-range-item-title">{item.title}</div>
                              <div className="qc-range-item-sub">{item.range}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Section Divider */}
                  <div className="qc-section-divider" />

                  {/* Section 2: Project Timeline */}
                  <div>
                    <h3 className="qc-section-heading">
                      {step2Strings.TIMELINE_SECTION.TITLE}
                    </h3>

                    <label className="qc-label" style={{ display: "block", marginBottom: "6px" }}>
                      {step2Strings.TIMELINE_SECTION.LABEL}
                    </label>

                    <div className="qc-timeline-input-wrapper">
                      <input
                        ref={timelineInputRef}
                        type="text"
                        inputMode="numeric"
                        aria-invalid={Boolean(timelineError)}
                        aria-describedby={timelineError ? "qc-timeline-error" : undefined}
                        className={`qc-timeline-input ${timelineError ? "error" : ""}`}
                        value={timelineDays}
                        onChange={(e) => {
                          clearBackendFieldError("timeline");
                          setTimelineDays(e.target.value.replace(/[^\d]/g, ""));
                        }}
                        onBlur={() => markFieldTouched("timeline")}
                      />
                      <div className="qc-timeline-icon">
                        <Icon name="Pencil" size={ICON_SIZES.MD} />
                      </div>
                    </div>
                    {timelineError && (
                      <p id="qc-timeline-error" role="alert" className="qc-error-msg">{timelineError}</p>
                    )}

                    {/* Day Pill Chips */}
                    <div
                      role="radiogroup"
                      aria-label={step2Strings.TIMELINE_SECTION.LABEL}
                      className="qc-chips-row"
                    >
                      {step2Strings.TIMELINE_SECTION.DAY_OPTIONS.map((opt, idx) => {
                        const num = opt.split(" ")[0];
                        const isSel = timelineDays === num;
                        const hasMatchingChip = step2Strings.TIMELINE_SECTION.DAY_OPTIONS.some(
                          (o) => o.split(" ")[0] === timelineDays
                        );
                        return (
                          <button
                            key={idx}
                            type="button"
                            role="radio"
                            aria-checked={isSel}
                            tabIndex={isSel || (!hasMatchingChip && idx === 0) ? 0 : -1}
                            className={`qc-day-chip ${isSel ? "selected" : ""}`}
                            onClick={() => {
                              setTimelineDays(num);
                              setTouched((prev) => ({ ...prev, timeline: false }));
                            }}
                            onKeyDown={(e) =>
                              handleRadioGroupKeyDown(
                                e,
                                step2Strings.TIMELINE_SECTION.DAY_OPTIONS,
                                idx,
                                (nextOpt) => {
                                  setTimelineDays(nextOpt.split(" ")[0]);
                                  setTouched((prev) => ({ ...prev, timeline: false }));
                                }
                              )
                            }
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {/* Estimated Completion Date Row */}
                    <div className="qc-completion-date-row">
                      <Icon name="Calendar" size={ICON_SIZES.SM} color={COLORS.slate600} />
                      <span>{step2Strings.TIMELINE_SECTION.COMPLETION_LABEL}</span>
                      <span style={{ fontWeight: 700, color: COLORS.blackSoft }}>
                        {estimatedCompletionDate}
                      </span>
                    </div>
                  </div>

                  {/* Section Divider */}
                  <div className="qc-section-divider" />

                  {/* Section 3: Quest Type */}
                  <div>
                    <h3 id="qc-quest-type-label" className="qc-section-heading">
                      {step2Strings.QUEST_TYPE_SECTION.TITLE}
                    </h3>

                    <div
                      ref={questTypeRef}
                      tabIndex={-1}
                      role="radiogroup"
                      aria-labelledby="qc-quest-type-label"
                      aria-invalid={Boolean(questTypeError)}
                      aria-describedby={questTypeError ? "qc-quest-type-error" : undefined}
                      className="qc-type-grid"
                    >
                      {step2Strings.QUEST_TYPE_SECTION.TYPES.map((t, idx) => {
                        const isSel = selectedQuestType === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            role="radio"
                            aria-checked={isSel}
                            tabIndex={isSel ? 0 : -1}
                            className={`qc-type-card ${isSel ? "selected" : ""}`}
                            onClick={() => {
                              setSelectedQuestType(t.id);
                              setTouched((prev) => ({ ...prev, questType: false }));
                            }}
                            onKeyDown={(e) =>
                              handleRadioGroupKeyDown(
                                e,
                                step2Strings.QUEST_TYPE_SECTION.TYPES,
                                idx,
                                (nextType) => {
                                  setSelectedQuestType(nextType.id);
                                  setTouched((prev) => ({ ...prev, questType: false }));
                                }
                              )
                            }
                          >
                            <div className="qc-type-card-top">
                              <div className={`qc-type-icon-box ${t.id === "emergency" ? "emergency" : t.id === "long-term" ? "longterm" : "standard"}`}>
                                <Icon
                                  name={t.icon}
                                  size={ICON_SIZES.DEFAULT}
                                  color={t.id === "emergency" ? "#BA1A1A" : t.id === "long-term" ? "#6B38D4" : "#0051DF"}
                                />
                              </div>
                              {t.badge && (
                                <span className="qc-priority-badge">{t.badge}</span>
                              )}
                              {isSel && !t.badge && (
                                <div className="qc-type-check-badge">
                                  <Icon name="Check" size={ICON_SIZES.MICRO} color={COLORS.white} />
                                </div>
                              )}
                            </div>
                            <h4 className="qc-type-title">{t.title}</h4>
                            <p className="qc-type-desc">{t.description}</p>
                          </button>
                        );
                      })}
                    </div>
                    {questTypeError && (
                      <p id="qc-quest-type-error" role="alert" className="qc-error-msg">{questTypeError}</p>
                    )}
                  </div>
                </Cards>

                {/* Right Column: Cards */}
                <div className="qc-side-col">
                  {/* Card 1: Completion (12%) */}
                  <Cards shadow="none" className="qc-side-card">
                    <div className="qc-completion-header">
                      <h4 className="qc-completion-title">{step2Strings.COMPLETION_CARD.TITLE}</h4>
                      <span className="qc-completion-percent">
                        {step2Strings.COMPLETION_CARD.PERCENT}
                      </span>
                    </div>
                    <div className="qc-progress-track">
                      <div className="qc-progress-bar" style={{ width: "12%" }} />
                    </div>
                    <p className="qc-step-info">{step2Strings.COMPLETION_CARD.STEP_TEXT}</p>
                  </Cards>

                  {/* Card 2: Quest Summary */}
                  <Cards shadow="none" className="qc-side-card">
                    <h4 className="qc-summary-title">{step2Strings.SUMMARY_CARD.TITLE}</h4>

                    <div className="qc-summary-group">
                      <div className="qc-summary-label">
                        {step2Strings.SUMMARY_CARD.FIELDS.PROJECT_TITLE}
                      </div>
                      <div style={{ fontSize: "12.5px", fontWeight: 700, color: COLORS.blackSoft }}>
                        {questTitle.trim() || step2Strings.SUMMARY_CARD.FIELDS.PENDING}
                      </div>
                    </div>

                    <div className="qc-summary-grid">
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {step2Strings.SUMMARY_CARD.FIELDS.CATEGORY}
                        </div>
                        <div style={{ fontSize: "12px", fontWeight: 700, color: COLORS.blackSoft }}>
                          {selectedCategory || step2Strings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {step2Strings.SUMMARY_CARD.FIELDS.BUDGET}
                        </div>
                        <div className="qc-summary-val">
                          {formattedBudget || step2Strings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {step2Strings.SUMMARY_CARD.FIELDS.TIMELINE}
                        </div>
                        <div className="qc-summary-val">
                          {formattedTimeline || step2Strings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {step2Strings.SUMMARY_CARD.FIELDS.SKILLS}
                        </div>
                        <div className="qc-summary-val">
                          {questSkills.length > 0
                            ? questSkills.map((sk) => sk.name).join(", ")
                            : selectedCategory || step2Strings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                    </div>
                  </Cards>

                  {/* Card 3: Helpful Tips */}
                  <Cards shadow="none" className="qc-helpful-tips-card">
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                      <Icon name="Lightbulb" size={ICON_SIZES.MID} color={COLORS.brandBlue} />
                      <h4 style={{ fontSize: "12px", fontWeight: 700, color: COLORS.brandBlue, margin: 0, letterSpacing: "0.5px" }}>
                        {step2Strings.HELPFUL_TIPS_CARD.TITLE}
                      </h4>
                    </div>
                    <ul style={{ listStyle: "disc", paddingLeft: "18px", margin: 0 }}>
                      {step2Strings.HELPFUL_TIPS_CARD.TIPS.map((tip, idx) => (
                        <li key={idx} style={{ fontSize: "11.5px", color: COLORS.slate700, lineHeight: 1.45, marginBottom: "8px" }}>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </Cards>
                </div>
              </div>
            )}



            {/* STEP 3: REVIEW & PUBLISH */}
            {currentStep === 3 && (
              <div className="qc-main-grid">
                {/* Left Column: Review Cards & Preview */}
                <div className="qc-review-left-col">
                  {/* Card 1: Basic Information */}
                  <Cards shadow="none" className="qc-card qc-review-card">
                    <div className="qc-review-card-header">
                      <div className="qc-review-title-group">
                        <div className="qc-review-icon-box">
                          <Icon name="Info" size={ICON_SIZES.SM} color="#0051DF" />
                        </div>
                        <h3 className="qc-review-card-title">{step3Strings.BASIC_INFO_CARD.TITLE}</h3>
                      </div>
                      <button
                        type="button"
                        className="qc-review-edit-btn"
                        onClick={() => goToStep(1)}
                      >
                        <Icon name="Pencil" size={ICON_SIZES["2XS"]} color="#0051DF" />
                        <span>Edit</span>
                      </button>
                    </div>

                    <div className="qc-review-fields-grid">
                      <div>
                        <div className="qc-review-field-label">{step3Strings.BASIC_INFO_CARD.FIELDS.QUEST_TITLE_LABEL}</div>
                        <div className="qc-review-field-val bold">{questTitle.trim() || createStrings.SUMMARY_CARD.FIELDS.PENDING}</div>
                      </div>
                      <div>
                        <div className="qc-review-field-label">{step3Strings.BASIC_INFO_CARD.FIELDS.CATEGORY_LABEL}</div>
                        <div className="qc-review-field-val bold">{selectedCategory || createStrings.SUMMARY_CARD.FIELDS.PENDING}</div>
                      </div>
                      <div>
                        <div className="qc-review-field-label">{step3Strings.BASIC_INFO_CARD.FIELDS.SCOPE_LABEL}</div>
                        <div className="qc-review-field-val bold">{complexityTitle || createStrings.SUMMARY_CARD.FIELDS.PENDING}</div>
                      </div>
                      <div>
                        <div className="qc-review-field-label">{step3Strings.BASIC_INFO_CARD.FIELDS.INDUSTRY_LABEL}</div>
                        <div className="qc-review-field-val bold">{step3Strings.BASIC_INFO_CARD.FIELDS.INDUSTRY_VAL}</div>
                      </div>
                    </div>

                    <div className="qc-review-desc-group">
                      <div className="qc-review-field-label">{step3Strings.BASIC_INFO_CARD.FIELDS.DESCRIPTION_LABEL}</div>
                      <div className="qc-review-desc-text">
                        {questDesc.trim() || "No description provided."}
                      </div>
                    </div>
                  </Cards>

                  {/* Card 2: Budget & Timeline */}
                  <Cards shadow="none" className="qc-card qc-review-card">
                    <div className="qc-review-card-header">
                      <div className="qc-review-title-group">
                        <div className="qc-review-icon-box">
                          <Icon name="CreditCard" size={ICON_SIZES.SM} color="#0051DF" />
                        </div>
                        <h3 className="qc-review-card-title">{step3Strings.BUDGET_TIMELINE_CARD.TITLE}</h3>
                      </div>
                      <button
                        type="button"
                        className="qc-review-edit-btn"
                        onClick={() => goToStep(2)}
                      >
                        <Icon name="Pencil" size={ICON_SIZES["2XS"]} color="#0051DF" />
                        <span>Edit</span>
                      </button>
                    </div>

                    <div className="qc-review-4col-grid">
                      <div>
                        <div className="qc-review-field-label">{step3Strings.BUDGET_TIMELINE_CARD.FIELDS.TOTAL_BUDGET_LABEL}</div>
                        <div className="qc-review-field-val blue-large">{formattedBudget || createStrings.SUMMARY_CARD.FIELDS.PENDING}</div>
                      </div>
                      <div>
                        <div className="qc-review-field-label">{step3Strings.BUDGET_TIMELINE_CARD.FIELDS.TIMELINE_LABEL}</div>
                        <div className="qc-review-field-val bold">{formattedTimeline || createStrings.SUMMARY_CARD.FIELDS.PENDING}</div>
                      </div>
                      <div>
                        <div className="qc-review-field-label">{step3Strings.BUDGET_TIMELINE_CARD.FIELDS.TYPE_LABEL}</div>
                        <div className="qc-review-field-val bold">{questTypeTitle || createStrings.SUMMARY_CARD.FIELDS.PENDING}</div>
                      </div>
                      <div>
                        <div className="qc-review-field-label">{step3Strings.BUDGET_TIMELINE_CARD.FIELDS.REC_RANK_LABEL}</div>
                        <span className="qc-rank-a-badge">{step3Strings.BUDGET_TIMELINE_CARD.FIELDS.REC_RANK_VAL}</span>
                      </div>
                    </div>
                  </Cards>

                  {/* QUEST PREVIEW SECTION */}
                  <div className="qc-preview-section">
                    <div className="qc-preview-heading">{step3Strings.PREVIEW_SECTION.TITLE}</div>

                    <Cards shadow="none" className="qc-card qc-preview-card">
                      <div className="qc-preview-top-row">
                        <div className="qc-preview-badges">
                          <span className="qc-preview-quest-badge">{`${questTypeTitle} Quest`}</span>
                          <span className="qc-rank-a-badge">{step3Strings.PREVIEW_SECTION.BADGE_RANK}</span>
                        </div>
                        <div className="qc-preview-price">{formattedBudget || createStrings.SUMMARY_CARD.FIELDS.PENDING}</div>
                      </div>

                      <h3 className="qc-preview-title">{questTitle.trim() || createStrings.SUMMARY_CARD.FIELDS.PENDING}</h3>

                      <div className="qc-preview-tags-row">
                        {step3Strings.PREVIEW_SECTION.TAGS.map((t, idx) => (
                          <span key={idx} className="qc-preview-tag">{t}</span>
                        ))}
                      </div>

                      <div className="qc-preview-bottom-row">
                        <div className="qc-preview-client-left">
                          <div className="qc-client-avatar">{step3Strings.PREVIEW_SECTION.CLIENT_INITIALS}</div>
                          <div>
                            <div className="qc-client-name">{step3Strings.PREVIEW_SECTION.CLIENT_NAME}</div>
                            <div className="qc-client-verified-row">
                              <div className="qc-verified-client-badge">
                                <Icon name="Check" size={ICON_SIZES["4XS"]} strokeWidth={3} color={COLORS.white} />
                              </div>
                              <span>{step3Strings.PREVIEW_SECTION.CLIENT_VERIFIED}</span>
                            </div>
                          </div>
                        </div>

                        <div className="qc-preview-duration-col">
                          <span className="qc-preview-duration-label">{step3Strings.PREVIEW_SECTION.DURATION_LABEL}</span>
                          <span className="qc-preview-duration-val">{formattedTimeline || createStrings.SUMMARY_CARD.FIELDS.PENDING}</span>
                        </div>
                      </div>
                    </Cards>
                  </div>
                </div>

                {/* Right Column: Cards */}
                <div className="qc-side-col">
                  {/* Card 1: Completion (75%) */}
                  <Cards shadow="none" className="qc-side-card">
                    <div className="qc-completion-header">
                      <h4 className="qc-completion-title">{step3Strings.COMPLETION_CARD.TITLE}</h4>
                      <span className="qc-completion-percent">{step3Strings.COMPLETION_CARD.PERCENT}</span>
                    </div>
                    <div className="qc-progress-track">
                      <div className="qc-progress-bar" style={{ width: "75%" }} />
                    </div>
                    <p className="qc-step-info">{step3Strings.COMPLETION_CARD.STEP_TEXT}</p>
                  </Cards>

                  {/* Card 2: Ready to Publish */}
                  <Cards shadow="none" className="qc-side-card">
                    <h4 className="qc-ready-title">{step3Strings.READY_CARD.TITLE}</h4>
                    <div className="qc-ready-list">
                      {step3Strings.READY_CARD.ITEMS.map((item, idx) => (
                        <div key={idx} className="qc-ready-item">
                          <div className="qc-ready-check-icon">
                            <Icon name="Check" size={ICON_SIZES["3XS"]} color={COLORS.white} />
                          </div>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                    <div className="qc-ready-banner">
                      {step3Strings.READY_CARD.BANNER_TEXT}
                    </div>
                  </Cards>

                  {/* Card 3: Quest Summary */}
                  <Cards shadow="none" className="qc-side-card">
                    <h4 className="qc-summary-title">{step3Strings.SUMMARY_CARD.TITLE}</h4>

                    <div className="qc-summary-group">
                      <div className="qc-summary-label">
                        {step3Strings.SUMMARY_CARD.FIELDS.PROJECT_TITLE}
                      </div>
                      <div style={{ fontSize: "12.5px", fontWeight: 700, color: COLORS.blackSoft }}>
                        {questTitle.trim() || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                      </div>
                    </div>

                    <div className="qc-summary-grid">
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {step3Strings.SUMMARY_CARD.FIELDS.CATEGORY}
                        </div>
                        <div style={{ fontSize: "12px", fontWeight: 700, color: COLORS.blackSoft }}>
                          {selectedCategory || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {step3Strings.SUMMARY_CARD.FIELDS.BUDGET}
                        </div>
                        <div style={{ fontSize: "12px", fontWeight: 700, color: COLORS.blackSoft }}>
                          {formattedBudget || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                      <div className="qc-summary-group">
                        <div className="qc-summary-label">
                          {step3Strings.SUMMARY_CARD.FIELDS.TIMELINE}
                        </div>
                        <div style={{ fontSize: "12px", fontWeight: 700, color: COLORS.blackSoft }}>
                          {formattedTimeline || createStrings.SUMMARY_CARD.FIELDS.PENDING}
                        </div>
                      </div>
                    </div>
                  </Cards>


                </div>
              </div>
            )}

            {/* STEP 4: QUEST PUBLISHED SUCCESSFULLY */}
            {currentStep === 4 && (
              <div className="qc-main-grid step4-grid">
                {/* Left Column: Congratulations, Quest Details & What's Next */}
                <div className="qc-published-left-col">
                  {/* Card 1: Congratulations Card */}
                  <Cards shadow="none" className="qc-card qc-congrats-card">
                    <div className="qc-congrats-circle">
                      <Icon name="BadgeCheckFill" size={ICON_SIZES.HERO} color="#008678" />
                    </div>

                    <span className="qc-quest-live-badge">{step4Strings.CONGRATS_CARD.BADGE}</span>

                    <h2 className="qc-congrats-title">{step4Strings.CONGRATS_CARD.TITLE}</h2>
                    <p className="qc-congrats-desc">{step4Strings.CONGRATS_CARD.DESCRIPTION}</p>
                  </Cards>

                  {/* Card 2: Quest Details Card */}
                  <Cards shadow="none" className="qc-card qc-details-summary-card">
                    <div className="qc-details-header-row">
                      <div>
                        <h3 className="qc-details-title">{questTitle.trim() || step4Strings.QUEST_DETAILS_CARD.TITLE}</h3>
                        <span className="qc-details-ref">{step4Strings.QUEST_DETAILS_CARD.REF}</span>
                      </div>
                      <div className="qc-details-badge-group">
                        <span className="qc-details-category">{selectedCategory || step4Strings.QUEST_DETAILS_CARD.CATEGORY}</span>
                        <span className="qc-funded-badge">{step4Strings.QUEST_DETAILS_CARD.FUNDED_BADGE}</span>
                      </div>
                    </div>

                    <div className="qc-details-metrics-grid">
                      {step4Strings.QUEST_DETAILS_CARD.METRICS.map((m, idx) => {
                        const metricValue =
                          m.label === "BUDGET"
                            ? formattedBudget || m.value
                            : m.label === "TIMELINE"
                              ? formattedTimeline || m.value
                              : m.value;
                        return (
                          <div key={idx} className="qc-metric-box">
                            <span className="qc-metric-label">{m.label}</span>
                            <span className={`qc-metric-val ${m.isGreen ? "green" : ""}`}>{metricValue}</span>
                          </div>
                        );
                      })}
                    </div>
                  </Cards>

                  {/* Section 3: What's Next? */}
                  <div className="qc-whats-next-section">
                    <h3 className="qc-whats-next-heading">{step4Strings.WHATS_NEXT.TITLE}</h3>
                    <div className="qc-whats-next-grid">
                      {step4Strings.WHATS_NEXT.STEPS.map((step, idx) => (
                        <Cards key={idx} shadow="none" className="qc-card qc-whats-next-card">
                          <div
                            className="qc-wn-icon-box"
                            style={{ backgroundColor: step.iconBg }}
                          >
                            <Icon name={step.icon} size={ICON_SIZES.DEFAULT} color={step.iconColor} />
                          </div>
                          <h4 className="qc-wn-title">{step.title}</h4>
                          <p className="qc-wn-desc">{step.description}</p>
                        </Cards>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Cards */}
                <div className="qc-side-col">
                  {/* Card 1: Completion (100%) */}
                  <Cards shadow="none" className="qc-side-card">
                    <div className="qc-completion-header">
                      <h4 className="qc-completion-title">{step4Strings.COMPLETION_CARD.TITLE}</h4>
                      <span className="qc-completion-percent">{step4Strings.COMPLETION_CARD.PERCENT}</span>
                    </div>
                    <div className="qc-progress-track">
                      <div className="qc-progress-bar" style={{ width: "100%" }} />
                    </div>
                    <p className="qc-step-info">{step4Strings.COMPLETION_CARD.STEP_TEXT}</p>
                  </Cards>

                  {/* Card 2: Real-Time Visibility */}
                  <Cards shadow="none" className="qc-side-card">
                    <h4 className="qc-side-header-title">{step4Strings.VISIBILITY_CARD.TITLE}</h4>
                    <div className="qc-visibility-list">
                      <div className="qc-visibility-item">
                        <div className="qc-visibility-dot" />
                        <div>
                          <div className="qc-visibility-label">{step4Strings.VISIBILITY_CARD.ITEMS[0].label}</div>
                          <div className="qc-visibility-val bold">{step4Strings.VISIBILITY_CARD.ITEMS[0].value}</div>
                        </div>
                      </div>

                      <div className="qc-visibility-item">
                        <div className="qc-visibility-icon">
                          <Icon name="Users" size={ICON_SIZES.SM} color={COLORS.slate600} />
                        </div>
                        <div>
                          <div className="qc-visibility-label">{step4Strings.VISIBILITY_CARD.ITEMS[1].label}</div>
                          <div className="qc-visibility-val bold">{step4Strings.VISIBILITY_CARD.ITEMS[1].value}</div>
                        </div>
                      </div>

                      <div className="qc-visibility-item">
                        <div className="qc-visibility-icon">
                          <Icon name="ShieldCheck" size={ICON_SIZES.SM} color={COLORS.slate600} />
                        </div>
                        <div>
                          <div className="qc-visibility-label">{step4Strings.VISIBILITY_CARD.ITEMS[2].label}</div>
                          <div className="qc-visibility-val green bold">{step4Strings.VISIBILITY_CARD.ITEMS[2].value}</div>
                        </div>
                      </div>
                    </div>
                  </Cards>

                  {/* Card 3: Actions */}
                  <Cards shadow="none" className="qc-side-card">
                    <h4 className="qc-side-header-title">{step4Strings.ACTIONS_CARD.TITLE}</h4>
                    <div className="qc-actions-list">
                      {step4Strings.ACTIONS_CARD.ITEMS.map((act, idx) => (
                        <button
                          key={act.id || idx}
                          type="button"
                          className="qc-action-row-item"
                          onClick={() => {
                            if (act.id === "view-quest") {
                              if (draftQuestId) {
                                goToViewQuest(draftQuestId, { justPublished: true });
                              }
                            } else if (act.id === "manage-applications" && act.route) {
                              navigate(act.route);
                            } else if (act.id === "share-quest") {
                              handleShareQuest(draftQuestId);
                            } else if (act.id === "duplicate-quest") {
                              handleDuplicateQuest();
                            }
                          }}
                        >
                          <div className="qc-action-row-left">
                            <Icon name={act.icon} size={ICON_SIZES.SM} color={COLORS.slate500} />
                            <span>{act.label}</span>
                          </div>
                          <Icon name="ChevronRight" size={ICON_SIZES.XS} color={COLORS.slate400} />
                        </button>
                      ))}
                    </div>
                  </Cards>

                  {/* Card 4: Pro Tip Card */}
                  <Cards shadow="none" className="qc-pro-tip-card">
                    <div className="qc-pro-tip-header">
                      <Icon name="Lightbulb" size={ICON_SIZES.SM} color={COLORS.brandBlue} />
                      <span className="qc-pro-tip-title">{step4Strings.PRO_TIP_CARD.TITLE}</span>
                    </div>
                    <p className="qc-pro-tip-desc">{step4Strings.PRO_TIP_CARD.DESCRIPTION}</p>
                    <span className="qc-pro-tip-link">
                      <span>{step4Strings.PRO_TIP_CARD.LINK_TEXT}</span>
                    </span>
                  </Cards>
                </div>
              </div>
            )}

            {/* Bottom Actions Row */}
            {currentStep === 4 ? (
              <div className="qc-published-bottom-bar">
                <div className="qc-published-left-actions">
                  <button
                    type="button"
                    className="qc-published-view-btn"
                    disabled={!draftQuestId}
                    onClick={() => draftQuestId && goToViewQuest(draftQuestId, { justPublished: true })}
                  >
                    <Icon name="Eye" size={ICON_SIZES.MD} color={COLORS.white} stroke={COLORS.white} />
                    <span>{step4Strings.BOTTOM_BAR.VIEW_QUEST}</span>
                  </button>
                  <button
                    type="button"
                    className="qc-published-dash-btn"
                    onClick={() => navigate("/client-dashboard")}
                  >
                    <span>{step4Strings.BOTTOM_BAR.GO_DASHBOARD}</span>
                  </button>
                </div>

                <button
                  type="button"
                  className="qc-published-create-btn"
                  onClick={() => {
                    resetForm();
                    goToStep(1);
                  }}
                >
                  <span>{step4Strings.BOTTOM_BAR.CREATE_ANOTHER}</span>
                </button>
              </div>
            ) : (
              <div className="qc-bottom-actions">
                <button
                  type="button"
                  className="qc-prev-btn"
                  onClick={handleBack}
                >
                  <Icon name="ArrowLeft" size={ICON_SIZES.DEFAULT} color="#0C2F82" strokeWidth={2.2} />
                  <span>{createStrings.ACTIONS.PREVIOUS}</span>
                </button>

                <div className="qc-actions-right">
                  {showColdStartMsg && (
                    <span className="qc-cold-start-msg">
                      {createStrings.ACTIONS.COLD_START_NOTICE}
                    </span>
                  )}
                  <button
                    type="button"
                    className="qc-draft-btn"
                    disabled={isSubmitting}
                    style={{ position: "relative" }}
                    onClick={handleSaveDraft}
                  >
                    <span style={{ visibility: isSubmitting ? "hidden" : "visible" }}>{createStrings.ACTIONS.SAVE_DRAFT}</span>
                    {isSubmitting && (
                      <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                        <Loader size={18} />
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="qc-next-btn"
                    disabled={isSubmitting}
                    style={{ position: "relative" }}
                    onClick={currentStep === 3 ? handlePublish : handleNextStep}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", visibility: currentStep === 3 && isSubmitting ? "hidden" : "visible" }}>
                      <span>
                        {currentStep === 3
                          ? step3Strings.ACTIONS.PUBLISH
                          : createStrings.ACTIONS.NEXT_STEP}
                      </span>
                      <Icon name="ArrowRight" size={ICON_SIZES.MD} />
                    </span>
                    {currentStep === 3 && isSubmitting && (
                      <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                        <Loader size={18} />
                      </span>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}