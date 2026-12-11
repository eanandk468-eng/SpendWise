/* SpendWise debugging challenge.
   Contributors: please identify and fix one bug per pull request.
*/
"use strict";

const STORAGE_KEY = "spendwise-expenses-v1";
const form = document.querySelector("#expense-form");
const titleInput = document.querySelector("#expense-title");
const amountInput = document.querySelector("#expense-amount");
const categoryInput = document.querySelector("#expense-category");
const dateInput = document.querySelector("#expense-date");
const formMessage = document.querySelector("#form-message");
const expenseList = document.querySelector("#expense-list");
const emptyState = document.querySelector("#empty-state");
const categoryFilter = document.querySelector("#category-filter");
const searchInput = document.querySelector("#search-expenses");
const clearAllButton = document.querySelector("#clear-all");
const totalSpent = document.querySelector("#total-spent");
const expenseCount = document.querySelector("#expense-count");
const topCategory = document.querySelector("#top-category");
const todayLabel = document.querySelector("#today-label");

const categoryIcons = {
  Food: "🍽️", Travel: "🚌", Shopping: "🛍️",
  Bills: "🧾", Education: "📚", Other: "📌"
};

function getLocalDateString(date = new Date()) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

/* BUG 5: the saved value is read from a different key than the save function uses. */
function loadExpenses() {
  try {
   const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((expense) =>
      expense &&
      typeof expense.id === "string" &&
      typeof expense.title === "string" &&
      Number.isFinite(Number(expense.amount)) &&
      Number(expense.amount) > 0 &&
      typeof expense.category === "string" &&
      typeof expense.date === "string"
    );
  } catch (error) {
    console.error("Could not load saved expenses:", error);
    return [];
  }
}

let expenses = loadExpenses();

function saveExpenses() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    return true;
  } catch (error) {
    console.error("Could not save expenses:", error);
    formMessage.textContent = "Could not save data in this browser.";
    return false;
  }
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 2
  }).format(amount);
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric"
  }).format(date);
}

function updateSummary() {
  /* BUG 1: only the first expense amount is counted in the total. */
  const total = expenses.reduce(
  (sum, expense) => sum + Number(expense.amount),
  0
);
  totalSpent.textContent = formatCurrency(total);
  expenseCount.textContent = String(expenses.length);

  const totalsByCategory = {};
  for (const expense of expenses) {
    totalsByCategory[expense.category] =
      (totalsByCategory[expense.category] || 0) + Number(expense.amount);
  }
  const categories = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);
  topCategory.textContent = categories.length ? categories[0][0] : "—";
}

function createExpenseElement(expense) {
  const item = document.createElement("article");
  item.className = "expense-item";
  const icon = document.createElement("div");
  icon.className = "category-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = categoryIcons[expense.category] || categoryIcons.Other;

  const details = document.createElement("div");
  details.className = "expense-details";
  const title = document.createElement("p");
  title.className = "expense-title";
  title.textContent = expense.title;
  const meta = document.createElement("p");
  meta.className = "expense-meta";
  meta.textContent = `${expense.category} · ${formatDate(expense.date)}`;
  details.append(title, meta);

  const right = document.createElement("div");
  right.className = "expense-right";
  const amount = document.createElement("span");
  amount.className = "expense-amount";
  amount.textContent = formatCurrency(Number(expense.amount));
  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.textContent = "×";
  deleteButton.setAttribute("aria-label", `Delete ${expense.title}`);
  deleteButton.addEventListener("click", () => deleteExpense(expense.id));
  right.append(amount, deleteButton);
  item.append(icon, details, right);
  return item;
}

function renderExpenses() {
  const selectedCategory = categoryFilter.value;
  const query = searchInput.value.trim().toLocaleLowerCase();

  /* BUG 3: this condition excludes the selected category instead of keeping it. */
  const filteredExpenses = expenses
     
.filter((expense) => selectedCategory === "All" || expense.category === selectedCategory)

    /* BUG 2: the search checks the category text rather than the expense name. */
.filter((expense) => expense.title.toLocaleLowerCase().includes(query))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  expenseList.replaceChildren(...filteredExpenses.map(createExpenseElement));
  emptyState.hidden = filteredExpenses.length > 0;
  emptyState.textContent = expenses.length === 0
    ? "No expenses yet. Add your first one!"
    : "No expenses match your search or filter.";
  updateSummary();
}

/* BUG 4: deletion changes the array and storage but does not re-render the dashboard/list. */
function deleteExpense(id) {

    expenses = expenses.filter((expense) => expense.id !== id);

    saveExpenses();

    renderExpenses();

}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";
  const title = titleInput.value.trim();
  const amount = Number(amountInput.value);
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!title) {
    formMessage.textContent = "Please enter an expense name.";
    titleInput.focus();
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    formMessage.textContent = "Enter an amount greater than zero.";
    amountInput.focus();
    return;
  }
  if (!date || date > getLocalDateString()) {
    formMessage.textContent = "Choose a valid date that is not in the future.";
    dateInput.focus();
    return;
  }

  expenses.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    amount: Math.round(amount * 100) / 100,
    category,
    date
  });

  if (!saveExpenses()) {
    expenses.pop();
    return;
  }
  form.reset();
  dateInput.value = getLocalDateString();
  formMessage.textContent = "Expense added successfully.";
  renderExpenses();
  titleInput.focus();
});

categoryFilter.addEventListener("change", renderExpenses);
searchInput.addEventListener("input", renderExpenses);

clearAllButton.addEventListener("click", () => {
  if (expenses.length === 0) {
    formMessage.textContent = "There are no expenses to clear.";
    return;
  }
  if (!window.confirm("Delete all expenses? This cannot be undone.")) return;
  expenses = [];
  saveExpenses();
  renderExpenses();
  formMessage.textContent = "All expenses cleared.";
});

dateInput.max = getLocalDateString();
dateInput.value = getLocalDateString();
todayLabel.textContent = new Intl.DateTimeFormat("en-IN", {
  month: "long", year: "numeric"
}).format(new Date());

renderExpenses();
