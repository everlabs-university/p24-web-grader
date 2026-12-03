export function createExpense(title, amountText) {
  const cleanTitle = title.trim();
  if (!cleanTitle) throw new Error('Expense title is required');
  const amount = Number(amountText);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Amount must be positive');
  return { title: cleanTitle, amount };
}

export function sumExpenses(expenses) {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

export function filterExpenses(expenses, query) {
  const needle = query.trim().toLocaleLowerCase('en');
  if (!needle) return expenses;
  return expenses.filter((expense) =>
    expense.title.toLocaleLowerCase('en').includes(needle),
  );
}
