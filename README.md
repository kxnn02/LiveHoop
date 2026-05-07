# vMix FIBA LiveStats Connector (LiveHoops)

## Description

A local web application that automates data entry for live basketball
broadcasts. The Node.js backend fetches JSON data from FIBA LiveStats every 5
seconds and generates a formatted local JSON file for vMix graphics. The React
frontend provides a control dashboard for operators to execute manual stat
overrides and player substitutions instantly.

## Tech Stack

- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Express, fs (File System)

## Installation and Setup

1. Clone the repository.
2. Open a terminal in the root folder and run `npm install` to install backend
   dependencies.
3. Open a second terminal, navigate to the `/frontend` directory, and run
   `npm install`.

## Usage

1. Start the backend: run `node server.js` (runs on port 3000).
2. Start the frontend: navigate to `/frontend` and run `npm run dev`.
3. Open the provided localhost link in your browser.
4. Enter the FIBA Game ID to load the rosters and begin the synchronization
   loop.
