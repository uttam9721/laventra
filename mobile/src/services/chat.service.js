import { ENV } from '@/constants/env';
import { DEMO_CHAT_REPLIES } from '@/data/mockInteractions';
import { apiClient } from './api.client';

export const chatService = {
  async fetchThreads() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/chats');
  },

  async markThreadRead(profileId) {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request(`/chats/${profileId}/read`, { method: 'PATCH' });
  },

  async sendMessage(request) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request(`/chats/${request.profileId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: request.text }),
      });
    }
    const msg = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      threadId: request.threadId,
      sender: 'me',
      text: request.text.trim(),
      createdAt: new Date().toISOString(),
      read: true,
    };
    return {
      success: true,
      data: msg,
      timestamp: msg.createdAt,
    };
  },

  async editMessage({ profileId, messageId, text }) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request(`/chats/${profileId}/messages/${messageId}`, {
        method: 'PATCH',
        body: JSON.stringify({ text }),
      });
    }
    return {
      success: true,
      data: {
        id: messageId,
        text: text.trim(),
        edited: true,
        editedAt: new Date().toISOString(),
      },
    };
  },

  async deleteMessage({ profileId, messageId, scope = 'everyone' }) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request(
        `/chats/${profileId}/messages/${messageId}?scope=${encodeURIComponent(scope)}`,
        { method: 'DELETE' },
      );
    }
    return {
      success: true,
      data: { id: messageId, scope },
    };
  },

  async clearThread(profileId) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request(`/chats/${profileId}`, { method: 'DELETE' });
    }
    return { success: true, data: { profileId, cleared: true } };
  },

  createDemoAutoReply(threadId, messageIndex) {
    const text = DEMO_CHAT_REPLIES[messageIndex % DEMO_CHAT_REPLIES.length];
    return {
      id: `reply_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      threadId,
      sender: 'them',
      text,
      createdAt: new Date().toISOString(),
      read: false,
    };
  },
};
