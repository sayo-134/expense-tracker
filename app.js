const STORAGE_KEY = "spendwise-transactions-v1";
const BUDGET_STORAGE_KEY = "spendwise-monthly-budget-v1";
const PREFERENCES_STORAGE_KEY = "spendwise-profile-v1";
const MAX_AMOUNT = 10000000;
const supportedCurrencies = {
  INR: { label: "Indian Rupee (INR)", locale: "en-IN" },
  USD: { label: "US Dollar (USD)", locale: "en-US" },
  EUR: { label: "Euro (EUR)", locale: "en-IE" },
  GBP: { label: "Pound Sterling (GBP)", locale: "en-GB" },
  CAD: { label: "Canadian Dollar (CAD)", locale: "en-CA" },
  AUD: { label: "Australian Dollar (AUD)", locale: "en-AU" },
  SGD: { label: "Singapore Dollar (SGD)", locale: "en-SG" },
  AED: { label: "UAE Dirham (AED)", locale: "en-AE" },
  JPY: { label: "Japanese Yen (JPY)", locale: "ja-JP" },
};

const categories = {
  "Food & dining": { color: "#5d9b70", icon: "☕", bg: "#eaf4ec", text: "#538965" },
  Shopping: { color: "#edbd72", icon: "◈", bg: "#fff4df", text: "#bb8b42" },
  Transport: { color: "#8c81b6", icon: "↗", bg: "#f0edfa", text: "#8175ad" },
  "Bills & utilities": { color: "#e29170", icon: "⌂", bg: "#fff0e9", text: "#c77c5e" },
  Entertainment: { color: "#91b5c2", icon: "♫", bg: "#eaf4f6", text: "#709ba9" },
  Health: { color: "#d77c8c", icon: "♡", bg: "#fbedf0", text: "#bc6c7b" },
  Other: { color: "#a6b5a8", icon: "·", bg: "#eff3ef", text: "#849486" },
};
const categoryOrder = Object.keys(categories);
const currentMonthKey = getMonthKey(new Date());
const transactionList = document.querySelector("#transaction-list");
const emptyState = document.querySelector("#empty-state");
const dialog = document.querySelector("#expense-dialog");
const form = document.querySelector("#expense-form");
const budgetDialog = document.querySelector("#budget-dialog");
const budgetForm = document.querySelector("#budget-form");
const preferencesDialog = document.querySelector("#preferences-dialog");
const preferencesForm = document.querySelector("#preferences-form");
const toast = document.querySelector("#toast");
let transactions = loadTransactions();
let monthlyBudgets = loadBudgets();
let preferences = loadPreferences() || { name: "", currency: "INR" };
let activeMonthKey = currentMonthKey;
let monthlyBudget = monthlyBudgets[activeMonthKey] || 0;
let showAllTransactions = false;
let toastTimer;

function offsetDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Stored transactions are not a list");
    return parsed.filter((item) =>
      item &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      categoryOrder.includes(item.category) &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      Number.isFinite(item.amount) &&
      item.amount > 0
    );
  } catch (error) {
    console.error("Could not load saved expenses:", error);
    return [];
  }
}

function loadBudgets() {
  try {
    const saved = localStorage.getItem(BUDGET_STORAGE_KEY);
    if (saved === null) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Stored monthly budgets are invalid");
    }
    return Object.fromEntries(Object.entries(parsed).filter(([month, budget]) =>
      /^\d{4}-\d{2}$/.test(month) &&
      Number.isFinite(budget) &&
      budget > 0 &&
      budget <= MAX_AMOUNT
    ));
  } catch (error) {
    console.error("Could not load monthly budgets:", error);
    return {};
  }
}

function loadPreferences() {
  try {
    const saved = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (saved === null) return null;
    const parsed = JSON.parse(saved);
    if (
      !parsed ||
      typeof parsed.name !== "string" ||
      !parsed.name.trim() ||
      parsed.name.length > 40 ||
      !Object.hasOwn(supportedCurrencies, parsed.currency)
    ) {
      throw new Error("Stored profile preferences are invalid");
    }
    return { name: parsed.name.trim(), currency: parsed.currency };
  } catch (error) {
    console.error("Could not load profile preferences:", error);
    return null;
  }
}

function savePreferences(value) {
  try {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error("Could not save profile preferences:", error);
    showToast("Could not save your preferences in this browser.");
    return false;
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error("Could not save expenses:", error);
    showToast("Could not save changes in this browser.");
  }
}

function saveBudget(budget) {
  const updatedBudgets = { ...monthlyBudgets, [activeMonthKey]: budget };
  try {
    localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(updatedBudgets));
    monthlyBudgets = updatedBudgets;
    return true;
  } catch (error) {
    console.error("Could not save the monthly budget:", error);
    showToast("Could not save your budget in this browser.");
    return false;
  }
}

function currency(amount, options = {}) {
  const locale = supportedCurrencies[preferences.currency].locale;
  const fractionDigits = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: preferences.currency,
  }).resolvedOptions().maximumFractionDigits;
  const digits = options.noCents ? 0 : fractionDigits;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: preferences.currency,
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(amount);
}

function compactCurrency(amount) {
  return new Intl.NumberFormat(supportedCurrencies[preferences.currency].locale, {
    style: "currency",
    currency: preferences.currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
}

function dateLabel(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  if (dateString === localDateString(new Date())) return "Today";
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateString === localDateString(yesterday)) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

function isCurrentMonth(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  const now = new Date();
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

function getCurrentMonthTransactions() {
  return transactions.filter((item) => isCurrentMonth(item.date));
}

function getPreviousMonthTransactions() {
  const now = new Date();
  const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return transactions.filter((item) => {
    const date = new Date(`${item.date}T12:00:00`);
    return date.getMonth() === previousMonth.getMonth() &&
      date.getFullYear() === previousMonth.getFullYear();
  });
}

function renderTransactions() {
  const query = document.querySelector("#search-input").value.trim().toLowerCase();
  const category = document.querySelector("#category-filter").value;
  const filtered = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((item) =>
      (category === "all" || item.category === category) &&
      (!query || item.name.toLowerCase().includes(query) || item.category.toLowerCase().includes(query))
    );
  const visible = showAllTransactions ? filtered : filtered.slice(0, 5);

  transactionList.innerHTML = visible.map((item) => {
    const style = categories[item.category];
    return `<tr>
      <td><div class="transaction-name"><span class="merchant-icon" style="--merchant-bg:${style.bg};--merchant-color:${style.text}" aria-hidden="true">${style.icon}</span><span>${escapeHtml(item.name)}</span></div></td>
      <td><span class="category-chip" style="--category-color:${style.color}">${escapeHtml(item.category)}</span></td>
      <td>${dateLabel(item.date)}</td>
      <td class="transaction-amount">−${currency(item.amount)}</td>
      <td><button class="delete-transaction" type="button" data-delete-id="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(item.name)}">×</button></td>
    </tr>`;
  }).join("");

  emptyState.hidden = visible.length !== 0;
  document.querySelector("#transaction-count").textContent =
    filtered.length === 1 ? "1 transaction" : `${filtered.length} transactions`;
  document.querySelector("#view-all-button").hidden = filtered.length <= 5;
  document.querySelector("#view-all-button").textContent = showAllTransactions ? "Show less ↑" : "View all →";
}

function renderSummary() {
  const monthTransactions = getCurrentMonthTransactions();
  const spent = monthTransactions.reduce((sum, item) => sum + item.amount, 0);
  const previousSpent = getPreviousMonthTransactions().reduce((sum, item) => sum + item.amount, 0);
  const now = new Date();
  const day = now.getDate();
  const dailyAverage = day ? spent / day : 0;
  const remaining = monthlyBudget - spent;
  const used = monthlyBudget > 0 ? Math.round((spent / monthlyBudget) * 100) : 0;

  document.querySelector("#total-spent").textContent = currency(spent);
  const trend = document.querySelector("#spending-trend");
  if (previousSpent > 0) {
    const change = ((spent - previousSpent) / previousSpent) * 100;
    trend.textContent = `${change <= 0 ? "↘" : "↗"} ${Math.abs(change).toFixed(1)}%`;
    trend.classList.toggle("increase", change > 0);
  } else {
    trend.textContent = spent > 0 ? "New activity" : "No change";
    trend.classList.remove("increase");
  }
  document.querySelector("#monthly-budget").textContent = monthlyBudget > 0 ? currency(monthlyBudget) : "Not set";
  document.querySelector("#edit-budget-button").textContent = monthlyBudget > 0 ? "Edit budget" : "Set budget";
  document.querySelector("#average-spend").textContent = currency(dailyAverage);
  const progress = document.querySelector("#budget-progress");
  progress.classList.toggle("over-budget", monthlyBudget > 0 && spent > monthlyBudget);
  document.querySelector("#budget-progress-fill").style.width = `${Math.min(100, used)}%`;
  document.querySelector("#budget-used").textContent = monthlyBudget > 0 ? `${used}% used` : "No budget set";
  document.querySelector("#budget-left").textContent = monthlyBudget > 0
    ? remaining >= 0
      ? `${currency(remaining, { noCents: true })} left`
      : `${currency(Math.abs(remaining), { noCents: true })} over budget`
    : "Set a monthly budget";
  document.querySelector("#category-total").textContent = currency(spent, { noCents: true });
  renderCategories(monthTransactions, spent);
}

function renderCategories(monthTransactions, total) {
  const totals = Object.fromEntries(categoryOrder.map((category) => [category, 0]));
  monthTransactions.forEach((item) => { totals[item.category] += item.amount; });
  const ranked = categoryOrder
    .map((category) => ({ category, amount: totals[category], color: categories[category].color }))
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const segments = [];
  let start = 0;
  ranked.forEach((item) => {
    const end = start + (total ? (item.amount / total) * 360 : 0);
    segments.push(`${item.color} ${start}deg ${end}deg`);
    start = end;
  });
  if (!segments.length) segments.push("#edf1ed 0deg 360deg");
  document.querySelector("#category-donut").style.background = `conic-gradient(${segments.join(",")})`;
  document.querySelector("#category-legend").innerHTML = ranked.map((item) =>
    `<div class="category-legend-item" title="${escapeHtml(item.category)}"><i style="--category-color:${item.color}"></i><span>${escapeHtml(item.category)}</span><strong>${currency(item.amount, { noCents: true })}<small>${Math.round((item.amount / total) * 100)}%</small></strong></div>`
  ).join("") || `<div class="category-legend-item"><i style="--category-color:#dce8dd"></i><span>No spending yet</span><strong>—</strong></div>`;
}

function renderChart(monthCount) {
  const now = new Date();
  const months = [];
  for (let index = monthCount - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    months.push({
      date,
      label: new Intl.DateTimeFormat("en-US", { month: "short" }).format(date),
      year: date.getFullYear(),
    });
  }
  const monthSums = months.map(({ date, year }) =>
    transactions.reduce((sum, item) => {
      const transactionDate = new Date(`${item.date}T12:00:00`);
      return transactionDate.getMonth() === date.getMonth() && transactionDate.getFullYear() === year
        ? sum + item.amount : sum;
    }, 0)
  );
  const max = Math.max(monthlyBudget, ...monthSums, 1);
  const step = max <= 600 ? 100 : max <= 1200 ? 200 : Math.ceil(max / 4 / 100) * 100;
  const ceiling = Math.ceil(max / step) * step;
  const width = Math.max(300, document.querySelector("#spending-chart").clientWidth);
  const height = 175;
  const left = 36;
  const right = width - 8;
  const top = 9;
  const bottom = 145;
  const plotHeight = bottom - top;
  const grid = [];
  for (let value = 0; value <= ceiling; value += step) {
    const y = bottom - (value / ceiling) * plotHeight;
    grid.push(`<line class="chart-gridline" x1="${left}" y1="${y}" x2="${right}" y2="${y}"/><text class="chart-y-label" x="0" y="${y + 3}">${compactCurrency(value)}</text>`);
  }

  const slot = (right - left) / months.length;
  const bars = months.map((month, index) => {
    const thisYear = monthSums[index];
    const previousYear = transactions.reduce((sum, item) => {
      const date = new Date(`${item.date}T12:00:00`);
      return date.getMonth() === month.date.getMonth() && date.getFullYear() === month.year - 1
        ? sum + item.amount : sum;
    }, 0);
    const barWidth = Math.min(13, slot * 0.24);
    const gap = 3;
    const groupX = left + slot * index + slot / 2;
    const currentHeight = Math.max(thisYear > 0 ? 3 : 0, (thisYear / ceiling) * plotHeight);
    const previousHeight = Math.max(previousYear > 0 ? 3 : 0, (previousYear / ceiling) * plotHeight);
    const label = `${month.label} ${month.year}: ${currency(thisYear)}`;
    return `<g><rect class="chart-bar-previous" x="${groupX - barWidth - gap / 2}" y="${bottom - previousHeight}" width="${barWidth}" height="${previousHeight}" rx="3"><title>${month.label} ${month.year - 1}: ${currency(previousYear)}</title></rect><rect class="chart-bar-current" x="${groupX + gap / 2}" y="${bottom - currentHeight}" width="${barWidth}" height="${currentHeight}" rx="3"><title>${escapeHtml(label)}</title></rect><text class="chart-x-label" x="${groupX}" y="${height - 8}">${month.label}</text></g>`;
  }).join("");

  document.querySelector("#spending-chart").innerHTML =
    `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">${grid.join("")}${bars}</svg>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

function refreshDashboard() {
  renderSummary();
  renderTransactions();
  renderChart(Number(document.querySelector("#chart-period").value));
}

document.querySelector("#add-expense-button").addEventListener("click", () => {
  document.querySelector("#expense-date").value = localDateString(new Date());
  dialog.showModal();
  document.querySelector("#expense-name").focus();
});
function openBudgetDialog() {
  const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" })
    .format(new Date(`${activeMonthKey}-01T12:00:00`));
  document.querySelector("#budget-month-label").textContent = `${monthLabel.toUpperCase()} BUDGET`;
  document.querySelector("#budget-amount").value = monthlyBudget > 0 ? String(monthlyBudget) : "";
  budgetDialog.showModal();
  document.querySelector("#budget-amount").focus();
}

function updateProfileDisplay() {
  const name = preferences.name.trim();
  const initials = name
    ? name.split(/\s+/).slice(0, 2).map((part) => part[0].toUpperCase()).join("")
    : "SW";
  document.querySelector("#profile-initials").textContent = initials;
  document.querySelector("#profile-display-name").textContent = name || "Set up profile";
  document.querySelector("#profile-display-currency").textContent =
    supportedCurrencies[preferences.currency].label;
  document.querySelector("#profile-button").setAttribute(
    "aria-label",
    name ? `Edit profile for ${name}` : "Set up your profile"
  );
}

function updateCurrencyPrefixes() {
  const parts = new Intl.NumberFormat(supportedCurrencies[preferences.currency].locale, {
    style: "currency",
    currency: preferences.currency,
  }).formatToParts(0);
  const symbol = parts.find((part) => part.type === "currency").value;
  document.querySelectorAll(".currency-prefix").forEach((element) => {
    element.textContent = symbol;
  });
}

function openPreferencesDialog() {
  const firstRun = !preferences.name;
  document.querySelector("#preferences-dialog-title").textContent =
    firstRun ? "Welcome to Spendwise" : "Profile & currency";
  document.querySelector("#profile-name-input").value = preferences.name;
  document.querySelector("#profile-currency-input").value = preferences.currency;
  document.querySelector("#skip-preferences-button").hidden = !firstRun;
  document.querySelector("#save-preferences-button").textContent =
    firstRun ? "Get started" : "Save preferences";
  preferencesDialog.showModal();
  document.querySelector("#profile-name-input").focus();
}

document.querySelector("#profile-button").addEventListener("click", openPreferencesDialog);
document.querySelector("#close-preferences-dialog-button").addEventListener("click", () => preferencesDialog.close());
document.querySelector("#skip-preferences-button").addEventListener("click", () => preferencesDialog.close());
preferencesDialog.addEventListener("click", (event) => {
  if (event.target === preferencesDialog) preferencesDialog.close();
});
preferencesForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!preferencesForm.reportValidity()) return;
  const formData = new FormData(preferencesForm);
  const name = String(formData.get("name")).trim();
  const currencyCode = String(formData.get("currency"));
  if (!name || name.length > 40 || !Object.hasOwn(supportedCurrencies, currencyCode)) return;
  const updatedPreferences = { name, currency: currencyCode };
  if (!savePreferences(updatedPreferences)) return;
  preferences = updatedPreferences;
  updateProfileDisplay();
  updateCurrencyPrefixes();
  refreshDashboard();
  updateGreeting();
  preferencesDialog.close();
  if (monthlyBudget === 0) openBudgetDialog();
  else showToast("Preferences saved.");
});

document.querySelector("#edit-budget-button").addEventListener("click", openBudgetDialog);
document.querySelector("#close-budget-dialog-button").addEventListener("click", () => budgetDialog.close());
document.querySelector("#cancel-budget-dialog-button").addEventListener("click", () => budgetDialog.close());
budgetDialog.addEventListener("click", (event) => {
  if (event.target === budgetDialog) budgetDialog.close();
});
budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!budgetForm.reportValidity()) return;
  const budget = Number(new FormData(budgetForm).get("budget"));
  if (!Number.isFinite(budget) || budget <= 0 || budget > MAX_AMOUNT) {
    document.querySelector("#budget-amount").setCustomValidity(
      `Enter a budget between ${currency(0.01)} and ${currency(MAX_AMOUNT, { noCents: true })}.`
    );
    document.querySelector("#budget-amount").reportValidity();
    document.querySelector("#budget-amount").setCustomValidity("");
    return;
  }
  if (!saveBudget(budget)) return;
  monthlyBudget = budget;
  refreshDashboard();
  budgetDialog.close();
  showToast("Monthly budget updated.");
});
document.querySelector("#close-dialog-button").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-dialog-button").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const formData = new FormData(form);
  const amount = Number(formData.get("amount"));
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    document.querySelector("#expense-amount").setCustomValidity(
      `Enter an amount between ${currency(0.01)} and ${currency(MAX_AMOUNT, { noCents: true })}.`
    );
    document.querySelector("#expense-amount").reportValidity();
    document.querySelector("#expense-amount").setCustomValidity("");
    return;
  }
  transactions.push({
    id: crypto.randomUUID(),
    name: String(formData.get("name")).trim(),
    category: String(formData.get("category")),
    date: String(formData.get("date")),
    amount,
  });
  saveTransactions();
  refreshDashboard();
  form.reset();
  dialog.close();
  showToast("Expense added.");
});
transactionList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete-id]");
  if (!button) return;
  transactions = transactions.filter((item) => item.id !== button.dataset.deleteId);
  saveTransactions();
  refreshDashboard();
  showToast("Expense removed.");
});
document.querySelector("#search-input").addEventListener("input", renderTransactions);
document.querySelector("#category-filter").addEventListener("change", () => {
  showAllTransactions = true;
  renderTransactions();
});
document.querySelector("#view-all-button").addEventListener("click", () => {
  showAllTransactions = !showAllTransactions;
  renderTransactions();
});
document.querySelector("#chart-period").addEventListener("change", (event) => {
  renderChart(Number(event.target.value));
});
window.addEventListener("resize", () => {
  renderChart(Number(document.querySelector("#chart-period").value));
});
document.querySelector("#category-period").addEventListener("click", () => {
  showToast("Showing your spending for this month.");
});
document.querySelector(".notification-button").addEventListener("click", () => {
  showToast("You’re all caught up.");
});
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#search-input").focus();
  }
});

function updateGreeting() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const name = preferences.name ? `, ${preferences.name}` : "";
  document.querySelector("#greeting-heading").firstChild.textContent = `${greeting}${name} `;
}

updateGreeting();
window.setInterval(updateGreeting, 60_000);
updateProfileDisplay();
updateCurrencyPrefixes();
document.querySelector("#today-label").textContent =
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase();
refreshDashboard();
if (!preferences.name) openPreferencesDialog();
else if (monthlyBudget === 0) openBudgetDialog();

document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  const monthKey = getMonthKey(new Date());
  if (monthKey === activeMonthKey) return;
  activeMonthKey = monthKey;
  monthlyBudget = monthlyBudgets[activeMonthKey] || 0;
  refreshDashboard();
  if (preferences.name && monthlyBudget === 0) openBudgetDialog();
});
