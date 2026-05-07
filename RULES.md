# Coding Standards and Rules

## Technology Stack Constraints
* Frontend: React 18+ created via Vite. Use functional components and React Hooks (`useState`, `useEffect`). 
* Backend: Node.js with Express. Include the `cors` middleware to allow communication between the Vite frontend and the Express backend.
* Database: Do not use external databases. Use local memory for state and the native `fs` module for file operations.
* Styling: Tailwind CSS. Use utility classes directly in the JSX. Do not write custom CSS files.

## Project Structure
* Separate the project into two distinct directories: `/backend` and `/frontend`.
* Build reusable React components (e.g., `<PlayerCard />`, `<StatButton />`).

## Development Constraints
* The frontend must communicate with the backend via REST API endpoints (e.g., `fetch('http://localhost:3000/update-stat')`).
* Keep all operations local to avoid network latency.
* Ensure the backend JSON output formatting strictly matches the flat array structure for vMix. Use variables like `LIGHT_PLAYER_1_NAME`, `DARK_SCORE`, and `LIGHT_PLAYER_3_PTS`.
* Write modular, readable functions. Avoid complex nested callbacks.

## Version Control
* Use Conventional Commits for all repository updates (e.g., `feat: add player component`, `fix: resolve EBUSY write error`).