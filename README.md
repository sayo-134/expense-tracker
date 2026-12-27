# Spendwise

A simple, intuitive website to track expenses and spending. Spendwise gives you a clear monthly snapshot, category breakdown, spending history, and a searchable transaction list. Add your own expenses and set a monthly budget to see how much remains.

## Run locally

Open `index.html` in a modern browser, or serve the project directory with any static web server:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Features

- Monthly spending, budget progress, and daily average summaries
- Set a separate budget for each month; get prompted when a new month has no budget
- See remaining or over-budget amounts and category totals for the current month
- Spending charts and category breakdown
- Add, search, filter, and delete transactions
- Browser-local persistence with `localStorage`
- Indian Rupee formatting (`INR`)

The dashboard starts empty so it reflects the expenses you enter. Your transactions and budget stay in the current browser and are not uploaded to a server.
