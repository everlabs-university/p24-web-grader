import assert from 'node:assert/strict';

export function checkNormalizedExpense(api) {
  assert.deepEqual(api.createExpense('  Lunch  ', '165'), { title: 'Lunch', amount: 165 });
}

export function checkEmptyTitle(api) {
  assert.throws(() => api.createExpense('   ', '48'));
}

export function checkInvalidAmount(api) {
  assert.throws(() => api.createExpense('Ticket', '0'));
}

export function checkNumericTotal(api) {
  assert.equal(api.sumExpenses([
    { title: 'Ticket', amount: 48 },
    { title: 'Lunch', amount: 165 },
    { title: 'Subscription', amount: 299 },
  ]), 512);
}

export function checkEmptyTotal(api) {
  assert.equal(api.sumExpenses([]), 0);
}

export function checkCaseInsensitiveSearch(api) {
  const expenses = [
    { title: 'Ticket', amount: 48 },
    { title: 'LUNCH', amount: 165 },
  ];
  assert.deepEqual(api.filterExpenses(expenses, 'lunch'), [expenses[1]]);
}

export function checkBlankSearch(api) {
  const expenses = [{ title: 'Ticket', amount: 48 }];
  assert.deepEqual(api.filterExpenses(expenses, '   '), expenses);
}

export function checkSearchPreservesSource(api) {
  const expenses = [
    { title: 'Zebra', amount: 10 },
    { title: 'Apple', amount: 20 },
  ];
  const original = structuredClone(expenses);
  api.filterExpenses(expenses, '');
  assert.deepEqual(expenses, original);
}
