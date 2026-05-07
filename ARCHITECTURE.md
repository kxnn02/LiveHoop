# System Architecture

## File Structure
* `/backend/server.js` (Node.js backend)
* `/backend/locks.json` (Local storage for active override states)
* `/frontend/src/` (React components and views)
* `vmix_stats.json` (Auto-generated output file for vMix)

## Data Flow
1. Initialization: User enters Game ID in the React app. The frontend sends this ID to the backend.
2. Polling Loop: The backend initiates a `setInterval` function to fetch data from the FIBA URL.
3. State Management: The backend maintains a central `gameState` object in memory. 
4. Conflict Resolution: Before writing the final JSON output, the backend checks `gameState` against active locks. If a player is locked, it retains the manual stat. If unlocked, it updates `gameState` with the fresh FIBA data.
5. Output Delivery: The backend writes the final `gameState` to `vmix_stats.json` using the `fs` module. 

## REST API Endpoints (Backend)
* `POST /start-game`: Receives the Game ID.
* `GET /current-state`: Returns the current `gameState` and active locks. The React app calls this on initial load or browser refresh to prevent UI desync.
* `POST /update-stat`: Receives player ID, stat type, and increment value.
* `POST /resync-player`: Receives player ID to remove the lock.
* `POST /sub-player`: Receives bench player ID and active player ID to swap positions and lock their court status.
* `POST /swap-teams`: Reverses the Light and Dark team assignments.