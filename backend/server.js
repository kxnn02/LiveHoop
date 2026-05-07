const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
// Uses native fetch in Node 18+

const app = express();
app.use(cors());
app.use(express.json());

let gameId = null;
let pollInterval = null;
let gameState = {
  teams: { light: null, dark: null },
  players: { light: [], dark: [] },
  stats: {} // flattened stats for vMix
};
let isSwapped = false; // Default: Light = Home (tm 1), Dark = Away (tm 2)

// SSE Clients
let clients = [];

function sendEventsToAll() {
  const data = JSON.stringify({ gameState, locks, gameId, isSwapped });
  clients.forEach(client => client.res.write(`data: ${data}\n\n`));
}

// Load locks
const locksFile = path.join(__dirname, 'locks.json');
let locks = {};
if (fs.existsSync(locksFile)) {
  try {
    locks = JSON.parse(fs.readFileSync(locksFile, 'utf8'));
  } catch (e) {
    locks = {};
  }
}

function saveLocks() {
  fs.writeFileSync(locksFile, JSON.stringify(locks, null, 2), 'utf8');
}

// Format for vMix
function updateVmixOutput() {
  const output = [gameState.stats];
  const fileTemp = path.join(__dirname, '..', 'vmix_stats_temp.json');
  const fileFinal = path.join(__dirname, '..', 'vmix_stats.json');
  try {
    fs.writeFileSync(fileTemp, JSON.stringify(output, null, 2), 'utf8');
    fs.renameSync(fileTemp, fileFinal);
  } catch (e) {
    console.error('Error writing vmix_stats.json (EBUSY expected sometimes):', e.message);
  }
}

// Polling
async function pollFibaData() {
  if (!gameId) return;
  try {
    const response = await fetch(`https://fibalivestats.dcd.shared.geniussports.com/data/${gameId}/data.json`);
    if (!response.ok) return;
    const data = await response.json();
    
    const homeTeam = data.tm && data.tm['1'];
    const awayTeam = data.tm && data.tm['2'];
    if (!homeTeam || !awayTeam) return;

    const lightId = isSwapped ? '2' : '1';
    const darkId = isSwapped ? '1' : '2';

    const parseTeam = (tmId) => {
      const tm = data.tm[tmId];
      if (!tm) return null;
      return { 
        id: tmId, 
        name: tm.name, 
        score: tm.score,
        fouls: tm.fouls || 0,
        timeouts: tm.timeouts || 0
      };
    };

    const parsePlayers = (tmId) => {
      const players = [];
      const tm = data.tm[tmId];
      if (tm && tm.pl) {
        for (const [id, p] of Object.entries(tm.pl)) {
          players.push({
            id: `${tmId}_${id}`,
            fibaId: id,
            firstName: p.firstName,
            familyName: p.familyName,
            scoreboardName: p.scoreboardName,
            shirtNumber: p.shirtNumber,
            sPoints: p.sPoints || 0,
            sReboundsTotal: p.sReboundsTotal || 0,
            sAssists: p.sAssists || 0,
            sSteals: p.sSteals || 0,
            sBlocks: p.sBlocks || 0,
            sTurnovers: p.sTurnovers || 0,
            sFoulsPersonal: p.sFoulsPersonal || 0,
            active: p.active === 1
          });
        }
      }
      return players;
    };

    const newLightPlayers = parsePlayers(lightId);
    const newDarkPlayers = parsePlayers(darkId);

    // Apply locks and auto-resync
    const applyLocks = (players) => {
      let locksChanged = false;
      for (let p of players) {
        if (locks[p.id]) {
          const l = locks[p.id];
          
          const checkAndUnlock = (statField) => {
            if (l[statField] !== undefined) {
              if (p[statField] === l[statField]) {
                delete l[statField];
                locksChanged = true;
              } else {
                p[statField] = l[statField];
              }
            }
          };

          checkAndUnlock('sPoints');
          checkAndUnlock('sReboundsTotal');
          checkAndUnlock('sAssists');
          checkAndUnlock('sSteals');
          checkAndUnlock('sBlocks');
          checkAndUnlock('sTurnovers');
          checkAndUnlock('sFoulsPersonal');
          
          if (l.active !== undefined) {
            if (p.active === l.active) {
              delete l.active;
              locksChanged = true;
            } else {
              p.active = l.active;
            }
          }

          if (Object.keys(l).length === 0) {
            delete locks[p.id];
            locksChanged = true;
          }
        }
      }
      return locksChanged;
    };

    const lightChanged = applyLocks(newLightPlayers);
    const darkChanged = applyLocks(newDarkPlayers);
    if (lightChanged || darkChanged) {
      saveLocks();
    }

    gameState.teams.light = parseTeam(lightId);
    gameState.teams.dark = parseTeam(darkId);
    gameState.players.light = newLightPlayers;
    gameState.players.dark = newDarkPlayers;

    // Flatten for vMix
    gameState.stats = {};
    if (gameState.teams.light) {
      gameState.stats['LIGHT_TEAM_NAME'] = gameState.teams.light.name;
      gameState.stats['LIGHT_SCORE'] = gameState.teams.light.score;
      gameState.stats['LIGHT_TEAM_FOULS'] = gameState.teams.light.fouls;
      gameState.stats['LIGHT_TEAM_TIMEOUTS'] = gameState.teams.light.timeouts;
    }
    if (gameState.teams.dark) {
      gameState.stats['DARK_TEAM_NAME'] = gameState.teams.dark.name;
      gameState.stats['DARK_SCORE'] = gameState.teams.dark.score;
      gameState.stats['DARK_TEAM_FOULS'] = gameState.teams.dark.fouls;
      gameState.stats['DARK_TEAM_TIMEOUTS'] = gameState.teams.dark.timeouts;
    }

    const mapPlayers = (prefix, players) => {
      // Sort: active first, then by shirt number (parsed as int)
      const active = players.filter(p => p.active).sort((a, b) => parseInt(a.shirtNumber) - parseInt(b.shirtNumber));
      const bench = players.filter(p => !p.active).sort((a, b) => parseInt(a.shirtNumber) - parseInt(b.shirtNumber));
      const sorted = [...active, ...bench];
      
      sorted.forEach((p, index) => {
        const i = index + 1;
        gameState.stats[`${prefix}_PLAYER_${i}_NAME`] = p.scoreboardName || `${p.firstName} ${p.familyName}`;
        gameState.stats[`${prefix}_PLAYER_${i}_NUM`] = p.shirtNumber;
        gameState.stats[`${prefix}_PLAYER_${i}_PTS`] = p.sPoints;
        gameState.stats[`${prefix}_PLAYER_${i}_REB`] = p.sReboundsTotal;
        gameState.stats[`${prefix}_PLAYER_${i}_AST`] = p.sAssists;
        gameState.stats[`${prefix}_PLAYER_${i}_STL`] = p.sSteals;
        gameState.stats[`${prefix}_PLAYER_${i}_BLK`] = p.sBlocks;
        gameState.stats[`${prefix}_PLAYER_${i}_TO`] = p.sTurnovers;
        gameState.stats[`${prefix}_PLAYER_${i}_PF`] = p.sFoulsPersonal;
        gameState.stats[`${prefix}_PLAYER_${i}_ACTIVE`] = p.active ? 1 : 0;
      });
    };

    mapPlayers('LIGHT', newLightPlayers);
    mapPlayers('DARK', newDarkPlayers);

    updateVmixOutput();
    sendEventsToAll();

  } catch (e) {
    console.error('Polling error:', e.message);
  }
}

app.post('/start-game', async (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'Game ID required' });
  }

  try {
    // Validate ID first
    const response = await fetch(`https://fibalivestats.dcd.shared.geniussports.com/data/${id}/data.json`);
    if (!response.ok) {
      return res.status(404).json({ error: 'Invalid Game ID or game data not available.' });
    }

    // Clear locks if this is a new game
    if (gameId !== id) {
      locks = {};
      saveLocks();
      gameId = id;
      gameState = { teams: { light: null, dark: null }, players: { light: [], dark: [] }, stats: {} };
    }

    if (pollInterval) clearInterval(pollInterval);
    pollFibaData(); 
    pollInterval = setInterval(pollFibaData, 5000);
    res.json({ success: true, message: `Started polling for Game ID: ${id}` });
  } catch (e) {
    res.status(500).json({ error: 'Failed to connect to FIBA servers.' });
  }
});

app.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const clientId = Date.now();
  const newClient = { id: clientId, res };
  clients.push(newClient);

  // Send immediate state
  const data = JSON.stringify({ gameState, locks, gameId, isSwapped });
  res.write(`data: ${data}\n\n`);

  req.on('close', () => {
    clients = clients.filter(client => client.id !== clientId);
  });
});

app.get('/current-state', (req, res) => {
  res.json({
    gameState,
    locks,
    gameId,
    isSwapped
  });
});

app.post('/stop-game', (req, res) => {
  if (pollInterval) clearInterval(pollInterval);
  pollInterval = null;
  gameId = null;
  locks = {};
  saveLocks();
  gameState = { teams: { light: null, dark: null }, players: { light: [], dark: [] }, stats: {} };
  
  updateVmixOutput();
  sendEventsToAll();
  
  res.json({ success: true, message: 'Game stopped.' });
});

app.post('/update-stat', (req, res) => {
  const { id, stat, increment } = req.body;
  
  let currentVal = 0;
  const findP = [...gameState.players.light, ...gameState.players.dark].find(p => p.id === id);
  if (findP) {
    currentVal = findP[stat] || 0;
  }
  
  if (!locks[id]) locks[id] = {};
  if (locks[id][stat] === undefined) {
    locks[id][stat] = currentVal + increment;
  } else {
    locks[id][stat] += increment;
  }
  
  saveLocks();
  sendEventsToAll();
  res.json({ success: true });
});

app.post('/resync-player', (req, res) => {
  const { id } = req.body;
  if (locks[id]) {
    delete locks[id];
    saveLocks();
    sendEventsToAll();
  }
  res.json({ success: true });
});

app.post('/sub-player', (req, res) => {
  const { activeId, benchId } = req.body;
  
  if (!locks[activeId]) locks[activeId] = {};
  if (!locks[benchId]) locks[benchId] = {};
  
  locks[activeId].active = false;
  locks[benchId].active = true;
  
  saveLocks();
  sendEventsToAll();
  res.json({ success: true });
});

app.post('/swap-teams', (req, res) => {
  isSwapped = !isSwapped;
  sendEventsToAll();
  res.json({ success: true, isSwapped });
});

app.listen(3000, () => {
  console.log('Backend listening on port 3000');
});
