import React, { useEffect, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useDispatch } from "react-redux";
import { DashboardLayout, Cards, PrimaryButton, SecondaryButton, TextInput } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { APP_STRINGS } from "@/constants/string";
import { showSnackbar } from "@/store";
import { apiClient } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import "./guildhall.css";
import "./commentsection.css";
import CreatePostModal from "./CreatePostModal";
import HallsModal from "./HallsModal";
import CommentSection from "./CommentSection";
import TechGuildLoader from "./TechGuildLoader";
import { COLORS } from "@/constants";

const G = APP_STRINGS.GUILD_HALL;

const CHIP_FORMAT = {
  "photo-media": "photo",
  "ask-a-question": "question",
  "share-a-project": "project",
  "create-a-poll": "poll",
  "share-a-resource": null,
};

const DEFAULT_COMMENTS_POST = "first-freelance-project";

// Deep links (search params, so they work on every role's path — /guild-hall,
// /individual/guild-hall, /client-guild-hall, /client/guild-hall):
// ?create opens the format picker, ?create=<formatId> opens step 2 for that format,
// ?comments=<postId> opens that post's comment section,
// ?halls=1 opens the halls list popup, ?halls=detail opens the hall detail view.
const readUrlParams = () => {
  const params = new URLSearchParams(window.location.search);
  const hasCreate = params.has("create");
  const createValue = params.get("create");
  const commentsValue = params.get("comments");
  const hallsValue = params.get("halls");
  return {
    createOpen: hasCreate,
    presetFormat: hasCreate && createValue && createValue !== "1" ? createValue : null,
    comments: commentsValue || null,
    hallsOpen: hallsValue !== null && hallsValue !== "0",
    hallsView: hallsValue === "detail" ? "detail" : "list",
    hallsHallId: params.get("hall") || "ui-ux-designers",
  };
};

// Poll deep links (read once when the poll mounts):
// ?select=<index> pre-selects an option (Cast your vote becomes enabled),
// ?vote=<index> casts that option's vote immediately,
// ?results=1 opens the results preview before voting.
const readPollParams = (optionCount) => {
  const params = new URLSearchParams(window.location.search);
  const parseIndex = (value) => {
    const index = Number.parseInt(value, 10);
    return Number.isInteger(index) && index >= 0 && index < optionCount ? index : null;
  };
  return {
    select: parseIndex(params.get("select")),
    vote: parseIndex(params.get("vote")),
    peek: params.get("results") === "1",
  };
};

const AVATAR = {
  PURPLE: "#8b5cf6",
  GREEN: "#10b981",
  ORANGE: "#f97316",
  CYAN: "#06b6d4",
  RED: "#ef4444",
  BLUE: "#103ca4",
  MINT: "#ccfbf1",
};

const STACK_4 = [AVATAR.PURPLE, AVATAR.GREEN, AVATAR.ORANGE, AVATAR.CYAN];
const STACK_3 = [AVATAR.PURPLE, AVATAR.GREEN, AVATAR.ORANGE];

const ACTIVE_MEMBERS_TEXT = "248 members active now";

const POSTS = [
  {
    id: "poll-skills-2026",
    type: "poll",
    author: {
      name: "Sana Khan",
      initials: "SK",
      color: AVATAR.MINT,
      role: "Product Designer · 8h ago",
      verified: false,
    },
    title: "Which skill is most important for a product designer in 2026?",
    poll: {
      options: [
        { label: "Systems thinking", votes: 815 },
        { label: "AI-assisted workflows", votes: 580 },
        { label: "Data literacy", votes: 451 },
        { label: "Business storytelling", votes: 302 },
      ],
      daysLeft: "3 days left",
    },
    stats: { likes: 156, comments: 38 },
  },
  {
    id: "first-freelance-project",
    type: "discussion",
    author: {
      name: "Priya Sharma",
      initials: "PS",
      color: AVATAR.PURPLE,
      role: "Senior Product Designer • 1d ago",
      verified: true,
    },
    title: "What's one thing you wish you knew before taking your first freelance project?",
    body:
      'Mine: a 3-week "small build" quietly became a 4-month engagement with zero scope boundaries. Freelancing isn\'t a smaller version of a job - it\'s a completely different game. Contracts,...',
    truncated: true,
    tags: ["#Freelancing", "#CareerAdvice", "#Contracts", "#ClientManagement"],
    reply: {
      author: { name: "Rohan Verma", initials: "RV", color: AVATAR.ORANGE, verified: true },
      quote:
        '"Contracts aren\'t paperwork - they\'re the cheapest insurance you\'ll ever buy. Scope, revisions and late fees: get all three in writing before you open your IDE."',
      link: "View all 64 replies",
    },
    stats: { likes: 186, comments: 36 },
  },
  {
    id: "discovery-calls",
    type: "discussion",
    author: {
      name: "Meera Patel",
      initials: "MP",
      color: AVATAR.ORANGE,
      role: "Frontend Engineer • 1d ago",
      verified: true,
    },
    title: "Discovery calls are harder than the actual build.",
    body:
      '"How much for a quick website?" - five words that ruin my week every time. I\'ve started charging for discovery sprints and suddenly clients respect the process (and my calendar). Sharing the exa...',
    truncated: true,
    tags: ["#Freelancing", "#Pricing", "#Clients", "#DiscoveryCalls"],
    stats: { likes: 77, comments: 41 },
  },
  {
    id: "portfolio-review-night",
    type: "event",
    author: {
      name: "TechGuild Events",
      initials: "TE",
      color: AVATAR.BLUE,
      role: "Official guild account • 5h ago",
      verified: true,
    },
    title: "Portfolio Review Night - August Edition",
    event: {
      month: "AUG",
      day: "22",
      time: "Fri • 7:00 PM IST",
      place: "Online • Guild Stage",
      going: "87 going",
      stack: STACK_4,
    },
    stats: { likes: 45, comments: 12 },
  },
];

const PEOPLE = [
  {
    id: "meera-patel",
    name: "Meera Patel",
    initials: "MP",
    color: AVATAR.ORANGE,
    role: "Frontend Engineer",
    skills: ["React", "Next.js"],
  },
  {
    id: "arnav-gupta",
    name: "Arnav Gupta",
    initials: "AG",
    color: AVATAR.PURPLE,
    role: "Motion Designer",
    skills: ["After Effects", "Lottie"],
  },
  {
    id: "sana-khan",
    name: "Sana Khan",
    initials: "SK",
    color: AVATAR.GREEN,
    role: "Product Designer",
    skills: ["Figma", "Design Systems"],
  },
  {
    id: "devang-shah",
    name: "Devang Shah",
    initials: "DS",
    color: AVATAR.RED,
    role: "Growth Marketer",
    skills: ["SEO", "Analytics"],
  },
];

const TRENDING = [
  { rank: "01", title: "AI & Design", count: "342 posts this week", delta: "↑ 18%" },
  { rank: "02", title: "Freelancing", count: "289 posts this week", delta: "↑ 12%" },
  { rank: "03", title: "Product Design", count: "256 posts this week", delta: "↑ 9%" },
  { rank: "04", title: "Web Development", count: "231 posts this week", delta: "↑ 7%" },
  { rank: "05", title: "Fintech", count: "154 posts this week", delta: "↑ 22%" },
];

const UPCOMING_EVENTS = [
  {
    id: "design-systems-ama",
    month: "AUG",
    day: "14",
    title: "Design Systems AMA",
    meta: "with Aditi Rao, Design Lead • Online",
    going: "128 going",
    stack: STACK_3,
  },
  {
    id: "pricing-your-work",
    month: "AUG",
    day: "19",
    title: "Pricing Your Work",
    meta: "Freelancer workshop • Pune Hub",
    going: "64 going",
    stack: STACK_3,
  },
  {
    id: "founders-builders-mixer",
    month: "AUG",
    day: "28",
    title: "Founders • Builders Mixer",
    meta: "Online • 7:30 PM IST",
    going: "212 going",
    stack: STACK_3,
  },
];

const FEATURED_RESOURCES = [
  {
    id: "client-proposal-template",
    title: "Client Proposal Template",
    meta: "Docs • 12.4K downloads",
    icon: "FileText",
  },
  {
    id: "freelance-contract",
    title: "Freelance Contract (Editable)",
    meta: "Docs • 9.1K downloads",
    icon: "FileText",
  },
  {
    id: "rate-calculator",
    title: "Rate Calculator",
    meta: "Tool • 7.8K uses",
    icon: "ClipboardList",
    variant: "amber",
  },
];

const COMMUNITIES = [
  { id: "ui-ux-designers", name: "UI/UX Designers", meta: "12.4K members • 86 online", stack: STACK_3 },
  { id: "developers", name: "Developers", meta: "18.9K members • 240 online", stack: STACK_3 },
  { id: "founders", name: "Founders", meta: "6.2K members • 31 online", stack: STACK_3 },
  { id: "product-growth", name: "Product & Growth", meta: "9.8K members • 54 online", stack: STACK_3 },
  {
    id: "digital-marketing",
    name: "Digital Marketing",
    meta: "7.5K members • 47 online",
    stack: [AVATAR.RED, AVATAR.GREEN, AVATAR.ORANGE],
  },
];

const CARD_TOKENS = {
  bg: "#ffffff",
  border: "1.5px solid #E5E7EB",
  radius: "md",
  shadow: "2px 2px 4px rgba(0, 0, 0, 0.15)",
};

// Poll post card: 1.5px #E5E7EB border, 16px radius, drop shadow.
const POLL_CARD_TOKENS = {
  border: "1.5px solid #E5E7EB",
  radius: 16,
  shadow: "2px 2px 4px rgba(0, 0, 0, 0.15)",
};

// Feed post cards match the solid 100% white cards with 1.5px #E5E7EB border & shadow.
const POST_CARD_TOKENS = {
  bg: "#ffffff",
  border: "1.5px solid #E5E7EB",
  shadow: "2px 2px 4px rgba(0, 0, 0, 0.15)",
};

function GhCard({ className = "", children, ...props }) {
  return (
    <Cards variant="base" {...CARD_TOKENS} className={`gh-card ${className}`.trim()} {...props}>
      {children}
    </Cards>
  );
}

function AvatarStack({ colors = STACK_4 }) {
  return (
    <span className="gh-stack" aria-hidden="true">
      {colors.map((color, index) => (
        <span key={`${color}-${index}`} className="gh-stack-item" style={{ backgroundColor: color }} />
      ))}
    </span>
  );
}

function VerifiedBadge() {
  return (
    <span className="gh-verified" role="img" aria-label={G.POST.VERIFIED}>
      <Icon name="Check" size={8} color={COLORS.white} strokeWidth={3} />
    </span>
  );
}

function PollBlock({ poll, postId, isFromApi = false }) {
  const optionCount = poll.options.length;
  const initial = React.useMemo(() => readPollParams(optionCount), [optionCount]);
  const [votes, setVotes] = useState(() =>
    poll.options.map((option, index) => option.votes + (initial.vote === index ? 1 : 0)),
  );
  const [mode, setMode] = useState(() => {
    if (typeof poll.initialVotedIndex === "number" && poll.initialVotedIndex >= 0) return "voted";
    if (initial.vote !== null) return "voted";
    if (initial.select !== null) return "selected";
    if (initial.peek) return "peek";
    return "idle";
  });
  const [choice, setChoice] = useState(() => initial.select);
  const [votedFor, setVotedFor] = useState(() =>
    typeof poll.initialVotedIndex === "number" && poll.initialVotedIndex >= 0
      ? poll.initialVotedIndex
      : initial.vote,
  );

  const total = votes.reduce((sum, count) => sum + count, 0);
  const isResults = mode === "voted" || mode === "peek";
  const formatCount = (count) => count.toLocaleString("en-US");

  const syncPollFromResponse = (data) => {
    const apiOptions = Array.isArray(data?.options) ? data.options : null;
    if (apiOptions) {
      setVotes(
        poll.options.map((opt, idx) => {
          const match = apiOptions.find((item) => item?.option === opt.label) || apiOptions[idx];
          return typeof match?.votes === "number" ? match.votes : votes[idx] ?? 0;
        }),
      );
    }
    if (data?.user_vote) {
      const votedIdx = poll.options.findIndex((opt) => opt.label === data.user_vote);
      if (votedIdx !== -1) {
        setVotedFor(votedIdx);
        setMode("voted");
      }
    }
  };

  const applyVote = async (index) => {
    const prevVotes = votes;
    const prevVotedFor = votedFor;
    const prevMode = mode;
    setVotes((current) =>
      current.map((count, i) => {
        if (i === index) return count + 1;
        if (votedFor !== null && i === votedFor) return count - 1;
        return count;
      }),
    );
    setVotedFor(index);
    setMode("voted");

    if (!isFromApi || !postId) return;
    try {
      const optionLabel = poll.options[index]?.label;
      const response = await apiClient.post(
        `/v1/guildhall/posts/${encodeURIComponent(postId)}/votes`,
        { option: optionLabel },
      );
      syncPollFromResponse(response?.data ?? response);
    } catch {
      setVotes(prevVotes);
      setVotedFor(prevVotedFor);
      setMode(prevMode);
    }
  };

  const selectOption = (index) => {
    if (mode === "voted") {
      if (index !== votedFor) applyVote(index);
      return;
    }
    if (mode === "peek") {
      applyVote(index);
      return;
    }
    setChoice(index);
    setMode("selected");
  };

  const castVote = () => {
    if (choice === null) return;
    applyVote(choice);
  };

  const undoVote = () => {
    if (votedFor === null) return;
    setVotes((current) => current.map((count, i) => (i === votedFor ? count - 1 : count)));
    setVotedFor(null);
    setChoice(null);
    setMode("idle");
  };

  const seeResults = async () => {
    setMode("peek");
    if (!isFromApi || !postId) return;
    try {
      const response = await apiClient.get(
        `/v1/guildhall/posts/${encodeURIComponent(postId)}/results`,
      );
      syncPollFromResponse(response?.data ?? response);
    } catch {
      // Keep local poll counts if results fetch fails.
    }
  };

  if (isResults) {
    return (
      <div className="gh-poll" data-poll-state={mode}>
        <div className="gh-poll-list gh-poll-list--results" role="group" aria-label={poll.title}>
          {poll.options.map((option, index) => {
            const pct = total ? Math.round((votes[index] / total) * 100) : 0;
            const mine = mode === "voted" && votedFor === index;
            return (
              <button
                type="button"
                key={option.label}
                className={`gh-poll-result${mine ? " is-mine" : ""}`}
                onClick={() => selectOption(index)}
              >
                <span className="gh-poll-result-top">
                  <span className="gh-poll-result-left">
                    <span className="gh-poll-result-label">{option.label}</span>
                    {mine && <span className="gh-poll-badge">{G.POLL.YOUR_VOTE}</span>}
                    <span className="gh-poll-result-votes">
                      {formatCount(votes[index])} {G.POLL.VOTES_LABEL}
                    </span>
                  </span>
                  <span className="gh-poll-result-pct">{pct}%</span>
                </span>
                <span className="gh-poll-bar" aria-hidden="true">
                  <span className="gh-poll-bar-fill" style={{ width: `${pct}%` }} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="gh-poll-meta-block">
          <div className="gh-poll-meta">
            <strong className="gh-poll-meta-strong">
              {formatCount(total)} {G.POLL.VOTED_LABEL}
            </strong>
            <span className="gh-poll-sep">{G.POLL.SEP}</span>
            <span className="gh-poll-meta-item">{poll.daysLeft}</span>
            {mode === "voted" && (
              <>
                <span className="gh-poll-sep gh-poll-sep--wide">{G.POLL.SEP}</span>
                <span className="gh-poll-youvoted">
                  <Icon name="Check" size={12} color={COLORS.green} strokeWidth={1.8} />
                  {G.POLL.YOU_VOTED}
                </span>
                <span className="gh-poll-hint">{G.POLL.TAP_TO_CHANGE}</span>
              </>
            )}
          </div>
          {mode === "voted" && (
            <button type="button" className="gh-poll-link gh-poll-link--undo" onClick={undoVote}>
              {G.POLL.UNDO_VOTE}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="gh-poll" data-poll-state={mode}>
      <div className="gh-poll-list" role="radiogroup" aria-label={poll.title}>
        {poll.options.map((option, index) => (
          <button
            type="button"
            key={option.label}
            role="radio"
            aria-checked={choice === index}
            className={`gh-poll-option${choice === index ? " is-selected" : ""}`}
            onClick={() => selectOption(index)}
          >
            <span className="gh-poll-radio" aria-hidden="true" />
            <span className="gh-poll-opt-label">{option.label}</span>
          </button>
        ))}
      </div>
      <div className="gh-poll-actions">
        <button type="button" className="gh-poll-cast" disabled={choice === null} onClick={castVote}>
          {G.POLL.CAST_VOTE}
        </button>
        <div className="gh-poll-meta">
          <strong className="gh-poll-meta-strong">
            {formatCount(total)} {G.POLL.VOTED_LABEL}
          </strong>
          <span className="gh-poll-sep">{G.POLL.SEP}</span>
          <span className="gh-poll-meta-item">{poll.daysLeft}</span>
          <span className="gh-poll-sep">{G.POLL.SEP}</span>
          <span className="gh-poll-meta-item">{G.POLL.RESULTS_HIDDEN}</span>
        </div>
        <button type="button" className="gh-poll-link" onClick={seeResults}>
          {G.POLL.SEE_RESULTS}
        </button>
      </div>
    </div>
  );
}

function ReplyBlock({ reply }) {
  return (
    <div className="gh-reply-wrap">
      <div className="gh-reply">
        <div className="gh-reply-head">
          <span className="gh-avatar gh-avatar--reply" style={{ backgroundColor: reply.author.color }}>
            {reply.author.initials}
          </span>
          <span className="gh-reply-name">{reply.author.name}</span>
          {reply.author.verified && <VerifiedBadge />}
          <span className="gh-pill gh-pill--top">{G.POST.TOP_REPLY}</span>
        </div>
        <p className="gh-reply-quote">{reply.quote}</p>
        <button type="button" className="gh-reply-link">
          {reply.link} <span aria-hidden="true">&gt;</span>
        </button>
      </div>
    </div>
  );
}

function EventBlock({ event }) {
  return (
    <div className="gh-event-row">
      <div className="gh-event-date">
        <span className="gh-event-month">{event.month}</span>
        <span className="gh-event-day">{event.day}</span>
      </div>
      <div className="gh-event-meta">
        <span className="gh-event-meta-line">
          <Icon name="Calendar" size={13} color="#71809f" strokeWidth={1.6} />
          {event.time}
        </span>
        <span className="gh-event-meta-line">
          <Icon name="MapPin" size={12} color="#71809f" strokeWidth={1.6} />
          {event.place}
        </span>
        <span className="gh-event-going">
          <AvatarStack colors={event.stack} />
          <span className="gh-event-going-text">{event.going}</span>
        </span>
      </div>
      <PrimaryButton text={G.POST.RSVP} className="gh-btn-rsvp" />
    </div>
  );
}

function PostFooter({ stats, postId, liked, onToggleLike, commentsOpen, onToggleComments, onOpenComments }) {
  const commentsId = `comments-${postId}`;
  const likeCount = stats.likes;
  const prevLikedRef = useRef(liked);
  const [unlikeAnim, setUnlikeAnim] = useState(false);

  useEffect(() => {
    if (prevLikedRef.current && !liked) {
      setUnlikeAnim(true);
      const timer = setTimeout(() => setUnlikeAnim(false), 620);
      prevLikedRef.current = liked;
      return () => clearTimeout(timer);
    }
    if (liked) setUnlikeAnim(false);
    prevLikedRef.current = liked;
    return undefined;
  }, [liked]);

  return (
    <div className="gh-post-footer">
      <div className="gh-actions">
        <button
          type="button"
          className={`gh-action gh-action--like${liked ? " is-active" : ""}${unlikeAnim ? " is-unliking" : ""}`}
          aria-label={`${G.POST.LIKE} (${likeCount})`}
          aria-pressed={liked}
          onClick={() => onToggleLike(postId)}
        >
          <span className="gh-heart-wrap">
            <Icon
              name="Heart"
              size={15}
              className="gh-heart-base"
              color={liked ? "#e84a5f" : "#71809f"}
              strokeWidth={liked ? 1.8 : 1.6}
              fill={liked ? "#e84a5f" : "none"}
            />
            {unlikeAnim && (
              <svg
                className="gh-heart-tear"
                viewBox="0 0 24 24"
                width="15"
                height="15"
                aria-hidden="true"
              >
                <path
                  className="gh-heart-half gh-heart-half--left"
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09L10.8 9.2l2.1 3.1-1.9 3.6 1 5.45z"
                  fill="#e84a5f"
                />
                <path
                  className="gh-heart-half gh-heart-half--right"
                  d="M12 5.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35l-1-5.45 1.9-3.6-2.1-3.1L12 5.09z"
                  fill="#e84a5f"
                />
                <polygon
                  className="gh-heart-shard gh-heart-shard--1"
                  points="10,12 12,10 13,13"
                  fill="#e84a5f"
                />
                <polygon
                  className="gh-heart-shard gh-heart-shard--2"
                  points="11,16 13,15 12,18"
                  fill="#ff758c"
                />
              </svg>
            )}
          </span>
          <span>{likeCount}</span>
        </button>
        <button
          type="button"
          className={`gh-action gh-action--comment ${commentsOpen ? "is-active" : ""}`}
          aria-label={`${G.POST.COMMENT} (${stats.comments})`}
          aria-expanded={commentsOpen}
          aria-controls={commentsId}
          onClick={() => onToggleComments(postId)}
        >
          <Icon name="MessageSquare" size={15} color={commentsOpen ? "#103ca4" : "#71809f"} strokeWidth={1.6} />
          <span>{stats.comments}</span>
        </button>
        <button type="button" className="gh-action" aria-label={G.POST.SHARE}>
          <Icon name="Share2" size={15} color="#71809f" strokeWidth={1.6} />
          <span>{G.POST.SHARE}</span>
        </button>
        <button type="button" className="gh-action gh-action--save" aria-label={G.POST.SAVE}>
          <Icon name="Bookmark" size={15} color="#71809f" strokeWidth={1.6} />
          <span>{G.POST.SAVE}</span>
        </button>
      </div>
      <SecondaryButton
        text={G.POST.JOIN_CONVERSATION}
        icon={<Icon name="ArrowRight" size={13} color={COLORS.brandBlue} strokeWidth={1.8} />}
        iconPosition="right"
        className="gh-btn-join-conv"
        onClick={() => onOpenComments(postId)}
      />
    </div>
  );
}

function PostCard({
  post,
  liked,
  onToggleLike,
  commentsOpen,
  onToggleComments,
  onOpenComments,
  menuOpen,
  onToggleMenu,
  onEditPost,
  onDeletePost,
  children,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title || "");
  const [editBody, setEditBody] = useState(post.body || "");
  const isPoll = post.type === "poll";
  const typeLabel = isPoll
    ? G.POST.TYPE_POLL
    : post.type === "event"
      ? G.POST.TYPE_EVENT
      : G.POST.TYPE_DISCUSSION;

  return (
    <GhCard
      id={isPoll ? post.id : undefined}
      className={`gh-post${isPoll ? " gh-post--poll" : ""}`}
      {...POST_CARD_TOKENS}
      {...(isPoll ? POLL_CARD_TOKENS : {})}
    >
      <div className="gh-post-head">
        <div className="gh-post-author">
          <span className="gh-avatar" style={{ backgroundColor: post.author.color }}>
            {post.author.initials}
          </span>
          <div className="gh-post-author-text">
            <span className="gh-post-name-row">
              <span className="gh-post-name">{post.author.name}</span>
              {post.author.verified && <VerifiedBadge />}
            </span>
            <span className="gh-post-role">{post.author.role}</span>
          </div>
        </div>
        <div className="gh-post-head-right">
          <span className={`gh-pill ${post.type === "event" ? "gh-pill--event" : isPoll ? "gh-pill--poll" : ""}`}>
            {isPoll && <Icon name="BarChart3" size={14} color={COLORS.amberDark} strokeWidth={1.7} />}
            {typeLabel}
          </span>
          <div className="gh-dots-wrap">
            <button
              type="button"
              className={`gh-dots${menuOpen ? " is-open" : ""}`}
              aria-label={G.POST.MORE_OPTIONS}
              aria-expanded={menuOpen}
              onClick={onToggleMenu}
            >
              <Icon
                name="MoreHorizontal"
                size={16}
                color={menuOpen ? "#103ca4" : "#71809f"}
                strokeWidth={1.6}
              />
            </button>
            {menuOpen && (
              <div className="cm-dots-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="cm-menu-btn cm-menu-btn--edit"
                  onClick={() => {
                    setEditTitle(post.title || "");
                    setEditBody(post.body || "");
                    setIsEditing(true);
                    onToggleMenu?.();
                  }}
                >
                  <span className="cm-menu-icon-box" aria-hidden="true">
                    <Pencil size={14} color={COLORS.brandBlue} strokeWidth={1.9} />
                  </span>
                  <span>Edit Post</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="cm-menu-btn cm-menu-btn--delete"
                  onClick={() => onDeletePost?.(post.id)}
                >
                  <span className="cm-menu-icon-box cm-menu-icon-box--delete" aria-hidden="true">
                    <Trash2 size={14} color="#c92a37" strokeWidth={1.9} />
                  </span>
                  <span>Delete Post</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isEditing ? (
        <div className="gh-post-edit-form">
          <input
            type="text"
            className="gh-post-edit-input"
            value={editTitle}
            onChange={(event) => setEditTitle(event.target.value)}
            placeholder="Post title"
          />
          <textarea
            className="gh-post-edit-textarea"
            value={editBody}
            onChange={(event) => setEditBody(event.target.value)}
            placeholder="Post details"
            rows={3}
          />
          <div className="gh-post-edit-actions">
            <PrimaryButton
              text="Save"
              className="gh-btn-connect"
              onClick={() => {
                const nextTitle = editTitle.trim();
                if (!nextTitle) return;
                onEditPost?.(post.id, { title: nextTitle, body: editBody.trim() });
                setIsEditing(false);
              }}
            />
            <SecondaryButton
              text="Cancel"
              className="gh-btn-post"
              onClick={() => setIsEditing(false)}
            />
          </div>
        </div>
      ) : (
        <>
          <h3 className="gh-post-title">{post.title}</h3>

          {post.body && (
            <p className="gh-post-body">
              {post.body}{" "}
              {post.truncated && (
                <button type="button" className="gh-see-more">
                  {G.POST.SEE_MORE}
                </button>
              )}
            </p>
          )}
        </>
      )}

      {post.tags && (
        <div className="gh-tags">
          {post.tags.map((tag) => (
            <span className="gh-tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      )}

      {post.media && (
        <span className="gh-post-media">
          <Icon name="Image" size={13} color={COLORS.brandBlue} strokeWidth={1.7} />
          {post.media}
        </span>
      )}

      {post.poll && <PollBlock poll={post.poll} postId={post.id} isFromApi={Boolean(post.isFromApi)} />}
      {post.reply && <ReplyBlock reply={post.reply} />}
      {post.event && <EventBlock event={post.event} />}

      <PostFooter
        stats={post.stats}
        postId={post.id}
        liked={liked}
        onToggleLike={onToggleLike}
        commentsOpen={commentsOpen}
        onToggleComments={onToggleComments}
        onOpenComments={onOpenComments}
      />
      {children}
    </GhCard>
  );
}

export default function GuildHall() {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(G.TABS[0]);
  const [composerText, setComposerText] = useState("");
  const [feedPosts, setFeedPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [likedPosts, setLikedPosts] = useState(() => new Set());
  const [createOpen, setCreateOpen] = useState(() => readUrlParams().createOpen);
  const [presetFormat, setPresetFormat] = useState(() => readUrlParams().presetFormat);
  const [openComments, setOpenComments] = useState(() => readUrlParams().comments);
  const [openMenuPostId, setOpenMenuPostId] = useState(null);

  useEffect(() => {
    if (!openMenuPostId) return undefined;
    const handlePointerDown = (event) => {
      if (!event.target.closest(".gh-dots-wrap")) {
        setOpenMenuPostId(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [openMenuPostId]);
  const [hallsOpen, setHallsOpen] = useState(() => readUrlParams().hallsOpen);
  const [hallsView, setHallsView] = useState(() => readUrlParams().hallsView);
  const [hallsHallId, setHallsHallId] = useState(() => readUrlParams().hallsHallId);

  const openCreate = (formatId = null) => {
    setPresetFormat(formatId);
    setCreateOpen(true);
  };

  const handleEditPost = async (postId, updates) => {
    const targetPost = feedPosts.find((post) => post.id === postId);
    if (targetPost?.isFromApi) {
      try {
        const response = await apiClient.patch(`/v1/guildhall/posts/${encodeURIComponent(postId)}`, {
          title: updates.title,
          content: updates.body,
        });
        const data = response?.data ?? response;
        setFeedPosts((current) =>
          current.map((post) =>
            post.id === postId
              ? {
                  ...post,
                  title: data?.title ?? updates.title,
                  body: data?.content ?? updates.body,
                }
              : post,
          ),
        );
        dispatch(showSnackbar({ message: "Post updated.", type: "success" }));
      } catch (error) {
        dispatch(showSnackbar({ message: error?.message || "Couldn't update this post.", type: "error" }));
      }
      return;
    }
    setFeedPosts((current) =>
      current.map((post) => (post.id === postId ? { ...post, ...updates } : post)),
    );
    dispatch(showSnackbar({ message: "Post updated.", type: "success" }));
  };

  const handleDeletePost = async (postId) => {
    const targetPost = feedPosts.find((post) => post.id === postId);
    setOpenMenuPostId(null);
    if (targetPost?.isFromApi) {
      try {
        const response = await apiClient.delete(`/v1/guildhall/posts/${encodeURIComponent(postId)}`);
        const data = response?.data ?? response;
        setFeedPosts((current) => current.filter((post) => post.id !== postId));
        if (openComments === postId) setOpenComments(null);
        dispatch(showSnackbar({ title: "Deleted", message: data?.message || "Post deleted.", type: "error" }));
      } catch (error) {
        dispatch(showSnackbar({ message: error?.message || "Couldn't delete this post.", type: "error" }));
      }
      return;
    }
    setFeedPosts((current) => current.filter((post) => post.id !== postId));
    if (openComments === postId) setOpenComments(null);
    dispatch(showSnackbar({ title: "Deleted", message: "Post deleted.", type: "error" }));
  };

  const mapApiPostToFeedItem = (item) => {
    const authorName = item?.author?.name || item?.author_name || user?.name || "Member";
    const authorInitials = authorName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "AM";
    const rawOptions = item?.details?.options || item?.poll?.options || item?.options;
    const poll = Array.isArray(rawOptions) && rawOptions.length > 0
      ? {
          options: rawOptions.map((opt) =>
            typeof opt === "string"
              ? { label: opt, votes: 0 }
              : { label: opt?.option || opt?.label || "", votes: Number(opt?.votes || 0) }
          ),
          daysLeft: item?.details?.days_left || "3 days left",
        }
      : undefined;
    return {
      id: item?.id || item?.post_id || `post-${Date.now()}`,
      isFromApi: true,
      type: item?.type || "discussion",
      author: {
        name: authorName,
        initials: authorInitials,
        color: AVATAR.MINT,
        role: item?.author?.role || "Member",
        verified: Boolean(item?.author?.verified),
      },
      title: item?.title || "",
      body: item?.content || item?.body || "",
      tags: Array.isArray(item?.tags) ? item.tags : undefined,
      poll,
      stats: {
        likes: Number(item?.like_count ?? item?.likes_count ?? item?.stats?.likes ?? 0),
        comments: Number(item?.comment_count ?? item?.comments_count ?? item?.stats?.comments ?? 0),
      },
      likedByMe: Boolean(item?.liked_by_me),
    };
  };

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get("/v1/guildhall/posts")
      .then(async (response) => {
        if (cancelled) return;
        const data = response?.data ?? response;
        const rawList = Array.isArray(data?.posts)
          ? data.posts
          : Array.isArray(data)
            ? data
            : [];
        if (rawList.length > 0) {
          const mappedPosts = rawList.map(mapApiPostToFeedItem);
          const [pollResults, commentResults] = await Promise.all([
            Promise.allSettled(
              mappedPosts.map((post) =>
                post.poll
                  ? apiClient.get(`/v1/guildhall/posts/${encodeURIComponent(post.id)}/results`)
                  : Promise.resolve(null),
              ),
            ),
            Promise.allSettled(
              mappedPosts.map((post) =>
                apiClient.get(`/v1/guildhall/posts/${encodeURIComponent(post.id)}/comments`),
              ),
            ),
          ]);
          if (cancelled) return;

          const enrichedPosts = mappedPosts.map((post, idx) => {
            let nextPost = post;
            const res = pollResults[idx];
            if (post.poll && res?.status === "fulfilled" && res.value) {
              const resultData = res.value?.data ?? res.value;
              const apiOptions = Array.isArray(resultData?.options) ? resultData.options : null;
              const updatedOptions = apiOptions
                ? post.poll.options.map((opt, optIdx) => {
                    const match = apiOptions.find((item) => item?.option === opt.label) || apiOptions[optIdx];
                    return {
                      ...opt,
                      votes: typeof match?.votes === "number" ? match.votes : opt.votes,
                    };
                  })
                : post.poll.options;
              const initialVotedIndex = resultData?.user_vote
                ? updatedOptions.findIndex((opt) => opt.label === resultData.user_vote)
                : -1;
              nextPost = {
                ...nextPost,
                poll: {
                  ...post.poll,
                  options: updatedOptions,
                  initialVotedIndex,
                },
              };
            }

            const cRes = commentResults[idx];
            if (cRes?.status === "fulfilled" && cRes.value) {
              const cData = cRes.value?.data ?? cRes.value;
              const rawComments = Array.isArray(cData?.comments)
                ? cData.comments
                : Array.isArray(cData)
                  ? cData
                  : [];
              nextPost = {
                ...nextPost,
                prefetchedComments: rawComments,
                stats: {
                  ...nextPost.stats,
                  comments: rawComments.length,
                },
              };
            }
            return nextPost;
          });

          setFeedPosts(enrichedPosts);
          const initialLiked = enrichedPosts.filter((p) => p.likedByMe).map((p) => p.id);
          if (initialLiked.length > 0) {
            setLikedPosts((prev) => new Set([...prev, ...initialLiked]));
          }
        } else {
          setFeedPosts([]);
        }
      })
      .catch(() => {
        // Keep feed empty if backend list is unavailable.
      })
      .finally(() => {
        if (!cancelled) setLoadingPosts(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Create a Guildhall post via POST /v1/guildhall/posts with optimistic fallback.
  const handlePublish = async (draft) => {
    const name = user?.name || "Aarav Sharma";
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
    const payload = {
      type: draft.type || "discussion",
      title: draft.title || draft.body?.slice(0, 80) || "Guildhall Post",
      content: draft.body || draft.content || draft.title || "",
      ...(draft.poll
        ? { details: { options: draft.poll.options.map((opt) => opt.label) } }
        : {}),
    };
    try {
      const response = await apiClient.post("/v1/guildhall/posts", payload);
      const created = response?.data ?? response;
      const newPost = created?.id || created?.post_id
        ? mapApiPostToFeedItem({ ...created, author: { name, role: "Member • just now" } })
        : {
            id: `post-${Date.now()}`,
            author: {
              name,
              initials: initials || "AM",
              color: AVATAR.MINT,
              role: "Member • just now",
              verified: false,
            },
            stats: { likes: 0, comments: 0 },
            ...draft,
          };
      setFeedPosts((current) => [newPost, ...current]);
      dispatch(showSnackbar({ message: "Post published to your feed.", type: "success" }));
    } catch (error) {
      dispatch(showSnackbar({ message: error?.message || "Couldn't publish post.", type: "error" }));
    }
  };

  const toggleComments = (postId) => {
    setOpenComments((current) => (current === postId ? null : postId));
  };

  // Toggle like via PUT /v1/guildhall/posts/{post_id}/like with optimistic UI update.
  const toggleLike = async (postId) => {
    const targetPost = feedPosts.find((p) => p.id === postId);
    const wasLiked = likedPosts.has(postId);
    const prevLikes = Number(targetPost?.stats?.likes || 0);
    const optimisticLikes = wasLiked ? Math.max(0, prevLikes - 1) : prevLikes + 1;

    setLikedPosts((current) => {
      const next = new Set(current);
      if (wasLiked) next.delete(postId);
      else next.add(postId);
      return next;
    });
    setFeedPosts((current) =>
      current.map((p) =>
        p.id === postId ? { ...p, stats: { ...p.stats, likes: optimisticLikes } } : p,
      ),
    );

    if (!targetPost?.isFromApi) return;

    try {
      const likeEndpoint = `/v1/guildhall/posts/${encodeURIComponent(postId)}/like`;
      const response = wasLiked
        ? await apiClient.delete(likeEndpoint)
        : await apiClient.put(likeEndpoint);
      const data = response?.data ?? response;
      const nextLiked = typeof data?.liked === "boolean" ? data.liked : !wasLiked;
      const nextCount = typeof data?.like_count === "number" ? data.like_count : optimisticLikes;

      setLikedPosts((current) => {
        const next = new Set(current);
        if (nextLiked) next.add(postId);
        else next.delete(postId);
        return next;
      });
      setFeedPosts((current) =>
        current.map((p) =>
          p.id === postId ? { ...p, stats: { ...p.stats, likes: nextCount } } : p,
        ),
      );
    } catch (error) {
      setLikedPosts((current) => {
        const next = new Set(current);
        if (wasLiked) next.add(postId);
        else next.delete(postId);
        return next;
      });
      setFeedPosts((current) =>
        current.map((p) =>
          p.id === postId ? { ...p, stats: { ...p.stats, likes: prevLikes } } : p,
        ),
      );
      dispatch(showSnackbar({ message: error?.message || "Couldn't update like.", type: "error" }));
    }
  };

  // Deep-link anchors: <any-route>#<post-id> scrolls to that post's section
  // after the SPA mounts (the browser can't hash-scroll an element that
  // doesn't exist at initial load).
  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (!anchor) return;
    document.getElementById(anchor)?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <DashboardLayout
      searchPlaceholder={G.SEARCH_PLACEHOLDER}
      containerClass="gh-dashboard-shell"
    >
      <div className="gh-page">
        {loadingPosts ? (
          <TechGuildLoader size={150} className="tg-loader-wrap--fullscreen" />
        ) : (
          <>
        <header className="gh-top">
          <div className="gh-top-text">
            <h1 className="gh-title">{G.TITLE}</h1>
            <p className="gh-subtitle">{G.SUBTITLE}</p>
          </div>
          <PrimaryButton
            text={G.CREATE_POST}
            icon={<Icon name="Plus" size={16} color={COLORS.white} strokeWidth={2.2} />}
            iconPosition="left"
            className="gh-btn-create"
            onClick={() => openCreate()}
          />
        </header>

        <GhCard className="gh-composer">
          <div className="gh-composer-row">
            <span className="gh-avatar gh-avatar--me">AM</span>
            <TextInput
              name="guild-hall-composer"
              placeholder={G.COMPOSER.PLACEHOLDER}
              value={composerText}
              onChange={(event) => setComposerText(event.target.value)}
              containerClassName="gh-composer-input"
            />
          </div>
          <div className="gh-composer-chips">
            {G.COMPOSER.ACTIONS.map((action) => (
              <button
                type="button"
                className="gh-chip"
                key={action.id}
                onClick={() => openCreate(CHIP_FORMAT[action.id])}
              >
                <span className="gh-chip-dot" style={{ backgroundColor: action.color }} />
                {action.label}
              </button>
            ))}
            <span className="gh-spacer" />
            <SecondaryButton
              text={G.COMPOSER.POST}
              className="gh-btn-post"
              onClick={() => {
                const text = composerText.trim();
                if (!text) {
                  openCreate();
                  return;
                }
                handlePublish({ type: "discussion", title: text.slice(0, 80), body: text });
                setComposerText("");
              }}
            />
          </div>
        </GhCard>

        <GhCard className="gh-tabs-card">
          <div className="gh-tabs">
            {G.TABS.map((tab) => (
              <button
                type="button"
                key={tab}
                className={`gh-tab ${activeTab === tab ? "is-active" : ""}`}
                aria-pressed={activeTab === tab}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </GhCard>

        <div className="gh-main">
          <div className="gh-feed">
            {feedPosts.map((post) => (
              <React.Fragment key={post.id}>
                <PostCard
                  post={post}
                  liked={likedPosts.has(post.id)}
                  onToggleLike={toggleLike}
                  commentsOpen={openComments === post.id}
                  onToggleComments={toggleComments}
                  onOpenComments={setOpenComments}
                  menuOpen={openMenuPostId === post.id}
                  onToggleMenu={() => setOpenMenuPostId((current) => (current === post.id ? null : post.id))}
                  onEditPost={handleEditPost}
                  onDeletePost={handleDeletePost}
                >
                  {openComments === post.id && (
                    <CommentSection
                      embedded
                      id={`comments-${post.id}`}
                      postId={post.id}
                      isFromApi={Boolean(post.isFromApi)}
                      initialComments={post.prefetchedComments}
                      onCommentAdded={(newComment) => {
                        setFeedPosts((current) =>
                          current.map((item) =>
                            item.id === post.id
                              ? {
                                  ...item,
                                  prefetchedComments: item.prefetchedComments
                                    ? [
                                        {
                                          id: newComment.id,
                                          author: newComment.author,
                                          content: newComment.text,
                                          likes_count: 0,
                                        },
                                        ...item.prefetchedComments,
                                      ]
                                    : undefined,
                                  stats: {
                                    ...item.stats,
                                    comments: (item.stats?.comments || 0) + 1,
                                  },
                                }
                              : item,
                          ),
                        );
                      }}
                      onCommentUpdated={(updatedCommentId, nextText) => {
                        setFeedPosts((current) =>
                          current.map((item) =>
                            item.id === post.id
                              ? {
                                  ...item,
                                  prefetchedComments: item.prefetchedComments
                                    ? item.prefetchedComments.map((c) =>
                                        c.id === updatedCommentId ? { ...c, content: nextText } : c,
                                      )
                                    : undefined,
                                }
                              : item,
                          ),
                        );
                      }}
                      onCommentDeleted={(deletedCommentId) => {
                        setFeedPosts((current) =>
                          current.map((item) =>
                            item.id === post.id
                              ? {
                                  ...item,
                                  prefetchedComments: item.prefetchedComments
                                    ? item.prefetchedComments.filter((c) => c.id !== deletedCommentId)
                                    : undefined,
                                  stats: {
                                    ...item.stats,
                                    comments: Math.max(0, (item.stats?.comments || 0) - 1),
                                  },
                                }
                              : item,
                          ),
                        );
                      }}
                    />
                  )}
                </PostCard>
              </React.Fragment>
            ))}
          </div>

          <aside className="gh-rail">
            <GhCard className="gh-active-card">
              <div className="gh-active-row">
                <div className="gh-active-left">
                  <span className="gh-active-dot" aria-hidden="true" />
                  <AvatarStack colors={STACK_4} />
                  <span className="gh-active-text">{ACTIVE_MEMBERS_TEXT}</span>
                </div>
                <Icon name="ChevronRight" size={13} color="#71809f" strokeWidth={1.8} />
              </div>
            </GhCard>

            <GhCard className="gh-rail-card">
              <div className="gh-rail-head">
                <h2 className="gh-rail-title">{G.RAIL.PEOPLE_HEADING}</h2>
                <button type="button" className="gh-link-btn">
                  {G.RAIL.VIEW_ALL}
                  <Icon name="ChevronRight" size={13} color={COLORS.brandBlue} strokeWidth={1.8} />
                </button>
              </div>
              {PEOPLE.map((person, index) => (
                <div className={`gh-person ${index === PEOPLE.length - 1 ? "is-last" : ""}`} key={person.id}>
                  <span className="gh-avatar gh-avatar--sm" style={{ backgroundColor: person.color }}>
                    {person.initials}
                  </span>
                  <div className="gh-person-text">
                    <span className="gh-person-name">{person.name}</span>
                    <span className="gh-person-role">{person.role}</span>
                    <span className="gh-person-skills">
                      {person.skills.map((skill) => (
                        <span className="gh-skill" key={skill}>
                          {skill}
                        </span>
                      ))}
                    </span>
                  </div>
                  <PrimaryButton text={G.RAIL.CONNECT} className="gh-btn-connect" />
                </div>
              ))}
            </GhCard>

            <GhCard className="gh-rail-card">
              <div className="gh-rail-head">
                <h2 className="gh-rail-title">{G.RAIL.TRENDING_HEADING}</h2>
                <button type="button" className="gh-link-btn">
                  {G.RAIL.VIEW_ALL}
                  <Icon name="ChevronRight" size={13} color={COLORS.brandBlue} strokeWidth={1.8} />
                </button>
              </div>
              {TRENDING.map((topic, index) => (
                <div
                  className={`gh-trend ${index === TRENDING.length - 1 ? "is-last" : ""}`}
                  key={topic.rank}
                >
                  <span className="gh-trend-rank">{topic.rank}</span>
                  <div className="gh-trend-text">
                    <span className="gh-trend-title">{topic.title}</span>
                    <span className="gh-trend-meta">{topic.count}</span>
                  </div>
                  <span className="gh-trend-delta">{topic.delta}</span>
                </div>
              ))}
            </GhCard>

            <GhCard className="gh-rail-card">
              <div className="gh-rail-head">
                <h2 className="gh-rail-title">{G.RAIL.EVENTS_HEADING}</h2>
                <button type="button" className="gh-link-btn">
                  {G.RAIL.VIEW_ALL}
                  <Icon name="ChevronRight" size={13} color={COLORS.brandBlue} strokeWidth={1.8} />
                </button>
              </div>
              {UPCOMING_EVENTS.map((event, index) => (
                <div
                  className={`gh-upcoming ${index === UPCOMING_EVENTS.length - 1 ? "is-last" : ""}`}
                  key={event.id}
                >
                  <div className="gh-upcoming-date">
                    <span className="gh-upcoming-month">{event.month}</span>
                    <span className="gh-upcoming-day">{event.day}</span>
                  </div>
                  <div className="gh-upcoming-text">
                    <span className="gh-upcoming-title">{event.title}</span>
                    <span className="gh-upcoming-meta">{event.meta}</span>
                    <span className="gh-upcoming-going">
                      <AvatarStack colors={event.stack} />
                      <span className="gh-upcoming-going-text">{event.going}</span>
                    </span>
                  </div>
                  <SecondaryButton text={G.RAIL.RSVP} className="gh-btn-rsvp-outline" />
                </div>
              ))}
            </GhCard>

            <GhCard className="gh-rail-card">
              <div className="gh-rail-head">
                <h2 className="gh-rail-title">{G.RAIL.RESOURCES_HEADING}</h2>
                <button type="button" className="gh-link-btn">
                  {G.RAIL.VIEW_ALL}
                  <Icon name="ChevronRight" size={13} color={COLORS.brandBlue} strokeWidth={1.8} />
                </button>
              </div>
              {FEATURED_RESOURCES.map((resource, index) => (
                <div
                  className={`gh-resource ${index === FEATURED_RESOURCES.length - 1 ? "is-last" : ""}`}
                  key={resource.id}
                >
                  <span
                    className={`gh-resource-icon ${resource.variant === "amber" ? "is-amber" : ""}`}
                    aria-hidden="true"
                  >
                    <Icon
                      name={resource.icon}
                      size={16}
                      color={resource.variant === "amber" ? "#f97316" : "#103ca4"}
                      strokeWidth={1.6}
                    />
                  </span>
                  <div className="gh-resource-text">
                    <span className="gh-resource-title">{resource.title}</span>
                    <span className="gh-resource-meta">{resource.meta}</span>
                  </div>
                  <Icon name="ChevronRight" size={13} color="#71809f" strokeWidth={1.8} />
                </div>
              ))}
            </GhCard>
          </aside>
        </div>

        <section className="gh-communities-section">
          <div className="gh-section-head">
            <div className="gh-section-head-text">
              <h2 className="gh-section-title">{G.COMMUNITIES.HEADING}</h2>
              <p className="gh-section-subtitle">{G.COMMUNITIES.SUBTITLE}</p>
            </div>
            <button
              type="button"
              className="gh-link-btn"
              onClick={() => {
                setHallsView("list");
                setHallsOpen(true);
              }}
            >
              {G.COMMUNITIES.BROWSE_ALL}
              <Icon name="ChevronRight" size={13} color={COLORS.brandBlue} strokeWidth={1.8} />
            </button>
          </div>
          <div className="gh-communities">
            {COMMUNITIES.map((community) => (
              <GhCard className="gh-community" key={community.id}>
                <span className="gh-community-icon" aria-hidden="true">
                  <Icon name="Users" size={18} color={COLORS.brandBlue} strokeWidth={1.6} />
                </span>
                <span className="gh-community-name">{community.name}</span>
                <span className="gh-community-meta">{community.meta}</span>
                <AvatarStack colors={community.stack} />
                <SecondaryButton text={G.COMMUNITIES.JOIN} className="gh-btn-join" />
              </GhCard>
            ))}
          </div>
        </section>

        <GhCard className="gh-cta" bg="#103ca4" border={false} shadow="none">
          <span className="gh-cta-icon" aria-hidden="true">
            <Icon name="Users" size={18} color={COLORS.white} strokeWidth={1.6} />
          </span>
          <div className="gh-cta-text">
            <span className="gh-cta-title">{G.CTA.TITLE}</span>
            <span className="gh-cta-subtitle">{G.CTA.SUBTITLE}</span>
          </div>
          <SecondaryButton
            text={G.CTA.BUTTON}
            icon={<Icon name="ArrowRight" size={13} color={COLORS.brandBlue} strokeWidth={1.8} />}
            iconPosition="right"
            className="gh-btn-cta"
            onClick={() => openCreate()}
          />
        </GhCard>
          </>
        )}
      </div>

      <CreatePostModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onPublish={handlePublish}
        initialFormat={presetFormat}
      />

      <HallsModal
        open={hallsOpen}
        view={hallsView}
        hallId={hallsHallId}
        onClose={() => setHallsOpen(false)}
        onBack={() => setHallsView("list")}
        onExplore={(hallId) => {
          setHallsHallId(hallId);
          setHallsView("detail");
        }}
      />
    </DashboardLayout>
  );
}
