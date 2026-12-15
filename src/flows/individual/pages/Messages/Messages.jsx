import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Centrifuge } from "centrifuge";
import { DashboardLayout, Cards, PrimaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { communicationApi, taskManagementApi } from "@/services/api";
import "./messages.css";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "🎉", "🚀"];

function getAuthenticatedUserId(user, token) {
  const userId =
    user?.user_id ||
    user?.id ||
    user?.sub ||
    user?.user?.id ||
    user?.user?.user_id;
  if (userId) return String(userId);

  if (!token) return null;
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(window.atob(normalized));
    return payload?.user_id || payload?.sub || null;
  } catch {
    return null;
  }
}

function getQuestId(quest) {
  return quest?.quest_id || quest?.id || quest?._id;
}

function isQuestAssignedToUser(quest, userId) {
  if (!userId) return true;

  const possibleAssignees = [
    quest?.assignee,
    quest?.freelancer,
    quest?.accepted_party,
    quest?.individual,
    quest?.assigned_to,
  ];

  const explicitAssigneeIds = possibleAssignees.flatMap((assignee) => {
    if (!assignee) return [];
    if (typeof assignee === "string" || typeof assignee === "number") return [String(assignee)];
    return [
      assignee.id,
      assignee.user_id,
      assignee.individual_id,
      assignee.freelancer_id,
      assignee.party_id,
      assignee._id,
    ].filter((value) => value != null).map((value) => String(value));
  });

  const directAssigneeIds = [
    quest?.assignee_id,
    quest?.freelancer_id,
    quest?.individual_id,
    quest?.assigned_user_id,
  ].filter((value) => value != null).map((value) => String(value));

  const allAssigneeIds = [...new Set([...explicitAssigneeIds, ...directAssigneeIds])];
  if (allAssigneeIds.length === 0) return true;

  return allAssigneeIds.includes(String(userId));
}

function getQuestChannelId(questChannels, questId, channelId = null) {
  if (channelId) return channelId;
  const listedChannel = questChannels?.find(
    (channel) => String(channel?.quest_id) === String(questId)
      || String(channel?.id) === `quest-${questId}`
  );
  return listedChannel?.id || `quest-${questId}`;
}

function getDisplayText(value, fallback = "") {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => getDisplayText(item)).filter(Boolean).join(", ") || fallback;
  }
  if (value && typeof value === "object") {
    for (const key of ["name", "title", "label", "value", "company_name", "display_name", "full_name"]) {
      const text = getDisplayText(value[key]);
      if (text) return text;
    }
  }
  return fallback;
}

function getCounterpartyName(quest, role) {
  if (role === "client") {
    return getDisplayText(
      quest?.freelancer?.full_name ||
        quest?.freelancer?.name ||
        quest?.freelancer_name ||
        quest?.assignee_name ||
        quest?.individual_name,
      "Not assigned",
    );
  }
  return getDisplayText(quest?.client_name, "Not specified");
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

function getSafeFileUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function sortMessagesByCreatedAt(messages) {
  return [...messages].sort((left, right) => {
    const leftTime = Date.parse(left?.created_at);
    const rightTime = Date.parse(right?.created_at);
    if (!Number.isFinite(leftTime) || !Number.isFinite(rightTime)) return 0;
    return leftTime - rightTime;
  });
}

function formatMessageTimestamp(value) {
  const timestamp = new Date(value);
  return Number.isNaN(timestamp.getTime())
    ? ""
    : timestamp.toLocaleString();
}

function getPublishedMessage(data) {
  const candidates = [data?.message, data?.data?.message, data?.data, data];
  return candidates.find((candidate) =>
    candidate && typeof candidate === "object" && candidate.id
  ) || null;
}

export default function Messages() {
  const { user, token } = useAuth();
  const [quests, setQuests] = useState([]);
  const [selectedQuestId, setSelectedQuestId] = useState(null);
  const [selectedDmChannel, setSelectedDmChannel] = useState(null);
  const [selectedPartyChannel, setSelectedPartyChannel] = useState(null);
  const [search, setSearch] = useState("");
  const [messageSearchResults, setMessageSearchResults] = useState([]);
  const [messageSearchLoading, setMessageSearchLoading] = useState(false);
  const [messageSearchError, setMessageSearchError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [questDetails, setQuestDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState("");
  const [subscriptionConnected, setSubscriptionConnected] = useState(false);
  const [channelDetails, setChannelDetails] = useState(null);
  const [channelDetailsLoading, setChannelDetailsLoading] = useState(false);
  const [channelDetailsError, setChannelDetailsError] = useState("");
  const [mutingChannel, setMutingChannel] = useState(false);
  const [muteChannelError, setMuteChannelError] = useState("");
  const [channelMembers, setChannelMembers] = useState([]);
  const [channelMembersLoading, setChannelMembersLoading] = useState(false);
  const [channelMembersError, setChannelMembersError] = useState("");
  const [channelMessages, setChannelMessages] = useState([]);
  const [channelMessagesLoading, setChannelMessagesLoading] = useState(false);
  const [channelMessagesError, setChannelMessagesError] = useState("");
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [pinnedMessagesLoading, setPinnedMessagesLoading] = useState(false);
  const [pinnedMessagesError, setPinnedMessagesError] = useState("");
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [nextMessagesCursor, setNextMessagesCursor] = useState(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [sendMessageError, setSendMessageError] = useState("");
  const [deletingMessageId, setDeletingMessageId] = useState(null);
  const [deleteMessageError, setDeleteMessageError] = useState("");
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editMessageDraft, setEditMessageDraft] = useState("");
  const [savingMessage, setSavingMessage] = useState(false);
  const [editMessageError, setEditMessageError] = useState("");
  const [pinningMessageId, setPinningMessageId] = useState(null);
  const [pinMessageError, setPinMessageError] = useState("");
  const [reactingMessageId, setReactingMessageId] = useState(null);
  const [messageReactionError, setMessageReactionError] = useState("");
  const [channels, setChannels] = useState({ dm: [], party: [], quest: [] });
  const [channelsLoading, setChannelsLoading] = useState(true);
  const [channelsError, setChannelsError] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [creatingChannel, setCreatingChannel] = useState(false);
  const [createChannelError, setCreateChannelError] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [fileUploadError, setFileUploadError] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const fileInputRef = useRef(null);
  const selectedQuestIdRef = useRef(selectedQuestId);

  useEffect(() => {
    selectedQuestIdRef.current = selectedQuestId;
  }, [selectedQuestId]);

  const fetchChannels = useCallback(async () => {
    setChannelsLoading(true);
    setChannelsError("");
    try {
      const response = await communicationApi.getChannels();
      if (
        !response ||
        !Array.isArray(response.dm) ||
        !Array.isArray(response.party) ||
        !Array.isArray(response.quest)
      ) {
        throw new Error("The communication channels API returned an invalid response.");
      }
      setChannels({
        dm: response.dm,
        party: response.party,
        quest: response.quest,
      });
    } catch (requestError) {
      console.error("Error fetching communication channels:", requestError);
      setChannelsError(requestError?.message || "Unable to load communication channels.");
      setChannels({ dm: [], party: [], quest: [] });
    } finally {
      setChannelsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChannels();
  }, [fetchChannels]);

  const createDirectMessageChannel = async (event) => {
    event.preventDefault();
    const cleanRecipientId = recipientId.trim();
    if (!cleanRecipientId) {
      setCreateChannelError("Enter a recipient user ID.");
      return;
    }

    setCreatingChannel(true);
    setCreateChannelError("");
    try {
      await communicationApi.createDirectMessageChannel(cleanRecipientId);
      setRecipientId("");
      await fetchChannels();
    } catch (requestError) {
      console.error("Error creating a direct message channel:", requestError);
      setCreateChannelError(requestError?.message || "Unable to create the direct message channel.");
    } finally {
      setCreatingChannel(false);
    }
  };

  const fetchQuests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = isClient
        ? await taskManagementApi.getClientActiveQuests()
        : await taskManagementApi.getMyWork();
      const questList = Array.isArray(response)
        ? response
        : response?.quests || response?.active_quests;
      if (!Array.isArray(questList)) {
        throw new Error("The active quests API returned an invalid response.");
      }

      const loggedInUserId = getAuthenticatedUserId(user, token);
      const assignedQuestList = isClient
        ? questList
        : questList.filter((quest) => isQuestAssignedToUser(quest, loggedInUserId));

      const activeQuests = await Promise.all(assignedQuestList.map(async (quest) => {
        const questId = getQuestId(quest);
        if (!questId) {
          throw new Error(`The active quest "${quest.title || "Untitled"}" is missing its quest ID.`);
        }

        const milestoneResponse = isClient
          ? await taskManagementApi.getClientQuestMilestones(questId)
          : await taskManagementApi.getQuestMilestones(questId);
        const milestones = Array.isArray(milestoneResponse)
          ? milestoneResponse
          : milestoneResponse?.milestones;
        if (!Array.isArray(milestones)) {
          throw new Error(`Milestones for quest "${quest.title || questId}" could not be loaded.`);
        }

        return {
          ...quest,
          id: questId,
          milestones,
          milestone_count: quest.milestone_count ?? milestones.length,
        };
      }));

      setQuests(activeQuests);
      setSelectedQuestId((current) =>
        selectedDmChannel
          ? null
          : activeQuests.some((quest) => String(getQuestId(quest)) === String(current))
          ? current
          : getQuestId(activeQuests[0]) || null,
      );
    } catch (requestError) {
      console.error(`Error fetching ${isClient ? "client" : "individual"} active quests for communication:`, requestError);
      setError(requestError?.message || "Unable to load quests. Please try again.");
      setQuests([]);
      setSelectedQuestId(null);
    } finally {
      setLoading(false);
    }
  }, [isClient, selectedDmChannel, token, user]);

  useEffect(() => {
    fetchQuests();
    const intervalId = window.setInterval(fetchQuests, 30000);
    return () => window.clearInterval(intervalId);
  }, [fetchQuests]);

  useEffect(() => {
    const query = search.trim();
    if (!query) {
      setMessageSearchResults([]);
      setMessageSearchError("");
      setMessageSearchLoading(false);
      return undefined;
    }

    let active = true;
    setMessageSearchLoading(true);
    setMessageSearchError("");
    const timeoutId = window.setTimeout(() => {
      communicationApi.searchMessages(query)
        .then((response) => {
          if (!active) return;
          if (!Array.isArray(response?.messages)) {
            throw new Error("The communication message search API returned an invalid response.");
          }
          setMessageSearchResults(response.messages);
        })
        .catch((requestError) => {
          if (!active) return;
          console.error("Error searching communication messages:", requestError);
          setMessageSearchError(requestError?.message || "Unable to search messages.");
          setMessageSearchResults([]);
        })
        .finally(() => {
          if (active) setMessageSearchLoading(false);
        });
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [search]);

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
  }, [selectedDmChannel, selectedQuestId]);

  useEffect(() => {
    if (!selectedQuestId || selectedDmChannel) {
      setChannelDetails(null);
      setChannelDetailsLoading(false);
      setChannelAccessError("");
      return undefined;
    }

    const listedChannel = channels.quest.find(
      (channel) => String(channel?.quest_id) === String(selectedQuestId)
        || String(channel?.id) === `quest-${selectedQuestId}`
    );
    const channelCandidates = [
      listedChannel?.id,
      listedChannel?.channel_id,
      listedChannel?.name,
      `quest-${selectedQuestId}`,
    ].filter((channelId, index, all) =>
      channelId && all.findIndex((candidate) => String(candidate) === String(channelId)) === index
    );
    let active = true;
    setChannelDetails(null);
    setChannelDetailsLoading(true);

    Promise.allSettled(
      channelCandidates.map((channelId) => communicationApi.getChannelDetails(channelId))
    ).then((results) => {
      if (!active) return;
      const fulfilled = results.find((result) => result.status === "fulfilled");
      if (!fulfilled) {
        console.error("Error fetching quest channel details:", results);
        setChannelAccessError("This quest channel has not been created or your account has not been added as a member.");
        return;
      }
      const response = fulfilled.value;
        const details = response?.channel || response;
        if (!details || typeof details !== "object") {
          throw new Error("The communication channel details API returned an invalid response.");
        }
        setChannelDetails(details);
        setChannelAccessError("");
    }).catch((requestError) => {
      if (!active) return;
      console.error("Error fetching quest channel details:", requestError);
    }).finally(() => {
      if (active) setChannelDetailsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [channels.quest, selectedDmChannel, selectedQuestId]);

  useEffect(() => {
    if (!selectedQuestId || selectedDmChannel) {
      setChannelMembers([]);
      setChannelMembersError("");
      setChannelMembersLoading(false);
      return undefined;
    }

    const channelId = channelDetails?.id || `quest-${selectedQuestId}`;
    let active = true;
    setChannelMembers([]);
    setChannelMembersLoading(true);
    setChannelMembersError("");

    communicationApi.getChannelMembers(channelId)
      .then((response) => {
        if (!active) return;
        const members = Array.isArray(response)
          ? response
          : response?.members;
        if (!Array.isArray(members)) {
          throw new Error("The communication channel members API returned an invalid response.");
        }
        setChannelMembers(members);
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Error fetching quest channel members:", requestError);
        setChannelMembersError(requestError?.message || "Unable to load channel members.");
      })
      .finally(() => {
        if (active) setChannelMembersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channelDetails?.id, selectedDmChannel, selectedQuestId]);

  useEffect(() => {
    if (!selectedQuestId || selectedDmChannel) {
      setPinnedMessages([]);
      setPinnedMessagesError("");
      setPinnedMessagesLoading(false);
      return undefined;
    }

    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === String(selectedQuestId)
        || String(channel.id) === `quest-${selectedQuestId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${selectedQuestId}`;
    let active = true;
    setPinnedMessages([]);
    setPinnedMessagesLoading(true);
    setPinnedMessagesError("");

    communicationApi.getPinnedChannelMessages(channelId)
      .then((response) => {
        if (!active) return;
        if (!Array.isArray(response?.messages)) {
          throw new Error("The pinned channel messages API returned an invalid response.");
        }
        setPinnedMessages(response.messages);
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Error fetching pinned quest channel messages:", requestError);
        setPinnedMessagesError(requestError?.message || "Unable to load pinned messages.");
      })
      .finally(() => {
        if (active) setPinnedMessagesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channelDetails?.id, channels.quest, selectedDmChannel, selectedQuestId]);

  useEffect(() => {
    if (selectedDmChannel || selectedPartyChannel) {
      return undefined;
    }

    if (!selectedQuestId) {
      setChannelMessages([]);
      setChannelMessagesError("");
      setChannelMessagesLoading(false);
      setHasMoreMessages(false);
      setNextMessagesCursor(null);
      return undefined;
    }

    const channelId = getQuestChannelId(channels.quest, selectedQuestId, channelDetails?.id);
    let active = true;
    const cachedMessages = questMessagesByChannel[String(channelId)] || [];
    setChannelMessages(cachedMessages);
    setChannelMessagesLoading(cachedMessages.length === 0);
    setChannelMessagesError("");
    fetchAllChannelMessages(channelId)
      .then((messages) => {
        if (!active) return;
        setChannelMessages((currentMessages) => {
          const messagesById = new Map(
            currentMessages.filter((message) => message?.id).map((message) => [message.id, message])
          );
          messages.forEach((message) => {
            if (message?.id) messagesById.set(message.id, message);
          });
          const sortedMessages = sortMessagesByCreatedAt([...messagesById.values()]);
          setQuestMessagesByChannel((current) => ({
            ...current,
            [String(channelId)]: sortedMessages,
          }));
          return sortedMessages;
        });
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Error fetching quest channel messages:", requestError);
        setChannelMessagesError(requestError?.message || "Unable to load channel messages.");
      })
      .finally(() => {
        if (active) setChannelMessagesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channelDetails?.id, channels.quest, selectedDmChannel, selectedPartyChannel, selectedQuestId]);

  const loadOlderMessages = async () => {
    if (!selectedQuestId || !nextMessagesCursor || loadingOlderMessages) return;

    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === String(selectedQuestId)
        || String(channel.id) === `quest-${selectedQuestId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${selectedQuestId}`;
    setLoadingOlderMessages(true);
    setChannelMessagesError("");
    try {
      const response = await communicationApi.getChannelMessages(channelId, {
        cursor: nextMessagesCursor,
      });
      if (!Array.isArray(response?.messages)) {
        throw new Error("The communication channel messages API returned an invalid response.");
      }

      setChannelMessages((currentMessages) => {
        const messagesById = new Map(
          currentMessages.filter((message) => message?.id).map((message) => [message.id, message])
        );
        const messagesWithoutId = currentMessages.filter((message) => !message?.id);
        response.messages.forEach((message) => {
          if (message?.id) messagesById.set(message.id, message);
          else messagesWithoutId.push(message);
        });
        return sortMessagesByCreatedAt([...messagesById.values(), ...messagesWithoutId]);
      });
      setHasMoreMessages(Boolean(response.has_more));
      setNextMessagesCursor(response.next_cursor || null);
    } catch (requestError) {
      console.error("Error loading older quest channel messages:", requestError);
      setChannelMessagesError(requestError?.message || "Unable to load older messages.");
    } finally {
      setLoadingOlderMessages(false);
    }
  };

  const sendChannelMessage = async (event) => {
    event.preventDefault();
    const contentText = messageDraft.trim();
    if ((!selectedQuestId && !selectedDmChannel?.id && !selectedPartyChannel?.id) || !contentText || sendingMessage) return;

    const channelKey = String(selectedDmChannel?.id || selectedPartyChannel?.id || selectedQuestId);
    const listedChannel = selectedDmChannel
      ? selectedDmChannel
      : selectedPartyChannel
        ? selectedPartyChannel
        : channels.quest.find((channel) =>
          String(channel?.quest_id) === channelKey
          || String(channel?.id) === `quest-${channelKey}`
        );
    const channelId = channelDetails?.id || listedChannel?.id;
    if (!channelId) {
      setSendMessageError("This channel is unavailable or your account has not been added as a member.");
      return;
    }
    const channelCandidates = [
      channelDetails?.id,
      listedChannel?.id,
      listedChannel?.channel_id,
      listedChannel?.name,
    ].filter((channelId, index, all) =>
      channelId && all.findIndex((candidate) => String(candidate) === String(channelId)) === index
    );
    setSendingMessage(true);
    setSendMessageError("");
    try {
      let response = null;
      let lastError = null;
      for (const channelId of channelCandidates) {
        try {
          response = await communicationApi.sendChannelMessage(channelId, {
            content_text: contentText,
            message_type: "text",
          });
          if (response?.id) break;
        } catch (requestError) {
          lastError = requestError;
        }
      }
      if (!response || typeof response !== "object" || !response.id) {
        throw lastError || new Error("The communication send-message API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === channelKey) {
        setChannelMessages((currentMessages) => {
          const nextMessages = currentMessages.some((message) => message?.id === response.id)
            ? currentMessages
            : [...currentMessages, response];
          const sortedMessages = sortMessagesByCreatedAt(nextMessages);
          if (selectedDmChannel?.id) {
            setDmMessagesByChannel((current) => ({
              ...current,
              [String(selectedDmChannel.id)]: sortedMessages,
            }));
          }
          return sortedMessages;
        });
        setMessageDraft("");
      }
    } catch (requestError) {
      console.error("Error sending a quest channel message:", requestError);
      setSendMessageError(requestError?.message || "Unable to send this message.");
    } finally {
      setSendingMessage(false);
    }
  };

  const deleteChannelMessage = async (messageId) => {
    if ((!selectedQuestId && !selectedDmChannel?.id) || !messageId || deletingMessageId) return;

    const channelKey = String(selectedDmChannel?.id || selectedQuestId);
    const listedChannel = selectedDmChannel
      ? selectedDmChannel
      : channels.quest.find(
          (channel) => String(channel.quest_id) === channelKey
            || String(channel.id) === `quest-${channelKey}`
        );
    const channelId = channelDetails?.id || listedChannel?.id || channelKey;
    setDeletingMessageId(messageId);
    setDeleteMessageError("");
    try {
      const response = await communicationApi.deleteChannelMessage(channelId, messageId);
      if (!response || response.tombstone !== true) {
        throw new Error("The communication delete-message API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === channelKey) {
        setChannelMessages((currentMessages) => {
          const nextMessages = currentMessages.map((message) =>
            message.id === messageId
              ? { ...message, deleted: true, content_text: "" }
              : message
          );
          if (selectedDmChannel?.id) {
            setDmMessagesByChannel((current) => ({
              ...current,
              [String(selectedDmChannel.id)]: nextMessages,
            }));
          }
          return nextMessages;
        });
        setPinnedMessages((currentMessages) =>
          currentMessages.filter((message) => message.id !== messageId)
        );
      }
    } catch (requestError) {
      console.error("Error deleting a quest channel message:", requestError);
      setDeleteMessageError(requestError?.message || "Unable to delete this message.");
    } finally {
      setDeletingMessageId(null);
    }
  };

  const startEditingMessage = (message) => {
    setEditingMessageId(message.id);
    setEditMessageDraft(message.content_text || "");
    setEditMessageError("");
  };

  const cancelEditingMessage = () => {
    setEditingMessageId(null);
    setEditMessageDraft("");
    setEditMessageError("");
  };

  const saveEditedMessage = async (event, messageId) => {
    event.preventDefault();
    const contentText = editMessageDraft.trim();
    if ((!selectedQuestId && !selectedDmChannel?.id) || !contentText || savingMessage) return;

    const channelKey = String(selectedDmChannel?.id || selectedQuestId);
    const listedChannel = selectedDmChannel
      ? selectedDmChannel
      : channels.quest.find(
          (channel) => String(channel.quest_id) === channelKey
            || String(channel.id) === `quest-${channelKey}`
        );
    const channelId = channelDetails?.id || listedChannel?.id || channelKey;
    setSavingMessage(true);
    setEditMessageError("");
    try {
      const response = await communicationApi.updateChannelMessage(channelId, messageId, {
        content_text: contentText,
      });
      const updatedMessage = response?.message || response;
      if (!updatedMessage || updatedMessage.id !== messageId) {
        throw new Error("The communication update-message API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === channelKey) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === messageId ? updatedMessage : message
          )
        );
        setPinnedMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === messageId ? updatedMessage : message
          )
        );
        cancelEditingMessage();
      }
    } catch (requestError) {
      console.error("Error updating a quest channel message:", requestError);
      setEditMessageError(requestError?.message || "Unable to update this message.");
    } finally {
      setSavingMessage(false);
    }
  };

  const setChannelMessagePinned = async (messageId, isPinned) => {
    if ((!selectedQuestId && !selectedDmChannel?.id) || !messageId || pinningMessageId) return;

    const channelKey = String(selectedDmChannel?.id || selectedQuestId);
    const listedChannel = selectedDmChannel
      ? selectedDmChannel
      : channels.quest.find(
          (channel) => String(channel.quest_id) === channelKey
            || String(channel.id) === `quest-${channelKey}`
        );
    const channelId = channelDetails?.id || listedChannel?.id || channelKey;
    setPinningMessageId(messageId);
    setPinMessageError("");
    try {
      const response = isPinned
        ? await communicationApi.pinChannelMessage(channelId, messageId)
        : await communicationApi.unpinChannelMessage(channelId, messageId);
      if (!response || typeof response !== "object" || response.message_id !== messageId) {
        throw new Error("The communication pin status API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === channelKey) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === messageId ? { ...message, is_pinned: isPinned } : message
          )
        );
        if (isPinned) {
          const pinnedMessage = channelMessages.find((message) => message.id === messageId);
          if (pinnedMessage) {
            setPinnedMessages((currentMessages) => [
              ...currentMessages.filter((message) => message.id !== messageId),
              { ...pinnedMessage, is_pinned: true },
            ]);
          }
        } else {
          setPinnedMessages((currentMessages) =>
            currentMessages.filter((message) => message.id !== messageId)
          );
        }
      }
    } catch (requestError) {
      console.error("Error updating a quest channel message pin:", requestError);
      setPinMessageError(requestError?.message || "Unable to update this message's pin status.");
    } finally {
      setPinningMessageId(null);
    }
  };

  const reactToChannelMessage = async (messageId, emoji) => {
    if ((!selectedQuestId && !selectedDmChannel?.id) || !messageId || reactingMessageId) return;

    const channelKey = String(selectedDmChannel?.id || selectedQuestId);
    const listedChannel = selectedDmChannel
      ? selectedDmChannel
      : channels.quest.find(
          (channel) => String(channel.quest_id) === channelKey
            || String(channel.id) === `quest-${channelKey}`
        );
    const channelId = channelDetails?.id || listedChannel?.id || channelKey;
    setReactingMessageId(messageId);
    setMessageReactionError("");
    try {
      const response = await communicationApi.addMessageReaction(channelId, messageId, emoji);
      if (!response || !response.id || response.message_id !== messageId || response.emoji !== emoji) {
        throw new Error("The communication add-reaction API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === channelKey) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) => {
            if (message.id !== messageId) return message;
            const reactions = Array.isArray(message.reactions) ? message.reactions : [];
            const existing = reactions.find((reaction) => reaction.emoji === emoji);
            if (existing?.me) return message;

            const reactionUserId = response.user_id || currentUserId;
            const updatedReaction = existing
              ? {
                  ...existing,
                  count: (Number(existing.count) || 0) + 1,
                  me: true,
                  users: [
                    ...(Array.isArray(existing.users) ? existing.users : []),
                    ...(reactionUserId ? [reactionUserId] : []),
                  ],
                }
              : {
                  ...response,
                  count: 1,
                  me: true,
                  users: reactionUserId ? [reactionUserId] : [],
                };
            const nextReactions = existing
              ? reactions.map((reaction) => reaction.emoji === emoji ? updatedReaction : reaction)
              : [...reactions, updatedReaction];
            return { ...message, reactions: nextReactions };
          })
        );
      }
    } catch (requestError) {
      console.error("Error reacting to a quest channel message:", requestError);
      setMessageReactionError(requestError?.message || "Unable to add this reaction.");
    } finally {
      setReactingMessageId(null);
    }
  };

  const removeChannelMessageReaction = async (messageId, reactionId) => {
    if ((!selectedQuestId && !selectedDmChannel?.id) || !messageId || !reactionId || reactingMessageId) return;

    const channelKey = String(selectedDmChannel?.id || selectedQuestId);
    const listedChannel = selectedDmChannel
      ? selectedDmChannel
      : channels.quest.find(
          (channel) => String(channel.quest_id) === channelKey
            || String(channel.id) === `quest-${channelKey}`
        );
    const channelId = channelDetails?.id || listedChannel?.id || channelKey;
    setReactingMessageId(messageId);
    setMessageReactionError("");
    try {
      const response = await communicationApi.removeMessageReaction(channelId, messageId, reactionId);
      if (!response || response.reaction_id !== reactionId) {
        throw new Error("The communication remove-reaction API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === channelKey) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) => {
            if (message.id !== messageId) return message;
            const remainingReactions = (Array.isArray(message.reactions) ? message.reactions : [])
              .flatMap((reaction) => {
                if (reaction.id !== reactionId) return [reaction];
                const nextUsers = (Array.isArray(reaction.users) ? reaction.users : [])
                  .filter((userId) => String(userId) !== String(currentUserId));
                const nextCount = Math.max(0, (Number(reaction.count) || 0) - 1);
                return nextCount > 0
                  ? [{ ...reaction, count: nextCount, me: false, users: nextUsers }]
                  : [];
              });
            return { ...message, reactions: remainingReactions };
          })
        );
      }
    } catch (requestError) {
      console.error("Error removing a quest channel message reaction:", requestError);
      setMessageReactionError(requestError?.message || "Unable to remove this reaction.");
    } finally {
      setReactingMessageId(null);
    }
  };

  const toggleChannelMute = async () => {
    if ((!selectedQuestId && !selectedDmChannel?.id) || !channelDetails?.id || mutingChannel) return;
    const muted = channelDetails.is_muted !== true;

    setMutingChannel(true);
    setMuteChannelError("");
    try {
      const response = await communicationApi.setChannelMuted(channelDetails.id, muted);
      if (!response || response.muted !== muted) {
        throw new Error("The communication mute-channel API returned an invalid response.");
      }
      setChannelDetails((currentDetails) =>
        currentDetails ? { ...currentDetails, is_muted: muted } : currentDetails
      );
    } catch (requestError) {
      console.error("Error updating quest channel mute status:", requestError);
      setMuteChannelError(requestError?.message || "Unable to update channel notifications.");
    } finally {
      setMutingChannel(false);
    }
  };

  useEffect(() => {
    setUploadedFile(null);
    setFileUploadError("");
    setMessageDraft("");
    setSendMessageError("");
    setDeleteMessageError("");
    setEditingMessageId(null);
    setEditMessageDraft("");
    setEditMessageError("");
    setPinMessageError("");
    setMessageReactionError("");
    setMuteChannelError("");
  }, [selectedDmChannel, selectedQuestId]);

  const uploadChannelFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file || (!selectedQuestId && !selectedDmChannel?.id)) return;

    const channelId = channelDetails?.id || selectedDmChannel?.id || `quest-${selectedQuestId}`;
    setUploadingFile(true);
    setFileUploadError("");
    try {
      const response = await communicationApi.uploadChannelFile(channelId, file);
      if (!response || typeof response !== "object" || !response.message) {
        throw new Error("The communication file upload API returned an invalid response.");
      }
      setUploadedFile({
        questId: String(selectedDmChannel?.id || selectedQuestId),
        response,
      });
      setChannelMessages((currentMessages) => {
        const nextMessages = response.message?.id
          && currentMessages.some((message) => message?.id === response.message.id)
          ? currentMessages
          : [...currentMessages, response.message];
        return sortMessagesByCreatedAt(nextMessages);
      });
    } catch (requestError) {
      console.error("Error uploading a communication file:", requestError);
      setFileUploadError(requestError?.message || "Unable to upload this file.");
    } finally {
      setUploadingFile(false);
      event.target.value = "";
    }
  };

  useEffect(() => {
    if (!selectedQuestId || selectedDmChannel) {
      return undefined;
    }

    const userId = getAuthenticatedUserId(user, token);
    if (!userId) {
      return undefined;
    }

    const questId = String(selectedQuestId);
    const channelName = getQuestChannelId(channels.quest, questId, channelDetails?.id);
    let active = true;
    let centrifugeClient = null;
    let channelSubscription = null;

    const connectToChannel = async () => {
      const [, tokenResponse] = await Promise.all([
        communicationApi.subscribeCentrifugoChannel({
          user: userId,
          channel: channelName,
        }),
        communicationApi.getCentrifugoToken(),
      ]);
      if (!active) return;
      if (!tokenResponse?.token || !tokenResponse?.ws_url) {
        throw new Error("The Centrifugo token API returned an invalid response.");
      }

      const socketUrl = new URL(tokenResponse.ws_url);
      if (socketUrl.protocol !== "ws:" && socketUrl.protocol !== "wss:") {
        throw new Error("The Centrifugo token API returned an invalid WebSocket URL.");
      }

      centrifugeClient = new Centrifuge(tokenResponse.ws_url, {
        token: tokenResponse.token,
        getToken: async () => {
          const refreshedToken = await communicationApi.getCentrifugoToken();
          if (!refreshedToken?.token) {
            throw new Error("The Centrifugo token API did not return a refreshed token.");
          }
          return refreshedToken.token;
        },
      });

      channelSubscription = centrifugeClient.newSubscription(channelName);
      channelSubscription.on("publication", (context) => {
        if (!active || String(selectedQuestIdRef.current) !== questId) return;
        const publishedMessage = getPublishedMessage(context?.data);
        if (!publishedMessage) return;

        setChannelMessages((currentMessages) => {
          const nextMessages = currentMessages.some((message) => message.id === publishedMessage.id)
            ? currentMessages.map((message) =>
                message.id === publishedMessage.id ? publishedMessage : message
              )
            : [...currentMessages, publishedMessage];
          return sortMessagesByCreatedAt(nextMessages);
        });
        setPinnedMessages((currentMessages) =>
          publishedMessage.is_pinned
            ? [
                ...currentMessages.filter((message) => message.id !== publishedMessage.id),
                publishedMessage,
              ]
            : currentMessages.filter((message) => message.id !== publishedMessage.id)
        );
      });
      channelSubscription.on("subscribed", () => {
        if (!active) return;
      });
      channelSubscription.on("subscribing", () => {
        if (!active) return;
      });
      channelSubscription.on("error", (context) => {
        if (!active) return;
        console.error("Quest channel subscription error:", context?.error || context);
      });
      centrifugeClient.on("disconnected", (context) => {
        if (!active) return;
        console.warn("Quest channel live connection disconnected:", context?.reason || "Disconnected");
      });
      centrifugeClient.on("error", (context) => {
        console.error("Centrifugo client error:", context?.error || context);
      });
      channelSubscription.subscribe();
      centrifugeClient.connect();
    };

    connectToChannel().catch((requestError) => {
      if (!active) return;
      console.error("Error connecting to the quest communication channel:", requestError);
    });

    return () => {
      active = false;
      channelSubscription?.unsubscribe();
      channelSubscription?.removeAllListeners();
      centrifugeClient?.disconnect();
      centrifugeClient?.removeAllListeners();
    };
  }, [channelDetails?.id, channels.quest, selectedDmChannel, selectedQuestId, token, user]);

  useEffect(() => {
    if (!selectedQuestId) {
      setChannelDetails(null);
      setChannelDetailsError("");
      setChannelDetailsLoading(false);
      return undefined;
    }

    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === String(selectedQuestId)
        || String(channel.id) === `quest-${selectedQuestId}`
    );
    const channelId = listedChannel?.id || `quest-${selectedQuestId}`;
    let active = true;
    setChannelDetails(null);
    setChannelDetailsLoading(true);
    setChannelDetailsError("");

    communicationApi.getChannelDetails(channelId)
      .then((response) => {
        if (!active) return;
        const details = response?.channel || response;
        if (!details || typeof details !== "object") {
          throw new Error("The communication channel details API returned an invalid response.");
        }
        setChannelDetails(details);
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Error fetching quest channel details:", requestError);
        setChannelDetailsError(requestError?.message || "Unable to load quest channel details.");
      })
      .finally(() => {
        if (active) setChannelDetailsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channels.quest, selectedQuestId]);

  useEffect(() => {
    if (!selectedQuestId) {
      setChannelMembers([]);
      setChannelMembersError("");
      setChannelMembersLoading(false);
      return undefined;
    }

    const channelId = channelDetails?.id || `quest-${selectedQuestId}`;
    let active = true;
    setChannelMembers([]);
    setChannelMembersLoading(true);
    setChannelMembersError("");

    communicationApi.getChannelMembers(channelId)
      .then((response) => {
        if (!active) return;
        const members = Array.isArray(response)
          ? response
          : response?.members;
        if (!Array.isArray(members)) {
          throw new Error("The communication channel members API returned an invalid response.");
        }
        setChannelMembers(members);
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Error fetching quest channel members:", requestError);
        setChannelMembersError(requestError?.message || "Unable to load channel members.");
      })
      .finally(() => {
        if (active) setChannelMembersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channelDetails?.id, selectedQuestId]);

  useEffect(() => {
    if (!selectedQuestId) {
      setPinnedMessages([]);
      setPinnedMessagesError("");
      setPinnedMessagesLoading(false);
      return undefined;
    }

    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === String(selectedQuestId)
        || String(channel.id) === `quest-${selectedQuestId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${selectedQuestId}`;
    let active = true;
    setPinnedMessages([]);
    setPinnedMessagesLoading(true);
    setPinnedMessagesError("");

    communicationApi.getPinnedChannelMessages(channelId)
      .then((response) => {
        if (!active) return;
        if (!Array.isArray(response?.messages)) {
          throw new Error("The pinned channel messages API returned an invalid response.");
        }
        setPinnedMessages(response.messages);
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Error fetching pinned quest channel messages:", requestError);
        setPinnedMessagesError(requestError?.message || "Unable to load pinned messages.");
      })
      .finally(() => {
        if (active) setPinnedMessagesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channelDetails?.id, channels.quest, selectedQuestId]);

  useEffect(() => {
    if (!selectedQuestId) {
      setChannelMessages([]);
      setChannelMessagesError("");
      setChannelMessagesLoading(false);
      setHasMoreMessages(false);
      setNextMessagesCursor(null);
      return undefined;
    }

    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === String(selectedQuestId)
        || String(channel.id) === `quest-${selectedQuestId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${selectedQuestId}`;
    let active = true;
    setChannelMessages([]);
    setChannelMessagesLoading(true);
    setChannelMessagesError("");
    setHasMoreMessages(false);
    setNextMessagesCursor(null);

    communicationApi.getChannelMessages(channelId)
      .then((response) => {
        if (!active) return;
        if (!Array.isArray(response?.messages)) {
          throw new Error("The communication channel messages API returned an invalid response.");
        }
        setChannelMessages(sortMessagesByCreatedAt(response.messages));
        setHasMoreMessages(Boolean(response.has_more));
        setNextMessagesCursor(response.next_cursor || null);
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Error fetching quest channel messages:", requestError);
        setChannelMessagesError(requestError?.message || "Unable to load channel messages.");
      })
      .finally(() => {
        if (active) setChannelMessagesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [channelDetails?.id, channels.quest, selectedQuestId]);

  const loadOlderMessages = async () => {
    if (!selectedQuestId || !nextMessagesCursor || loadingOlderMessages) return;

    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === String(selectedQuestId)
        || String(channel.id) === `quest-${selectedQuestId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${selectedQuestId}`;
    setLoadingOlderMessages(true);
    setChannelMessagesError("");
    try {
      const response = await communicationApi.getChannelMessages(channelId, {
        cursor: nextMessagesCursor,
      });
      if (!Array.isArray(response?.messages)) {
        throw new Error("The communication channel messages API returned an invalid response.");
      }

      setChannelMessages((currentMessages) => {
        const messagesById = new Map(
          currentMessages.filter((message) => message?.id).map((message) => [message.id, message])
        );
        const messagesWithoutId = currentMessages.filter((message) => !message?.id);
        response.messages.forEach((message) => {
          if (message?.id) messagesById.set(message.id, message);
          else messagesWithoutId.push(message);
        });
        return sortMessagesByCreatedAt([...messagesById.values(), ...messagesWithoutId]);
      });
      setHasMoreMessages(Boolean(response.has_more));
      setNextMessagesCursor(response.next_cursor || null);
    } catch (requestError) {
      console.error("Error loading older quest channel messages:", requestError);
      setChannelMessagesError(requestError?.message || "Unable to load older messages.");
    } finally {
      setLoadingOlderMessages(false);
    }
  };

  const sendChannelMessage = async (event) => {
    event.preventDefault();
    const contentText = messageDraft.trim();
    if (!selectedQuestId || !contentText || sendingMessage) return;

    const questId = String(selectedQuestId);
    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === questId
        || String(channel.id) === `quest-${questId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${questId}`;
    setSendingMessage(true);
    setSendMessageError("");
    try {
      const response = await communicationApi.sendChannelMessage(channelId, {
        content_text: contentText,
        message_type: "text",
      });
      if (!response || typeof response !== "object" || !response.id) {
        throw new Error("The communication send-message API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === questId) {
        setChannelMessages((currentMessages) => {
          const nextMessages = currentMessages.some((message) => message?.id === response.id)
            ? currentMessages
            : [...currentMessages, response];
          return sortMessagesByCreatedAt(nextMessages);
        });
        setMessageDraft("");
      }
    } catch (requestError) {
      console.error("Error sending a quest channel message:", requestError);
      setSendMessageError(requestError?.message || "Unable to send this message.");
    } finally {
      setSendingMessage(false);
    }
  };

  const deleteChannelMessage = async (messageId) => {
    if (!selectedQuestId || !messageId || deletingMessageId) return;

    const questId = String(selectedQuestId);
    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === questId
        || String(channel.id) === `quest-${questId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${questId}`;
    setDeletingMessageId(messageId);
    setDeleteMessageError("");
    try {
      const response = await communicationApi.deleteChannelMessage(channelId, messageId);
      if (!response || response.tombstone !== true) {
        throw new Error("The communication delete-message API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === questId) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === messageId
              ? { ...message, deleted: true, content_text: "" }
              : message
          )
        );
        setPinnedMessages((currentMessages) =>
          currentMessages.filter((message) => message.id !== messageId)
        );
      }
    } catch (requestError) {
      console.error("Error deleting a quest channel message:", requestError);
      setDeleteMessageError(requestError?.message || "Unable to delete this message.");
    } finally {
      setDeletingMessageId(null);
    }
  };

  const startEditingMessage = (message) => {
    setEditingMessageId(message.id);
    setEditMessageDraft(message.content_text || "");
    setEditMessageError("");
  };

  const cancelEditingMessage = () => {
    setEditingMessageId(null);
    setEditMessageDraft("");
    setEditMessageError("");
  };

  const saveEditedMessage = async (event, messageId) => {
    event.preventDefault();
    const contentText = editMessageDraft.trim();
    if (!selectedQuestId || !contentText || savingMessage) return;

    const questId = String(selectedQuestId);
    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === questId
        || String(channel.id) === `quest-${questId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${questId}`;
    setSavingMessage(true);
    setEditMessageError("");
    try {
      const response = await communicationApi.updateChannelMessage(channelId, messageId, {
        content_text: contentText,
      });
      const updatedMessage = response?.message || response;
      if (!updatedMessage || updatedMessage.id !== messageId) {
        throw new Error("The communication update-message API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === questId) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === messageId ? updatedMessage : message
          )
        );
        setPinnedMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === messageId ? updatedMessage : message
          )
        );
        cancelEditingMessage();
      }
    } catch (requestError) {
      console.error("Error updating a quest channel message:", requestError);
      setEditMessageError(requestError?.message || "Unable to update this message.");
    } finally {
      setSavingMessage(false);
    }
  };

  const setChannelMessagePinned = async (messageId, isPinned) => {
    if (!selectedQuestId || !messageId || pinningMessageId) return;

    const questId = String(selectedQuestId);
    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === questId
        || String(channel.id) === `quest-${questId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${questId}`;
    setPinningMessageId(messageId);
    setPinMessageError("");
    try {
      const response = isPinned
        ? await communicationApi.pinChannelMessage(channelId, messageId)
        : await communicationApi.unpinChannelMessage(channelId, messageId);
      if (!response || typeof response !== "object" || response.message_id !== messageId) {
        throw new Error("The communication pin status API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === questId) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === messageId ? { ...message, is_pinned: isPinned } : message
          )
        );
        if (isPinned) {
          const pinnedMessage = channelMessages.find((message) => message.id === messageId);
          if (pinnedMessage) {
            setPinnedMessages((currentMessages) => [
              ...currentMessages.filter((message) => message.id !== messageId),
              { ...pinnedMessage, is_pinned: true },
            ]);
          }
        } else {
          setPinnedMessages((currentMessages) =>
            currentMessages.filter((message) => message.id !== messageId)
          );
        }
      }
    } catch (requestError) {
      console.error("Error updating a quest channel message pin:", requestError);
      setPinMessageError(requestError?.message || "Unable to update this message's pin status.");
    } finally {
      setPinningMessageId(null);
    }
  };

  const reactToChannelMessage = async (messageId, emoji) => {
    if (!selectedQuestId || !messageId || reactingMessageId) return;

    const questId = String(selectedQuestId);
    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === questId
        || String(channel.id) === `quest-${questId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${questId}`;
    setReactingMessageId(messageId);
    setMessageReactionError("");
    try {
      const response = await communicationApi.addMessageReaction(channelId, messageId, emoji);
      if (!response || !response.id || response.message_id !== messageId || response.emoji !== emoji) {
        throw new Error("The communication add-reaction API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === questId) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) => {
            if (message.id !== messageId) return message;
            const reactions = Array.isArray(message.reactions) ? message.reactions : [];
            const existing = reactions.find((reaction) => reaction.emoji === emoji);
            if (existing?.me) return message;

            const reactionUserId = response.user_id || currentUserId;
            const updatedReaction = existing
              ? {
                  ...existing,
                  count: (Number(existing.count) || 0) + 1,
                  me: true,
                  users: [
                    ...(Array.isArray(existing.users) ? existing.users : []),
                    ...(reactionUserId ? [reactionUserId] : []),
                  ],
                }
              : {
                  ...response,
                  count: 1,
                  me: true,
                  users: reactionUserId ? [reactionUserId] : [],
                };
            const nextReactions = existing
              ? reactions.map((reaction) => reaction.emoji === emoji ? updatedReaction : reaction)
              : [...reactions, updatedReaction];
            return { ...message, reactions: nextReactions };
          })
        );
      }
    } catch (requestError) {
      console.error("Error reacting to a quest channel message:", requestError);
      setMessageReactionError(requestError?.message || "Unable to add this reaction.");
    } finally {
      setReactingMessageId(null);
    }
  };

  const removeChannelMessageReaction = async (messageId, reactionId) => {
    if (!selectedQuestId || !messageId || !reactionId || reactingMessageId) return;

    const questId = String(selectedQuestId);
    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === questId
        || String(channel.id) === `quest-${questId}`
    );
    const channelId = channelDetails?.id || listedChannel?.id || `quest-${questId}`;
    setReactingMessageId(messageId);
    setMessageReactionError("");
    try {
      const response = await communicationApi.removeMessageReaction(channelId, messageId, reactionId);
      if (!response || response.reaction_id !== reactionId) {
        throw new Error("The communication remove-reaction API returned an invalid response.");
      }

      if (String(selectedQuestIdRef.current) === questId) {
        setChannelMessages((currentMessages) =>
          currentMessages.map((message) => {
            if (message.id !== messageId) return message;
            const remainingReactions = (Array.isArray(message.reactions) ? message.reactions : [])
              .flatMap((reaction) => {
                if (reaction.id !== reactionId) return [reaction];
                const nextUsers = (Array.isArray(reaction.users) ? reaction.users : [])
                  .filter((userId) => String(userId) !== String(currentUserId));
                const nextCount = Math.max(0, (Number(reaction.count) || 0) - 1);
                return nextCount > 0
                  ? [{ ...reaction, count: nextCount, me: false, users: nextUsers }]
                  : [];
              });
            return { ...message, reactions: remainingReactions };
          })
        );
      }
    } catch (requestError) {
      console.error("Error removing a quest channel message reaction:", requestError);
      setMessageReactionError(requestError?.message || "Unable to remove this reaction.");
    } finally {
      setReactingMessageId(null);
    }
  };

  const toggleChannelMute = async () => {
    if (!selectedQuestId || !channelDetails?.id || mutingChannel) return;
    const muted = channelDetails.is_muted !== true;

    setMutingChannel(true);
    setMuteChannelError("");
    try {
      const response = await communicationApi.setChannelMuted(channelDetails.id, muted);
      if (!response || response.muted !== muted) {
        throw new Error("The communication mute-channel API returned an invalid response.");
      }
      setChannelDetails((currentDetails) =>
        currentDetails ? { ...currentDetails, is_muted: muted } : currentDetails
      );
    } catch (requestError) {
      console.error("Error updating quest channel mute status:", requestError);
      setMuteChannelError(requestError?.message || "Unable to update channel notifications.");
    } finally {
      setMutingChannel(false);
    }
  };

  useEffect(() => {
    setUploadedFile(null);
    setFileUploadError("");
    setMessageDraft("");
    setSendMessageError("");
    setDeleteMessageError("");
    setEditingMessageId(null);
    setEditMessageDraft("");
    setEditMessageError("");
    setPinMessageError("");
    setMessageReactionError("");
    setMuteChannelError("");
  }, [selectedQuestId]);

  const uploadChannelFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !selectedQuestId) return;

    const channelId = channelDetails?.id || `quest-${selectedQuestId}`;
    setUploadingFile(true);
    setFileUploadError("");
    try {
      const response = await communicationApi.uploadChannelFile(channelId, file);
      if (!response || typeof response !== "object" || !response.message) {
        throw new Error("The communication file upload API returned an invalid response.");
      }
      setUploadedFile({
        questId: String(selectedQuestId),
        response,
      });
      setChannelMessages((currentMessages) => {
        const nextMessages = response.message?.id
          && currentMessages.some((message) => message?.id === response.message.id)
          ? currentMessages
          : [...currentMessages, response.message];
        return sortMessagesByCreatedAt(nextMessages);
      });
    } catch (requestError) {
      console.error("Error uploading a communication file:", requestError);
      setFileUploadError(requestError?.message || "Unable to upload this file.");
    } finally {
      setUploadingFile(false);
      event.target.value = "";
    }
  };

  useEffect(() => {
    if (!selectedQuestId) {
      setSubscriptionError("");
      setSubscriptionLoading(false);
      setSubscriptionConnected(false);
      return undefined;
    }

    const userId = getAuthenticatedUserId(user, token);
    if (!userId) {
      setSubscriptionError("Unable to identify the signed-in user for the quest channel.");
      setSubscriptionLoading(false);
      setSubscriptionConnected(false);
      return undefined;
    }

    const questId = String(selectedQuestId);
    const listedChannel = channels.quest.find(
      (channel) => String(channel.quest_id) === questId
        || String(channel.id) === `quest-${questId}`
    );
    const channelName = channelDetails?.id || listedChannel?.id || `quest-${questId}`;
    let active = true;
    let centrifugeClient = null;
    let channelSubscription = null;
    setSubscriptionLoading(true);
    setSubscriptionError("");
    setSubscriptionConnected(false);

    const connectToChannel = async () => {
      const [, tokenResponse] = await Promise.all([
        communicationApi.subscribeCentrifugoChannel({
          user: userId,
          channel: channelName,
        }),
        communicationApi.getCentrifugoToken(),
      ]);
      if (!active) return;
      if (!tokenResponse?.token || !tokenResponse?.ws_url) {
        throw new Error("The Centrifugo token API returned an invalid response.");
      }

      const socketUrl = new URL(tokenResponse.ws_url);
      if (socketUrl.protocol !== "ws:" && socketUrl.protocol !== "wss:") {
        throw new Error("The Centrifugo token API returned an invalid WebSocket URL.");
      }

      centrifugeClient = new Centrifuge(tokenResponse.ws_url, {
        token: tokenResponse.token,
        getToken: async () => {
          const refreshedToken = await communicationApi.getCentrifugoToken();
          if (!refreshedToken?.token) {
            throw new Error("The Centrifugo token API did not return a refreshed token.");
          }
          return refreshedToken.token;
        },
      });

      channelSubscription = centrifugeClient.newSubscription(channelName);
      channelSubscription.on("publication", (context) => {
        if (!active || String(selectedQuestIdRef.current) !== questId) return;
        const publishedMessage = getPublishedMessage(context?.data);
        if (!publishedMessage) return;

        setChannelMessages((currentMessages) => {
          const nextMessages = currentMessages.some((message) => message.id === publishedMessage.id)
            ? currentMessages.map((message) =>
                message.id === publishedMessage.id ? publishedMessage : message
              )
            : [...currentMessages, publishedMessage];
          return sortMessagesByCreatedAt(nextMessages);
        });
        setPinnedMessages((currentMessages) =>
          publishedMessage.is_pinned
            ? [
                ...currentMessages.filter((message) => message.id !== publishedMessage.id),
                publishedMessage,
              ]
            : currentMessages.filter((message) => message.id !== publishedMessage.id)
        );
      });
      channelSubscription.on("subscribed", () => {
        if (!active) return;
        setSubscriptionLoading(false);
        setSubscriptionConnected(true);
        setSubscriptionError("");
      });
      channelSubscription.on("subscribing", () => {
        if (!active) return;
        setSubscriptionLoading(true);
        setSubscriptionConnected(false);
      });
      channelSubscription.on("error", (context) => {
        if (!active) return;
        const message = context?.error?.message || "Unable to subscribe to this quest channel.";
        console.error("Quest channel subscription error:", context?.error || context);
        setSubscriptionError(message);
        setSubscriptionLoading(false);
      });
      centrifugeClient.on("disconnected", (context) => {
        if (!active) return;
        setSubscriptionConnected(false);
        setSubscriptionLoading(false);
        setSubscriptionError(
          context?.reason
            ? `Live connection disconnected: ${context.reason}`
            : "Live connection disconnected."
        );
      });
      centrifugeClient.on("error", (context) => {
        console.error("Centrifugo client error:", context?.error || context);
      });
      channelSubscription.subscribe();
      centrifugeClient.connect();
    };

    connectToChannel().catch((requestError) => {
      if (!active) return;
      console.error("Error connecting to the quest communication channel:", requestError);
      setSubscriptionError(requestError?.message || "Unable to connect to this quest channel.");
      setSubscriptionLoading(false);
    });

    return () => {
      active = false;
      channelSubscription?.unsubscribe();
      channelSubscription?.removeAllListeners();
      centrifugeClient?.disconnect();
      centrifugeClient?.removeAllListeners();
    };
  }, [channelDetails?.id, channels.quest, selectedQuestId, token, user]);

  const filteredQuests = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return quests;
    return quests.filter((quest) =>
      [quest.title, getCounterpartyName(quest, role), quest.category, ...(Array.isArray(quest.skills) ? quest.skills : [])]
        .filter(Boolean)
        .some((value) => getDisplayText(value).toLowerCase().includes(query))
    );
  }, [quests, search, role]);

  const listedQuest = quests.find(
    (quest) => String(getQuestId(quest)) === String(selectedQuestId)
  ) || (!selectedDmChannel ? filteredQuests[0] : null);
  const selectedQuest = selectedDmChannel
    ? {
        id: selectedDmChannel.id,
        title: getDisplayText(
          selectedDmChannel.profile?.name ||
            dmProfiles[String(selectedDmChannel.id)]?.name ||
            selectedDmChannel.name,
          "Direct message"
        ).replace(/^DM:\s*/i, ""),
        client_name: getDisplayText(
          selectedDmChannel.profile?.name ||
            dmProfiles[String(selectedDmChannel.id)]?.name ||
            selectedDmChannel.name,
          "Direct message"
        ).replace(/^DM:\s*/i, ""),
      }
    : selectedPartyChannel
    ? {
        id: selectedPartyChannel.id,
        title: getDisplayText(selectedPartyChannel.name, "Party channel"),
        client_name: getDisplayText(selectedPartyChannel.name, "Party channel"),
      }
    : listedQuest && questDetails?.id === String(selectedQuestId)
    ? { ...listedQuest, ...questDetails.details }
    : listedQuest;
  const selectedQuestTitle = getDisplayText(selectedQuest?.title, "Untitled quest");
  const selectedCounterpartyName = selectedDmChannel
    ? getDisplayText(
        selectedDmChannel.profile?.name ||
          dmProfiles[String(selectedDmChannel.id)]?.name ||
          selectedDmChannel.name,
        "Direct message"
      ).replace(/^DM:\s*/i, "")
    : selectedPartyChannel
    ? getDisplayText(selectedPartyChannel.name, "Party channel")
    : getCounterpartyName(selectedQuest, role);
  const selectedCategory = getDisplayText(selectedQuest?.category);
  const currentUserId = getAuthenticatedUserId(user, token);
  const selectedSkills = Array.isArray(selectedQuest?.skills)
    ? selectedQuest.skills.map((skill) => getDisplayText(skill)).filter(Boolean)
    : [];

  return (
    <DashboardLayout>
      <div className={`communication-app communication-app--${role}`}>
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

          {search.trim() && (
            <div className="communication-search-results">
              <div className="communication-section-heading">
                <span>Message Results</span>
                <span className="communication-count">{messageSearchResults.length}</span>
              </div>
              {messageSearchLoading && (
                <div className="communication-list-state" role="status">Searching messages...</div>
              )}
              {messageSearchError && (
                <p className="communication-inline-error" role="alert">{messageSearchError}</p>
              )}
              {!messageSearchLoading && !messageSearchError && messageSearchResults.length === 0 && (
                <div className="communication-list-state">No matching messages.</div>
              )}
              {messageSearchResults.map((message, index) => (
                <div className="communication-search-result" key={message.id || `${message.channel_id}-${index}`}>
                  <strong>{getDisplayText(message.channel_name, "Channel")}</strong>
                  <p>{message.deleted
                    ? "Message deleted"
                    : getDisplayText(message.content_text, message.content_ref ? "Attachment" : "Message")}</p>
                  <small>{getDisplayText(message.sender_name || message.from_user_id, "Channel member")}</small>
                </div>
              ))}
            </div>
          )}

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
                    onClick={() => {
                      setSelectedDmChannel(null);
                      setSelectedPartyChannel(null);
                      setSelectedQuestId(questId);
                    }}
                  >
                    <span className="communication-quest-avatar">
                      {getDisplayText(getCounterpartyName(quest, role) || questTitle, "Q").charAt(0).toUpperCase()}
                    </span>
                    <span className="communication-quest-copy">
                      <strong>{questTitle}</strong>
                      <small>{getDisplayText(getCounterpartyName(quest, role) || quest.category, "Quest channel")}</small>
                    </span>
                    {quest.status && <span className="communication-quest-status">{getDisplayText(quest.status)}</span>}
                  </button>
                );
              })}
            </div>
            {error && quests.length > 0 && <p className="communication-inline-error" role="alert">{error}</p>}
          </div>

          <div className="communication-channel-section communication-empty-section">
            <div className="communication-section-heading"><span>Party Channels</span><span className="communication-count">{channels.party.length}</span></div>
            {channelsLoading && <div className="communication-list-state" role="status">Loading party channels...</div>}
            {!channelsLoading && channelsError && <p className="communication-inline-error" role="alert">{channelsError}</p>}
            {!channelsLoading && !channelsError && channels.party.length === 0 && (
              <Cards className="communication-placeholder-card" padding="md" shadow="none">
                <strong>No party channels yet</strong>
                <p>Party conversations will appear here when available.</p>
              </Cards>
            )}
            {channels.party.map((channel) => (
              <div className="communication-quest-row" key={channel.id}>
                <span className="communication-quest-avatar">{getDisplayText(channel.name, "P").charAt(0).toUpperCase()}</span>
                <span className="communication-quest-copy">
                  <strong>{getDisplayText(channel.name, "Party channel")}</strong>
                  <small>{channel.last_message || `${getDisplayText(channel.member_count, "0")} members`}</small>
                </span>
              </div>
            ))}
          </div>
          <div className="communication-channel-section communication-empty-section">
            <div className="communication-section-heading"><span>Direct Messages</span><span className="communication-count">{channels.dm.length}</span></div>
            <form className="communication-create-channel" onSubmit={createDirectMessageChannel}>
              <input
                type="text"
                value={recipientId}
                onChange={(event) => setRecipientId(event.target.value)}
                placeholder="Recipient user ID"
                aria-label="Recipient user ID"
                disabled={creatingChannel}
              />
              <button type="submit" disabled={creatingChannel || !recipientId.trim()}>
                {creatingChannel ? "Creating..." : "New DM"}
              </button>
            </form>
            {createChannelError && <p className="communication-inline-error" role="alert">{createChannelError}</p>}
            {channelsLoading && <div className="communication-list-state" role="status">Loading direct messages...</div>}
            {!channelsLoading && channelsError && <p className="communication-inline-error" role="alert">{channelsError}</p>}
            {!channelsLoading && !channelsError && channels.dm.length === 0 && (
              <Cards className="communication-placeholder-card" padding="md" shadow="none">
                <strong>No direct messages yet</strong>
                <p>Private conversations will appear here when available.</p>
              </Cards>
            )}
            {channels.dm.map((channel) => (
              <div className="communication-quest-row" key={channel.id}>
                <span className="communication-quest-avatar">{getDisplayText(channel.name, "D").charAt(0).toUpperCase()}</span>
                <span className="communication-quest-copy">
                  <strong>{getDisplayText(channel.name, "Direct message")}</strong>
                  <small>{channel.last_message || `${getDisplayText(channel.member_count, "0")} members`}</small>
                </span>
              </div>
            ))}
          </div>

        </aside>

        <section className="communication-conversation" aria-label="Quest channel details">
          {selectedQuest ? (
            <>
              <header className="communication-conversation-header">
                <span className="communication-quest-avatar communication-quest-avatar-large">
                  {getDisplayText(getCounterpartyName(selectedQuest, role) || selectedQuestTitle, "Q").charAt(0).toUpperCase()}
                </span>
                <div className="communication-conversation-title">
                  <div className="communication-title-line">
                    <h2>{selectedCounterpartyName}</h2>
                    <span className="communication-channel-badge">
                      {selectedDmChannel
                        ? "Direct message"
                        : selectedPartyChannel
                          ? "Party channel"
                          : (isClient ? "Client conversation" : "Quest conversation")}
                    </span>
                  </div>
                  <p>
                    {selectedDmChannel
                      ? getDisplayText(
                          selectedDmChannel.profile?.role ||
                            dmProfiles[String(selectedDmChannel.id)]?.role,
                          "Private conversation"
                        )
                      : selectedPartyChannel
                        ? "Party conversation"
                      : `${isClient ? "Freelancer" : "Client"}${selectedCategory ? ` · ${selectedCategory}` : ` · ${selectedQuestTitle}`}`}
                  </p>
                </div>
                <span className="communication-detail-icon" title="Quest details">
                  <Icon name="FileText" size={18} />
                </span>
              </header>

              <div className="communication-date-divider"><span>Today</span></div>
              <div className="communication-conversation-content">
                {!selectedDmChannel && (
                  <div className="communication-system-event">
                    <span className="communication-system-icon"><Icon name="NotebookText" size={16} color="#1d5bc4" /></span>
                    <div>
                      <strong>Quest channel created automatically</strong>
                      <p>This channel is available to the assigned individual and client.</p>
                    </div>
                  </div>
                )}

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
                    <div><span>{isClient ? "Freelancer" : "Client"}</span><strong>{selectedCounterpartyName}</strong></div>
                    <div><span>Budget</span><strong>{formatBudget(selectedQuest)}</strong></div>
                    <div><span>Duration</span><strong>{formatDuration(selectedQuest)}</strong></div>
                    <div><span>Milestones</span><strong>{getDisplayText(selectedQuest.milestone_count, "Not specified")}</strong></div>
                    {selectedQuest.required_min_rank && (
                      <div><span>Minimum rank</span><strong>{getDisplayText(selectedQuest.required_min_rank)}</strong></div>
                    )}
                    {selectedQuest.status && (
                      <div><span>Status</span><strong>{getDisplayText(selectedQuest.status)}</strong></div>
                    )}
                    {channelDetails?.member_count != null && (
                      <div><span>Channel members</span><strong>{getDisplayText(channelDetails.member_count)}</strong></div>
                    )}
                    {channelDetails?.is_muted != null && (
                      <div><span>Notifications</span><strong>{channelDetails.is_muted ? "Muted" : "On"}</strong></div>
                    )}
                  </div>
                    <div className="communication-channel-actions">
                      <button
                        type="button"
                        onClick={toggleChannelMute}
                        disabled={channelDetailsLoading || !channelDetails?.id || mutingChannel}
                      >
                        {mutingChannel
                          ? "Updating..."
                          : channelDetails?.is_muted ? "Unmute channel" : "Mute channel"}
                      </button>
                      {muteChannelError && <p role="alert">{muteChannelError}</p>}
                    </div>
                  {selectedSkills.length > 0 && (
                    <div className="communication-skills">
                      <span>Skills</span>
                      <div>{selectedSkills.map((skill) => <span key={skill}>{skill}</span>)}</div>
                    </div>
                  )}
                  {channelMembersLoading && (
                    <p className="communication-detail-status" role="status">Loading channel members...</p>
                  )}
                  {channelMembersError && (
                    <p className="communication-detail-error" role="alert">{channelMembersError}</p>
                  )}
                  {!channelMembersLoading && !channelMembersError && channelMembers.length > 0 && (
                    <div className="communication-channel-members">
                      <span>Channel members</span>
                      <div>
                        {channelMembers.map((member, index) => {
                          const fullName = [member?.first_name, member?.last_name]
                            .filter(Boolean)
                            .join(" ");
                          const memberName = getDisplayText(
                            member?.name ||
                              member?.full_name ||
                              member?.display_name ||
                              member?.user?.name ||
                              member?.user?.full_name ||
                              fullName ||
                              member?.email,
                            getDisplayText(member?.user_id || member?.id, `Member ${index + 1}`)
                          );
                          const memberDetails = [
                            member?.role,
                            member?.muted ? "Muted" : "",
                          ].filter(Boolean);
                          return (
                            <span key={member?.user_id || member?.id || index}>
                              {memberName}
                              {memberDetails.length > 0 ? ` · ${memberDetails.join(" · ")}` : ""}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </Cards>

                <section className="communication-message-history" aria-label="Quest channel messages">
                  <section className="communication-pinned-messages" aria-label="Pinned messages">
                    <h3>Pinned messages</h3>
                    {pinnedMessagesLoading && (
                      <p className="communication-detail-status" role="status">Loading pinned messages...</p>
                    )}
                    {pinnedMessagesError && (
                      <p className="communication-detail-error" role="alert">{pinnedMessagesError}</p>
                    )}
                    {!pinnedMessagesLoading && !pinnedMessagesError && pinnedMessages.length === 0 && (
                      <p className="communication-message-empty">No pinned messages.</p>
                    )}
                    {!pinnedMessagesLoading && !pinnedMessagesError && pinnedMessages.map((message, index) => (
                      <div className="communication-pinned-message" key={message.id || `${message.created_at}-${index}`}>
                        <strong>{getDisplayText(message.sender_name || message.from_user_id, "Channel member")}</strong>
                        <p>{message.deleted
                          ? "Message deleted"
                          : getDisplayText(message.content_text, message.content_ref ? "Attachment" : "Message")}</p>
                      </div>
                    ))}
                  </section>
                  <div className="communication-message-history-heading">
                    <strong>Messages</strong>
                    {hasMoreMessages && (
                      <button
                        type="button"
                        onClick={loadOlderMessages}
                        disabled={loadingOlderMessages}
                      >
                        {loadingOlderMessages ? "Loading..." : "Load older"}
                      </button>
                    )}
                  </div>
                  {channelMessagesLoading && (
                    <p className="communication-detail-status" role="status">Loading messages...</p>
                  )}
                  {channelMessagesError && (
                    <p className="communication-detail-error" role="alert">{channelMessagesError}</p>
                  )}
                  {deleteMessageError && (
                    <p className="communication-detail-error" role="alert">{deleteMessageError}</p>
                  )}
                  {editMessageError && (
                    <p className="communication-detail-error" role="alert">{editMessageError}</p>
                  )}
                  {pinMessageError && (
                    <p className="communication-detail-error" role="alert">{pinMessageError}</p>
                  )}
                  {messageReactionError && (
                    <p className="communication-detail-error" role="alert">{messageReactionError}</p>
                  )}
                  {!channelMessagesLoading && !channelMessagesError && channelMessages.length === 0 && (
                    <p className="communication-message-empty">No messages in this channel yet.</p>
                  )}
                  <div className="communication-message-list">
                    {channelMessages.map((message, index) => {
                      const sender = getDisplayText(
                        message.sender_name || message.from_user_id,
                        "Channel member"
                      );
                      const body = message.deleted
                        ? "Message deleted"
                        : getDisplayText(
                            message.content_text,
                            message.content_ref ? "Attachment" : getDisplayText(message.message_type, "Message")
                          );
                      const isOwnMessage = currentUserId
                        && String(message.from_user_id) === String(currentUserId);
                      return (
                        <article className="communication-message" key={message.id || `${message.created_at}-${index}`}>
                          <div className="communication-message-meta">
                            <strong>{sender}</strong>
                            {formatMessageTimestamp(message.created_at) && (
                              <time dateTime={message.created_at}>
                                {formatMessageTimestamp(message.created_at)}
                              </time>
                            )}
                            {message.is_pinned && (
                              <span className="communication-message-pinned">Pinned</span>
                            )}
                            {message.id && !message.deleted && (
                              <button
                                type="button"
                                className={`communication-message-action${message.is_pinned ? " is-danger" : ""}`}
                                onClick={() => setChannelMessagePinned(message.id, !message.is_pinned)}
                                disabled={Boolean(pinningMessageId)}
                                aria-label={message.is_pinned ? "Unpin message" : "Pin message"}
                              >
                                {pinningMessageId === message.id
                                  ? (message.is_pinned ? "Unpinning..." : "Pinning...")
                                  : (message.is_pinned ? "Unpin" : "Pin")}
                              </button>
                            )}
                            {isOwnMessage && message.id && !message.deleted && editingMessageId !== message.id && (
                              <>
                                <button
                                  type="button"
                                  className="communication-message-action"
                                  onClick={() => startEditingMessage(message)}
                                  disabled={Boolean(deletingMessageId)}
                                  aria-label={`Edit message from ${sender}`}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="communication-message-action is-danger"
                                  onClick={() => deleteChannelMessage(message.id)}
                                  disabled={deletingMessageId === message.id}
                                  aria-label={`Delete message from ${sender}`}
                                >
                                  {deletingMessageId === message.id ? "Deleting..." : "Delete"}
                                </button>
                              </>
                            )}
                          </div>
                          {editingMessageId === message.id ? (
                            <form
                              className="communication-message-edit"
                              onSubmit={(event) => saveEditedMessage(event, message.id)}
                            >
                              <input
                                type="text"
                                value={editMessageDraft}
                                onChange={(event) => setEditMessageDraft(event.target.value)}
                                aria-label="Edit message"
                                disabled={savingMessage}
                              />
                              <button type="submit" disabled={savingMessage || !editMessageDraft.trim()}>
                                {savingMessage ? "Saving..." : "Save"}
                              </button>
                              <button type="button" onClick={cancelEditingMessage} disabled={savingMessage}>
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <p>{body}</p>
                          )}
                          {Array.isArray(message.reactions) && message.reactions.length > 0 && (
                            <div className="communication-message-reactions">
                              {message.reactions.map((reaction) => (
                                <button
                                  type="button"
                                  key={reaction.id || reaction.emoji}
                                  className={`communication-reaction${reaction.me ? " is-active" : ""}`}
                                  onClick={() => reaction.me
                                    ? removeChannelMessageReaction(message.id, reaction.id)
                                    : reactToChannelMessage(message.id, reaction.emoji)}
                                  disabled={Boolean(reactingMessageId) || (Boolean(reaction.me) && !reaction.id) || message.deleted}
                                  aria-label={`${reaction.me ? "Remove your" : "Add"} ${reaction.emoji} reaction, ${reaction.count} total`}
                                >
                                  {reaction.emoji} {getDisplayText(reaction.count, "0")}
                                </button>
                              ))}
                            </div>
                          )}
                          {!message.deleted && (
                            <div className="communication-message-quick-reactions">
                              {QUICK_REACTIONS.filter((emoji) =>
                                !message.reactions?.some((reaction) => reaction.emoji === emoji && reaction.me)
                              ).map((emoji) => (
                                <button
                                  type="button"
                                  key={emoji}
                                  onClick={() => reactToChannelMessage(message.id, emoji)}
                                  disabled={Boolean(reactingMessageId)}
                                  aria-label={`React with ${emoji}`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>

                <div className="communication-chat-unavailable" role="status">
                  <Icon name="CircleQuestionMark" size={17} color="#6880a6" />
                  {channelDetailsLoading && <p>Loading channel information...</p>}
                  {!channelDetailsLoading && channelDetailsError && (
                    <p>{channelDetailsError}</p>
                  )}
                  {subscriptionLoading && !channelDetailsLoading && !channelDetailsError && (
                    <p>Connecting to the quest communication channel...</p>
                  )}
                  {!subscriptionLoading && !channelDetailsLoading && !channelDetailsError && subscriptionError && (
                    <p>{subscriptionError}</p>
                  )}
                  {!subscriptionLoading && !channelDetailsLoading && !channelDetailsError && !subscriptionError && subscriptionConnected && (
                    <p>Live updates are connected for this quest channel.</p>
                  )}
                </div>

                {fileUploadError && (
                  <p className="communication-detail-error" role="alert">{fileUploadError}</p>
                )}
                {uploadedFile?.questId === String(selectedQuestId) && (
                  <div className="communication-uploaded-file" role="status">
                    <Icon name="FileText" size={16} color="#1d5bc4" />
                    {getSafeFileUrl(uploadedFile.response.file_url) ? (
                      <a
                        href={getSafeFileUrl(uploadedFile.response.file_url)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {getDisplayText(uploadedFile.response.file_name, "Uploaded file")}
                      </a>
                    ) : (
                      <span>{getDisplayText(uploadedFile.response.file_name, "File uploaded")}</span>
                    )}
                    <small>{getDisplayText(uploadedFile.response.message?.content_text)}</small>
                  </div>
                )}
              </div>

              <form className="communication-composer" onSubmit={sendChannelMessage}>
                <input
                  ref={fileInputRef}
                  className="communication-file-input"
                  type="file"
                  onChange={uploadChannelFile}
                  aria-label="Upload a file to this quest channel"
                  disabled={uploadingFile || !selectedQuestId}
                />
                <button
                  type="button"
                  aria-label="Attach file"
                  title={uploadingFile ? "Uploading file..." : "Attach file"}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFile || !selectedQuestId}
                >
                  <Icon name="Upload" size={16} color="#ffffff" />
                </button>
                <input
                  type="text"
                  value={messageDraft}
                  onChange={(event) => setMessageDraft(event.target.value)}
                  placeholder={uploadingFile ? "Uploading file..." : "Write a message..."}
                  aria-label="Message"
                  disabled={sendingMessage || !selectedQuestId}
                />
                <button type="submit" disabled={sendingMessage || !messageDraft.trim()} aria-label="Send message">
                  <Icon name="Send" size={17} color="#ffffff" />
                </button>
              </form>
              {sendMessageError && (
                <p className="communication-send-error" role="alert">{sendMessageError}</p>
              )}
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
      <Popup
        open={Boolean(deleteMessageTarget)}
        onClose={() => setDeleteMessageTarget(null)}
        cardClassName="communication-delete-popup"
        overlayClassName="communication-delete-popup-overlay"
        closeClassName="communication-delete-popup-close"
        showCloseButton
        icon={
          <span className="communication-delete-popup-icon">
            <svg
              width="34"
              height="34"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M19 6l-1 14H6L5 6" />
              <path d="M10 10v6M14 10v6" />
            </svg>
          </span>
        }
        footer={
          <div className="communication-delete-popup-actions">
            <button
              type="button"
              className="communication-delete-popup-cancel"
              onClick={() => setDeleteMessageTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="communication-delete-popup-confirm"
              onClick={() => {
                const messageId = deleteMessageTarget?.id;
                setDeleteMessageTarget(null);
                if (messageId) deleteChannelMessage(messageId);
              }}
              disabled={Boolean(deletingMessageId)}
            >
              {deletingMessageId ? "Deleting..." : "Delete"}
            </button>
          </div>
        }
      >
        <p className="communication-delete-popup-copy">
          Are you sure you want to delete this Message?
        </p>
      </Popup>
    </DashboardLayout>
  );
}
