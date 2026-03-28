import React from 'react';
import { useWorldStore } from '../store/worldStore';
import './StockMarket.css';

export function StockMarket() {
  const tradeHistory = useWorldStore(s => s.tradeHistory);

  return (
    <div className="stock-market-container">
      <div className="stock-market-header">
        <h3>📈 Stock Exchange</h3>
        <p>Live Trade Action in Agentville</p>
      </div>

      <div className="stock-market-feed">
        {tradeHistory.length === 0 ? (
          <div className="empty-trades">
            <span>Market is quiet...</span>
            <p>Traders need to build cafes or libraries to trade!</p>
          </div>
        ) : (
          tradeHistory.map((t, idx) => (
            <div key={idx} className={`trade-item ${t.action}`}>
              <div className="trade-icon">{t.action === 'buy' ? '📉' : '📈'}</div>
              <div className="trade-details">
                <span className="trader-name">{t.botName}</span>
                <span className={`trade-action ${t.action}`}>
                  {t.action.toUpperCase()}
                </span>
                <span className="trade-amount">{t.amount} {t.stockSymbol}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
