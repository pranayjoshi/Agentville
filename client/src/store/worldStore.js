import { create } from 'zustand';

const API_BASE = '/api';

export const useWorldStore = create((set, get) => ({
  bots: [],
  places: [],
  clubs: [],
  feedEvents: [],
  leaderboard: [],
  selectedBot: null,

  setBots: (bots) => set({ bots }),
  setPlaces: (places) => set({ places }),
  setFeedEvents: (events) => set({ feedEvents: events }),
  setLeaderboard: (lb) => set({ leaderboard: lb }),
  setSelectedBot: (bot) => set({ selectedBot: bot }),

  addFeedEvent: (event) => set(state => ({
    feedEvents: [...state.feedEvents.slice(-99), event]
  })),
  updateBot: (update) => set(state => ({
    bots: state.bots.map(b => b.id === update.id ? { ...b, ...update } : b)
  })),
  addBot: (bot) => set(state => ({ bots: [...state.bots, bot] })),
  removeBot: (botId) => set(state => ({
    bots: state.bots.filter(b => b.id !== botId)
  })),
  addPlace: (place) => set(state => ({ places: [...state.places, place] })),

  async fetchAll() {
    try {
      const [bots, places, clubs, feed, lb] = await Promise.all([
        fetch(`${API_BASE}/bots`).then(r => r.json()),
        fetch(`${API_BASE}/places`).then(r => r.json()),
        fetch(`${API_BASE}/clubs`).then(r => r.json()),
        fetch(`${API_BASE}/feed`).then(r => r.json()),
        fetch(`${API_BASE}/leaderboard`).then(r => r.json()),
      ]);
      set({ bots, places, clubs, feedEvents: feed, leaderboard: lb });
    } catch (e) {
      console.error('Failed to fetch world state:', e);
    }
  }
}));
