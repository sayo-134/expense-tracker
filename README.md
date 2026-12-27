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
- Choose a name and display currency on first use, then edit them from the profile button
- Browser-local persistence with `localStorage`

The dashboard starts empty so it reflects the expenses you enter. INR is the default currency. Changing currency updates formatting but does not convert existing amounts. Your profile, transactions, and budgets stay in the current browser and are not uploaded to a server.
