import mongoose from 'mongoose';

const ForumTopicSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  tag: { type: String },
  content: { type: String, required: true },
  views: { type: Number, default: 0 },
}, { timestamps: true });

const ForumReplySchema = new mongoose.Schema({
  topic: { type: mongoose.Schema.Types.ObjectId, ref: 'ForumTopic', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
}, { timestamps: true });

export const ForumTopic = mongoose.model('ForumTopic', ForumTopicSchema);
export const ForumReply = mongoose.model('ForumReply', ForumReplySchema);