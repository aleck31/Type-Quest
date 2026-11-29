import { expect, test, type Page } from '@playwright/test'

// Type whatever the lesson shows as the target until the lesson ends.
async function typeLesson(page: Page) {
  for (let i = 0; i < 400; i++) {
    const target = page.locator('.target-key')
    if (!(await target.isVisible())) return
    const label = (await target.textContent())!.trim()
    await page.keyboard.press(label === '空格' ? 'Space' : label.toLowerCase())
  }
  throw new Error('lesson did not finish')
}

test('a guest completes the first lesson and the next one unlocks', async ({ page }) => {
  await page.goto('/teaching')
  await expect(page.locator('.recommendation h2')).toHaveText('第 1 课 · 定位 F / J')

  await page.keyboard.press('Space')
  await expect(page).toHaveURL(/\/teaching\/lesson-home-01$/)

  await page.keyboard.press('k')
  await expect(page.locator('.error-banner')).toContainText('F 在 K 的左边')

  await page.keyboard.press('Escape')
  await expect(page.locator('dialog.pause-dialog')).toHaveAttribute('open', '')
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog.pause-dialog')).not.toHaveAttribute('open')

  await typeLesson(page)
  await expect(page.locator('.result-summary h1')).toHaveText('第 1 课完成')
  await expect(page.locator('.result-summary .star-strip')).toHaveAttribute('aria-label', '3 颗星')
  await expect(page.locator('.unlock-notice')).toContainText('第 2 课')

  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/teaching\/lesson-home-02$/)

  await page.goto('/teaching')
  await page.reload()
  await expect(page.locator('.page-heading .chip')).toHaveText('1 / 25 课')
  await expect(page.locator('.course-row.selected .course-name')).toHaveText('中指 D / K')
})

test('locked lessons cannot be opened directly', async ({ page }) => {
  await page.goto('/teaching/lesson-top-01')
  await expect(page).toHaveURL(/\/teaching$/)
})
