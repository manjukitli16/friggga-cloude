# Backend

A minimal Node.js backend with Express and Mongoose.

## Getting Started

1. Install dependencies:
   ```
   npm install
   ```

2. Start the server (requires MongoDB running locally, or set the connection string in `server.js` to a MongoDB URI):
   ```
   npm start
   ```

3. The server listens on port 3000 (configurable via the `PORT` environment variable).

## Endpoints

- `GET /api/hello` — returns "Hello, backend!"

## Project Structure

- `server.js` — Express app setup and MongoDB connection
- `routes/hello.js` — API routes
- `models/User.js` — Mongoose models

## Scripts

- `npm start` — start the server
- `npm run dev` — start with nodemon (auto-restart on changes)
