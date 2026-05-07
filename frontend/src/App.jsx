import React, { useState, useEffect } from 'react';

const API_URL = 'http://localhost:3000';

function App() {
  const [gameId, setGameId] = useState('');
  const [state, setState] = useState(null);
  const [subMode, setSubMode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [correctionMode, setCorrectionMode] = useState(false);

  useEffect(() => {
    const events = new EventSource(`${API_URL}/events`);
    events.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setState(data);
    };
    return () => events.close();
  }, []);

  const startGame = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/start-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: gameId })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || 'Failed to start engine.');
      }
    } catch (e) {
      setError('Cannot connect to backend server.');
    } finally {
      setLoading(false);
    }
  };

  const stopGame = async () => {
    if (!window.confirm("Are you sure you want to end this game? This will clear all data and locks on your vMix graphics.")) return;
    await fetch(`${API_URL}/stop-game`, { method: 'POST' });
  };

  const swapTeams = async () => {
    await fetch(`${API_URL}/swap-teams`, { method: 'POST' });
  };

  const handleUpdateStat = async (id, stat, increment) => {
    await fetch(`${API_URL}/update-stat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, stat, increment })
    });
  };

  const handleResync = async (id) => {
    await fetch(`${API_URL}/resync-player`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
  };

  const handleSubInit = (benchId, team) => {
    setSubMode({ benchId, team });
  };

  const handleSubComplete = async (activeId) => {
    if (!subMode) return;
    await fetch(`${API_URL}/sub-player`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeId, benchId: subMode.benchId })
    });
    setSubMode(null);
  };

  if (!state || !state.gameState || !state.gameState.teams.light) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="bg-slate-800 p-8 rounded-3xl shadow-2xl w-full max-w-md border border-slate-700/50">
          <h1 className="text-4xl font-black mb-2 text-center bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400 tracking-tight">LiveHoop</h1>
          <p className="text-slate-400 text-center mb-8 font-medium">Enter game details to initialize</p>
          
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-xl mb-6 text-sm font-bold flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              {error}
            </div>
          )}

          <input 
            type="text" 
            placeholder="FIBA Game ID (e.g. 2768645)" 
            className="w-full p-4 bg-slate-900 border border-slate-600 rounded-xl mb-6 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-white placeholder-slate-500 font-bold text-center text-xl tracking-widest shadow-inner disabled:opacity-50"
            value={gameId} 
            onChange={e => setGameId(e.target.value)} 
            disabled={loading}
          />
          <button 
            onClick={startGame} 
            disabled={loading || !gameId}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-black uppercase tracking-widest py-4 rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] transition-all transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex justify-center items-center gap-3"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Connecting...
              </>
            ) : 'Start Engine'}
          </button>
        </div>
      </div>
    );
  }

  const { gameState, locks, isSwapped } = state;

  return (
    <div className="min-h-screen flex flex-col p-6 max-w-[1600px] mx-auto">
      <div className="flex justify-between items-center mb-6 bg-slate-800 p-4 rounded-2xl shadow-lg border border-slate-700/50">
        <div>
          <h1 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400 tracking-tight">LiveHoop Control Center</h1>
          <p className="text-sm text-slate-400 font-medium mt-1">Game ID: {state.gameId} <span className="mx-2">•</span> Polling Active</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setCorrectionMode(!correctionMode)} 
            className={`px-5 py-2.5 rounded-xl font-semibold transition-all flex items-center gap-2 shadow-md hover:shadow-lg border ${correctionMode ? 'bg-red-500 hover:bg-red-600 text-white border-red-400 animate-pulse' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
            {correctionMode ? 'Correction Mode ON' : 'Correction Mode'}
          </button>
          <button 
            onClick={swapTeams} 
            className="bg-slate-700 hover:bg-slate-600 text-white px-5 py-2.5 rounded-xl font-semibold transition-colors flex items-center gap-2 border border-slate-600 shadow-md hover:shadow-lg"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path></svg>
            Swap Teams (Current: {isSwapped ? 'Away / Home' : 'Home / Away'})
          </button>
          <button 
            onClick={stopGame} 
            className="bg-red-900/50 hover:bg-red-800 text-red-200 px-5 py-2.5 rounded-xl font-semibold transition-colors flex items-center gap-2 border border-red-700/50 shadow-md hover:shadow-lg"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            End Game
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 flex-1">
        <TeamColumn 
          teamType="light" 
          team={gameState.teams.light} 
          players={gameState.players.light} 
          locks={locks}
          onUpdate={handleUpdateStat}
          onResync={handleResync}
          onSubInit={(id) => handleSubInit(id, 'light')}
          onSubComplete={handleSubComplete}
          subMode={subMode}
          correctionMode={correctionMode}
        />
        <TeamColumn 
          teamType="dark" 
          team={gameState.teams.dark} 
          players={gameState.players.dark} 
          locks={locks}
          onUpdate={handleUpdateStat}
          onResync={handleResync}
          onSubInit={(id) => handleSubInit(id, 'dark')}
          onSubComplete={handleSubComplete}
          subMode={subMode}
          correctionMode={correctionMode}
        />
      </div>
    </div>
  );
}

function TeamColumn({ teamType, team, players, locks, onUpdate, onResync, onSubInit, onSubComplete, subMode, correctionMode }) {
  const isLight = teamType === 'light';
  const headerGradient = isLight ? 'from-slate-100 to-slate-300 text-slate-900' : 'from-slate-700 to-slate-900 text-white';
  
  const activePlayers = players.filter(p => p.active);
  const benchPlayers = players.filter(p => !p.active);

  const isSubbingThisTeam = subMode && subMode.team === teamType;

  return (
    <div className={`flex flex-col bg-slate-800/50 rounded-3xl overflow-hidden border border-slate-700/50 backdrop-blur-sm shadow-2xl transition-all ${correctionMode ? 'border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.1)]' : ''}`}>
      <div className={`bg-gradient-to-r ${headerGradient} p-5 flex justify-between items-center shadow-md z-10`}>
        <div className="flex flex-col">
          <span className="text-xs font-bold tracking-widest opacity-70 mb-1">{isLight ? 'Light (Home)' : 'Dark (Away)'}</span>
          <h2 className="text-2xl font-black uppercase tracking-wider leading-none">{team?.name || 'Team'}</h2>
          <div className="flex gap-4 mt-2 text-xs font-bold opacity-80 uppercase tracking-widest">
            <span>Fouls: <span className="bg-black/10 px-2 py-0.5 rounded">{team?.fouls}</span></span>
            <span>Timeouts: <span className="bg-black/10 px-2 py-0.5 rounded">{team?.timeouts}</span></span>
          </div>
        </div>
        <div className="text-5xl font-black tabular-nums tracking-tighter drop-shadow-md">{team?.score || 0}</div>
      </div>
      
      <div className="p-5 flex-1 flex flex-col gap-6">
        <div>
          <div className="flex justify-between items-end mb-3">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Active On Court (5)</h3>
            {isSubbingThisTeam && (
              <span className="text-xs font-bold text-yellow-900 bg-yellow-400 px-3 py-1 rounded-full animate-pulse shadow-[0_0_15px_rgba(250,204,21,0.4)]">
                Select active player to swap ↱
              </span>
            )}
          </div>
          <div className="space-y-3">
            {activePlayers.map(p => (
              <PlayerCard 
                key={p.id} 
                player={p} 
                isLocked={!!locks[p.id]} 
                onUpdate={onUpdate}
                onResync={onResync}
                subModeActive={isSubbingThisTeam}
                onSubClick={() => onSubComplete(p.id)}
                correctionMode={correctionMode}
              />
            ))}
            {activePlayers.length === 0 && <div className="text-slate-500 italic p-4 text-center border border-dashed border-slate-700 rounded-xl bg-slate-800/50">No active players</div>}
          </div>
        </div>

        <div className="mt-auto pt-6 border-t border-slate-700/50">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Bench</h3>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {benchPlayers.map(p => (
              <BenchCard 
                key={p.id} 
                player={p} 
                isLocked={!!locks[p.id]} 
                isSubSelected={subMode?.benchId === p.id}
                onSubClick={() => onSubInit(p.id)}
                onResync={onResync}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PlayerCard({ player, isLocked, onUpdate, onResync, subModeActive, onSubClick, correctionMode }) {
  const [expanded, setExpanded] = useState(false);
  const cardBg = isLocked ? 'bg-yellow-500/10 border-yellow-500/50 shadow-[inset_0_0_20px_rgba(234,179,8,0.1)]' : 'bg-slate-900/80 border-slate-700/50 hover:border-slate-600';

  
  if (subModeActive) {
    return (
      <div 
        onClick={onSubClick}
        className="bg-slate-800 border-2 border-dashed border-slate-500 hover:border-yellow-400 hover:bg-slate-700 p-4 rounded-2xl cursor-pointer transition-all flex items-center justify-between group hover:scale-[1.01]"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center font-black text-xl text-slate-300 group-hover:text-yellow-400 group-hover:bg-slate-800 transition-colors shadow-inner">
            {player.shirtNumber}
          </div>
          <div className="font-bold text-lg text-white">{player.scoreboardName}</div>
        </div>
        <div className="text-sm font-bold uppercase tracking-widest text-slate-400 group-hover:text-yellow-400 transition-colors">
          Sub Out
        </div>
      </div>
    );
  }

  return (
    <div className={`border rounded-2xl p-4 transition-all ${cardBg} flex flex-col gap-3 relative overflow-hidden group`}>
      {isLocked && <div className="absolute top-0 left-0 w-1 h-full bg-yellow-500"></div>}
      
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-xl shadow-inner ${isLocked ? 'bg-yellow-500 text-yellow-900 shadow-yellow-600/50' : 'bg-slate-800 text-slate-300'}`}>
            {player.shirtNumber}
          </div>
          <div>
            <div className="font-bold text-lg flex items-center gap-2 text-white">
              {player.scoreboardName}
              {isLocked && <span className="flex h-2.5 w-2.5 relative"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-yellow-500"></span></span>}
            </div>
            <div className="text-xs text-slate-400 font-medium flex gap-3 mt-0.5">
              <span>PTS: <span className="text-white font-bold">{player.sPoints}</span></span>
              <span>REB: <span className="text-white font-bold">{player.sReboundsTotal}</span></span>
              <span>AST: <span className="text-white font-bold">{player.sAssists}</span></span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isLocked && (
            <button onClick={() => onResync(player.id)} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-colors border border-slate-600 shadow-sm">
              Resync
            </button>
          )}
          <button onClick={() => setExpanded(!expanded)} className="text-slate-400 hover:text-white p-2 rounded-lg bg-slate-800/50 hover:bg-slate-700 transition-colors border border-transparent hover:border-slate-600">
            <svg className={`w-5 h-5 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
          </button>
        </div>
      </div>

      <div className="flex gap-2 mt-1">
        <StatBtn val={2} stat="PTS" field="sPoints" player={player} onUpdate={onUpdate} correctionMode={correctionMode} />
        <StatBtn val={3} stat="PTS" field="sPoints" player={player} onUpdate={onUpdate} correctionMode={correctionMode} />
        <StatBtn val={1} stat="REB" field="sReboundsTotal" player={player} onUpdate={onUpdate} correctionMode={correctionMode} />
        <StatBtn val={1} stat="AST" field="sAssists" player={player} onUpdate={onUpdate} correctionMode={correctionMode} />
      </div>

      {expanded && (
        <div className="flex gap-2 pt-3 mt-1 border-t border-slate-700/50 transition-all duration-300">
          <StatBtn val={1} stat="STL" field="sSteals" player={player} onUpdate={onUpdate} correctionMode={correctionMode} isSecondary />
          <StatBtn val={1} stat="BLK" field="sBlocks" player={player} onUpdate={onUpdate} correctionMode={correctionMode} isSecondary />
          <StatBtn val={1} stat="TO" field="sTurnovers" player={player} onUpdate={onUpdate} correctionMode={correctionMode} isSecondary />
          <StatBtn val={1} stat="PF" field="sFoulsPersonal" player={player} onUpdate={onUpdate} correctionMode={correctionMode} isSecondary />
        </div>
      )}
    </div>
  );
}

function BenchCard({ player, isLocked, isSubSelected, onSubClick, onResync }) {
  const cardBg = isSubSelected 
    ? 'bg-blue-600 border-blue-400 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)] ring-2 ring-blue-400 ring-offset-2 ring-offset-slate-800' 
    : isLocked 
      ? 'bg-yellow-500/10 border-yellow-500/50 text-slate-300' 
      : 'bg-slate-900/50 border-slate-700/50 text-slate-400 hover:border-slate-500 hover:bg-slate-800 shadow-sm';

  return (
    <div className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between h-full ${cardBg} group`}>
      <div className="flex justify-between items-start mb-4">
        <div className={`font-bold truncate pr-2 text-sm ${isSubSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>{player.scoreboardName}</div>
        <div className={`text-xs font-black px-1.5 py-0.5 rounded shadow-inner ${isSubSelected ? 'bg-blue-800 text-blue-100' : 'bg-slate-800 text-slate-300'}`}>
          {player.shirtNumber}
        </div>
      </div>
      
      <div className="flex gap-2 mt-auto">
        <button 
          onClick={onSubClick}
          className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all transform active:scale-95 ${isSubSelected ? 'bg-blue-800 hover:bg-blue-900 text-blue-100 shadow-inner' : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 hover:border-slate-500'}`}
        >
          {isSubSelected ? 'Cancel' : 'Sub In'}
        </button>
        {isLocked && (
          <button onClick={() => onResync(player.id)} title="Resync" className="px-2.5 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-500 transition-colors flex items-center justify-center border border-yellow-500/30">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
          </button>
        )}
      </div>
    </div>
  );
}

function StatBtn({ val, stat, field, player, onUpdate, correctionMode, isSecondary }) {
  const baseClasses = "flex-1 font-bold rounded-xl py-2.5 text-sm transition-all transform active:scale-95 text-center flex items-center justify-center";
  
  let dynamicClasses = "";
  let label = "";
  
  if (correctionMode) {
    label = `-${val} ${stat}`;
    dynamicClasses = "bg-red-900/40 hover:bg-red-800 text-red-400 border border-red-500/50 hover:border-red-400 shadow-[inset_0_0_10px_rgba(239,68,68,0.1)]";
  } else {
    label = `+${val} ${stat}`;
    dynamicClasses = isSecondary 
      ? "bg-slate-800/40 hover:bg-slate-700 text-slate-400 border border-transparent hover:border-slate-600"
      : "bg-slate-800 hover:bg-slate-700 text-blue-400 border border-slate-700/50 hover:border-blue-500/50 shadow-sm";
  }
  
  return (
    <button 
      onClick={() => onUpdate(player.id, field, correctionMode ? -val : val)} 
      className={`${baseClasses} ${dynamicClasses}`}
    >
      {label}
    </button>
  );
}

export default App;
