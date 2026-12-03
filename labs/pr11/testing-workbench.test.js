import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';
import * as reference from './reference.js';

const studentPath = resolve(process.cwd(), 'pr11-testing-workbench', 'student-checks.js');
let loaded;
function studentChecks() {
  loaded ??= import(pathToFileURL(studentPath).href);
  return loaded;
}

async function catches(checkName, replacement) {
  const checks = await studentChecks();
  const check = checks[checkName];
  expect(check, `Export ${checkName} as a function`).toBeTypeOf('function');

  await check(reference);

  let detected = false;
  try {
    await check({ ...reference, ...replacement });
  } catch {
    detected = true;
  }
  expect(detected, `${checkName} must fail when the behavior is broken`).toBe(true);
}

it('student check catches an untrimmed expense title', async () => {
  await catches('checkNormalizedExpense', {
    createExpense: (title, amountText) => ({ title, amount: Number(amountText) }),
  });
});

it('student check catches acceptance of a blank expense title', async () => {
  await catches('checkEmptyTitle', {
    createExpense: (title, amountText) =>
      title.trim() === '' ? { title: '', amount: Number(amountText) } : reference.createExpense(title, amountText),
  });
});

it('student check catches acceptance of a zero expense amount', async () => {
  await catches('checkInvalidAmount', {
    createExpense: (title, amountText) =>
      Number(amountText) === 0 ? { title: title.trim(), amount: 0 } : reference.createExpense(title, amountText),
  });
});

it('student check catches concatenation instead of numeric addition', async () => {
  await catches('checkNumericTotal', {
    sumExpenses: (expenses) => expenses.reduce((sum, expense) => sum + String(expense.amount), 0),
  });
});

it('student check catches a wrong total for an empty ledger', async () => {
  await catches('checkEmptyTotal', {
    sumExpenses: (expenses) => expenses.length === 0 ? 1 : reference.sumExpenses(expenses),
  });
});

it('student check catches case-sensitive search', async () => {
  await catches('checkCaseInsensitiveSearch', {
    filterExpenses: (expenses, query) => expenses.filter((expense) => expense.title.includes(query.trim())),
  });
});

it('student check catches a blank query returning no entries', async () => {
  await catches('checkBlankSearch', {
    filterExpenses: (expenses, query) => query.trim() === '' ? [] : reference.filterExpenses(expenses, query),
  });
});

it('student check catches search that mutates the source order', async () => {
  await catches('checkSearchPreservesSource', {
    filterExpenses: (expenses, query) => {
      const result = reference.filterExpenses(expenses, query);
      expenses.sort((left, right) => left.title.localeCompare(right.title));
      return result;
    },
  });
});
