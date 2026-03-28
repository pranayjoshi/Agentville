import { useEffect, useRef } from 'react';
import { useWorldStore } from '../store/worldStore';

/** Same-origin SSE — proxied in dev via Vite `/api` → backend (reliable vs raw ws://:3001). */
const STREAM_URL = '/api/stream';

export function useWebSocket() {
  const addFeedEvent = useWorldStore(s => s.addFeedEvent);
  const addBot = useWorldStore(s => s.addBot);
  const removeBot = useWorldStore(s => s.removeBot);
  const addPlace = useWorldStore(s => s.addPlace);
  const updatePlace = useWorldStore(s => s.updatePlace);
  const updateBot = useWorldStore(s => s.updateBot);
  const addSystem = useWorldStore(s => s.addSystem);
  const fetchAll = useWorldStore(s => s.fetchAll);
  const setActiveEvent = useWorldStore(s => s.setActiveEvent);
  const addCommunication = useWorldStore(s => s.addCommunication);
  const removeCommunication = useWorldStore(s => s.removeCommunication);
  const setAgentDirective = useWorldStore(s => s.setAgentDirective);
  const upsertTownProject = useWorldStore(s => s.upsertTownProject);
  const addWorldElement = useWorldStore(s => s.addWorldElement);
  const upsertCityGoal = useWorldStore(s => s.upsertCityGoal);

  const handlersRef = useRef({});
  handlersRef.current = {
    addFeedEvent,
    addBot,
    removeBot,
    addPlace,
    updatePlace,
    updateBot,
    addSystem,
    fetchAll,
    setActiveEvent,
    addCommunication,
    removeCommunication,
    setAgentDirective,
    upsertTownProject,
    addWorldElement,
    upsertCityGoal,
  };

  useEffect(() => {
    let es = null;

    function dispatch(msg) {
      const h = handlersRef.current;
      switch (msg.type) {
        case 'connected':
          return;
        case 'BOT_CREATED':   h.addBot(msg.bot); break;
        case 'BOT_DELETED':   h.removeBot(msg.botId); break;
        case 'PLACE_BUILT':   h.addPlace(msg.place); break;
        case 'PLACE_UPDATED': if (msg.place) h.updatePlace(msg.place); break;
        case 'FEED_EVENT':    h.addFeedEvent(msg.event); break;
        case 'SYSTEM_CREATED':h.addSystem(msg.system); break;
        case 'BOT_STATUS':    h.updateBot({ id: msg.botId, status: msg.status }); break;
        case 'BOT_STATE':
          h.updateBot({
            id: msg.botId,
            status: msg.status,
            last_activity: msg.lastActivity,
            activity_log: msg.activityLog,
            skills: msg.skills,
          });
          break;
        case 'XP_UPDATE':     h.updateBot({ id: msg.botId, xp: msg.xp }); break;
        case 'COMMUNICATION_EVENT': {
          const commId = Date.now() + Math.random();
          h.addCommunication({ id: commId, fromBotId: msg.fromBotId, toBotId: msg.toBotId });
          setTimeout(() => h.removeCommunication(commId), 3000);
          break;
        }
        case 'FIGHT_EVENT':
        case 'TRADE_EVENT': {
          h.setActiveEvent(msg);
          setTimeout(() => h.setActiveEvent(null), 4000);
          if (msg.type === 'TRADE_EVENT') {
            useWorldStore.getState().addTrade(msg);
          }
          break;
        }
        case 'COUPLE_FORMED':
        case 'FAMILY_FORMED':
        case 'CLUB_CREATED':
        case 'MEMBER_JOINED':
          h.fetchAll();
          break;
        case 'TOWN_BROADCAST':
        case 'PLACE_BET_ADDED':
          h.fetchAll();
          break;
        case 'CLIENT_UI_ACTION':
          h.setAgentDirective({
            action: msg.action,
            message: msg.message,
            botId: msg.bot_id,
            placeId: msg.place_id,
            ts: Date.now(),
          });
          break;
        case 'TOWN_PROJECT_CREATED':
          if (msg.project) h.upsertTownProject(msg.project);
          break;
        case 'PROJECT_UPDATED':
        case 'PROJECT_COMPLETED':
          if (msg.project) h.upsertTownProject(msg.project);
          break;
        case 'WORLD_ELEMENT_PLACED':
          if (msg.element) h.addWorldElement(msg.element);
          break;
        case 'CITY_GOAL_SET':
        case 'CITY_GOAL_VOTED':
          if (msg.goal) h.upsertCityGoal(msg.goal);
          break;
        default: break;
      }
    }

    try {
      es = new EventSource(STREAM_URL);
    } catch (_) {
      handlersRef.current.fetchAll();
      return undefined;
    }

    es.onopen = () => {
      handlersRef.current.fetchAll();
    };

    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        dispatch(msg);
      } catch (e) {
        console.warn('SSE message parse error', e);
      }
    };

    return () => {
      if (es) {
        es.close();
        es = null;
      }
    };
  }, []);
}
