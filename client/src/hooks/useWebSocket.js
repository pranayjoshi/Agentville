import { useEffect } from 'react';
import { useWorldStore } from '../store/worldStore';

export function useWebSocket() {
  const addFeedEvent = useWorldStore(s => s.addFeedEvent);
  const addBot = useWorldStore(s => s.addBot);
  const removeBot = useWorldStore(s => s.removeBot);
  const addPlace = useWorldStore(s => s.addPlace);
  const updateBot = useWorldStore(s => s.updateBot);
  const fetchAll = useWorldStore(s => s.fetchAll);

  useEffect(() => {
    const ws = new WebSocket(`ws://${window.location.hostname}:3001`);

    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      switch (msg.type) {
        case 'BOT_CREATED':   addBot(msg.bot); break;
        case 'BOT_DELETED':   removeBot(msg.botId); break;
        case 'PLACE_BUILT':   addPlace(msg.place); break;
        case 'FEED_EVENT':    addFeedEvent(msg.event); break;
        case 'BOT_STATUS':    updateBot({ id: msg.botId, status: msg.status }); break;
        case 'XP_UPDATE':     updateBot({ id: msg.botId, xp: msg.xp }); break;
        case 'COUPLE_FORMED':
        case 'FAMILY_FORMED':
        case 'CLUB_CREATED':
        case 'MEMBER_JOINED':
          // Refetch full state for complex changes
          setTimeout(() => fetchAll(), 500);
          break;
        default: break;
      }
    };

    ws.onclose = () => {
      // Auto-reconnect after 3s
      setTimeout(() => {
        window.location.reload();
      }, 3000);
    };

    return () => ws.close();
  }, []);
}
