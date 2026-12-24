import { test, expect, type Page } from '@playwright/test';
import thisQuestions from '../src/lib/server/quiz/jsThis';

const star = (page: Page, name: string) => page.locator('a.skill', { hasText: name });

async function takeThisTest(page: Page, wrongAnswers: number) {
	await page.goto('/js/skills');
	await star(page, '"this" keyword').click();
	await expect(page.getByRole('heading', { name: /^Question \d+$/ })).toHaveCount(20);
	await page.getByRole('link', { name: 'Start the test' }).click();

	for (let i = 0; i < 20; i++) {
		await expect(page.getByText(`Question ${i + 1} of 20`)).toBeVisible();
		const shown = await page.locator('ol.options label').allInnerTexts();
		const code = (await page.locator('pre code').textContent())!.trim();
		const question = thisQuestions.find(
			(q) =>
				(q.code ?? '').trim() === code &&
				q.options.map((o) => o.trim()).join() === shown.map((o) => o.trim()).join()
		)!;
		const pick =
			i < wrongAnswers ? (question.correctIndex + 1) % shown.length : question.correctIndex;
		await page.locator('input.option-input').nth(pick).check();
		await page.getByRole('button', { name: i === 19 ? 'Submit Quiz' : 'Next' }).click();
	}
	await page.getByRole('link', { name: 'See your skill tree' }).click();
}

test('19 of 20 lights the skill, and it stays lit after a reload', async ({ page }) => {
	await takeThisTest(page, 1);
	await expect(star(page, '"this" keyword')).toHaveClass(/covered/);
	await page.reload();
	await expect(star(page, '"this" keyword')).toHaveClass(/covered/);
	await expect(page.locator('a.skill.covered')).toHaveCount(1);
});

test('18 of 20 does not light the skill', async ({ page }) => {
	await takeThisTest(page, 2);
	await expect(star(page, '"this" keyword')).toContainText('Best 90%');
	await expect(page.locator('a.skill.covered')).toHaveCount(0);
});

test('React is hidden', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByText('React')).toHaveCount(0);
	for (const path of ['/react', '/reactTest']) {
		expect((await page.goto(path))!.status()).toBe(404);
	}
});

test('the skill tree and code editor are not linked from the public pages', async ({ page }) => {
	const hidden = page.locator('a[href*="/skills"], a[href$="/code"]');
	for (const path of ['/', '/js']) {
		await page.goto(path);
		await expect(page.getByText('Javascript', { exact: true })).toBeVisible();
		await expect(hidden).toHaveCount(0);
	}

	await page.goto('/jsThis?questionsNumber=20');
	for (let i = 0; i < 20; i++) {
		await expect(page.getByText(`Question ${i + 1} of 20`)).toBeVisible();
		await page.locator('input.option-input').first().check();
		await page.getByRole('button', { name: i === 19 ? 'Submit Quiz' : 'Next' }).click();
	}
	await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible();
	await expect(hidden).toHaveCount(0);
});
