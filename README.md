# SmartSave

A modern, responsive personal finance dashboard for tracking income, expenses, monthly budgets and savings goals.

## What you can do

- Create a local account and log in securely
- View income, expenses, available balance and total savings
- Add, search, filter and delete income or expense transactions
- Set and monitor monthly category budgets
- Create savings goals and add contributions
- Review monthly cash-flow charts and expense-category insights
- Change profile details and currency preferences
- Use the application on desktop, tablet or mobile
- Log out and end the active browser session

## Run locally

```sh
npm install
npm start
```

Open `http://localhost:3000` in your browser.

For development with automatic restarts:

```sh
npm run dev
```

## Data storage

SmartSave stores account details, financial records and preferences in the browser with `localStorage`. The active login session is stored in `sessionStorage`.

The Express server also connects to MongoDB through `MONGODB_URI` for the existing API routes. Add this value to a local `.env` file:

```env
MONGODB_URI=mongodb+srv://username:password@cluster-host/backend_db
PORT=3000
```

Never commit the `.env` file or real database credentials.

## Project structure

- `public/index.html` - Landing page, authentication forms and application layout
- `public/app.js` - Navigation, validation, state, charts and browser persistence
- `public/styles.css` - Responsive SmartSave design
- `server.js` - Express server and MongoDB connection
- `routes/` - API routes
- `models/` - Mongoose models

## Technology

- Node.js and Express
- MongoDB and Mongoose
- HTML, CSS and JavaScript
- Browser local storage
