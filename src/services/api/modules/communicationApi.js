import { apiClient } from "@/services/api";
import { ENDPOINTS } from "@/services/api/endpoints";

export const communicationApi = {
  getChannels: () =>
    apiClient.get(ENDPOINTS.COMMUNICATION.CHANNELS),
  getCentrifugoToken: () =>
    apiClient.get(ENDPOINTS.COMMUNICATION.CENTRIFUGO_TOKEN),
  searchMessages: (query) =>
    apiClient.get(ENDPOINTS.COMMUNICATION.SEARCH, { params: { q: query } }),
  createDirectMessageChannel: (recipientId) =>
    apiClient.post(ENDPOINTS.COMMUNICATION.CHANNELS, {
      recipient_id: recipientId,
    }),
  getChannelDetails: (channelId) =>
    apiClient.get(ENDPOINTS.COMMUNICATION.CHANNEL(channelId)),
  setChannelMuted: (channelId, muted) =>
    apiClient.patch(ENDPOINTS.COMMUNICATION.CHANNEL_MUTE(channelId), { muted }),
  getPinnedChannelMessages: (channelId) =>
    apiClient.get(ENDPOINTS.COMMUNICATION.PINNED_CHANNEL_MESSAGES(channelId)),
  getChannelMembers: (channelId) =>
    apiClient.get(ENDPOINTS.COMMUNICATION.CHANNEL_MEMBERS(channelId)),
  getChannelMessages: (channelId, params = {}) =>
    apiClient.get(ENDPOINTS.COMMUNICATION.CHANNEL_MESSAGES(channelId), { params }),
  sendChannelMessage: (channelId, message) =>
    apiClient.post(ENDPOINTS.COMMUNICATION.CHANNEL_MESSAGES(channelId), message),
  deleteChannelMessage: (channelId, messageId) =>
    apiClient.delete(ENDPOINTS.COMMUNICATION.CHANNEL_MESSAGE(channelId, messageId)),
  updateChannelMessage: (channelId, messageId, message) =>
    apiClient.patch(ENDPOINTS.COMMUNICATION.CHANNEL_MESSAGE(channelId, messageId), message),
  pinChannelMessage: (channelId, messageId) =>
    apiClient.post(ENDPOINTS.COMMUNICATION.PIN_CHANNEL_MESSAGE(channelId, messageId)),
  unpinChannelMessage: (channelId, messageId) =>
    apiClient.delete(ENDPOINTS.COMMUNICATION.PIN_CHANNEL_MESSAGE(channelId, messageId)),
  addMessageReaction: (channelId, messageId, emoji) =>
    apiClient.post(ENDPOINTS.COMMUNICATION.CHANNEL_MESSAGE_REACTIONS(channelId, messageId), {
      emoji,
    }),
  removeMessageReaction: (channelId, messageId, reactionId) =>
    apiClient.delete(ENDPOINTS.COMMUNICATION.CHANNEL_MESSAGE_REACTION(channelId, messageId, reactionId)),
  uploadChannelFile: (channelId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.upload(ENDPOINTS.COMMUNICATION.CHANNEL_FILES(channelId), formData);
  },
  subscribeCentrifugoChannel: ({ user, channel }) =>
    apiClient.post(ENDPOINTS.COMMUNICATION.CENTRIFUGO_SUBSCRIBE_PROXY, {
      user,
      channel,
    }),
};

export default communicationApi;
