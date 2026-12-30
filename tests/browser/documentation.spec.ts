import { expect, test } from '@playwright/test'
import { catalog } from '../../src/model'

test('the published guide links every model image and the specification', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 665 })
  await page.goto('./')
  await page.locator('.project-trigger').click()
  await page.getByRole('link', { name: 'Designer guide', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Marbleworks', exact: true })).toBeVisible()
  await expect(page.locator('main img')).toHaveCount(2)
  await page.waitForLoadState('load')
  expect(
    await page
      .locator('main img')
      .evaluateAll((imgs) =>
        imgs.every((img) => img instanceof HTMLImageElement && img.naturalWidth > 0),
      ),
  ).toBe(true)
  await page.getByRole('navigation').getByRole('link', { name: 'Element directory' }).click()
  const cards = page.locator('.directory article')
  await expect(cards).toHaveCount(Object.keys(catalog).length)
  expect((await cards.locator('h3').allTextContents()).sort()).toEqual(
    Object.values(catalog)
      .map((v) => v.name)
      .sort(),
  )
  await expect(cards.locator('img')).toHaveCount(Object.keys(catalog).length)
  await page.waitForLoadState('load')
  expect(
    await cards
      .locator('img')
      .evaluateAll((imgs) =>
        imgs.every(
          (img) =>
            img instanceof HTMLImageElement &&
            img.naturalWidth >= 500 &&
            img.naturalHeight >= 250 &&
            img.alt.length > 0,
        ),
      ),
  ).toBe(true)
  expect(
    await page
      .locator('a[href^="#"]')
      .evaluateAll((anchors) =>
        anchors.every(
          (a) => a instanceof HTMLAnchorElement && document.getElementById(a.hash.slice(1)),
        ),
      ),
  ).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Hand-cranked screw lift', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hand-cranked screw lift' })).toBeInViewport()
  await page.getByRole('navigation').getByRole('link', { name: 'Specification' }).click()
  await expect(page.getByRole('heading', { name: 'Designer specification' })).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Marbleworks', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Export 3MF' })).toBeVisible()
})
