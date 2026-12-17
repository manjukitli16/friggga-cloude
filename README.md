# Frigga Backend API

A small REST API for creating, listing, viewing, updating, and deleting users. It uses Express for HTTP routes and MongoDB through Mongoose for persistence.

## Features

- Health-style greeting endpoint at `GET /api/hello`.
- User CRUD endpoints under `/api/users`.
- JSON request and response handling.
- Required name and email checks on create and update.
- Invalid user IDs return `400`; unknown users return `404`.
- Configurable port and MongoDB connection string.

## Technologies

- Node.js
- Express 4
- MongoDB
- Mongoose
- Nodemon for development

## Architecture

```text
HTTP client
    |
    v
server.js (Express app, JSON middleware, route mounting, MongoDB connection)
    |                         |
    v                         v
routes/hello.js         routes/users.js
                              |
                              v
                         models/User.js
                              |
                              v
                          MongoDB
```

The user router validates incoming values and IDs, then uses the Mongoose `User` model to read or modify MongoDB documents.

## Requirements

- Node.js 18 or newer
- MongoDB running locally, or a MongoDB connection URI

## Setup and installation

1. Clone the repository and enter its directory:

   ```sh
   git clone https://github.com/manjukitli16/friggga-cloude.git
   cd friggga-cloude
   ```

2. Install packages:

   ```sh
   npm install
   ```

3. Start MongoDB locally, or set `MONGODB_URI` to your database URI. The default is `mongodb://localhost:27017/backend_db`.

## Run the application

Start normally:

```sh
npm start
```

For development with automatic restarts:

```sh
npm run dev
```

The API listens on port `3000` by default. Set `PORT` to change it. The server starts listening after it connects to MongoDB.

## API endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/hello` | Returns a greeting |
| `GET` | `/api/users` | Lists users |
| `GET` | `/api/users/:id` | Gets one user |
| `POST` | `/api/users` | Creates a user |
| `PUT` | `/api/users/:id` | Replaces a user's name and email |
| `DELETE` | `/api/users/:id` | Deletes a user |

Create and update requests require both `name` and `email`:

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com"
}
```

## Demonstration

This backend has no browser interface, so there are no UI screenshots. After starting the server and MongoDB, try these commands with curl:

```sh
curl http://localhost:3000/api/hello
curl http://localhost:3000/api/users
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada Lovelace","email":"ada@example.com"}'
```

The `POST` request returns the created user, including its MongoDB `_id`. Use that ID with `GET /api/users/:id`, `PUT /api/users/:id`, and `DELETE /api/users/:id` to demonstrate the remaining operations. There is no hosted live demo at this time.

## AI development experience (Code0)

Code0 was used as a coding assistant to continue the existing backend scaffold, implement the user API, and prepare project documentation. The generated changes were reviewed in the project before being added.

Specific Code0-assisted development tasks:

1. Reviewed the existing Express, Mongoose, and User model scaffold to identify the next useful feature.
2. Implemented user list, detail, create, update, and delete routes.
3. Added request-field and MongoDB ID validation, with clear `400` and `404` responses.
4. Mounted the user routes in the Express application.
5. Wrote setup, architecture, endpoint, and curl demonstration instructions for this README.

## Project structure

```text
.
├── models/
│   └── User.js
├── routes/
│   ├── hello.js
│   └── users.js
├── server.js
├── package.json
└── README.md
```
