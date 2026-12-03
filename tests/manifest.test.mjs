import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadPublished, loadRubric } from '../src/manifest.mjs';

const GRADER_ROOT = fileURLToPath(new URL('..', import.meta.url));

const PR01_BEHAVIOURS = [
  'personal names are non-empty and contain no TODO',
  'group is one of the documented P-24 groups',
  'fullName combines firstName and lastName',
  'specialty is a non-empty value',
  'weeklyHours is a realistic finite number',
  'semester workload is calculated from 15 weeks',
  'intro contains the generated profile details',
  'renderProfile receives the profile exactly once',
];

const PR02_BEHAVIOURS = [
  'pickup without a discount keeps a 500 UAH total',
  'a student receives 5 percent before standard delivery',
  'a 1000 UAH order receives 10 percent and free standard delivery',
  'express delivery stays 150 UAH and the stronger discount wins',
  'the 1000 UAH discount boundary is inclusive',
  'standard delivery becomes free at a discounted subtotal of 750',
  'invalid subtotal values return an error result without throwing',
  'invalid student or delivery values return an error result without throwing',
];

const PR03_BEHAVIOURS = [
  'one workout round contains one work step and no trailing rest',
  'multiple rounds alternate work and rest in order',
  'the final round never adds a trailing rest step',
  'zero rest seconds omits rest steps without breaking round numbers',
  'the plan reports the exact total duration',
  'formatDuration returns zero-padded minute and second text',
  'invalid workout values return an error result without throwing',
  'repeated calls return independent step arrays',
];

const PR04_BEHAVIOURS = [
  'each player receives an exact total average and best score',
  'players are sorted from the strongest average to the weakest',
  'equal averages use best score and then name as deterministic tie breakers',
  'sorted players receive sequential ranks starting at one',
  'the summary reports player count class average and highest score',
  'invalid leaderboard data returns an error result without throwing',
  'analysis leaves the source players and nested score arrays unchanged',
  'repeated analysis returns independent players and score arrays',
];

const PUBLIC_LABELS = {
  pr01: [
    'Personal name completion',
    'Group selection',
    'Full name composition',
    'Specialty completion',
    'Weekly workload value',
    'Semester workload calculation',
    'Profile introduction',
    'Profile rendering',
  ],
  pr02: [
    'Base pickup calculation',
    'Student discount behavior',
    'Threshold discount behavior',
    'Express delivery behavior',
    'Discount boundary',
    'Standard delivery boundary',
    'Invalid subtotal handling',
    'Invalid option handling',
  ],
  pr03: [
    'Single-round plan',
    'Multi-round ordering',
    'Final-round behavior',
    'Zero-rest behavior',
    'Total duration',
    'Duration formatting',
    'Invalid workout input handling',
    'Independent plan results',
  ],
  pr04: [
    'Player statistics',
    'Average score ordering',
    'Tie-break ordering',
    'Sequential ranking',
    'Leaderboard summary',
    'Invalid data handling',
    'Source data immutability',
    'Independent analysis results',
  ],
  pr05: [
    'New product addition',
    'Existing product merge',
    'Stock and invalid addition handling',
    'Product removal immutability',
    'Unknown product removal',
    'Cart summary totals',
    'Discount and shipping rules',
    'Malformed input handling',
  ],
  pr06: [
    'Quiz model initialization',
    'Answer selection',
    'Submission and score lock',
    'Quiz progression',
    'Quiz restart',
    'Initial accessible rendering',
    'Complete browser flow',
    'Invalid data handling',
  ],
  pr07: [
    'Board initialization',
    'Task addition',
    'Task movement and removal',
    'Search and filter derivation',
    'Persistence round trip',
    'Initial board rendering',
    'Complete browser flow',
    'Invalid data recovery',
  ],
  pr08: [
    'Username validation',
    'Profile data mapping',
    'API request contract',
    'Request error handling',
    'Accessible search interface',
    'Loading and success states',
    'Validation and error states',
    'Overlapping request safety',
  ],
  pr09: [
    'Ledger creation and cloning',
    'Expense validation',
    'Immutable expense addition',
    'Duplicate identifier handling',
    'Immutable expense removal',
    'Expense filtering',
    'Expense summaries',
    'Independent operation results',
  ],
  pr10: [
    'Title search',
    'Category search',
    'Immutable filtering',
    'Bounded first page',
    'Pagination',
    'Bounded DOM rendering',
    'Safe text rendering',
    'Empty state',
  ],
  pr11: [
    'Normalized expense test',
    'Empty title test',
    'Invalid amount test',
    'Total calculation test',
    'Empty ledger test',
    'Case-insensitive search test',
    'Blank search test',
    'Non-mutating search test',
  ],
};

const PR05_BEHAVIOURS = [
  'adding a new product creates a normalized line without mutating inputs',
  'adding an existing product merges quantities in the original line order',
  'stock limits and invalid additions return errors without throwing',
  'removing a product returns a new cart and preserves the source',
  'removing an unknown product returns an error without throwing',
  'the summary reports exact counts subtotal shipping and total',
  'the strongest discount wins and shipping uses the discounted subtotal',
  'malformed carts and promo codes return errors without throwing',
];

const PR06_BEHAVIOURS = [
  'creating a quiz validates and clones the question model',
  'selecting an answer updates state immutably and rejects unknown answers',
  'submitting locks the answer and awards each question at most once',
  'next question advances the flow and completes the final question',
  'restarting produces a clean independent quiz state',
  'mounting renders the first question answers and progress accessibly',
  'the browser flow selects submits advances and renders final results',
  'invalid quiz data renders an accessible error without throwing',
];

const PR07_BEHAVIOURS = [
  'creating a board validates clones and normalizes the initial state',
  'adding a task is immutable and rejects duplicate or malformed tasks',
  'moving and removing tasks enforce valid transitions without mutation',
  'visible tasks derive from query and status without changing source order',
  'serializing and restoring the board preserves durable state safely',
  'mounting renders an accessible board with columns counts and controls',
  'the browser flow adds moves filters and removes a task',
  'invalid initial or stored data renders a recoverable error state',
];

const PR08_BEHAVIOURS = [
  'normalizes valid GitHub usernames and rejects invalid input without throwing',
  'maps a valid GitHub payload to the documented profile model',
  'requests the encoded profile endpoint with JSON headers and cancellation support',
  'turns HTTP network abort and malformed-response failures into result objects',
  'mounts an accessible idle search interface',
  'renders loading and success states from one submitted search',
  'validates empty input and renders request errors without stale profile content',
  'aborts an older request and ignores its late response',
];

const PR09_BEHAVIOURS = [
  'creates a validated ledger and clones every accepted expense',
  'rejects malformed expenses and invalid categories without throwing',
  'adds a normalized expense immutably',
  'rejects duplicate identifiers without changing the source ledger',
  'removes an existing expense immutably and reports unknown identifiers',
  'filters by category text amount and date without reordering the source',
  'summarizes count total average and category totals exactly',
  'returns independent result objects across repeated operations',
];

const PR10_BEHAVIOURS = [
  'filters product titles case-insensitively with surrounding whitespace',
  'filters categories and preserves source order',
  'never mutates the supplied product collection',
  'limits the first visible page without discarding total matches',
  'shows the next page and does not repeat earlier products',
  'renders a bounded set of product cards for a large collection',
  'escapes product titles instead of injecting HTML into results',
  'renders an empty state and hides more when nothing matches',
];

const PR11_BEHAVIOURS = [
  'student check catches an untrimmed expense title',
  'student check catches acceptance of a blank expense title',
  'student check catches acceptance of a zero expense amount',
  'student check catches concatenation instead of numeric addition',
  'student check catches a wrong total for an empty ledger',
  'student check catches case-sensitive search',
  'student check catches a blank query returning no entries',
  'student check catches search that mutates the source order',
];

async function writePublished(root, text) {
  await writeFile(join(root, 'published.json'), text, 'utf8');
}

async function writeRubric(root, labId, text) {
  await mkdir(join(root, 'labs', labId), { recursive: true });
  await writeFile(join(root, 'labs', labId, 'rubric.json'), text, 'utf8');
}

describe('shipped grader manifest', () => {
  it('loads the published PR11 manifest cumulatively', async () => {
    assert.deepStrictEqual(await loadPublished(GRADER_ROOT), {
      schemaVersion: 1,
      graderVersion: '2026.12.03.1',
      labs: ['pr01', 'pr02', 'pr03', 'pr04', 'pr05', 'pr06', 'pr07', 'pr08', 'pr09', 'pr10', 'pr11'],
    });
  });

  for (const [labId, title, behaviours] of [
    ['pr01', 'Practical 1 — Personal Card', PR01_BEHAVIOURS],
    ['pr02', 'Practical 2 — Smart Checkout', PR02_BEHAVIOURS],
    ['pr03', 'Practical 3 — Workout Timer Core', PR03_BEHAVIOURS],
    ['pr04', 'Practical 4 — Leaderboard Analyzer', PR04_BEHAVIOURS],
    ['pr05', 'Practical 5 — Modular Shopping Cart', PR05_BEHAVIOURS],
    ['pr06', 'Practical 6 — Interactive Quiz', PR06_BEHAVIOURS],
    ['pr07', 'Practical 7 — Task Board', PR07_BEHAVIOURS],
    ['pr08', 'Practical 8 — GitHub Profile Explorer', PR08_BEHAVIOURS],
    ['pr09', 'Practical 9 — Typed Expense Tracker', PR09_BEHAVIOURS],
    ['pr10', 'Practical 10 — Performance Catalog', PR10_BEHAVIOURS],
    ['pr11', 'Practical 11 — Testing Workbench', PR11_BEHAVIOURS],
  ]) {
    it(`loads ${labId} as eight ten-point behaviours with a 48 pass mark`, async () => {
      const rubric = await loadRubric(GRADER_ROOT, labId);

      assert.equal(rubric.id, labId);
      assert.equal(rubric.title, title);
      assert.equal(rubric.maxPoints, 80);
      assert.equal(rubric.passPoints, 48);
      assert.deepStrictEqual(rubric.tests.map((entry) => entry.fullName), behaviours);
      assert.deepStrictEqual(rubric.tests.map((entry) => entry.label), PUBLIC_LABELS[labId]);
      assert.deepStrictEqual(rubric.tests.map((entry) => entry.points), Array(8).fill(10));
    });
  }

  it('has a rubric for every published lab', async () => {
    const published = await loadPublished(GRADER_ROOT);
    for (const labId of published.labs) {
      assert.equal((await loadRubric(GRADER_ROOT, labId)).id, labId);
    }
  });
});

describe('manifest validation', () => {
  let workspace;

  beforeEach(async () => {
    workspace = await mkdtemp(join(tmpdir(), 'p24-web-manifest-'));
  });

  afterEach(async () => {
    await rm(workspace, { recursive: true, force: true });
  });

  it('rejects duplicate lab ids in published.json', async () => {
    await writePublished(workspace, `{
  "schemaVersion": 1,
  "graderVersion": "2026.09.17.1",
  "labs": ["pr01", "pr02", "pr01"]
}\n`);

    await assert.rejects(
      () => loadPublished(workspace),
      (error) => error.code === 'ERR_MANIFEST_DUPLICATE_LAB' && /pr01/.test(error.message),
    );
  });

  it('rejects rubric weights that do not total 80', async () => {
    await writeRubric(workspace, 'pr01', `{
  "id": "pr01",
  "title": "Practical 1",
  "maxPoints": 80,
  "passPoints": 48,
  "tests": [
    { "fullName": "first behaviour", "label": "First check", "points": 40 },
    { "fullName": "second behaviour", "label": "Second check", "points": 30 }
  ]
}\n`);

    await assert.rejects(
      () => loadRubric(workspace, 'pr01'),
      (error) => error.code === 'ERR_RUBRIC_WEIGHTS' && /70/.test(error.message),
    );
  });

  it('rejects invalid pass thresholds and duplicate test names', async () => {
    await writeRubric(workspace, 'pr01', `{
  "id": "pr01",
  "title": "Practical 1",
  "maxPoints": 80,
  "passPoints": 96,
  "tests": [
    { "fullName": "duplicate", "label": "First check", "points": 40 },
    { "fullName": "duplicate", "label": "Second check", "points": 40 }
  ]
}\n`);

    await assert.rejects(
      () => loadRubric(workspace, 'pr01'),
      (error) => error.code === 'ERR_RUBRIC_DUPLICATE_TEST'
        || error.code === 'ERR_RUBRIC_PASS_THRESHOLD',
    );
  });

  it('rejects a published lab with no rubric', async () => {
    await writePublished(workspace, `{
  "schemaVersion": 1,
  "graderVersion": "2026.09.17.1",
  "labs": ["pr99"]
}\n`);

    await assert.rejects(
      () => loadRubric(workspace, 'pr99'),
      (error) => error.code === 'ERR_RUBRIC_MISSING',
    );
  });
});
