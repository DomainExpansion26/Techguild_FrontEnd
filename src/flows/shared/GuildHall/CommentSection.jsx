import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { MoreVertical, Trash2 } from "lucide-react";
import { apiClient } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { showSnackbar } from "@/store";
import { Cards, PrimaryButton, SecondaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { APP_STRINGS } from "@/constants/string";
import TechGuildLoader from "./TechGuildLoader";
import "./commentsection.css";
import { COLORS } from "@/constants";

const G = APP_STRINGS.GUILD_HALL;
const C = G.COMMENTS;

// Same glass alpha as the feed post cards (POST_CARD_TOKENS in GuildHall.jsx) so
// the comment card never looks heavier than the post it belongs to.
const CARD_BG = "#ffffff";

const ME = {
  name: "Aarav Menon",
  initials: "AM",
  role: "Full-Stack Developer",
  color: COLORS.brandBlue,
  ink: "#ffffff",
};

const BASE_COUNT = 47;

const INITIAL_COMMENTS = [
  {
    id: "c1",
    author: {
      name: "Priya Sharma",
      initials: "PS",
      color: "#ede9fe",
      ink: "#6d28d9",
      role: "Senior Product Designer",
      verified: true,
    },
    time: "1h",
    mins: 60,
    likes: 21,
    text:
      "I position it openly: I use AI for volume exploration, then apply systems thinking, accessibility and edge-case coverage AI can't see. Clients pay for judgment, not pixels.",
    replies: [
      {
        id: "c1r1",
        author: {
          name: "Devang Shah",
          initials: "DS",
          color: COLORS.redLight,
          ink: "#b91c1c",
          role: "Growth Marketer",
        },
        time: "45m",
        mins: 45,
        likes: 8,
        text:
          'Risk framing works. I\'ve started attaching a one-page "what AI can\'t do" doc to every quote — closes the conversation fast.',
      },
    ],
  },
  {
    id: "c2",
    author: {
      name: "Arnav Gupta",
      initials: "AG",
      color: "#e0e7ff",
      ink: "#4338ca",
      role: "Motion Designer",
    },
    time: "2h",
    mins: 120,
    likes: 14,
    text:
      "Frame it around risk, not tools. AI output looks fine until licensing gets checked or the pattern breaks on real data. That conversation wins every time.",
    replies: [],
  },
  {
    id: "c3",
    author: {
      name: "Meera Patel",
      initials: "MP",
      color: COLORS.amberLight,
      ink: "#b45309",
      role: "Frontend Engineer",
    },
    time: "4h",
    mins: 240,
    likes: 11,
    text:
      "Charging 10× for craft is a pricing story, not a tooling story. Anchor on outcomes — retention, accessibility scores, speed — and the prompt comparison disappears.",
    replies: [],
  },
];

const EARLIER_COMMENTS = [
  {
    id: "c0",
    author: {
      name: "Kabir Sen",
      initials: "KS",
      color: COLORS.greenLight,
      ink: "#15803d",
      role: "UX Researcher",
    },
    time: "6h",
    mins: 360,
    likes: 6,
    text:
      "I keep a one-line outcome summary at the top of every deliverable — it's the part clients actually read, so the tooling debate never starts.",
    replies: [],
  },
];

function Avatar({ person, variant = "sm" }) {
  return (
    <span className={`gh-avatar gh-avatar--${variant}`} style={{ backgroundColor: person.color, color: person.ink }}>
      {person.initials}
    </span>
  );
}

function VerifiedBadge() {
  return (
    <span className="cm-verified" role="img" aria-label={G.POST.VERIFIED}>
      <Icon name="Check" size={8} color={COLORS.white} strokeWidth={3} />
    </span>
  );
}

function LikeButton({ comment, liked, onToggle }) {
  const count = comment.likes + (liked ? 1 : 0);
  return (
    <button
      type="button"
      className={`cm-like ${liked ? "is-liked" : ""}`}
      aria-pressed={liked}
      aria-label={`${C.LIKE} (${count})`}
      onClick={onToggle}
    >
      <Icon
        name="Heart"
        size={15}
        color={liked ? "#103ca4" : "#6b7a99"}
        fill={liked ? "#103ca4" : "none"}
        strokeWidth={1.6}
      />
      <span className="cm-like-count">{count}</span>
    </button>
  );
}

function CommentHead({ author, time }) {
  return (
    <div className="cm-comment-head">
      <span className="cm-comment-name">{author.name}</span>
      {author.verified && <VerifiedBadge />}
      <span className="cm-comment-role">
        {author.role} · {time}
      </span>
    </div>
  );
}

// Deep links for shareable states (same pattern as ?create):
// ?reply=<commentId> opens that inline reply composer,
// ?liked=<id,id> pre-likes comments/replies, ?compose=<text> opens the
// top composer with a draft.
const readInitialParams = () => {
  const params = new URLSearchParams(window.location.search);
  const likedIds = (params.get("liked") || "").split(",").filter(Boolean);
  return {
    reply: params.get("reply"),
    liked: Object.fromEntries(likedIds.map((likedId) => [likedId, true])),
    compose: params.has("compose") ? params.get("compose") || "" : null,
  };
};

export default function CommentSection({
  id,
  postId,
  isFromApi = false,
  initialComments = null,
  embedded = false,
  onCommentAdded,
  onCommentUpdated,
  onCommentDeleted,
}) {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const currentAuthor = user?.name
    ? {
        name: user.name,
        initials:
          user.name
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() || "")
            .join("") || ME.initials,
        color: ME.color,
        ink: ME.ink,
        role: user?.role || "Member",
      }
    : ME;
  const mapApiComment = (item) => {
    const name = item?.author?.name || item?.author_name || ME.name;
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || ME.initials;
    return {
      id: item?.id || `c-${Date.now()}`,
      author: {
        name,
        initials,
        color: ME.color,
        ink: ME.ink,
        role: item?.author?.role || "Member",
        verified: Boolean(item?.author?.verified),
      },
      time: "just now",
      mins: 0,
      likes: Number(item?.likes_count ?? 0),
      replies: [],
      text: item?.content || "",
    };
  };
  const [initial] = useState(readInitialParams);
  const [sort, setSort] = useState("top");
  const [loadingComments, setLoadingComments] = useState(() =>
    Boolean(isFromApi && postId && !Array.isArray(initialComments)),
  );
  const [posted, setPosted] = useState(() =>
    isFromApi && Array.isArray(initialComments) ? initialComments.map(mapApiComment) : [],
  );
  const [earlierShown, setEarlierShown] = useState(false);
  const [composing, setComposing] = useState(() => initial.compose !== null);
  const [draft, setDraft] = useState(() => initial.compose || "");
  const [replyTo, setReplyTo] = useState(initial.reply);
  const [replyDraft, setReplyDraft] = useState("");
  const [liked, setLiked] = useState(initial.liked);
  const [openMenuCommentId, setOpenMenuCommentId] = useState(null);

  useEffect(() => {
    if (!openMenuCommentId) return undefined;
    const handlePointerDown = (event) => {
      if (!event.target.closest(".cm-dots-wrap")) {
        setOpenMenuCommentId(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [openMenuCommentId]);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editDraft, setEditDraft] = useState("");
  const [deletedCommentIds, setDeletedCommentIds] = useState(() => new Set());
  const [extraReplies, setExtraReplies] = useState({});
  const [count, setCount] = useState(() =>
    Array.isArray(initialComments) ? initialComments.length : 0,
  );

  const baseComments = posted;
  const withReplies = baseComments.map((comment) =>
    extraReplies[comment.id]
      ? { ...comment, replies: [...comment.replies, ...extraReplies[comment.id]] }
      : comment
  );
  const list = withReplies.filter(
    (comment) => !deletedCommentIds.has(comment.id),
  );
  const sorted = [...list].sort((a, b) =>
    sort === "top"
      ? b.likes + (liked[b.id] ? 1 : 0) - (a.likes + (liked[a.id] ? 1 : 0))
      : a.mins - b.mins
  );

  const toggleLike = (commentId) => {
    setLiked((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  useEffect(() => {
    if (!isFromApi || !postId || Array.isArray(initialComments)) {
      setLoadingComments(false);
      return;
    }
    let cancelled = false;
    setLoadingComments(true);
    apiClient
      .get(`/v1/guildhall/posts/${encodeURIComponent(postId)}/comments`)
      .then((response) => {
        if (cancelled) return;
        const data = response?.data ?? response;
        const rawComments = Array.isArray(data?.comments)
          ? data.comments
          : Array.isArray(data)
            ? data
            : [];
        if (rawComments.length > 0) {
          const mapped = rawComments.map(mapApiComment);
          setPosted(mapped);
          setCount(mapped.length);
        }
      })
      .catch(() => {
        // Keep seeded comments if comments fetch fails.
      })
      .finally(() => {
        if (!cancelled) setLoadingComments(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isFromApi, postId, initialComments]);

  const submitDraft = async () => {
    const text = draft.trim();
    if (!text) return;
    const optimisticId = `me-${Date.now()}`;
    const newComment = { id: optimisticId, author: currentAuthor, time: "now", mins: 0, likes: 0, replies: [], text };
    setPosted((prev) => [newComment, ...prev]);
    setDraft("");
    setComposing(false);
    setCount((n) => n + 1);
    setSort("newest");
    onCommentAdded?.(newComment);

    if (!isFromApi || !postId) return;
    try {
      const response = await apiClient.post(
        `/v1/guildhall/posts/${encodeURIComponent(postId)}/comments`,
        { content: text },
      );
      const created = response?.data ?? response;
      if (created?.id) {
        setPosted((prev) =>
          prev.map((item) => (item.id === optimisticId ? { ...item, id: created.id } : item)),
        );
      }
    } catch {
      // Keep optimistic comment visible if backend returns error.
    }
  };

  const cancelDraft = () => {
    setDraft("");
    setComposing(false);
  };

  const handleStartEdit = (comment) => {
    setEditingCommentId(comment.id);
    setEditDraft(comment.text || "");
    setOpenMenuCommentId(null);
  };

  const handleSaveEdit = async (commentId) => {
    const text = editDraft.trim();
    if (!text) return;
    let nextText = text;
    if (isFromApi && commentId && !String(commentId).startsWith("me-")) {
      try {
        const response = await apiClient.patch(`/v1/guildhall/comments/${encodeURIComponent(commentId)}`, {
          content: text,
        });
        const data = response?.data ?? response;
        if (data?.content) nextText = data.content;
      } catch (error) {
        dispatch(showSnackbar({ message: error?.message || "Couldn't update this comment.", type: "error" }));
        return;
      }
    }
    setPosted((prev) =>
      prev.map((item) => (item.id === commentId ? { ...item, text: nextText } : item)),
    );
    onCommentUpdated?.(commentId, nextText);
    setEditingCommentId(null);
    setEditDraft("");
    dispatch(showSnackbar({ message: "Comment updated.", type: "success" }));
  };

  const handleDeleteComment = async (commentId) => {
    setOpenMenuCommentId(null);
    let successMessage = "Comment deleted.";
    if (isFromApi && commentId && !String(commentId).startsWith("me-")) {
      try {
        const response = await apiClient.delete(`/v1/guildhall/comments/${encodeURIComponent(commentId)}`);
        const data = response?.data ?? response;
        if (data?.message) successMessage = data.message;
      } catch (error) {
        dispatch(showSnackbar({ message: error?.message || "Couldn't delete this comment.", type: "error" }));
        return;
      }
    }
    setPosted((prev) => prev.filter((item) => item.id !== commentId));
    setDeletedCommentIds((prev) => new Set([...prev, commentId]));
    setCount((n) => Math.max(0, n - 1));
    onCommentDeleted?.(commentId);
    if (editingCommentId === commentId) {
      setEditingCommentId(null);
      setEditDraft("");
    }
    dispatch(showSnackbar({ title: "Deleted", message: successMessage, type: "error" }));
  };

  const submitReply = (commentId) => {
    const text = replyDraft.trim();
    if (!text) return;
    setExtraReplies((prev) => ({
      ...prev,
      [commentId]: [
        ...(prev[commentId] || []),
        { id: `me-r-${Date.now()}`, author: currentAuthor, time: "now", mins: 0, likes: 0, text },
      ],
    }));
    setReplyDraft("");
    setReplyTo(null);
  };

  const cancelReply = () => {
    setReplyDraft("");
    setReplyTo(null);
  };

  const renderReply = (reply) => (
    <div className="cm-reply" key={reply.id}>
      <Avatar person={reply.author} variant="reply" />
      <div className="cm-reply-body">
        <CommentHead author={reply.author} time={reply.time} />
        <p className="cm-comment-text">{reply.text}</p>
        <div className="cm-actions cm-actions--nested">
          <LikeButton comment={reply} liked={!!liked[reply.id]} onToggle={() => toggleLike(reply.id)} />
        </div>
      </div>
    </div>
  );

  const content = (
    <>
      <div className="cm-head">
        <div className="cm-head-left">
          <h2 className="cm-title">{C.TITLE}</h2>
          <span className="cm-count">{count}</span>
          <span className="cm-sub">{C.MOST_RECENT}</span>
        </div>
        <div className="cm-sort" role="group" aria-label={C.SORT_LABEL}>
          <button
            type="button"
            className={`cm-sort-btn ${sort === "top" ? "is-active" : ""}`}
            aria-pressed={sort === "top"}
            onClick={() => setSort("top")}
          >
            {C.TOP}
          </button>
          <button
            type="button"
            className={`cm-sort-btn ${sort === "newest" ? "is-active" : ""}`}
            aria-pressed={sort === "newest"}
            onClick={() => setSort("newest")}
          >
            {C.NEWEST}
          </button>
        </div>
      </div>

      <div className="cm-composer">
        <Avatar person={ME} />
        <div className="cm-composer-main">
          {composing ? (
            <textarea
              className="cm-field cm-field--active"
              placeholder={C.ADD_PLACEHOLDER}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              autoFocus
              rows={3}
            />
          ) : (
            <input
              className="cm-field"
              placeholder={C.ADD_PLACEHOLDER}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onFocus={() => setComposing(true)}
              aria-label={C.ADD_PLACEHOLDER}
            />
          )}
          {composing && (
            <div className="cm-composer-actions">
              <SecondaryButton text={C.CANCEL} className="cm-btn cm-btn--ghost" onClick={cancelDraft} />
              <PrimaryButton
                text={C.POST}
                className="cm-btn cm-btn--primary"
                disabled={!draft.trim()}
                onClick={submitDraft}
              />
            </div>
          )}
        </div>
      </div>

      <div className="cm-list">
        {loadingComments ? (
          <TechGuildLoader size={140} className="tg-loader-wrap--overlay" />
        ) : (
          sorted.map((comment) => (
          <div className="cm-comment" key={comment.id}>
            <Avatar person={comment.author} />
            <div className="cm-comment-body">
              <div className="cm-comment-head-row">
                <CommentHead author={comment.author} time={comment.time} />
                <div className="cm-dots-wrap">
                  <button
                    type="button"
                    className={`cm-dots${openMenuCommentId === comment.id ? " is-open" : ""}`}
                    aria-label={G.POST.MORE_OPTIONS}
                    aria-expanded={openMenuCommentId === comment.id}
                    onClick={() =>
                      setOpenMenuCommentId((prev) => (prev === comment.id ? null : comment.id))
                    }
                  >
                    <MoreVertical
                      size={16}
                      color={openMenuCommentId === comment.id ? "#103ca4" : "#71809f"}
                      strokeWidth={1.8}
                    />
                  </button>
                  {openMenuCommentId === comment.id && (
                    <div className="cm-dots-menu" role="menu">
                      <button
                        type="button"
                        role="menuitem"
                        className="cm-menu-btn cm-menu-btn--edit"
                        onClick={() => handleStartEdit(comment)}
                      >
                        <span className="cm-menu-icon-box" aria-hidden="true">
                          <Icon name="Pencil" size={14} color={COLORS.brandBlue} strokeWidth={1.9} />
                        </span>
                        <span>Edit Comment</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="cm-menu-btn cm-menu-btn--delete"
                        onClick={() => handleDeleteComment(comment.id)}
                      >
                        <span className="cm-menu-icon-box cm-menu-icon-box--delete" aria-hidden="true">
                          <Trash2 size={14} color="#c92a37" strokeWidth={1.9} />
                        </span>
                        <span>Delete Comment</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {editingCommentId === comment.id ? (
                <div className="cm-editform">
                  <textarea
                    className="cm-field cm-field--active"
                    value={editDraft}
                    onChange={(event) => setEditDraft(event.target.value)}
                    rows={2}
                    autoFocus
                  />
                  <div className="cm-replyform-actions">
                    <PrimaryButton
                      text="Save"
                      className="cm-btn cm-btn--primary cm-btn--sm"
                      disabled={!editDraft.trim()}
                      onClick={() => handleSaveEdit(comment.id)}
                    />
                    <SecondaryButton
                      text={C.CANCEL}
                      className="cm-btn cm-btn--ghost cm-btn--sm"
                      onClick={() => {
                        setEditingCommentId(null);
                        setEditDraft("");
                      }}
                    />
                  </div>
                </div>
              ) : (
                <p className="cm-comment-text">{comment.text}</p>
              )}
              <div className="cm-actions">
                <LikeButton comment={comment} liked={!!liked[comment.id]} onToggle={() => toggleLike(comment.id)} />
                <button
                  type="button"
                  className="cm-reply-link"
                  aria-label={`${C.REPLY} — ${comment.author.name}`}
                  onClick={() => {
                    setReplyTo(comment.id);
                    setReplyDraft("");
                  }}
                >
                  {C.REPLY}
                </button>
              </div>

              {comment.replies.length > 0 && (
                <div className="cm-replies">{comment.replies.map(renderReply)}</div>
              )}

              {replyTo === comment.id && (
                <div className="cm-replyform">
                  <Avatar person={ME} variant="reply" />
                  <textarea
                    className="cm-field cm-field--reply"
                    placeholder={C.REPLY_PLACEHOLDER}
                    value={replyDraft}
                    onChange={(event) => setReplyDraft(event.target.value)}
                    autoFocus
                    rows={2}
                  />
                  <div className="cm-replyform-actions">
                    <PrimaryButton
                      text={C.REPLY}
                      className="cm-btn cm-btn--primary cm-btn--sm"
                      disabled={!replyDraft.trim()}
                      onClick={() => submitReply(comment.id)}
                    />
                    <SecondaryButton text={C.CANCEL} className="cm-btn cm-btn--ghost cm-btn--sm" onClick={cancelReply} />
                  </div>
                </div>
              )}
            </div>
          </div>
        ))
        )}
      </div>
    </>
  );

  if (embedded) {
    return (
      <div className="cm-card cm-card--embedded" id={id}>
        {content}
      </div>
    );
  }

  return (
    <Cards
      variant="base"
      bg={CARD_BG}
      border="1.5px solid #E5E7EB"
      radius="md"
      shadow="2px 2px 4px rgba(0, 0, 0, 0.15)"
      className="cm-card"
      id={id}
    >
      {content}
    </Cards>
  );
}
