import { expect, test } from '@playwright/test'

test('a guest clears the first word level from the adventure home and the next level opens', async ({ page }) => {
  await page.goto('/adventure')
  await expect(page.locator('.current-stage h1')).toHaveText('第 1 关 · 嫩芽初长')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/adventure\/plant\/plant-01$/)
  await page.keyboard.press('Space')

  const word = page.locator('.current-word')
  for (let i = 0; i < 40 && !(await page.locator('.result-summary').isVisible()); i++) {
    await page.keyboard.type((await word.innerText()).replace(/\s/g, ''))
  }
  await expect(page.locator('.result-summary h1')).toHaveText('关卡完成')
  await expect(page.locator('.result-condition-list li.missed')).toHaveCount(0)

  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/adventure\/plant\/plant-02$/)
  await page.goto('/adventure/plant')
  await expect(page.locator('.level-node').nth(1)).toContainText('可开始')
})
