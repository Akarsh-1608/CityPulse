import { AIConversation } from '../models/AIConversation.js';
import { openaiService } from '../services/openaiService.js';
import { isDbConnected } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getAiStatus = asyncHandler(async (_req, res) => {
  sendSuccess(res, {
    configured: openaiService.isConfigured(),
  });
});

export const listConversations = asyncHandler(async (req, res) => {
  const list = await AIConversation.find({ userId: req.user._id })
    .select('title cityContext updatedAt createdAt')
    .sort({ updatedAt: -1 })
    .limit(30);
  sendSuccess(res, list);
});

export const getConversation = asyncHandler(async (req, res) => {
  const conv = await AIConversation.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!conv) throw new ApiError(404, 'Conversation not found');
  sendSuccess(res, conv);
});

export const deleteConversation = asyncHandler(async (req, res) => {
  const deleted = await AIConversation.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) throw new ApiError(404, 'Conversation not found');
  sendSuccess(res, { id: req.params.id }, 'Conversation deleted');
});

export const chat = asyncHandler(async (req, res) => {
  const { message, conversationId, city, compareCities = [] } = req.body;

  let conversation = null;
  let history = [];

  if (req.user && isDbConnected() && conversationId) {
    conversation = await AIConversation.findOne({
      _id: conversationId,
      userId: req.user._id,
    });
    if (conversation) {
      history = conversation.messages;
    }
  }

  const reply = await openaiService.chat({
    message,
    history,
    city,
    compareCities,
  });

  if (req.user && isDbConnected()) {
    if (!conversation) {
      conversation = await AIConversation.create({
        userId: req.user._id,
        title: `${city?.name ? `${city.name}: ` : ''}${message.slice(0, 48)}`,
        cityContext: city
          ? {
              name: city.name,
              country: city.country,
              latitude: city.latitude,
              longitude: city.longitude,
            }
          : undefined,
        messages: [
          { role: 'user', content: message },
          { role: 'assistant', content: reply },
        ],
      });
    } else {
      conversation.messages.push(
        { role: 'user', content: message },
        { role: 'assistant', content: reply }
      );
      await conversation.save();
    }
  }

  sendSuccess(res, {
    reply,
    conversationId: conversation?._id || null,
  });
});
