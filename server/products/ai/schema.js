import { collection, s, t } from '../../core/schema.js';
export default { 'ai.chats': collection('Conversations', { provider: s('Provider'), messages: t('Conversation JSON', { max: 200000 }) }) };
