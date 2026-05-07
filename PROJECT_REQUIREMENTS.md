# Project Requirements

## Core Functionality
1. Data Fetching: The backend must poll the FIBA LiveStats JSON endpoint (`https://fibalivestats.dcd.shared.geniussports.com/data/[GAME_ID]/data.json`) every 5000ms.
2. Data Parsing: The backend must extract team names, team scores, player names, jersey numbers, and individual stats (PTS, REB, AST, STL, BLK, TO, PF).
3. vMix Formatting: The backend must output a flat JSON array containing the exact field names required by the vMix GT Title mappings (e.g., `LIGHT_PLAYER_1_NAME`, `LIGHT_PLAYER_1_PTS`).
4. Manual Override Logic: The frontend sends manual stat adjustments. The backend must lock that specific player's stat and prioritize the manual override over incoming FIBA data until a "Resync" command is issued.
5. Substitution Logic: When a manual substitution occurs via the frontend, the backend must lock the active/bench status of the involved players, ignoring FIBA's delayed `playing` status for those players until they are resynced.

## Error Handling & Stability
1. File Write Safety: The backend must use a `try/catch` block when writing to `vmix_stats.json`. It must handle Windows `EBUSY` file lock errors caused by vMix gracefully without crashing the server. Consider writing to a temporary file and renaming it.
2. HTTP Error Parsing: The backend must verify the FIBA HTTP response status (`response.ok`) before parsing the JSON to prevent application crashes on invalid or expired Game IDs.
3. State Persistence: The backend must save active manual locks to a local `locks.json` file. On server restart, the application must read this file to recover the previous lock state.

## Frontend UI
1. Setup Screen: A single text input for the Game ID, a "Swap Teams (Light/Dark)" toggle button to match the vMix graphic layout, and a "Start Game" button.
2. Dashboard Layout: Two main columns (Team A and Team B).
3. Active Players Zone: Displays the 5 players currently on the court per team. Each player row must include:
   * Player Name and Number
   * Current PTS, REB, AST totals
   * Quick-tap buttons: `+2 PTS`, `+3 PTS`, `+REB`, `+AST`
   * A `More` button that expands to show `+STL`, `+BLK`, `+TO`, `+PF`
   * A `Resync` button (hidden by default unless the player has an active lock)
4. Bench Zone: A scrollable list of remaining players. Each row has a `Sub In` button to swap them with an active player.
5. Visual Feedback: When a stat button is clicked, the specific player's background color must change to yellow to indicate an active manual override lock. The `Resync` button becomes visible.