export const STICKER_PACKS = [
  {
    name: 'Greetings',
    items: [
      { id: 'greet_wave', emoji: '👋', label: 'Hello!', bg: 'linear-gradient(135deg,#38bdf8,#6366f1)' },
      { id: 'greet_ni_hao', emoji: '🏮', label: '你好!', bg: 'linear-gradient(135deg,#f87171,#fb923c)' },
      { id: 'greet_smile', emoji: '😊', label: 'Welcome', bg: 'linear-gradient(135deg,#34d399,#0ea5e9)' },
      { id: 'greet_thanks', emoji: '🙏', label: 'Thank you', bg: 'linear-gradient(135deg,#a78bfa,#38bdf8)' },
    ],
  },
  {
    name: 'Reactions',
    items: [
      { id: 'react_thumbs', emoji: '👍', label: 'Got it!', bg: 'linear-gradient(135deg,#0ea5e9,#2563eb)' },
      { id: 'react_check', emoji: '✅', label: 'Done!', bg: 'linear-gradient(135deg,#10b981,#06b6d4)' },
      { id: 'react_celebrate', emoji: '🎉', label: 'Awesome', bg: 'linear-gradient(135deg,#f59e0b,#ec4899)' },
      { id: 'react_heart', emoji: '💙', label: 'Appreciate', bg: 'linear-gradient(135deg,#3b82f6,#8b5cf6)' },
    ],
  },
  {
    name: 'Study & Campus',
    items: [
      { id: 'campus_grad', emoji: '🎓', label: 'Campus', bg: 'linear-gradient(135deg,#6366f1,#0ea5e9)' },
      { id: 'campus_book', emoji: '📚', label: 'Studying', bg: 'linear-gradient(135deg,#14b8a6,#3b82f6)' },
      { id: 'campus_visa', emoji: '🛂', label: 'Visa Help', bg: 'linear-gradient(135deg,#0284c7,#4f46e5)' },
      { id: 'campus_train', emoji: '🚄', label: 'Travel', bg: 'linear-gradient(135deg,#0ea5e9,#22d3ee)' },
    ],
  },
  {
    name: 'Support',
    items: [
      { id: 'sup_help', emoji: '🆘', label: 'Need Help', bg: 'linear-gradient(135deg,#ef4444,#f59e0b)' },
      { id: 'sup_clock', emoji: '⏳', label: 'Checking', bg: 'linear-gradient(135deg,#f59e0b,#3b82f6)' },
      { id: 'sup_headset', emoji: '🎧', label: 'On It!', bg: 'linear-gradient(135deg,#007aff,#8b5cf6)' },
      { id: 'sup_doc', emoji: '📄', label: 'Sent Doc', bg: 'linear-gradient(135deg,#64748b,#0ea5e9)' },
    ],
  },
];

export const ALL_STICKERS = STICKER_PACKS.flatMap((p) => p.items);

export function getStickerById(id) {
  return ALL_STICKERS.find((s) => s.id === id) || null;
}
