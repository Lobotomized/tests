import { test, expect, type Page } from '@playwright/test';

test.setTimeout(60_000);

const output = (page: Page) => page.locator('section.output pre');
const verdict = (page: Page) => page.getByRole('status');

async function open(page: Page, language: 'JavaScript' | 'Python') {
	await page.goto('/code');
	await expect(page.locator('.cm-content')).toBeVisible();
	await page.getByRole('button', { name: language }).click();
	await expect(page.getByRole('button', { name: language })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
}

async function write(page: Page, code: string) {
	await page.locator('.cm-content').fill(code);
}

async function setTests(page: Page, tests: [call: string, expected: string][]) {
	for (const [i, [call, expected]] of tests.entries()) {
		if (i > 0) await page.getByRole('button', { name: 'Add a test' }).click();
		await page.getByLabel('Call').nth(i).fill(call);
		await page.getByLabel('Expected').nth(i).fill(expected);
	}
}

const run = (page: Page) => page.getByRole('button', { name: 'Run', exact: true }).click();
const outcome = (page: Page, i: number) => page.locator('.outcome').nth(i);

for (const language of ['JavaScript', 'Python'] as const) {
	test(`${language}: the example passes from the home page`, async ({ page }) => {
		await page.goto('/');
		await page.getByRole('link', { name: 'Code editor' }).click();
		await page.getByRole('button', { name: language }).click();
		await run(page);
		await expect(verdict(page)).toHaveText('1 of 1 tests passed', { timeout: 30_000 });
	});
}

test('JavaScript: passing, failing and throwing tests, with output', async ({ page }) => {
	await open(page, 'JavaScript');
	await write(
		page,
		`const pairs = (o) => {
  console.log('got', o);
  if (!o) throw new TypeError('no object');
  return Object.entries(o);
};
const later = async (x) => x * 2;`
	);
	await setTests(page, [
		['pairs({ a: 1 })', "[['a', 1]]"],
		['pairs({ a: 1 })', '[]'],
		['pairs(null);', '[]'],
		['later(4)', '8'],
		['later(5)', '']
	]);
	await run(page);
	await expect(verdict(page)).toHaveText('2 of 4 tests passed');
	await expect(outcome(page, 0)).toContainText('Passed');
	await expect(outcome(page, 1)).toContainText('Failed Returned [["a", 1]]');
	await expect(outcome(page, 2)).toContainText('TypeError: no object (line 3)');
	await expect(outcome(page, 4)).toHaveText('Returned 10');
	await expect(output(page)).toContainText('got { a: 1 }');
});

test('JavaScript: timers, promises and late errors are shown in order', async ({ page }) => {
	await open(page, 'JavaScript');
	await write(
		page,
		`setTimeout(() => console.log('timer'), 50);
setTimeout(() => { throw new Error('late'); }, 60);
Promise.resolve().then(() => console.log('promise'));
Promise.reject(new Error('rejected'));
console.log('sync');`
	);
	await run(page);
	await expect(output(page)).toHaveText(
		/^sync\s+promise\s+Error: rejected \(line 4\)\s+timer\s+Error: late \(line 2\)\s*$/
	);
});

test('JavaScript: syntax errors, endless loops and Stop', async ({ page }) => {
	await open(page, 'JavaScript');
	await write(page, 'function add( {');
	await run(page);
	await expect(output(page)).toContainText('SyntaxError');

	await write(page, "while (true) console.log('again');");
	await run(page);
	await expect(output(page)).toContainText('the rest of the output was cut');
	await page.getByRole('button', { name: 'Stop' }).click();
	await expect(output(page)).toContainText('Stopped.');

	await write(page, 'while (true) {}');
	await run(page);
	await expect(output(page)).toContainText('Stopped after 10 seconds', { timeout: 15_000 });
});

test('Python: passing, failing and throwing tests, with output', async ({ page }) => {
	await open(page, 'Python');
	await write(
		page,
		`from collections import Counter

def count(text):
    print("counting", text)
    if not text:
        raise ValueError("empty")
    return dict(Counter(text))

async def later(x):
    return x * 2`
	);
	await setTests(page, [
		['count("aab")', '{"b": 1, "a": 2}'],
		['count("a")', '{}'],
		['count("")', '{}'],
		['later(4)', '8'],
		['later(5)', '']
	]);
	await run(page);
	await expect(verdict(page)).toHaveText('2 of 4 tests passed', { timeout: 30_000 });
	await expect(outcome(page, 0)).toContainText('Passed');
	await expect(outcome(page, 1)).toContainText("Failed Returned {'a': 1}");
	await expect(outcome(page, 2)).toContainText('ValueError: empty (line 6)');
	await expect(outcome(page, 4)).toHaveText('Returned 10');
	await expect(output(page)).toContainText('counting aab');
});

test('Python: errors, asyncio, separate runs and endless loops', async ({ page }) => {
	await open(page, 'Python');
	await write(page, 'left_over = 1\n\ndef f():\n    return 1 / 0\n\nf()');
	await run(page);
	await expect(output(page)).toContainText('ZeroDivisionError', { timeout: 30_000 });
	await expect(output(page)).toContainText('File "solution.py", line 4, in f');
	await expect(output(page)).not.toContainText('pyodide');

	await write(page, 'print(left_over)');
	await run(page);
	await expect(output(page)).toContainText("NameError: name 'left_over' is not defined");

	await write(page, 'def f(:\n    pass');
	await run(page);
	await expect(output(page)).toContainText('SyntaxError');

	await write(page, 'input()');
	await run(page);
	await expect(output(page)).toContainText('EOFError');

	await write(
		page,
		`import asyncio

async def main():
    print("start")
    await asyncio.sleep(0.05)
    print("end")

asyncio.run(main())
print("after")`
	);
	await run(page);
	await expect(output(page)).toHaveText(/^start\s+end\s+after\s*$/);

	await write(page, 'print("before")\nwhile True:\n    pass');
	await run(page);
	await expect(output(page)).toContainText('Stopped after 10 seconds', { timeout: 15_000 });
	await expect(output(page)).toContainText('before');

	await write(page, 'def f(n):\n    return f(n + 1)\n\nf(0)');
	await run(page);
	await expect(output(page)).toContainText('RecursionError', { timeout: 30_000 });

	await write(page, 'print("still works")');
	await run(page);
	await expect(output(page)).toHaveText(/still works/, { timeout: 30_000 });
});

test('code is kept per language after a reload, and Reset restores it', async ({ page }) => {
	await open(page, 'JavaScript');
	await write(page, 'const mine = 1;');
	await page.getByRole('button', { name: 'Python' }).click();
	await expect(page.locator('.cm-content')).toContainText('def add');
	await page.getByRole('button', { name: 'JavaScript' }).click();
	await expect(page.locator('.cm-content')).toContainText('const mine');
	await page.reload();
	await expect(page.locator('.cm-content')).toContainText('const mine');

	page.on('dialog', (dialog) => dialog.accept());
	await page.getByRole('button', { name: 'Reset' }).click();
	await expect(page.locator('.cm-content')).toContainText('function add');
});

test('unknown tasks return 404', async ({ page }) => {
	expect((await page.goto('/code/nope'))!.status()).toBe(404);
});
