import { create } from 'zustand';

const API_BASE = '/api';

export const useWorldStore = create((set, get) => ({
  bots: [],
  places: [],
  clubs: [],
  feedEvents: [],
  leaderboard: [],
  systems: [],
  townProjects: [],
  worldElements: [],
  cityGoals: [],
  selectedBot: null,
  selectedPlace: null,
  selectedWorldElement: null,
  selectedProject: null,
  selectedGoal: null,
  activeEvent: null,
  activeCommunications: [],
  tradeHistory: [],
  agentDirective: null,
  stockPanelOpen: false,
  mapBuilt: false,
  setMapBuilt: () => set({ mapBuilt: true }),

  setBots: (bots) => set({ bots }),
  setAgentDirective: (d) => set({ agentDirective: d }),
  clearAgentDirective: () => set({ agentDirective: null }),
  setStockPanelOpen: (v) => set({ stockPanelOpen: v }),
  setActiveEvent: (ev) => set({ activeEvent: ev }),
  addTrade: (trade) => set(state => ({
    tradeHistory: [trade, ...state.tradeHistory].slice(0, 20)
  })),
  addCommunication: (comm) => set(state => ({
    activeCommunications: [...state.activeCommunications, comm]
  })),
  removeCommunication: (id) => set(state => ({
    activeCommunications: state.activeCommunications.filter(c => c.id !== id)
  })),
  setPlaces: (places) => set({ places }),
  setFeedEvents: (events) => set({ feedEvents: events }),
  setLeaderboard: (lb) => set({ leaderboard: lb }),
  setSystems: (sys) => set({ systems: sys }),
  setTownProjects: (townProjects) => set({ townProjects }),
  setWorldElements: (worldElements) => set({ worldElements }),
  upsertTownProject: (project) =>
    set((state) => {
      if (!project?.id) return state;
      const i = state.townProjects.findIndex((p) => p.id === project.id);
      const next =
        i >= 0
          ? state.townProjects.map((p) => (p.id === project.id ? { ...p, ...project } : p))
          : [...state.townProjects, project];
      return { townProjects: next };
    }),
  setCityGoals: (goals) => set({ cityGoals: Array.isArray(goals) ? goals : [] }),
  upsertCityGoal: (goal) =>
    set((state) => {
      if (!goal?.id) return state;
      const i = state.cityGoals.findIndex((g) => g.id === goal.id);
      const next =
        i >= 0
          ? state.cityGoals.map((g) => (g.id === goal.id ? { ...g, ...goal } : g))
          : [...state.cityGoals, goal].sort((a, b) => (b.votes || 0) - (a.votes || 0));
      return { cityGoals: next };
    }),

  addWorldElement: (el) =>
    set((state) => {
      if (!el?.id) return state;
      if (state.worldElements.some((e) => e.id === el.id)) {
        return {
          worldElements: state.worldElements.map((e) => (e.id === el.id ? { ...e, ...el } : e)),
        };
      }
      return { worldElements: [el, ...state.worldElements].slice(0, 40) };
    }),
  setSelectedBot: (bot) => set({ selectedBot: bot, selectedPlace: null, selectedWorldElement: null, selectedProject: null, selectedGoal: null }),
  setSelectedPlace: (place) => set({ selectedPlace: place, selectedBot: null, selectedWorldElement: null, selectedProject: null, selectedGoal: null }),
  setSelectedWorldElement: (el) => set({ selectedWorldElement: el, selectedBot: null, selectedPlace: null, selectedProject: null, selectedGoal: null }),
  setSelectedProject: (proj) => set({ selectedProject: proj, selectedBot: null, selectedPlace: null, selectedWorldElement: null, selectedGoal: null }),
  setSelectedGoal: (goal) => set({ selectedGoal: goal, selectedBot: null, selectedPlace: null, selectedWorldElement: null, selectedProject: null }),
  clearSelection: () => set({ selectedBot: null, selectedPlace: null, selectedWorldElement: null, selectedProject: null, selectedGoal: null }),

  addFeedEvent: (event) => set(state => {
    if (event?.id && state.feedEvents.some((e) => e.id === event.id)) return state;
    return { feedEvents: [...state.feedEvents.slice(-99), event] };
  }),
  addSystem: (sys) => set(state => ({ systems: [...state.systems, sys] })),
  updateBot: (update) => set(state => {
    const bots = state.bots.map(b => b.id === update.id ? { ...b, ...update } : b);
    const selectedBot =
      state.selectedBot?.id === update.id ? { ...state.selectedBot, ...update } : state.selectedBot;
    return { bots, selectedBot };
  }),
  addBot: (bot) => set(state => ({ bots: [...state.bots, bot] })),
  removeBot: (botId) => set(state => ({
    bots: state.bots.filter(b => b.id !== botId)
  })),
  addPlace: (place) =>
    set((state) => {
      const i = state.places.findIndex((p) => p.id === place.id);
      let nextPlaces;
      if (i >= 0) {
        const next = [...state.places];
        next[i] = { ...next[i], ...place };
        nextPlaces = next;
      } else {
        nextPlaces = [...state.places, place];
      }
      const selectedPlace =
        state.selectedPlace?.id === place.id ? { ...state.selectedPlace, ...place } : state.selectedPlace;
      return { places: nextPlaces, selectedPlace };
    }),
  updatePlace: (place) =>
    set((state) => {
      const places = state.places.some((p) => p.id === place.id)
        ? state.places.map((p) => (p.id === place.id ? { ...p, ...place } : p))
        : [...state.places, place];
      const selectedPlace =
        state.selectedPlace?.id === place.id ? { ...state.selectedPlace, ...place } : state.selectedPlace;
      return { places, selectedPlace };
    }),

  async fetchAll() {
    try {
      const [bots, places, clubs, feed, lb, sys, townProjects, worldElements, cityGoals] = await Promise.all([
        fetch(`${API_BASE}/bots`).then(r => r.json()),
        fetch(`${API_BASE}/places`).then(r => r.json()),
        fetch(`${API_BASE}/clubs`).then(r => r.json()),
        fetch(`${API_BASE}/feed`).then(r => r.json()),
        fetch(`${API_BASE}/leaderboard`).then(r => r.json()),
        fetch(`${API_BASE}/systems`).then(r => r.json()),
        fetch(`${API_BASE}/world/projects`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch(`${API_BASE}/world/elements`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch(`${API_BASE}/world/goals`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      ]);
      set((state) => {
        const selectedPlace =
          state.selectedPlace?.id != null
            ? places.find((p) => p.id === state.selectedPlace.id) || state.selectedPlace
            : null;
        return {
          bots,
          places,
          clubs,
          feedEvents: feed,
          leaderboard: lb,
          systems: sys,
          townProjects: Array.isArray(townProjects) ? townProjects : [],
          worldElements: Array.isArray(worldElements) ? worldElements : [],
          cityGoals: Array.isArray(cityGoals) ? cityGoals : [],
          selectedPlace,
        };
      });
    } catch (e) {
      console.error('Failed to fetch world state:', e);
    }
  }
}));
