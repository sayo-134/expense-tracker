# Spendwise

A simple, intuitive website to track expenses and spending. Spendwise gives you a clear monthly snapshot, category breakdown, spending history, and a searchable transaction list.

## Run locally

Open `index.html` in a modern browser, or serve the project directory with any static web server:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Features

- Monthly spending, budget progress, and daily average summaries
- Spending charts and category breakdown
- Add, search, filter, and delete transactions
- Browser-local persistence with `localStorage`
- Indian Rupee formatting (`INR`)

Transactions stay in the current browser and are not uploaded to a server.
