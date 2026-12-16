import {
	Activity,
	CalendarDays,
	CheckCircle2,
	CheckSquare,
	ChevronRight,
	Clipboard,
	ClipboardCheck,
	ClipboardList,
	Clock3,
	FileCheck2,
	FileText,
} from "lucide-react";
import { DashboardLayout, Header, Navbar, Loader } from "@/Components";
import { CLIENT_MENU_ITEMS } from "@/constants/navigation";
import { useEffect, useRef, useState } from "react";
import {
	BadgeCheck, Check, X, ChevronDown, CircleCheck, CreditCard, Eye, Flag, FolderOpen,
	Grid2X2, GripVertical, Headphones, MessageSquareText, MoreVertical, Pencil,
	Plus, RefreshCw, Send, Trash2, TrendingUp, Upload,
} from "lucide-react";
import { apiClient, milestonesApi, questsApi } from "@/services/api";
import "./1_Client_TM.css";

const TASK_MANAGEMENT_MENU_ITEMS = CLIENT_MENU_ITEMS.filter(
	(item) => item.id !== "party-formation"
);

function mapProjectToQuest(project) {
	const formatDate = (value) => {
		if (!value) return "—";
		const date = new Date(value);
		return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
	};
	const startValue = project.start_date || project.estimated_start_date || project.published_at || project.created_at;
	const timelineDays = Number(project.timeline_days || project.duration_days);
	const derivedEnd = startValue && timelineDays > 0
		? new Date(new Date(startValue).getTime() + timelineDays * 86400000)
		: null;
	const endValue = project.end_date || project.estimated_end_date || project.deadline || derivedEnd;
	const rawPriority = String(project.priority || project.complexity || "").toLowerCase();
	const priority = ["high", "critical", "complex", "hard"].some((value) => rawPriority.includes(value))
		? "High"
		: ["low", "simple", "easy"].some((value) => rawPriority.includes(value)) ? "Low" : rawPriority ? "Medium" : "—";
	const acceptedParty = project.accepted_party || project.assignee || project.freelancer || project.agency;
	const budget = project.budget_inr ?? project.budget ?? project.max_budget ??
		(typeof project.budget_minor === "number" ? project.budget_minor / 100 : undefined);
	return {
		...project,
		id: project.quest_id || project.id || project._id || null,
		title: project.title || project.name || "Untitled Quest",
		priority,
		startDate: formatDate(startValue),
		endDate: formatDate(endValue),
		progress: Number(project.progress || project.completion_percentage || 0),
		status: project.status || project.project_status || "Pending",
		assignee: acceptedParty?.name || (typeof acceptedParty === "string" ? acceptedParty : "") || project.assignee_name || project.freelancer_name || project.agency_name || project.accepted_party_name || "—",
		category: project.category || project.industry || "",
		budgetLabel: Number.isFinite(Number(budget)) && budget !== "" ? `₹${Number(budget).toLocaleString("en-IN")}` : "",
	};
}

function formatMilestoneAmountValue(milestone) {
	if (milestone.budget) return milestone.budget;
	const value = milestone.amount ?? (milestone.amount_minor != null ? Number(milestone.amount_minor) / 100 : null);
	if (value == null || !Number.isFinite(Number(value))) return "Amount not set";
	const currency = milestone.currency || "INR";
	return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value));
}

function mapQuestMilestoneItem(milestone) {
	return {
		...milestone,
		title: String(milestone.name ?? milestone.title ?? "").trim(),
		startDate: formatTaskDate(milestone.start_date || milestone.startDate),
		endDate: formatTaskDate(milestone.due_date || milestone.endDate),
		durationDays: milestone.due_days ?? milestone.durationDays,
		budget: formatMilestoneAmountValue(milestone),
	};
}

function isMilestoneApprovedStatus(status) {
	const normalized = String(status || "").toLowerCase();
	return normalized === "approved" || normalized === "agreed";
}

async function approveQuestMilestone(questId, milestoneId) {
	if (questId && typeof milestonesApi.approveMilestoneForQuest === "function") {
		return milestonesApi.approveMilestoneForQuest(questId, milestoneId);
	}
	if (questId) {
		return apiClient.post(
			`/v1/quests/${encodeURIComponent(questId)}/milestones/${encodeURIComponent(milestoneId)}/approve`,
			{ feedback: "Approved" }
		);
	}
	return milestonesApi.approveMilestone(milestoneId);
}

async function cancelQuestMilestoneApproval(questId, milestoneId) {
	if (!questId) {
		throw new Error("Quest ID is missing for this milestone.");
	}
	return apiClient.post(
		`/v1/quests/${encodeURIComponent(questId)}/milestones/${encodeURIComponent(milestoneId)}/cancel-approval`,
		{}
	);
}

async function requestQuestMilestoneRevision(questId, milestoneId, { note, attachmentUrl } = {}) {
	const payload = { note };
	if (attachmentUrl && /^https?:\/\//i.test(attachmentUrl)) {
		payload.attachment_url = attachmentUrl;
	}
	if (questId) {
		return apiClient.post(
			`/v1/quests/${encodeURIComponent(questId)}/milestones/${encodeURIComponent(milestoneId)}/request-revision`,
			payload
		);
	}
	return milestonesApi.rejectMilestone(milestoneId, note);
}

function toArray(response, keys) {
	const data = response?.data ?? response;
	if (Array.isArray(data)) return data;
	for (const key of keys) {
		if (Array.isArray(data?.[key])) return data[key];
	}
	return [];
}

async function getClientQuests() {
	const response = typeof questsApi.getActiveForClient === "function"
		? await questsApi.getActiveForClient()
		: await apiClient.get("/v1/client/task-management/quests/active");
	return toArray(response, ["quests", "items"]);
}

async function fetchQuestMilestones(questId) {
	if (typeof milestonesApi.getMilestonesByQuest === "function") {
		return milestonesApi.getMilestonesByQuest(questId);
	}
	return apiClient.get(
		`/v1/client/task-management/quests/${encodeURIComponent(questId)}/milestones`
	);
}

async function fetchTaskManagementMetrics() {
	const response = await apiClient.get("/v1/client/task-management/metrics");
	const data = response?.data ?? response;
	return data?.metrics ?? data?.summary ?? data ?? null;
}

async function fetchQuestDashboard(questId) {
	const response = await apiClient.get(
		`/v1/client/task-management/quests/${encodeURIComponent(questId)}/dashboard`
	);
	const data = response?.data ?? response;
	const base = data?.quest ?? data?.dashboard ?? data;
	if (!base || typeof base !== "object") return null;
	return {
		...base,
		...(data?.milestones_overview ? { milestones_overview: data.milestones_overview } : {}),
	};
}

async function fetchQuestActivities(questId, { days = 7, limit } = {}) {
	const params = new URLSearchParams({ days: String(days) });
	if (limit !== undefined && limit !== null) {
		params.set("limit", String(limit));
	}
	const response = await apiClient.get(
		`/v1/client/task-management/quests/${encodeURIComponent(questId)}/activities?${params.toString()}`
	);
	return toArray(response, ["activities", "items", "events", "logs"]);
}

function pickMetricCount(metrics, keys, fallback) {
	if (metrics && typeof metrics === "object") {
		for (const key of keys) {
			const val = metrics[key];
			if (val !== undefined && val !== null && Number.isFinite(Number(val))) {
				return String(Number(val));
			}
		}
	}
	return String(fallback);
}

const emptySummaryItems = [
	{
		label: "Active Quest",
		value: "0",
		detail: "Projects assigned to individual",
		Icon: Clipboard,
		color: "blue",
	},
	{
		label: "Milestones",
		value: "0",
		detail: "Deliverables for each quest",
		Icon: Clock3,
		color: "green",
	},
	{
		label: "Tasks",
		value: "0",
		detail: "Action items under milestones",
		Icon: CheckSquare,
		color: "orange",
	},
	{
		label: "Pending Reviews",
		value: "0",
		detail: "Awaiting your feedback",
		Icon: FileCheck2,
		color: "violet",
	},
	{
		label: "Upcoming Deadlines",
		value: "0",
		detail: "Next milestone deadlines",
		Icon: CalendarDays,
		color: "coral",
	},
];

const workflowSteps = [
	{ title: "Publish a Quest", description: "Create and publish your project requirements", Icon: ClipboardList, color: "blue" },
	{ title: "Review Proposals", description: "Compare freelancer and agency applications", Icon: FileText, color: "violet" },
	{ title: "Assign the Quest", description: "Accept the best proposal to begin the project", Icon: CheckCircle2, color: "cyan" },
	{ title: "Track Progress", description: "Monitor milestones, tasks, deadlines and updates", Icon: Activity, color: "orange" },
	{ title: "Review & Complete", description: "Approve deliverables, request revisions and release payment", Icon: ClipboardCheck, color: "green" },
];

export function TaskManagementSidebar() {
	return <Navbar items={TASK_MANAGEMENT_MENU_ITEMS} userRole="client" />;
}

export function TaskManagementHeader() {
	return <Header />;
}

export function TaskManagementLayout({
	children,
	containerClass = "ctm-task-management-shell",
	mainWorkspaceClass = "ctm-main",
}) {
	return (
		<DashboardLayout
			navbarItems={TASK_MANAGEMENT_MENU_ITEMS}
			containerClass={containerClass}
			mainWorkspaceClass={mainWorkspaceClass}
			searchPlaceholder="Search projects, clients, or freelancers..."
		>
			{children}
		</DashboardLayout>
	);
}

export function TaskSummaryCard({ label, value, detail, Icon, color }) {
	return (
		<article className={`ctm-summary-card ctm-tone-${color}`}>
			<div className="ctm-summary-card-top">
				<span>{label}</span>
				<span className="ctm-summary-icon"><Icon size={16} strokeWidth={2} aria-hidden="true" /></span>
			</div>
			<strong className="ctm-summary-value">{value}</strong>
			<p>{detail}</p>
		</article>
	);
}

function EmptyQuestsPanel({ onPreviewActiveQuest, onPreviewMilestones, onPreviewApprovedMilestones }) {
	return (
		<section className="ctm-empty-panel" aria-labelledby="ctm-empty-title">
			<div className="ctm-empty-illustration" aria-hidden="true">
				<svg viewBox="0 0 180 120" role="presentation" focusable="false">
					<path d="M17 105h145" stroke="#e0e7ff" strokeWidth="8" strokeLinecap="round" />
					<rect x="72" y="38" width="77" height="55" rx="6" fill="#fff" stroke="#c7d2fe" strokeWidth="5" />
					<path d="M83 51h39M83 59h30M83 67h24" stroke="#93a4ff" strokeWidth="3" strokeLinecap="round" />
					<path d="M106 93v7m-12 2h25" stroke="#aab9ff" strokeWidth="4" strokeLinecap="round" />
					<rect x="74" y="91" width="74" height="9" rx="4" fill="#f4f6fb" stroke="#cfd5e4" strokeWidth="2" />
					<path d="M84 95h4m5 0h4m5 0h4m5 0h4m5 0h4m5 0h4" stroke="#c5cada" strokeWidth="2" strokeLinecap="round" />
					<rect x="39" y="62" width="26" height="39" rx="9" fill="#7778f6" />
					<path d="M57 76h18" stroke="#7778f6" strokeWidth="7" strokeLinecap="round" />
					<circle cx="51" cy="56" r="11" fill="#ffca3a" />
					<circle cx="47.5" cy="55" r="1.2" fill="#293248" />
					<circle cx="54.5" cy="55" r="1.2" fill="#293248" />
					<path d="M48 59q3 3 6 0" fill="none" stroke="#293248" strokeWidth="1.5" strokeLinecap="round" />
					<circle cx="24" cy="63" r="2.7" fill="#67dca2" />
					<circle cx="30" cy="44" r="3" fill="#ff9a9a" />
					<circle cx="166" cy="59" r="3" fill="#a9c9ff" />
					<circle cx="163" cy="76" r="3" fill="#a9c9ff" />
					<circle cx="158" cy="31" r="9" fill="#f7faff" stroke="#c6d9ff" strokeWidth="2" />
					<circle cx="158" cy="31" r="4" fill="none" stroke="#84b7ff" strokeWidth="2" />
					<path d="m164 37 4 4" stroke="#84b7ff" strokeWidth="2" strokeLinecap="round" />
					<circle cx="158" cy="45" r="3" fill="#f8d95d" />
				</svg>
			</div>
			<h2 id="ctm-empty-title">No Active Quests Yet</h2>
			<p className="ctm-empty-description">
				None of your published quests have started yet. Once a freelancer or agency
				accepts and begins work, you’ll be able to track tasks, milestones, deadlines
				and reviews here.
			</p>
			<div className="ctm-empty-actions">
				<a className="ctm-primary-button" href="/client-communication">Review Applications</a>
				<a className="ctm-secondary-button" href="/client-quest-board?create=true">Create a new Quest</a>
			</div>
			<div className="ctm-empty-actions" aria-label="Temporary design previews">
				<button className="ctm-preview-button" type="button" onClick={onPreviewActiveQuest}>Active Quest</button>
				<button className="ctm-preview-button" type="button" onClick={onPreviewMilestones}>Milestones</button>
				<button className="ctm-preview-button" type="button" onClick={onPreviewApprovedMilestones}>Active Milestones</button>
			</div>
		</section>
	);
}

const TEMPORARY_PREVIEW_QUEST = {
	id: "preview-quest",
	status: "Active Quest",
	title: "E-Commerce Website Redesign",
	priority: "High",
	start_date: "2026-05-12",
	end_date: "2026-06-12",
	progress: 0,
	milestone_count: 0,
	assignee_name: "Arjun Mehta",
	assignee_verified: true,
};

const TEMPORARY_PREVIEW_MILESTONES = [
	{
		id: "preview-milestone-1",
		title: "Research & Wireframes",
		description: "Conduct user and competitor research to define project goals, then create wireframes outlining core layouts and navigation flow.",
		status: "Submitted",
		startDate: "May 12, 2026",
		endDate: "Jun 12, 2026",
		durationDays: 32,
		budget: "₹15,000",
		task_count: 0,
		revision_count: 0,
	},
	{
		id: "preview-milestone-2",
		title: "UI/UX Design",
		description: "Create responsive interface designs and an interactive prototype.",
		status: "Submitted",
		startDate: "Jun 12, 2026",
		endDate: "Jun 20, 2026",
		durationDays: 9,
		budget: "₹18,000",
		task_count: 0,
		revision_count: 0,
	},
];

function WorkflowGuide() {
	return (
		<section className="ctm-workflow" aria-labelledby="ctm-workflow-title">
			<div className="ctm-workflow-heading">
				<h2 id="ctm-workflow-title">How Task Management Works</h2>
				<a href="/client-help-support">View Guide <ChevronRight size={14} aria-hidden="true" /></a>
			</div>
			<div className="ctm-workflow-steps">
				{workflowSteps.map(({ title, description, Icon, color }, index) => (
					<article className={`ctm-workflow-step ctm-tone-${color}`} key={title}>
						<div className="ctm-step-icon">
							<Icon size={17} strokeWidth={1.8} aria-hidden="true" />
							<span>{index + 1}</span>
						</div>
						<h3>{title}</h3>
						<p>{description}</p>
					</article>
				))}
			</div>
		</section>
	);
}

function Client_TM() {
	const [quests, setQuests] = useState([]);
	const [taskMetrics, setTaskMetrics] = useState(null);
	const [previewScreen, setPreviewScreen] = useState(null);
	const [hasLoadedTaskData, setHasLoadedTaskData] = useState(false);
	const [questLoadError, setQuestLoadError] = useState(false);
	const [taskDataRefreshKey, setTaskDataRefreshKey] = useState(0);
	const loadQuestsRef = useRef(null);

	useEffect(() => {
		let mounted = true;
		let requestInFlight = false;
		const loadQuests = async () => {
			if (requestInFlight) return;
			requestInFlight = true;
			try {
				const [questsResult, metricsResult] = await Promise.allSettled([
					getClientQuests(),
					fetchTaskManagementMetrics(),
				]);
				if (!mounted) return;
				if (questsResult.status === "fulfilled") {
					setQuestLoadError(false);
					setQuests(questsResult.value.map(mapProjectToQuest));
				} else {
					setQuestLoadError(true);
				}
				if (metricsResult.status === "fulfilled" && metricsResult.value) {
					setTaskMetrics(metricsResult.value);
				}
			} finally {
				requestInFlight = false;
				if (mounted) setHasLoadedTaskData(true);
			}
		};
		loadQuestsRef.current = loadQuests;
		const refreshWhenVisible = () => {
			if (document.visibilityState === "visible") loadQuests();
		};
		loadQuests();
		const intervalId = window.setInterval(loadQuests, 60_000);
		window.addEventListener("focus", refreshWhenVisible);
		document.addEventListener("visibilitychange", refreshWhenVisible);
		return () => {
			mounted = false;
			window.clearInterval(intervalId);
			window.removeEventListener("focus", refreshWhenVisible);
			document.removeEventListener("visibilitychange", refreshWhenVisible);
		};
	}, [taskDataRefreshKey]);

	return (
		<TaskManagementLayout>
			{!hasLoadedTaskData ? (
				<div className="ctm-content-container" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", minHeight: "calc(100vh - 120px)", width: "100%" }} role="status">
					<Loader />
				</div>
			) : previewScreen ? (
				<div className="ctm-content-container">
					<div className="ctm-preview-toolbar" aria-label="Temporary design previews">
						<button className="ctm-preview-button" type="button" onClick={() => setPreviewScreen(null)}>Back to Task Management</button>
						<button className="ctm-preview-button" type="button" onClick={() => setPreviewScreen("active")}>Active Quest</button>
						<button className="ctm-preview-button" type="button" onClick={() => setPreviewScreen("milestones")}>Milestones</button>
						<button className="ctm-preview-button" type="button" onClick={() => setPreviewScreen("approved")}>Active Milestones</button>
					</div>
					{previewScreen === "active" ? (
						<ActiveQuest_TM quests={quests} questLoadError={questLoadError} standalone={false} />
					) : previewScreen === "milestones" ? (
						<Milestone_TM quest={null} milestones={[]} activeQuestCountOverride={quests.length} standalone={false} previewOnly />
					) : (
						<ApprovedMilestones_TM
							quest={TEMPORARY_PREVIEW_QUEST}
							milestones={TEMPORARY_PREVIEW_MILESTONES.map((milestone) => ({ ...milestone, status: "Completed", progress: 100 }))}
							activeQuestCountOverride={quests.length}
							standalone={false}
							previewOnly
						/>
					)}
				</div>
			) : quests.length > 0 ? (
				<ActiveQuest_TM
					quests={quests}
					metrics={taskMetrics}
					questLoadError={questLoadError}
					onRefresh={() => (loadQuestsRef.current ? loadQuestsRef.current() : setTaskDataRefreshKey((key) => key + 1))}
					standalone={false}
				/>
			) : (
			<div className="ctm-content-container">
				<section className="ctm-page-heading" aria-labelledby="ctm-title">
					<div>
						<h1 id="ctm-title">Task Management</h1>
						<p>manage deliverables and freelancers, Agency</p>
					</div>
					<a className="ctm-board-link" href="/client-quest-board">Go to Quest Board <ChevronRight size={17} aria-hidden="true" /></a>
				</section>
				<section className="ctm-summary-grid" aria-label="Task management overview">
					{emptySummaryItems.map((item) => {
						const labelKey = item.label.toUpperCase();
						const value = labelKey === "ACTIVE QUEST"
							? pickMetricCount(taskMetrics, ["active_quests", "active_quest", "active_quests_count", "active_quest_count", "activeQuests", "activeQuestsCount"], item.value)
							: labelKey === "MILESTONES"
								? pickMetricCount(taskMetrics, ["milestones", "milestones_count", "total_milestones", "milestone_count", "totalMilestones"], item.value)
								: labelKey === "TASKS"
									? pickMetricCount(taskMetrics, ["tasks", "tasks_count", "total_tasks", "task_count", "totalTasks"], item.value)
									: labelKey === "PENDING REVIEWS"
										? pickMetricCount(taskMetrics, ["pending_reviews", "pending_reviews_count", "pending_review_count", "pendingReviews", "pendingReviewsCount"], item.value)
										: pickMetricCount(taskMetrics, ["upcoming_deadlines", "upcoming_deadlines_count", "upcoming_deadline_count", "upcomingDeadlines", "upcomingDeadlinesCount"], item.value);
						return <TaskSummaryCard key={item.label} {...item} value={value} />;
					})}
				</section>
				{questLoadError ? (
					<p role="alert">Couldn’t load quests. Check your connection and refresh.</p>
				) : <EmptyQuestsPanel
					onPreviewActiveQuest={() => setPreviewScreen("active")}
					onPreviewMilestones={() => setPreviewScreen("milestones")}
					onPreviewApprovedMilestones={() => setPreviewScreen("approved")}
				/>}
				<WorkflowGuide />
			</div>
			)}
		</TaskManagementLayout>
	);
}

export default Client_TM;

export function Milestone_TM({ quest, milestones: milestoneData, activeQuestCountOverride, standalone = true, previewOnly = false }) {
	const [milestones, setMilestones] = useState(milestoneData || []);
	const [approvedMilestoneIds, setApprovedMilestoneIds] = useState(() =>
		(Array.isArray(milestoneData) ? milestoneData : [])
			.filter((milestone) => isMilestoneApprovedStatus(milestone.status))
			.map((milestone) => milestone.id)
	);
	const [revisionMilestone, setRevisionMilestone] = useState(null);
	const [isRevisionSent, setIsRevisionSent] = useState(false);
	const [revisionError, setRevisionError] = useState("");
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [dashboardRefreshTrigger, setDashboardRefreshTrigger] = useState(0);

	useEffect(() => {
		const nextMilestones = Array.isArray(milestoneData) ? milestoneData : [];
		setMilestones(nextMilestones);
		setApprovedMilestoneIds(
			nextMilestones
				.filter((milestone) => isMilestoneApprovedStatus(milestone.status))
				.map((milestone) => milestone.id)
		);
	}, [milestoneData]);

	const handleApprove = async (milestoneId) => {
		const milestone = milestones.find((item) => item.id === milestoneId);
		if (!milestone || isMilestoneApprovedStatus(milestone.status)) return;
		try {
			// POST /v1/quests/{questId}/milestones/{milestoneId}/approve — documented API endpoint
			const questId = quest?.id;
			if (!previewOnly) {
				await approveQuestMilestone(questId, milestoneId);
			}
			setMilestones((items) => items.map((item) => item.id === milestoneId
				? { ...item, status: "Approved", progress: 100 }
				: item));
			setApprovedMilestoneIds((ids) => [...new Set([...ids, milestoneId])]);
		} catch {
			// Keep the milestone in review when the server rejects the approval.
		}
	};
	const handleCancelApproval = async (milestone) => {
		try {
			let updatedStatus = "awaiting_client_review";
			if (!previewOnly && milestone?.id) {
				const response = await cancelQuestMilestoneApproval(milestone.quest_id || quest?.id, milestone.id);
				const updated = response?.data ?? response;
				if (updated?.status) updatedStatus = updated.status;
			}
			setMilestones((items) => items.map((item) => item.id === milestone.id
				? { ...item, status: updatedStatus, agreed_at: null, progress: 0 }
				: item));
			setApprovedMilestoneIds((ids) => ids.filter((id) => id !== milestone.id));
		} catch (error) {
			setRevisionError(error?.message || "Couldn't cancel approval for this milestone.");
		}
	};

	return (
		<>
			<ActiveQuest_TM
				quests={quest ? [quest] : []}
				activeQuestCountOverride={activeQuestCountOverride}
				standalone={standalone}
				milestonesSubmitted
				milestonesList={milestones}
				approvedMilestoneIds={approvedMilestoneIds}
				onApproveMilestone={(milestone) => handleApprove(milestone.id)}
				onCancelApproval={handleCancelApproval}
				onRequestForChange={setRevisionMilestone}
			/>
			<RequestForRevisionModal
				isOpen={Boolean(revisionMilestone)}
				onClose={() => { setRevisionMilestone(null); setRevisionError(""); }}
				milestone={revisionMilestone}
				submitError={revisionError}
				onSubmitRevision={async ({ milestone, notes }) => {
					setRevisionError("");
					try {
						if (!previewOnly && milestone?.id) {
							await requestQuestMilestoneRevision(milestone.quest_id || quest?.id, milestone.id, { note: notes });
						}
						setRevisionMilestone(null);
						setIsRevisionSent(true);
					} catch (error) {
						setRevisionError(error?.message || "Couldn't send revision request.");
					}
				}}
			/>
			<RevisionSuccessModal isOpen={isRevisionSent} onClose={() => setIsRevisionSent(false)} />
		</>
	);
}


const defaultMetricItems = [
	{ label: "ACTIVE QUEST", value: "0", detail: "Projects assigned to individual", Icon: Clipboard, color: "blue" },
	{ label: "MILESTONES", value: "0", detail: "Deliverables for each quest", Icon: Clock3, color: "green" },
	{ label: "TASKS", value: "0", detail: "Action items under milestones", Icon: CheckSquare, color: "orange" },
	{ label: "PENDING REVIEWS", value: "0", detail: "Awaiting your feedback", Icon: FileCheck2, color: "violet" },
	{ label: "UPCOMING DEADLINES", value: "0", detail: "Upcoming milestone due dates", Icon: CalendarDays, color: "coral" },
];

const quickLinks = [
	{ title: "Quest Overview", detail: "Check scope, timeline, and assigned freelancer", href: "/client-quest-board", Icon: ClipboardList, color: "blue" },
	{ title: "Escrow & Payments", detail: "Check escrow status, deposit funds once milestones are ready.", href: "/client-finance", Icon: Upload, color: "violet" },
	{ title: "Quest Chat", detail: "Open Quest Channel", href: "/client-communication", Icon: MessageSquareText, color: "green" },
	{ title: "Files & Assets", detail: "View Shared Files", href: "/client-quest-board", Icon: FolderOpen, color: "orange" },
];

const questStages = [
	{ title: "Receive submitted milestones", Icon: Flag },
	{ title: "Review details", Icon: FileText },
	{ title: "Approve or request revision", Icon: FileCheck2 },
	{ title: "Track progress", Icon: TrendingUp },
	{ title: "Review completed milestone", Icon: ClipboardCheck },
	{ title: "Approve final delivery", Icon: BadgeCheck },
	{ title: "Release payment securely", Icon: CreditCard },
];

export function ApprovedMilestones_TM({ quest, milestones: milestoneData, activeQuestCountOverride, standalone = true, previewOnly = false, onBackToMilestones }) {
	const [milestones, setMilestones] = useState(Array.isArray(milestoneData) ? milestoneData : []);
	const [isLoaded, setIsLoaded] = useState(Array.isArray(milestoneData));
	const [revisionMilestone, setRevisionMilestone] = useState(null);
	const [isRevisionSent, setIsRevisionSent] = useState(false);
	const [revisionError, setRevisionError] = useState("");
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [dashboardRefreshTrigger, setDashboardRefreshTrigger] = useState(0);
	const [approvedMilestoneIds, setApprovedMilestoneIds] = useState(() =>
		(Array.isArray(milestoneData) ? milestoneData : [])
			.filter((milestone) => isMilestoneApprovedStatus(milestone.status))
			.map((milestone) => milestone.id)
	);
	const [approvalNotice, setApprovalNotice] = useState(null);

	useEffect(() => {
		const nextMilestones = Array.isArray(milestoneData) ? milestoneData : [];
		setMilestones(nextMilestones);
		setApprovedMilestoneIds(nextMilestones
			.filter((milestone) => isMilestoneApprovedStatus(milestone.status))
			.map((milestone) => milestone.id));
		setIsLoaded(true);
	}, [milestoneData]);

	const getProgress = (milestone) => {
		const status = String(milestone.status).toLowerCase();
		if (approvedMilestoneIds.includes(milestone.id) || isMilestoneApprovedStatus(status) || status === "completed") return 100;
		const value = Number(milestone.progress ?? milestone.progress_percent ?? 0);
		return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
	};

	const approveMilestone = async (milestone) => {
		if (getProgress(milestone) < 100) return;
		try {
			let updatedStatus = "Approved";
			if (!previewOnly && milestone?.id) {
				const response = await approveQuestMilestone(milestone.quest_id || quest?.id, milestone.id);
				const updated = response?.data ?? response;
				if (updated?.status) updatedStatus = updated.status;
			}
			setApprovedMilestoneIds((ids) => [...new Set([...ids, milestone.id])]);
			setMilestones((items) => items.map((item) => item.id === milestone.id
				? { ...item, status: updatedStatus, progress: 100 }
				: item));
			setApprovalNotice(milestone);
			setDashboardRefreshTrigger((n) => n + 1);
		} catch (error) {
			setApprovalNotice({
				...milestone,
				error: error?.message || "Couldn't approve this milestone.",
			});
		}
	};

	const cancelApproval = async (milestone) => {
		try {
			let updatedStatus = "awaiting_client_review";
			if (!previewOnly && milestone?.id) {
				const response = await cancelQuestMilestoneApproval(milestone.quest_id || quest?.id, milestone.id);
				const updated = response?.data ?? response;
				if (updated?.status) updatedStatus = updated.status;
			}
			setApprovedMilestoneIds((ids) => ids.filter((id) => id !== milestone.id));
			setMilestones((items) => items.map((item) => item.id === milestone.id
				? { ...item, status: updatedStatus, agreed_at: null, progress: 100 }
				: item));
			setDashboardRefreshTrigger((n) => n + 1);
		} catch (error) {
			setApprovalNotice({
				...milestone,
				error: error?.message || "Couldn't cancel approval for this milestone.",
			});
		}
	};

	const handleRefreshMilestones = async () => {
		if (previewOnly || !quest?.id) return;
		try {
			const response = await fetchQuestMilestones(quest.id);
			const data = response?.data ?? response;
			const questMilestones = Array.isArray(data?.milestones)
				? data.milestones
				: Array.isArray(data)
					? data
					: [];
			const mapped = questMilestones.map(mapQuestMilestoneItem);
			setMilestones(mapped);
			setApprovedMilestoneIds(
				mapped
					.filter((milestone) => isMilestoneApprovedStatus(milestone.status) || Boolean(milestone.agreed_at))
					.map((milestone) => milestone.id)
			);
		} catch {
			// Keep existing milestones if refresh fails.
		}
	};

	return (
		<>
			<ActiveQuest_TM
				quests={quest ? [quest] : []}
				activeQuestCountOverride={activeQuestCountOverride}
				standalone={standalone}
				milestonesApproved
				milestonesList={milestones}
				approvedMilestoneIds={approvedMilestoneIds}
				onRequestForChange={setRevisionMilestone}
				onCancelApproval={cancelApproval}
				onApproveMilestone={approveMilestone}
				onRefresh={handleRefreshMilestones}
				onBackToMilestones={onBackToMilestones}
				refreshTrigger={dashboardRefreshTrigger}
			/>
			{isLoaded && (
				<RequestForRevisionModal
					isOpen={Boolean(revisionMilestone)}
					onClose={() => { setRevisionMilestone(null); setRevisionError(""); }}
					milestone={revisionMilestone}
					submitError={revisionError}
					onSubmitRevision={async ({ milestone, notes }) => {
						setRevisionError("");
						try {
							let updatedStatus = "Revision Requested";
							if (!previewOnly && milestone?.id) {
								const response = await requestQuestMilestoneRevision(
									milestone.quest_id || quest?.id,
									milestone.id,
									{ note: notes }
								);
								const updated = response?.data ?? response;
								if (updated?.status) updatedStatus = updated.status;
							}
							if (milestone) {
								setApprovedMilestoneIds((ids) => ids.filter((id) => id !== milestone.id));
								setMilestones((items) => items.map((item) => item.id === milestone.id
									? { ...item, status: updatedStatus }
									: item));
							}
							setRevisionMilestone(null);
							setIsRevisionSent(true);
							setDashboardRefreshTrigger((n) => n + 1);
						} catch (error) {
							setRevisionError(error?.message || "Couldn't send revision request.");
						}
					}}
				/>
			)}
			<RevisionSuccessModal isOpen={isRevisionSent} onClose={() => setIsRevisionSent(false)} />
			<MilestoneApprovalNotice milestone={approvalNotice} onClose={() => setApprovalNotice(null)} />
		</>
	);
}

function MilestoneApprovalNotice({ milestone, onClose }) {
	if (!milestone) return null;
	const hasError = Boolean(milestone.error);
	return (
		<div className="ctm-approval-notice-backdrop" onClick={onClose} role="presentation">
			<section className="ctm-approval-notice" role="dialog" aria-modal="true" aria-labelledby="ctm-approval-notice-title" onClick={(event) => event.stopPropagation()}>
				<h2 id="ctm-approval-notice-title">{hasError ? "Milestone Approval Failed" : "Milestone Approved Successfully"}</h2>
				{hasError ? <p role="alert">{milestone.error}</p> : (
					<>
						<div className="ctm-approval-notice-check"><CircleCheck size={44} aria-hidden="true" /></div>
						<p>Your milestone is approved. Complete payment to secure funding before work continues.</p>
						<div className="ctm-approval-notice-actions">
							<button type="button" onClick={onClose}>Cancel</button>
							<a href="/client-finance">Go to Payment Page</a>
						</div>
					</>
				)}
				{hasError && <div className="ctm-approval-notice-actions"><button type="button" onClick={onClose}>Close</button></div>}
			</section>
		</div>
	);
}

export function ActiveQuest_TM({
	quests: questData = [],
	activeQuestCountOverride,
	questLoadError = false,
	onRefresh,
	standalone = true,
	milestonesSubmitted = false,
	milestonesApproved = false,
	onReviewMilestones,
	onRequestForChange,
	onApproveMilestone,
	onCancelApproval,
	onViewTasks,
	approvedMilestoneIds = [],
	milestonesList,
	metrics = null,
	onBackToMilestones,
	refreshTrigger = 0,
}) {
	const [activeQuests, setActiveQuests] = useState(questData);
	const [localMetrics, setLocalMetrics] = useState(metrics);
	const [selectedQuestIds, setSelectedQuestIds] = useState([]);
	const [questStatusFilter, setQuestStatusFilter] = useState("all");
	const [viewTasksMilestone, setViewTasksMilestone] = useState(null);
	const [isLocalReviewOpen, setIsLocalReviewOpen] = useState(false);
	const [localApprovedIds, setLocalApprovedIds] = useState([]);
	const [selectedQuest, setSelectedQuest] = useState(null);
	const [questDashboard, setQuestDashboard] = useState(null);
	const [questActivities, setQuestActivities] = useState([]);
	const [isAllActivitiesOpen, setIsAllActivitiesOpen] = useState(false);
	const [allActivities, setAllActivities] = useState([]);
	const [isLoadingAllActivities, setIsLoadingAllActivities] = useState(false);
	const [allActivitiesError, setAllActivitiesError] = useState("");
	const [showApprovedMilestonesPage, setShowApprovedMilestonesPage] = useState(false);
	const [loadedMilestones, setLoadedMilestones] = useState([]);
	const [milestoneTotal, setMilestoneTotal] = useState(0);
	const [isReviewLoading, setIsReviewLoading] = useState(false);
	const [reviewError, setReviewError] = useState("");
	const [milestoneActionError, setMilestoneActionError] = useState("");
	const [revisionMilestone, setRevisionMilestone] = useState(null);
	const [isRevisionSent, setIsRevisionSent] = useState(false);
	const [revisionError, setRevisionError] = useState("");
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [dashboardRefreshTrigger, setDashboardRefreshTrigger] = useState(0);
	const milestoneRequestId = useRef(0);
	const featuredQuest = selectedQuest || (activeQuests.length === 1 ? activeQuests[0] : null);
	const currentMilestones = selectedQuest ? loadedMilestones : (milestonesList || loadedMilestones);
	const completedMilestoneCount = currentMilestones.filter((milestone) =>
		approvedMilestoneIds.includes(milestone.id) ||
		localApprovedIds.includes(milestone.id) ||
		isMilestoneApprovedStatus(milestone.status)
	).length;
	const inProgressMilestoneCount = currentMilestones.filter((milestone) => milestone.status === "In Progress").length;
	const pendingMilestoneCount = Math.max(0, currentMilestones.length - completedMilestoneCount - inProgressMilestoneCount);
	const completedMilestonePercent = currentMilestones.length
		? Math.round((completedMilestoneCount / currentMilestones.length) * 100)
		: 0;
	const milestonesOverview = questDashboard?.milestones_overview;
	const overviewCompletedCount = Number(
		milestonesOverview?.completed_count ?? milestonesOverview?.completed ?? completedMilestoneCount
	);
	const overviewInProgressCount = Number(
		milestonesOverview?.in_progress_count ?? milestonesOverview?.in_progress ?? inProgressMilestoneCount
	);
	const overviewPendingCount = Number(
		milestonesOverview?.pending_count ?? milestonesOverview?.pending ?? pendingMilestoneCount
	);
	const overviewCompletedPercent = Number(
		milestonesOverview?.completed_percentage ?? completedMilestonePercent
	);
	const overviewInProgressPercent = Number(
		milestonesOverview?.in_progress_percentage ??
		(currentMilestones.length ? Math.round((inProgressMilestoneCount / currentMilestones.length) * 100) : 0)
	);
	const overviewPendingPercent = Number(
		milestonesOverview?.pending_percentage ??
		(currentMilestones.length ? Math.round((pendingMilestoneCount / currentMilestones.length) * 100) : 0)
	);
	const formatMilestoneAmount = formatMilestoneAmountValue;
	useEffect(() => setActiveQuests(questData), [questData]);
	useEffect(() => setLocalMetrics(metrics), [metrics]);

	const refreshMetrics = () => {
		return fetchTaskManagementMetrics()
			.then((data) => {
				if (data) setLocalMetrics(data);
			})
			.catch(() => {});
	};

	useEffect(() => {
		if (!metrics) refreshMetrics();
	}, [metrics]);

	useEffect(() => {
		if (!refreshTrigger) return;
		refreshMetrics();
		refreshQuestDashboard();
		refreshQuestActivities();
	}, [refreshTrigger]);

	const refreshQuestDashboard = (questId = featuredQuest?.id) => {
		if (!questId) return Promise.resolve();
		return fetchQuestDashboard(questId)
			.then((data) => {
				if (data) setQuestDashboard(data);
			})
			.catch(() => {});
	};

	const refreshQuestActivities = (questId = featuredQuest?.id) => {
		if (!questId) return Promise.resolve();
		return fetchQuestActivities(questId, { days: 7 })
			.then((items) => setQuestActivities(items))
			.catch(() => {});
	};

	useEffect(() => {
		if (!featuredQuest?.id) {
			setQuestDashboard(null);
			setQuestActivities([]);
			return;
		}
		let cancelled = false;
		fetchQuestDashboard(featuredQuest.id)
			.then((data) => {
				if (!cancelled && data) setQuestDashboard(data);
			})
			.catch(() => {});
		fetchQuestActivities(featuredQuest.id, { days: 7 })
			.then((items) => {
				if (!cancelled) setQuestActivities(items);
			})
			.catch(() => {});
		return () => {
			cancelled = true;
		};
	}, [featuredQuest?.id]);

	const handleOpenAllActivities = () => {
		setIsAllActivitiesOpen(true);
		if (!featuredQuest?.id) {
			setAllActivities([]);
			return;
		}
		setIsLoadingAllActivities(true);
		setAllActivitiesError("");
		fetchQuestActivities(featuredQuest.id, { days: 0, limit: 20 })
			.then((items) => setAllActivities(items))
			.catch((error) => setAllActivitiesError(error?.message || "Couldn't load activities."))
			.finally(() => setIsLoadingAllActivities(false));
	};

	const handleViewTasks = (milestone) => {
		setViewTasksMilestone(milestone);
	};

	const closeViewTasks = () => setViewTasksMilestone(null);
	const closeReviewModal = () => {
		milestoneRequestId.current += 1;
		setIsLocalReviewOpen(false);
		setIsReviewLoading(false);
	};

	const handleBannerReviewClick = async (quest = featuredQuest) => {
		if (onReviewMilestones) {
			onReviewMilestones(quest);
			return;
		}
		if (!quest?.id) {
			setReviewError("This quest is missing its ID, so its milestones can’t be loaded.");
			return;
		}
		milestoneRequestId.current += 1;
		const requestId = milestoneRequestId.current;
		setSelectedQuest(quest);
		setShowApprovedMilestonesPage(false);
		setLoadedMilestones([]);
		setMilestoneTotal(0);
		setLocalApprovedIds([]);
		setReviewError("");
		setMilestoneActionError("");
		// Render the selected quest's milestones in the page container below.
		setIsLocalReviewOpen(false);
		setIsReviewLoading(true);
		try {
			const response = await fetchQuestMilestones(quest.id);
			if (requestId !== milestoneRequestId.current) return;
			const data = response?.data ?? response;
			const questMilestones = Array.isArray(data?.milestones) ? data.milestones : Array.isArray(data) ? data : [];
			setLoadedMilestones(questMilestones.map(mapQuestMilestoneItem));
			setLocalApprovedIds(
				questMilestones
					.filter((milestone) => isMilestoneApprovedStatus(milestone.status) || Boolean(milestone.agreed_at))
					.map((milestone) => milestone.id)
			);
			setMilestoneTotal(Number(data?.total ?? questMilestones.length));
		} catch (error) {
			if (requestId === milestoneRequestId.current) {
				setReviewError(error?.message || "Couldn’t load milestones for this quest.");
			}
		} finally {
			if (requestId === milestoneRequestId.current) setIsReviewLoading(false);
		}
	};

	const handleLocalApprove = async (milestoneId) => {
		setMilestoneActionError("");
		try {
			// POST /v1/quests/{questId}/milestones/{milestoneId}/approve — documented API endpoint
			const questId = selectedQuest?.id;
			const response = await approveQuestMilestone(questId, milestoneId);
			const updated = response?.data ?? response;
			setLoadedMilestones((items) => items.map((milestone) => milestone.id === milestoneId
				? { ...milestone, status: updated?.status || "Approved", progress: 100 }
				: milestone));
			setLocalApprovedIds((ids) => [...new Set([...ids, milestoneId])]);
			refreshMetrics();
			refreshQuestDashboard();
			refreshQuestActivities();
		} catch (error) {
			setMilestoneActionError(error?.message || "Couldn't approve this milestone.");
		}
	};

	const handleLocalCancelApproval = async (milestone) => {
		if (!milestone?.id) return;
		setMilestoneActionError("");
		try {
			const questId = milestone.quest_id || featuredQuest?.id || selectedQuest?.id;
			const response = await cancelQuestMilestoneApproval(questId, milestone.id);
			const updated = response?.data ?? response;
			setLoadedMilestones((items) => items.map((item) => item.id === milestone.id
				? { ...item, status: updated?.status || "awaiting_client_review", agreed_at: null, progress: 0 }
				: item));
			setLocalApprovedIds((ids) => ids.filter((id) => id !== milestone.id));
			refreshMetrics();
			refreshQuestDashboard();
			refreshQuestActivities();
		} catch (error) {
			setMilestoneActionError(error?.message || "Couldn't cancel approval for this milestone.");
		}
	};

	const handleRequestRevision = (milestone) => {
		setRevisionError("");
		if (onRequestForChange) {
			onRequestForChange(milestone);
			return;
		}
		setRevisionMilestone(milestone);
	};

	// The normal Active Quest screen is the My Quest table, even when the API
	// returns only one record. Submitted/approved milestone screens keep their
	// dedicated single-quest layout.
	const isQuestReviewView = milestonesSubmitted || Boolean(selectedQuest && !milestonesApproved);
	const isQuestListView = !selectedQuest && !milestonesSubmitted && !milestonesApproved;
	const activeQuestCount = activeQuestCountOverride ?? activeQuests.length;
	const submittedMilestoneCount = currentMilestones.length;
	const visibleQuests = (() => {
		const statusOf = (quest) => String(quest.status || "").toLowerCase().replace(/[ -]+/g, "_");
		if (questStatusFilter === "priority") {
			const priorityOrder = { high: 0, medium: 1, low: 2 };
			return [...activeQuests].sort((a, b) => (priorityOrder[a.priority.toLowerCase()] ?? 3) - (priorityOrder[b.priority.toLowerCase()] ?? 3));
		}
		if (questStatusFilter === "due_soon") {
			return activeQuests.filter((quest) => {
				const date = new Date(quest.end_date || quest.estimated_end_date || quest.deadline);
				const days = (date.getTime() - Date.now()) / 86400000;
				return Number.isFinite(days) && days >= 0 && days <= 7;
			});
		}
		if (questStatusFilter === "completed") return activeQuests.filter((quest) => ["completed", "complete", "done"].includes(statusOf(quest)));
		if (questStatusFilter === "closed") return activeQuests.filter((quest) => ["closed", "cancelled", "canceled"].includes(statusOf(quest)));
		if (questStatusFilter === "active") return activeQuests.filter((quest) => ["active", "in_progress", "inprogress"].includes(statusOf(quest)));
		return activeQuests;
	})();
	const featuredMilestoneCount = Number(
		questDashboard?.total_milestones ??
		questDashboard?.milestone_count ??
		(selectedQuest
			? (milestoneTotal || currentMilestones.length)
			: (featuredQuest?.milestone_count ?? featuredQuest?.total_milestones ?? currentMilestones.length))
	);
	const featuredCompletedCount = Number(
		questDashboard?.completed_milestones ??
		questDashboard?.completed_milestone_count ??
		featuredQuest?.completed_milestone_count ??
		completedMilestoneCount
	);
	const featuredProgress = Number(
		questDashboard?.progress_percent ??
		questDashboard?.progress ??
		featuredQuest?.progress ??
		0
	);
	const startsOnValue = questDashboard?.starts_on || questDashboard?.start_date;
	const endDateValue = questDashboard?.ends_on || questDashboard?.end_date || featuredQuest?.end_date || featuredQuest?.estimated_end_date || featuredQuest?.deadline;
	const featuredStartDate = startsOnValue ? formatTaskDate(startsOnValue) : (featuredQuest?.startDate || "—");
	const featuredEndDate = endDateValue ? formatTaskDate(endDateValue) : (featuredQuest?.endDate || "—");
	const featuredAssignee = questDashboard?.assignee_name || questDashboard?.assignee || featuredQuest?.assignee || "—";
	const featuredAssigneeVerified = Boolean(questDashboard?.assignee_verified ?? featuredQuest?.assignee_verified);
	const daysUntilEnd = questDashboard?.days_left !== undefined && questDashboard?.days_left !== null
		? Number(questDashboard.days_left)
		: (endDateValue ? Math.ceil((new Date(endDateValue).getTime() - Date.now()) / 86400000) : null);
	const recentActivities = questActivities.length
		? questActivities
		: Array.isArray(questDashboard?.recent_activity)
			? questDashboard.recent_activity
			: Array.isArray(questDashboard?.activities)
				? questDashboard.activities
				: Array.isArray(featuredQuest?.recent_activity)
					? featuredQuest.recent_activity
					: Array.isArray(featuredQuest?.activities) ? featuredQuest.activities : [];

	const bannerTitle = isQuestListView
		? `Welcome Back ! You Have ${activeQuestCount} Active ${activeQuestCount === 1 ? "Quest" : "Quests"}`
		: isQuestReviewView
		? "Milestones Submitted — Awaiting Your Review"
		: milestonesApproved
			? "Approved Milestones — Track Progress & Status"
			: "Quest Is Active — Awaiting Freelancer Milestones";

	const bannerDescription = isQuestListView
		? "Milestones are not created yet by Freelancer. Once milestones are created, you'll be able to approve, request revisions, and then track progress."
		: isQuestReviewView
		? `The freelancer has submitted ${submittedMilestoneCount} ${submittedMilestoneCount === 1 ? "milestone" : "milestones"}. Review them to approve or request revisions.`
		: milestonesApproved
			? "You’ve approved milestones for this quest. Track their progress, monitor status, view shared files, and manage tasks. Continue reviewing and approving other milestones to keep the project moving forward."
			: "The freelancer will create milestones and tasks for this quest. Once submitted, you’ll be notified to review, approve, or request revisions.";

	const toggleQuestSelection = (questId) => {
		setSelectedQuestIds((selected) =>
			selected.includes(questId)
				? selected.filter((id) => id !== questId)
				: [...selected, questId]
		);
	};

	const deleteSelectedQuests = () => {
		setActiveQuests((quests) => quests.filter((quest) => !selectedQuestIds.includes(quest.id)));
		setSelectedQuestIds([]);
	};

	const handleRefresh = async () => {
		if (isRefreshing) return;
		setIsRefreshing(true);
		milestoneRequestId.current += 1;
		setQuestStatusFilter("all");
		setSelectedQuestIds([]);
		setSelectedQuest(null);
		setShowApprovedMilestonesPage(false);
		setLoadedMilestones([]);
		try {
			await Promise.allSettled([
				refreshMetrics(),
				refreshQuestDashboard(),
				refreshQuestActivities(),
				onRefresh?.(),
			]);
		} finally {
			setIsRefreshing(false);
		}
	};

	const handleApprovedTableRefresh = async () => {
		if (isRefreshing) return;
		setIsRefreshing(true);
		try {
			await Promise.allSettled([
				refreshMetrics(),
				refreshQuestDashboard(),
				refreshQuestActivities(),
				onRefresh?.(),
			]);
		} finally {
			setIsRefreshing(false);
		}
	};

	const handleReviewMilestonesRefresh = async () => {
		if (isRefreshing || !featuredQuest?.id) return;
		setIsRefreshing(true);
		try {
			const tasks = [
				refreshMetrics(),
				refreshQuestDashboard(featuredQuest.id),
				refreshQuestActivities(featuredQuest.id),
			];
			if (selectedQuest?.id) {
				tasks.push(
					fetchQuestMilestones(selectedQuest.id).then((response) => {
						const data = response?.data ?? response;
						const questMilestones = Array.isArray(data?.milestones)
							? data.milestones
							: Array.isArray(data)
								? data
								: [];
						const mapped = questMilestones.map(mapQuestMilestoneItem);
						setLoadedMilestones(mapped);
						setLocalApprovedIds(
							mapped
								.filter((milestone) => isMilestoneApprovedStatus(milestone.status) || Boolean(milestone.agreed_at))
								.map((milestone) => milestone.id)
						);
						setMilestoneTotal(Number(data?.total ?? questMilestones.length));
					})
				);
			}
			await Promise.allSettled(tasks);
		} finally {
			setIsRefreshing(false);
		}
	};

	if (showApprovedMilestonesPage && !milestonesApproved) {
		return (
			<ApprovedMilestones_TM
				quest={featuredQuest}
				milestones={currentMilestones}
				activeQuestCountOverride={activeQuestCount}
				standalone={standalone}
				onBackToMilestones={() => setShowApprovedMilestonesPage(false)}
			/>
		);
	}

	const activeQuestContent = (
		<>
			<div className={`ctm-multi-quest-content ctm-full-width-task-content${isQuestListView ? " is-quest-list ctm-active-list-shell" : " is-single-quest"}${isQuestReviewView ? " ctm-milestones-submitted" : ""}${milestonesApproved ? " ctm-milestones-approved" : ""}`}>
				{/* ── Welcome Banner ────────────────────────────────────────── */}
				<section className="ctm-quest-banner" aria-labelledby="ctm-quest-title">
					<div className="ctm-banner-heading">
						<div className={isQuestReviewView ? "ctm-submitted-heading" : undefined}>
							{isQuestReviewView && (
								<span className="ctm-submitted-icon">
									<ClipboardCheck size={16} aria-hidden="true" />
								</span>
							)}
							<div>
								<h1 id="ctm-quest-title">{bannerTitle}</h1>
								<p>{bannerDescription}</p>
							</div>
						</div>
						<a className="ctm-banner-board-link" href="/client-quest-board">
							Go to Quest Board <ChevronRight size={15} aria-hidden="true" />
						</a>
					</div>
					<div className="ctm-quest-stages" aria-label="Quest workflow stages">
						{questStages.map(({ title, Icon }, index) => (
							<span className="ctm-quest-stage" key={title}>
								<span className="ctm-stage-dot">
									<Icon size={11} aria-hidden="true" />
								</span>
								<span>{title}</span>
								{index < questStages.length - 1 && <span className="ctm-stage-connector" />}
							</span>
						))}
					</div>
				</section>

				{/* ── Statistics Row (Figma: Frame 1707480852) ──────────────── */}
				<section className="ctm-summary-grid" aria-label="Task management overview">
					{defaultMetricItems.map((item) => {
						const resolvedMetrics = localMetrics ?? metrics;
						const resolvedValue = item.label === "ACTIVE QUEST"
							? pickMetricCount(resolvedMetrics, ["active_quests", "active_quest", "active_quests_count", "active_quest_count", "activeQuests", "activeQuestsCount"], activeQuestCount)
							: item.label === "MILESTONES"
								? pickMetricCount(resolvedMetrics, ["milestones", "milestones_count", "total_milestones", "milestone_count", "totalMilestones"], featuredQuest?.milestone_count ?? featuredQuest?.total_milestones ?? submittedMilestoneCount)
								: item.label === "TASKS"
									? pickMetricCount(resolvedMetrics, ["tasks", "tasks_count", "total_tasks", "task_count", "totalTasks"], currentMilestones.reduce((total, milestone) => total + Number(milestone.task_count || milestone.tasks?.length || 0), 0))
									: item.label === "PENDING REVIEWS"
										? pickMetricCount(resolvedMetrics, ["pending_reviews", "pending_reviews_count", "pending_review_count", "pendingReviews", "pendingReviewsCount"], currentMilestones.filter((milestone) => !isMilestoneApprovedStatus(milestone.status) && !["completed", "paid"].includes(String(milestone.status).toLowerCase())).length)
										: item.label === "UPCOMING DEADLINES"
											? pickMetricCount(resolvedMetrics, ["upcoming_deadlines", "upcoming_deadlines_count", "upcoming_deadline_count", "upcomingDeadlines", "upcomingDeadlinesCount"], currentMilestones.filter((milestone) => milestone.due_date && new Date(milestone.due_date) >= new Date()).length)
											: item.value;
					return <TaskSummaryCard key={item.label} {...item} value={resolvedValue} />;
					})}
				</section>

				{/* ── My Quest Panel (Multiple Active Quests) ──────────────── */}
				{isQuestListView ? (
					<section className="ctm-quest-list-panel" aria-labelledby="ctm-quest-list-title">
						<div className="ctm-quest-list-heading">
							<div className="ctm-quest-list-heading-row">
								<h2 id="ctm-quest-list-title">My Quest</h2>
								<div className="ctm-quest-list-actions" aria-label="Quest actions">
									<button
										className="ctm-quest-action-button"
										type="button"
										aria-label="Edit selected quests"
										disabled={selectedQuestIds.length === 0}
									>
										<Pencil size={15} />
									</button>
									<button
										className="ctm-quest-action-button"
										type="button"
										aria-label="Delete selected quests"
										onClick={deleteSelectedQuests}
										disabled={selectedQuestIds.length === 0}
									>
										<Trash2 size={15} />
									</button>
									<a className="ctm-add-quest-button" href="/client-quest-board?create=true">
										<Plus size={14} /> Add Quest
									</a>
									<button
										className={`ctm-refresh-quest-button${isRefreshing ? " is-refreshing" : ""}`}
										type="button"
										aria-label="Refresh quests"
										onClick={handleRefresh}
										disabled={isRefreshing}
									>
										<RefreshCw size={15} />
									</button>
								</div>
							</div>
							<div className="ctm-quest-list-filters">
								<button
									className={`ctm-all-quests-button${questStatusFilter === "all" ? " is-selected" : ""}`}
									type="button"
									onClick={() => setQuestStatusFilter("all")}
								>
									All Quests
								</button>
								<label className="ctm-quest-filter-control">
									<Grid2X2 size={16} aria-hidden="true" />
									<span>Filter</span>
									<select
										aria-label="Filter quests"
										value={questStatusFilter}
										onChange={(event) => setQuestStatusFilter(event.target.value)}
									>
										<option value="all">All Quests</option>
										<option value="priority">Priority</option>
										<option value="due_soon">Due Soon</option>
										<option value="completed">Completed Quest</option>
										<option value="closed">Closed Quest</option>
										<option value="active">Active Quest</option>
									</select>
									<ChevronDown size={14} aria-hidden="true" />
								</label>
							</div>
						</div>
						<div className="ctm-table-scroll ctm-quest-table-scroll" role="region" aria-label="Active quests" tabIndex="0">
							<table className="ctm-milestone-table ctm-quest-table">
								<thead>
									<tr>
										<th scope="col" style={{ width: "60px", textAlign: "center" }}>Sr No.</th>
										<th scope="col" style={{ width: "60px", textAlign: "center" }}>Sr No.</th>
										<th scope="col" style={{ width: "205px" }}>Quest Name</th>
										<th scope="col" style={{ width: "133px" }}>Priority</th>
										<th scope="col" style={{ width: "114px" }}>Start Date</th>
										<th scope="col" style={{ width: "124px" }}>End Date</th>
										<th scope="col" style={{ width: "116px" }}>Progress</th>
										<th scope="col" style={{ width: "150px" }}>Status</th>
										<th scope="col" style={{ width: "150px" }}>Assignee</th>
										<th scope="col">Milestones</th>
									</tr>
								</thead>
								<tbody>
					{visibleQuests.length === 0 ? (
						<tr>
								<td colSpan={10} className="ctm-quest-empty-row">
									{questLoadError
									? "Couldn’t load quests. Check your connection and refresh."
									: "No quests found in your account yet."}
								</td>
						</tr>
					) : visibleQuests.map((quest, index) => (
										<tr key={quest.id}>
											<td style={{ textAlign: "center" }}>
												<input
													type="checkbox"
													aria-label={`Select ${quest.title}`}
													checked={selectedQuestIds.includes(quest.id)}
													onChange={() => toggleQuestSelection(quest.id)}
												/>
											</td>
											<td style={{ textAlign: "center" }}>{index + 1}</td>
							<td className="ctm-milestone-name">
								<div className="ctm-quest-name-cell" title={quest.description || undefined}>
									<strong>{quest.title}</strong>
									{(quest.category || quest.budgetLabel) && (
										<small>{[quest.category, quest.budgetLabel].filter(Boolean).join(" · ")}</small>
									)}
								</div>
							</td>
											<td>
												<span className={`ctm-quest-priority ctm-quest-priority-${quest.priority.toLowerCase()}`}>
													{quest.priority}
												</span>
											</td>
											<td>{quest.startDate}</td>
											<td>{quest.endDate}</td>
											<td>
												<span className="ctm-quest-progress-value">{quest.progress}%</span>
												<span className="ctm-quest-progress-track">
													<i style={{ width: `${quest.progress}%` }} />
												</span>
											</td>
											<td>
												<span className="ctm-quest-pending-status">{quest.status}</span>
											</td>
											<td>{quest.assignee}</td>
							<td>
								<button className="ctm-row-secondary-button" type="button" disabled={!quest.id} onClick={() => handleBannerReviewClick(quest)}>
									View Milestones
								</button>
							</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</section>
				) : (
					/* ── Single Quest Overview (Pages 3 & 4) ──────────────────── */
					<div className="ctm-overview-grid ctm-active-overview">
						<article className="ctm-quest-card">
							<div className="ctm-quest-card-badges">
								<span className="ctm-status-pill"><i /> {questDashboard?.status || featuredQuest?.status || "Quest"}</span>
								<span className="ctm-priority-pill">{questDashboard?.priority || featuredQuest?.priority || "—"}</span>
								{selectedQuest && (
									<button className="ctm-row-secondary-button" type="button" onClick={() => {
										milestoneRequestId.current += 1;
										setSelectedQuest(null);
										setShowApprovedMilestonesPage(false);
										setLoadedMilestones([]);
										setMilestoneTotal(0);
										setIsReviewLoading(false);
										setReviewError("");
									}}>
										Back to all quests
									</button>
								)}
								{milestonesApproved && onBackToMilestones && (
									<button
										className="ctm-row-secondary-button"
										type="button"
										onClick={onBackToMilestones}
									>
										Back to Milestones
									</button>
								)}
								<button className="ctm-quiet-icon-button" type="button" aria-label="Quest options">
									<MoreVertical size={16} />
								</button>
							</div>
							<h2>{questDashboard?.title || featuredQuest?.title || "Quest details unavailable"}</h2>
							<p className="ctm-assignee">Assigned To: <strong>{featuredAssignee}</strong>{featuredAssigneeVerified && <span> ● Verified</span>}</p>
							<div className="ctm-quest-dates">
								<span><CalendarDays size={12} /> Started on: {featuredStartDate}</span>
								<span><CalendarDays size={12} /> Ends on: {featuredEndDate}</span>
							</div>
							<div className="ctm-quest-progress-heading">
								<span>Progress</span>
								<strong>{featuredProgress}%</strong>
							</div>
							<div className="ctm-progress-track">
								<span style={{ width: `${featuredProgress}%` }} />
							</div>
							<div className="ctm-quest-progress-footer">
								<span>{featuredCompletedCount}/{featuredMilestoneCount} Milestones Completed</span>
								<span>{daysUntilEnd === null ? "—" : daysUntilEnd >= 0 ? `${daysUntilEnd} days left` : "Past deadline"}</span>
							</div>
							<a className="ctm-quest-details-button" href={featuredQuest?.id ? `/client-quest-board/${encodeURIComponent(featuredQuest.id)}` : "/client-quest-board"}>View Quest Details</a>
						</article>
						<section className="ctm-activity-panel" aria-labelledby="ctm-activity-title">
							<div className="ctm-panel-heading">
								<h2 id="ctm-activity-title">Recent Activity</h2>
								<span className="ctm-period-label">Last 7 days</span>
								<button
									type="button"
									onClick={handleOpenAllActivities}
									style={{ marginLeft: "auto", background: "none", border: 0, padding: 0, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "2px", font: "inherit", fontSize: "12px", fontWeight: 600, color: "#103ca4" }}
								>
									View All <ChevronRight size={13} />
								</button>
							</div>
							<div className="ctm-activity-list">
								{recentActivities.length ? recentActivities.map((activity, index) => (
									<article className="ctm-activity-row" key={activity.id || `${activity.title || activity.message || "activity"}-${index}`}>
										<span className="ctm-activity-icon ctm-activity-violet">
											<Activity size={15} />
										</span>
										<span className="ctm-activity-copy">
											<strong>{activity.title || activity.message || activity.description || activity.action || "Quest activity"}</strong>
											<small>{(activity.created_at || activity.timestamp) ? new Date(activity.created_at || activity.timestamp).toLocaleDateString() : activity.time || ""}</small>
										</span>
									</article>
								)) : <p>No recent activity available.</p>}
							</div>
						</section>
						<section className="ctm-milestone-overview" aria-labelledby="ctm-overview-title">
							<h2 id="ctm-overview-title">Milestones Overview</h2>
							<div className="ctm-overview-content">
								<div
									className="ctm-donut-chart"
									style={{ "--ctm-completed": `${overviewCompletedPercent}%`, "--ctm-in-progress": `${overviewInProgressPercent}%` }}
									role="img"
									aria-label={`${overviewCompletedCount} completed, ${overviewInProgressCount} in progress, ${overviewPendingCount} pending`}
								>
									<span><small>Completed</small><strong>{overviewCompletedPercent}%</strong></span>
								</div>
								<ul className="ctm-chart-legend">
									<li><i className="ctm-legend-completed" /><span>Completed<strong>{overviewCompletedCount} ({overviewCompletedPercent}%)</strong></span></li>
									<li><i className="ctm-legend-progress" /><span>In Progress<strong>{overviewInProgressCount} ({overviewInProgressPercent}%)</strong></span></li>
									<li><i className="ctm-legend-pending" /><span>Pending<strong>{overviewPendingCount} ({overviewPendingPercent}%)</strong></span></li>
								</ul>
							</div>
							<p className="ctm-overview-note">Milestone progress updates as you review submissions.</p>
						</section>
					</div>
				)}

				{/* ── Approved Milestones Table (Page 4) ────────────────────── */}
				{milestonesApproved ? (
					<section className="ctm-milestone-table-panel" aria-labelledby="ctm-table-title">
						<div className="ctm-table-heading">
							<div>
								<h2 id="ctm-table-title">Milestones of This Active Quest</h2>
								<p>Key deliverable stages defined by the client for this quest.</p>
							</div>
							<button
								className={`ctm-refresh-button${isRefreshing ? " is-refreshing" : ""}`}
								type="button"
								onClick={handleApprovedTableRefresh}
								disabled={isRefreshing}
							>
								<span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}><span style={{ visibility: isRefreshing ? "hidden" : "visible", display: "inline-flex", alignItems: "center", gap: "4px" }}><RefreshCw size={12} /> Refresh</span>{isRefreshing && <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}><Loader size={14} /></span>}</span>
							</button>
						</div>
						<div className="ctm-table-scroll ctm-approved-milestone-scroll" role="region" aria-label="Approved milestones table" tabIndex="0">
							<table className="ctm-milestone-table">
								<thead>
									<tr>
										<th scope="col">Sr No.</th>
										<th scope="col">Milestones Names</th>
										<th scope="col">Status</th>
										<th scope="col">Progress</th>
										<th scope="col">Start Date</th>
										<th scope="col">End Date</th>
										<th scope="col">View File</th>
										<th scope="col">Actions</th>
									</tr>
								</thead>
								<tbody>
										{currentMilestones.map((milestone, index) => (
										<tr key={milestone.id}>
												<td>{String(index + 1).padStart(2, "0")}</td>
											<td className="ctm-milestone-name">{milestone.title}</td>
											<td>
								<span className={`ctm-table-status ${
									approvedMilestoneIds.includes(milestone.id) || localApprovedIds.includes(milestone.id) || isMilestoneApprovedStatus(milestone.status)
										? "ctm-status-approved"
										: String(milestone.status).toLowerCase() === "revision requested"
											? "ctm-status-revision-requested"
											: String(milestone.status).toLowerCase() === "pending"
												? "ctm-status-pending"
												: String(milestone.status).toLowerCase() === "completed"
													? "ctm-status-completed"
													: "ctm-status-in-progress"
								}`}>
													{approvedMilestoneIds.includes(milestone.id) || localApprovedIds.includes(milestone.id) || isMilestoneApprovedStatus(milestone.status)
														? "Approved"
														: milestone.status}
												</span>
											</td>
											<td>
												<span className="ctm-table-progress-value">
													{approvedMilestoneIds.includes(milestone.id) || localApprovedIds.includes(milestone.id) || isMilestoneApprovedStatus(milestone.status) ? 100 : Number(milestone.progress ?? milestone.progress_percent ?? (String(milestone.status).toLowerCase() === "completed" ? 100 : 0))}%
												</span>
												<span className="ctm-table-progress-track">
													<i style={{ width: `${approvedMilestoneIds.includes(milestone.id) || localApprovedIds.includes(milestone.id) || isMilestoneApprovedStatus(milestone.status) ? 100 : Number(milestone.progress ?? milestone.progress_percent ?? (String(milestone.status).toLowerCase() === "completed" ? 100 : 0))}%` }} />
												</span>
											</td>
											<td>{milestone.startDate}</td>
											<td>{milestone.endDate}</td>
											<td>
												<button className="ctm-view-file-button" type="button" aria-label={`View ${milestone.title} file`}>
													<Eye size={13} />
												</button>
											</td>
											<td>
												<div className="ctm-row-actions">
													<button
														className="ctm-row-secondary-button"
														onClick={() => (onRequestForChange ? onRequestForChange(milestone) : handleRequestRevision(milestone))}
														type="button"
													>
														Request For Change
													</button>
													{approvedMilestoneIds.includes(milestone.id) || localApprovedIds.includes(milestone.id) || isMilestoneApprovedStatus(milestone.status) ? (
														<button
															className="ctm-row-cancel-approval-button"
															onClick={() => (onCancelApproval ? onCancelApproval(milestone) : handleLocalCancelApproval(milestone))}
															type="button"
														>
															Cancel Approval
														</button>
													) : Number(milestone.progress ?? milestone.progress_percent ?? (String(milestone.status).toLowerCase() === "completed" ? 100 : 0)) >= 100 ? (
														<button
															className="ctm-row-primary-button"
															onClick={() => onApproveMilestone?.(milestone)}
															type="button"
														>
															Approve
														</button>
													) : null}
													<button
														className="ctm-row-primary-button"
														onClick={() => handleViewTasks(milestone)}
														type="button"
													>
														View Tasks
													</button>
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</section>
				) : !isQuestListView && (
					<section className={`ctm-no-milestones-panel${isQuestReviewView ? " has-pending-milestones" : ""}`} aria-labelledby="ctm-no-milestones-title">
						{isQuestReviewView ? (
							<div className="ctm-inline-submitted-milestones" aria-label="Submitted milestones for this quest">
								<div className="vs-header">
									<div className="vs-header-icon-box"><FileText size={20} strokeWidth={2.2} aria-hidden="true" /></div>
									<div className="vs-header-copy"><h2 id="ctm-no-milestones-title">Review Milestones ({milestoneTotal || currentMilestones.length})</h2></div>
									<button
										className={`ctm-refresh-button${isRefreshing ? " is-refreshing" : ""}`}
										type="button"
										onClick={handleReviewMilestonesRefresh}
										disabled={isRefreshing}
										style={{ marginLeft: "auto" }}
									>
										<span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}><span style={{ visibility: isRefreshing ? "hidden" : "visible", display: "inline-flex", alignItems: "center", gap: "4px" }}><RefreshCw size={12} /> Refresh</span>{isRefreshing && <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}><Loader size={14} /></span>}</span>
									</button>
								</div>
								{isReviewLoading && (
									<div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 0" }} role="status">
										<Loader size={36} />
										<p className="ctm-milestone-state" style={{ margin: 0 }}>Loading milestones for {selectedQuest?.title || "this quest"}…</p>
									</div>
								)}
								{reviewError && <p className="ctm-milestone-state" role="alert">{reviewError}</p>}
								{milestoneActionError && <p className="ctm-milestone-state" role="alert">{milestoneActionError}</p>}
								{!isReviewLoading && !reviewError && currentMilestones.length === 0 && <p className="ctm-milestone-state">No milestones have been returned for this quest yet.</p>}
								{!isReviewLoading && !reviewError && [...currentMilestones]
									.sort((a, b) => Number(a.order_index ?? 0) - Number(b.order_index ?? 0))
									.map((milestone, index) => (
										<article className="vs-card" key={milestone.id || `${milestone.title}-${index}`}>
											<div className="vs-card-top-row">
												<GripVertical size={15} className="vs-grip-icon" aria-hidden="true" />
												<span className="vs-num-badge">{String(index + 1).padStart(2, "0")}</span>
												<div className="vs-title-box" title={milestone.title}>{milestone.title || "Untitled milestone"}</div>
												<div className="vs-meta-right">
													<span className="vs-date"><CalendarDays size={13} aria-hidden="true" />Start Date : {milestone.startDate || milestone.start_date || "—"}</span>
													<span className="vs-date"><CalendarDays size={13} aria-hidden="true" />End Date : {milestone.endDate || milestone.due_date || "—"}</span>
													{(milestone.durationDays || milestone.due_days) && <span className="vs-days-pill">{milestone.durationDays || milestone.due_days} days</span>}
													<strong className="vs-budget">{formatMilestoneAmount(milestone)}</strong>
												</div>
											</div>
											<p className="vs-desc-box">{milestone.description || "No description provided."}</p>
											<div className="vs-deliverables">
												{Number(milestone.task_count) > 0 ? <span className="vs-deliv-chip">{milestone.task_count} tasks</span> : <span className="vs-deliv-chip">No deliverables listed</span>}
											</div>
											<div className="vs-actions">
											<button type="button" className="vs-btn-revision" onClick={() => handleRequestRevision(milestone)}><Send size={13} className="vs-send-icon" aria-hidden="true" />Request for Revision</button>
												{approvedMilestoneIds.includes(milestone.id) || localApprovedIds.includes(milestone.id) || isMilestoneApprovedStatus(milestone.status) || Boolean(milestone.agreed_at)
													? (
														<>
															<button type="button" className="vs-btn-approve is-approved" onClick={() => (onCancelApproval ? onCancelApproval(milestone) : handleLocalCancelApproval(milestone))}><X size={13} aria-hidden="true" /><span>Cancel Approval</span></button>
															<button type="button" className="vs-btn-approve" onClick={() => setShowApprovedMilestonesPage(true)}><span>Approved Milestones</span><ChevronRight size={14} aria-hidden="true" /></button>
														</>
													)
												: <button type="button" className="vs-btn-approve" onClick={() => onApproveMilestone ? onApproveMilestone(milestone) : handleLocalApprove(milestone.id)}><CircleCheck size={14} aria-hidden="true" /><span>Approve Milestones</span></button>}
											</div>
										</article>
									))}
							</div>
						) : (
							<span className="ctm-no-milestones-icon" aria-hidden="true">
								<ClipboardList size={42} strokeWidth={1.5} />
							</span>
						)}
						{!isQuestReviewView && (
							<>
								<h2 id="ctm-no-milestones-title">
									{isQuestReviewView ? "Milestones Pending Your Approval" : "No Milestones Created Yet"}
								</h2>
								<p>
									{isQuestReviewView
										? reviewError || "No milestones have been returned for this quest yet."
										: <>Milestones haven’t been created yet. Once the freelancer submits them,<br className="ctm-desktop-break" /> approved milestones will appear here for progress tracking and status updates.</>}
								</p>
							</>
						)}
					</section>
				)}

				{/* ── Bottom Section (Quick Access & Need Help) ─────────────── */}
				<section className="ctm-quick-access" aria-label="Quick access and help">
					<div className="ctm-quick-links-panel">
						<h2>Quick Access</h2>
						<div className="ctm-quick-links-grid">
							{quickLinks.map(({ title, detail, href, Icon, color }) => (
								<a className="ctm-quick-link" href={href} key={title}>
									<span className={`ctm-quick-link-icon ctm-quick-${color}`}>
										<Icon size={18} strokeWidth={1.8} />
									</span>
									<strong>{title}</strong>
									<small>{detail}</small>
								</a>
							))}
						</div>
					</div>
					<aside className="ctm-help-panel">
						<span className="ctm-help-icon">
							<Headphones size={20} strokeWidth={1.8} />
						</span>
						<h2>Need Help?</h2>
						<p>Facing an issue with this quest?</p>
						<a href="/client-help-support">Contact Support</a>
					</aside>
				</section>
			</div>
			{/* ── View Tasks Modal — Reusable Component matching Figma (659x300, 20px radius) ── */}
			<RequestForRevisionModal
				isOpen={Boolean(revisionMilestone)}
				onClose={() => { setRevisionMilestone(null); setRevisionError(""); }}
				milestone={revisionMilestone}
				submitError={revisionError}
				onSubmitRevision={async ({ milestone, notes }) => {
					setRevisionError("");
					try {
						const questId = milestone?.quest_id || featuredQuest?.id || selectedQuest?.id;
						const response = await requestQuestMilestoneRevision(questId, milestone?.id, { note: notes });
						const updated = response?.data ?? response;
						if (milestone?.id) {
							setLoadedMilestones((items) => items.map((item) => item.id === milestone.id
								? { ...item, status: updated?.status || "Revision Requested" }
								: item));
							setLocalApprovedIds((ids) => ids.filter((id) => id !== milestone.id));
						}
						setRevisionMilestone(null);
						setIsRevisionSent(true);
						refreshMetrics();
					} catch (error) {
						setRevisionError(error?.message || "Couldn't send revision request.");
					}
				}}
			/>
			<RevisionSuccessModal isOpen={isRevisionSent} onClose={() => setIsRevisionSent(false)} />
			<ViewTasksModal
				isOpen={Boolean(viewTasksMilestone)}
				onClose={closeViewTasks}
				milestone={viewTasksMilestone}
			/>
			{isAllActivitiesOpen && (
				<div className="vtm-backdrop" onClick={() => setIsAllActivitiesOpen(false)} role="presentation">
					<div className="vtm-wrapper" onClick={(e) => e.stopPropagation()}>
						<button
							type="button"
							className="vtm-close-btn"
							onClick={() => setIsAllActivitiesOpen(false)}
							aria-label="Close all activities"
						>
							<X size={20} strokeWidth={2.5} />
						</button>
						<section className="vtm-card" role="dialog" aria-modal="true" aria-label="All Quest Activities" style={{ padding: "24px", maxHeight: "70vh", overflowY: "auto" }}>
							<h2 style={{ margin: "0 0 14px", fontSize: "18px", fontWeight: 700, color: "#111827" }}>All Quest Activity</h2>
							{isLoadingAllActivities ? (
								<div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "16px 0" }} role="status">
									<Loader size={36} />
									<p style={{ margin: 0 }}>Loading activities…</p>
								</div>
							) : allActivitiesError ? (
								<p role="alert">{allActivitiesError}</p>
							) : allActivities.length === 0 ? (
								<p>No activity available for this quest.</p>
							) : (
								<div className="ctm-activity-list">
									{allActivities.map((activity, index) => (
										<article className="ctm-activity-row" key={activity.id || `${activity.title || activity.message || "all-activity"}-${index}`}>
											<span className="ctm-activity-icon ctm-activity-violet">
												<Activity size={15} />
											</span>
											<span className="ctm-activity-copy">
												<strong>{activity.title || activity.message || activity.description || activity.action || "Quest activity"}</strong>
												<small>{(activity.created_at || activity.timestamp) ? new Date(activity.created_at || activity.timestamp).toLocaleDateString() : activity.time || ""}</small>
											</span>
										</article>
									))}
								</div>
							)}
						</section>
					</div>
				</div>
			)}
			{/* ── View Submitted Milestones Modal (Fallback/Direct) ─────── */}
			<ViewSubmittedMilestonesModal
				isOpen={isLocalReviewOpen}
				onClose={closeReviewModal}
				questTitle={selectedQuest?.title}
				milestones={loadedMilestones}
				isLoading={isReviewLoading}
				error={reviewError}
				total={milestoneTotal}
				approvedMilestoneIds={localApprovedIds}
				onApprove={handleLocalApprove}
				onRequestRevision={() => setIsLocalReviewOpen(false)}
			/>
		</>
	);
	return standalone ? (
		<TaskManagementLayout containerClass="ctm-task-management-shell ctm-full-width-task-shell">
			{activeQuestContent}
		</TaskManagementLayout>
	) : activeQuestContent;
}

const FIGMA_REFERENCE_TASKS = [
	{ id: 1, name: "Gathere Requirements", startDate: "Today", endDate: "Today", status: "Completed" },
	{ id: 2, name: "Create Project Plan", startDate: "Tomorrow", endDate: "Tomorrow", status: "Completed" },
	{ id: 3, name: "Confirm Scope", startDate: "4 Aug 2026", endDate: "4 Aug 2026", status: "Completed" },
];

function formatTaskDate(value) {
	if (!value) return "—";
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? String(value)
		: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTaskStatus(status) {
	const normalized = String(status || "").toLowerCase().replace(/[_-]+/g, " ").trim();
	if (normalized === "completed" || normalized === "done") return "Completed";
	if (normalized === "in progress") return "In Progress";
	if (normalized === "pending" || normalized === "todo" || normalized === "to do") return "Pending";
	return status ? String(status) : "Pending";
}

function mapApiTask(task, index) {
	return {
		id: task.id || task.task_id || `task-${index}`,
		name: task.name || task.title || task.task_name || task.description || "Untitled Task",
		startDate: formatTaskDate(task.startDate || task.start_date),
		endDate: formatTaskDate(task.endDate || task.end_date || task.due_date),
		status: formatTaskStatus(task.status),
	};
}

export function ViewTasksModal({ isOpen, onClose, milestone }) {
	const [fetchedTasks, setFetchedTasks] = useState([]);
	const [isLoadingTasks, setIsLoadingTasks] = useState(false);
	const [tasksError, setTasksError] = useState("");

	useEffect(() => {
		if (!isOpen) return;

		const handleKeyDown = (e) => {
			if (e.key === "Escape") onClose?.();
		};

		const originalOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		window.addEventListener("keydown", handleKeyDown);

		return () => {
			document.body.style.overflow = originalOverflow;
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [isOpen, onClose]);

	useEffect(() => {
		if (!isOpen || !milestone?.id) return;
		if (typeof milestone.id !== "string") {
			setFetchedTasks(Array.isArray(milestone.tasks) ? milestone.tasks : []);
			setTasksError("");
			setIsLoadingTasks(false);
			return;
		}
		let cancelled = false;
		setIsLoadingTasks(true);
		setTasksError("");
		setFetchedTasks([]);
		apiClient
			.get(`/v1/client/task-management/milestones/${encodeURIComponent(milestone.id)}/tasks`)
			.then((response) => {
				if (cancelled) return;
				const data = response?.data ?? response;
				const rawTasks = Array.isArray(data?.tasks)
					? data.tasks
					: Array.isArray(data)
						? data
						: [];
				setFetchedTasks(rawTasks.map(mapApiTask));
			})
			.catch((error) => {
				if (cancelled) return;
				setTasksError(error?.message || "Couldn't load tasks for this milestone.");
			})
			.finally(() => {
				if (!cancelled) setIsLoadingTasks(false);
			});
		return () => {
			cancelled = true;
		};
	}, [isOpen, milestone?.id, milestone?.tasks]);

	if (!isOpen || !milestone) return null;

	const tasks = typeof milestone.id === "string"
		? fetchedTasks
		: (milestone.tasks && milestone.tasks.length > 0 ? milestone.tasks : FIGMA_REFERENCE_TASKS);

	return (
		<div className="vtm-backdrop" onClick={onClose} role="presentation">
			<div className="vtm-wrapper" onClick={(e) => e.stopPropagation()}>
				{/* 48px Circular Close Button centered horizontally above popup matching Figma */}
				<button
					type="button"
					className="vtm-close-btn"
					onClick={onClose}
					aria-label="Close tasks view"
				>
					<X size={20} strokeWidth={2.5} />
				</button>

				{/* Main Popup Container: 659px x 300px, 20px radius */}
				<section
					className="vtm-card"
					role="dialog"
					aria-modal="true"
					aria-label={`Tasks for ${milestone.title || "Milestone"}`}
				>
					<table className="vtm-table">
						<thead>
							<tr>
								<th scope="col" className="vtm-th-sr">Sr No.</th>
								<th scope="col" className="vtm-th-name">Tasks Name</th>
								<th scope="col" className="vtm-th-date">Start Date</th>
								<th scope="col" className="vtm-th-date">End Date</th>
								<th scope="col" className="vtm-th-status">Status</th>
							</tr>
						</thead>
						<tbody>
							{isLoadingTasks ? (
								<tr>
									<td colSpan={5} className="vtm-td-name">
										<div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0" }}>
											<Loader size={36} />
											<span>Loading tasks…</span>
										</div>
									</td>
								</tr>
							) : tasksError ? (
								<tr>
									<td colSpan={5} className="vtm-td-name">{tasksError}</td>
								</tr>
							) : tasks.length === 0 ? (
								<tr>
									<td colSpan={5} className="vtm-td-name">No tasks found for this milestone.</td>
								</tr>
							) : (
								tasks.map((task, idx) => {
									const normalizedStatus = String(task.status || "").toLowerCase();
									const isCompleted = normalizedStatus === "completed";
									const isInProgress = normalizedStatus === "in progress";
									const isPending = normalizedStatus === "pending";

									const statusClass = isCompleted
										? "vtm-status-completed"
										: isInProgress
											? "vtm-status-in-progress"
											: isPending
												? "vtm-status-pending"
												: "vtm-status-default";

									return (
										<tr key={task.id || idx}>
											<td className="vtm-td-sr">{idx + 1}</td>
											<td className="vtm-td-name">{task.name}</td>
											<td className="vtm-td-date">{task.startDate}</td>
											<td className="vtm-td-date">{task.endDate}</td>
											<td className="vtm-td-status">
												<span className={`vtm-status-badge ${statusClass}`}>
													{task.status}
												</span>
											</td>
										</tr>
									);
								})
							)}
						</tbody>
					</table>
				</section>
			</div>
		</div>
	);
}

export function ViewSubmittedMilestonesModal({
	isOpen,
	onClose,
	questTitle,
	milestones = [],
	total,
	isLoading = false,
	error = "",
	approvedMilestoneIds = [],
	onApprove,
	onRequestRevision,
}) {
	if (!isOpen) return null;

	return (
		<div className="vs-backdrop" onClick={onClose} role="presentation">
			<div className="vs-modal-container" onClick={(e) => e.stopPropagation()}>
				{/* Circular floating close button centered directly above top edge of modal */}
				<button
					className="vs-close-btn"
					type="button"
					onClick={onClose}
					aria-label="Close milestone review"
				>
					<X size={20} strokeWidth={2.4} />
				</button>

				<section
					className="vs-modal-card"
					role="dialog"
					aria-modal="true"
					aria-labelledby="vs-modal-title"
					onKeyDown={(e) => {
						if (e.key === "Escape") onClose();
					}}
				>
					{/* Modal Header */}
					<div className="vs-header">
						<div className="vs-header-icon-box">
							<FileText size={18} strokeWidth={2.2} />
						</div>
						<div className="vs-header-copy">
							<h2 id="vs-modal-title">Review Milestones ({total ?? milestones.length})</h2>
							{questTitle && <p className="vs-quest-title">{questTitle}</p>}
						</div>
					</div>

					{/* Milestones List */}
					<div className="vs-list">
						{isLoading ? <p role="status">Loading this quest’s milestones…</p>
							: error ? <p role="alert">{error}</p>
								: milestones.length === 0 ? <p>No submitted milestones found for this quest.</p>
									: milestones.map((milestone, idx) => {
							const isApproved = approvedMilestoneIds.includes(milestone.id) || isMilestoneApprovedStatus(milestone.status);
				const deliverables = Array.isArray(milestone.deliverables)
					? milestone.deliverables
					: typeof milestone.deliverables === "string"
						? milestone.deliverables.split(/\n|,/).map((item) => item.trim()).filter(Boolean)
						: [];

							return (
								<article key={milestone.id} className="vs-card">
									{/* Card Top Row */}
									<div className="vs-card-top-row">
										<GripVertical size={15} className="vs-grip-icon" aria-hidden="true" />
						<span className="vs-num-badge">{String(idx + 1).padStart(2, "0")}</span>

										<div className="vs-title-box">
							{milestone.title}
										</div>

										<div className="vs-meta-right">
											<span className="vs-date">
												<CalendarDays size={13} aria-hidden="true" />
												Start Date : {milestone.startDate}
											</span>
											<span className="vs-date">
												<CalendarDays size={13} aria-hidden="true" />
												End Date : {milestone.endDate}
											</span>
							{milestone.durationDays && <span className="vs-days-pill">{milestone.durationDays} days</span>}
											<strong className="vs-budget">{milestone.budget}</strong>
										</div>
									</div>

									{/* Card Description */}
									<p className="vs-desc-box">
						{milestone.description}
									</p>

									{/* Deliverables Chips */}
									<div className="vs-deliverables">
						{deliverables.length > 0 ? deliverables.map((deliverable, deliverableIndex) => (
							<span className="vs-deliv-chip" key={`${milestone.id}-deliverable-${deliverableIndex}`}>
								• T{deliverableIndex + 1}. {typeof deliverable === "string" ? deliverable : deliverable.title || deliverable.name || deliverable.description || `Deliverable ${deliverableIndex + 1}`}
							</span>
						)) : Number(milestone.task_count) > 0
							? <span className="vs-deliv-chip">{milestone.task_count} tasks</span>
							: <span className="vs-deliv-chip">No deliverables listed</span>}
						{Number(milestone.revision_count) > 0 && (
							<span className="vs-deliv-chip">{milestone.revision_count} revisions</span>
						)}
									</div>

									{/* Action Buttons */}
									<div className="vs-actions">
										<button
											type="button"
											className="vs-btn-revision"
											onClick={() => onRequestRevision?.(milestone)}
										>
											<Send size={13} className="vs-send-icon" aria-hidden="true" />
											Request for Revision
										</button>
										<button
											type="button"
											className={`vs-btn-approve${isApproved ? " is-approved" : ""}`}
											onClick={() => onApprove?.(milestone.id)}
											aria-pressed={isApproved}
										>
											{isApproved ? (
												<>
													<X size={13} strokeWidth={2.4} aria-hidden="true" />
													<span>Cancel Approval</span>
												</>
											) : (
												<>
													<CircleCheck size={14} aria-hidden="true" />
													<span>Approve Milestones</span>
												</>
											)}
										</button>
									</div>
								</article>
							);
						})}
					</div>
				</section>
			</div>
		</div>
	);
}

const REVISION_DATE_PATTERN = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/(\d{4})$/;

function formatRevisionDate(value) {
	if (!value || value === "—") return "";
	const trimmed = String(value).trim();
	if (REVISION_DATE_PATTERN.test(trimmed)) return trimmed;
	const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
	if (isoMatch) {
		return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
	}
	const parsed = new Date(trimmed);
	if (Number.isNaN(parsed.getTime())) return "";
	const dd = String(parsed.getDate()).padStart(2, "0");
	const mm = String(parsed.getMonth() + 1).padStart(2, "0");
	const yyyy = parsed.getFullYear();
	return `${dd}/${mm}/${yyyy}`;
}

function isValidRevisionDateFormat(value) {
	const trimmed = String(value || "").trim();
	const match = REVISION_DATE_PATTERN.exec(trimmed);
	if (!match) return false;
	const day = Number(match[1]);
	const month = Number(match[2]);
	const year = Number(match[3]);
	const parsed = new Date(year, month - 1, day);
	return (
		parsed.getFullYear() === year &&
		parsed.getMonth() === month - 1 &&
		parsed.getDate() === day
	);
}

export function RequestForRevisionModal({
	isOpen,
	onClose,
	milestone,
	onSubmitRevision,
	submitError = "",
}) {
	const [title, setTitle] = useState("");
	const [budget, setBudget] = useState("");
	const [startDate, setStartDate] = useState("");
	const [endDate, setEndDate] = useState("");
	const [description, setDescription] = useState("");
	const [notes, setNotes] = useState("");
	const [attachedFile, setAttachedFile] = useState(null);
	const [hasSubmitted, setHasSubmitted] = useState(false);
	const fileInputRef = useRef(null);

	useEffect(() => {
		if (milestone) {
			setTitle(milestone.title || "");
			setBudget(milestone.budget || "");
			setStartDate(formatRevisionDate(milestone.start_date || milestone.startDate));
			setEndDate(formatRevisionDate(milestone.due_date || milestone.endDate));
			setDescription(milestone.description || "");
			setNotes("");
			setAttachedFile(null);
			setHasSubmitted(false);
		}
	}, [milestone]);

	if (!isOpen || !milestone) return null;

	const handleFileChange = (e) => {
		const file = e.target.files?.[0];
		if (file) {
			setAttachedFile(file);
		}
	};

	const handleUploadClick = () => {
		fileInputRef.current?.click();
	};

	const handleRemoveFile = (e) => {
		e.stopPropagation();
		setAttachedFile(null);
		if (fileInputRef.current) {
			fileInputRef.current.value = "";
		}
	};

	const isStartDateValid = isValidRevisionDateFormat(startDate);
	const isEndDateValid = isValidRevisionDateFormat(endDate);
	const areDatesValid = isStartDateValid && isEndDateValid;
	const isSendEnabled = notes.trim().length >= 5 && areDatesValid;

	const handleSubmit = (e) => {
		e.preventDefault();
		setHasSubmitted(true);
		if (!areDatesValid || notes.trim().length < 5) {
			return;
		}
		onSubmitRevision?.({
			milestone,
			title,
			budget,
			startDate: startDate.trim(),
			endDate: endDate.trim(),
			description,
			notes: notes.trim(),
			file: attachedFile,
		});
	};

	return (
		<div className="rfr-backdrop" onClick={onClose} role="presentation">
			<div className="rfr-wrapper" onClick={(e) => e.stopPropagation()}>
				{/* Circular Close Button centered above modal */}
				<button
					type="button"
					className="rfr-close-btn"
					onClick={onClose}
					aria-label="Close revision request"
				>
					<X size={20} strokeWidth={2.4} />
				</button>

				<section
					className="rfr-modal"
					role="dialog"
					aria-modal="true"
					aria-labelledby="rfr-title"
					onKeyDown={(e) => {
						if (e.key === "Escape") onClose();
					}}
				>
					{/* Heading */}
					<h2 id="rfr-title" className="rfr-heading">
						Request For Revision
					</h2>
					{(submitError || milestone?.actionError) && (
						<p className="rfr-validation-error" role="alert">{submitError || milestone?.actionError}</p>
					)}

					{/* Introductory Text */}
					<p className="rfr-intro">
						Add your feedback or changes needed for this milestone so the freelancer can revise accordingly.
					</p>

					<form className="rfr-form" onSubmit={handleSubmit}>
						{/* Field 1: Milestone Title */}
						<div className="rfr-field-group">
							<label className="rfr-label">Milestone Title</label>
							<input
								type="text"
								className="rfr-input rfr-input-grey"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								required
							/>
						</div>

						{/* Field 2: Budget */}
						<div className="rfr-field-group">
							<label className="rfr-label">Budget</label>
							<input
								type="text"
								className="rfr-input rfr-input-grey"
								value={budget}
								onChange={(e) => setBudget(e.target.value)}
								required
							/>
						</div>

						{/* Field 3: Start Date and End Date Side-by-Side */}
						<div className="rfr-dates-row">
							<div className="rfr-field-group rfr-date-col">
								<label className="rfr-label">Start Date (DD/MM/YYYY)</label>
								<div className="rfr-date-input-wrap">
									<input
										type="text"
										className="rfr-input rfr-input-white"
										placeholder="DD/MM/YYYY"
										value={startDate}
										onChange={(e) => setStartDate(e.target.value)}
									/>
									<input
										type="date"
										aria-label="Pick start date"
										onClick={(e) => e.currentTarget.showPicker?.()}
										onChange={(e) => {
											if (e.target.value) setStartDate(formatRevisionDate(e.target.value));
										}}
										style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "32px", opacity: 0, cursor: "pointer" }}
									/>
									<CalendarDays size={18} className="rfr-cal-icon" aria-hidden="true" />
								</div>
							</div>

							<div className="rfr-field-group rfr-date-col">
								<label className="rfr-label">End Date (DD/MM/YYYY)</label>
								<div className="rfr-date-input-wrap">
									<input
										type="text"
										className="rfr-input rfr-input-white"
										placeholder="DD/MM/YYYY"
										value={endDate}
										onChange={(e) => setEndDate(e.target.value)}
									/>
									<input
										type="date"
										aria-label="Pick end date"
										onClick={(e) => e.currentTarget.showPicker?.()}
										onChange={(e) => {
											if (e.target.value) setEndDate(formatRevisionDate(e.target.value));
										}}
										style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "32px", opacity: 0, cursor: "pointer" }}
									/>
									<CalendarDays size={18} className="rfr-cal-icon" aria-hidden="true" />
								</div>
							</div>
						</div>
						{((startDate.trim() && !isStartDateValid) || (endDate.trim() && !isEndDateValid) || (hasSubmitted && !areDatesValid)) && (
							<p className="rfr-validation-error" role="alert">
								Enter Start Date and End Date in DD/MM/YYYY format (e.g. 29/11/2026).
							</p>
						)}

						{/* Field 4: Description (Optional) */}
						<div className="rfr-field-group">
							<label className="rfr-label">Description(Optional)</label>
							<input
								type="text"
								className="rfr-input rfr-input-grey rfr-desc-input"
								value={description}
								onChange={(e) => setDescription(e.target.value)}
							/>
						</div>

						{/* Field 5: Attach File */}
						<div className="rfr-field-group">
							<label className="rfr-label">
								Attach File{" "}
								<span className="rfr-helper-text">
									(You can attach the screenshot that you want to change)
								</span>
							</label>

							<div
								className="rfr-upload-card"
								onClick={handleUploadClick}
								role="button"
								tabIndex={0}
								onKeyDown={(e) => {
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault();
										handleUploadClick();
									}
								}}
							>
								<div className="rfr-upload-icon-box">
									<FileText size={18} />
								</div>
								<div className="rfr-upload-copy">
									<strong className="rfr-upload-title">
										{attachedFile ? attachedFile.name : "Click To Upload"}
									</strong>
									<span className="rfr-upload-subtitle">
										{attachedFile
											? `${(attachedFile.size / 1024).toFixed(1)} KB`
											: "SVG, PNG, JPG"}
									</span>
								</div>
								<div className="rfr-upload-action">
									{attachedFile ? (
										<button
											type="button"
											className="rfr-remove-file-btn"
											onClick={handleRemoveFile}
											aria-label="Remove attached file"
										>
											<X size={15} />
										</button>
									) : (
										<MoreVertical size={18} className="rfr-more-icon" />
									)}
								</div>

								<input
									ref={fileInputRef}
									type="file"
									style={{ display: "none" }}
									accept=".svg,.png,.jpg,.jpeg"
									onChange={handleFileChange}
								/>
							</div>
							{hasSubmitted && !attachedFile && (
								<p className="rfr-validation-error">
									Please attach a file (screenshot or document) to request revision.
								</p>
							)}
						</div>

						{/* Field 6: Notes / Remarks */}
						<div className="rfr-field-group">
							<label className="rfr-label">Notes / Remarks</label>
							<textarea
								className={`rfr-textarea ${hasSubmitted && !notes.trim() ? "rfr-input-invalid" : ""}`}
								value={notes}
								onChange={(e) => setNotes(e.target.value)}
								placeholder="Describe the revisions you'd like..."
								rows={2}
							/>
							{hasSubmitted && !notes.trim() && (
								<p className="rfr-validation-error">
									Please describe the revisions needed before submitting.
								</p>
							)}
						</div>

						{/* Bottom Action Buttons */}
						<div className="rfr-actions">
							<button
								type="button"
								className="rfr-cancel-btn"
								onClick={onClose}
							>
								Cancel
							</button>
							<button
								type="submit"
								className={`rfr-submit-btn ${!isSendEnabled ? "rfr-btn-disabled" : ""}`}
								disabled={!isSendEnabled}
								title={!isSendEnabled ? "Please attach a file and add notes/remarks to send revision request" : "Send Revision Request"}
							>
								<Send size={14} className="rfr-send-icon" />
								<span>Send Revision Request</span>
							</button>
						</div>
						{submitError && <p role="alert" className="ctm-milestone-state">{submitError}</p>}
					</form>
				</section>
			</div>
		</div>
	);
}

export function RevisionSuccessModal({ isOpen, onClose }) {
	useEffect(() => {
		if (!isOpen) return;
		const handleKeyDown = (e) => {
			if (e.key === "Escape") onClose?.();
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [isOpen, onClose]);

	if (!isOpen) return null;

	return (
		<div className="rsm-backdrop" onClick={onClose} role="presentation">
			<section
				className="rsm-modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby="rsm-title"
				onClick={(e) => e.stopPropagation()}
			>
				{/* Modal Heading — 18px SF Pro Semibold */}
				<h2 id="rsm-title" className="rsm-title">
					Revision Request Sent Successfully
				</h2>

				{/* Thin Horizontal Divider Spanning Most of Popup Width */}
				<div className="rsm-divider" />

				{/* Centered Green Success Icon */}
				<div className="rsm-icon-container">
					<div className="rsm-green-circle" aria-hidden="true">
						<Check size={48} strokeWidth={3.8} className="rsm-check-icon" />
					</div>
				</div>

				{/* Two-Line Success Message — exactly 2 lines */}
				<div className="rsm-desc">
					<p className="rsm-desc-line">Your request for milestone revision has been sent to the freelancer.</p>
					<p className="rsm-desc-line">They will review your feedback and update the milestone accordingly.</p>
				</div>
			</section>
		</div>
	);
}
