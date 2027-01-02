import { expect, test } from '@playwright/test'

const sizes = [
  { width: 320, height: 568 },
  { width: 360, height: 665 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
]

for (const size of sizes) {
  test('designer fits ' + size.width + ' × ' + size.height, async ({ page }) => {
    await page.setViewportSize(size)
    await page.goto('./?example=feet')
    const compact = size.width < 851
    const navigation = page.getByRole('navigation', { name: 'Workspace views' })
    const library = page.locator('.library')
    const drawing = page.locator('.drawing')
    const inspector = page.locator('.inspector')
    await expect(drawing).toBeVisible()
    expect((await drawing.boundingBox())!.height).toBeGreaterThan(75)
    if (compact) await navigation.getByRole('button', { name: 'Library' }).tap()
    else await expect(navigation).toBeHidden()

    const cards = library.locator('.card')
    await expect(cards.first()).toBeVisible()
    const count = await cards.count()
    expect(count).toBeGreaterThan(20)
    const clipped = await cards.evaluateAll((items) =>
      items
        .filter((card) => {
          const bounds = card.getBoundingClientRect()
          const label = card.querySelector(':scope > span')!.getBoundingClientRect()
          return label.bottom > bounds.bottom + 1 || label.right > bounds.right + 1
        })
        .map((card) => card.textContent),
    )
    expect(clipped).toEqual([])
    await cards.last().scrollIntoViewIfNeeded()
    await expect(cards.last()).toBeInViewport()
    const search = page.getByRole('textbox', { name: 'Find an element' })
    await search.fill('straight')
    await expect(cards).toHaveCount(1)
    await cards.first().tap()
    await expect(drawing).toBeVisible()
    if (compact) await navigation.getByRole('button', { name: 'Inspector' }).tap()
    await expect(inspector.getByRole('heading', { name: 'Straight track' })).toBeVisible()
    const length = inspector.getByRole('spinbutton', { name: 'Length', exact: true })
    await length.fill('150')
    await length.press('Enter')
    await expect(length).toHaveValue('150')
    if (compact) await navigation.getByRole('button', { name: 'Wall' }).tap()
    await expect(drawing).toBeVisible()
    await page.getByRole('button', { name: 'Export 3MF' }).tap()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.getByRole('button', { name: 'Close dialog' }).tap()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('project menu and simulation remain usable on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./?example=feet')
  await page.locator('.project-trigger').tap()
  await page.locator('.dropdown').getByRole('button', { name: 'Project settings' }).tap()
  await page
    .getByRole('textbox', { name: 'Project name' })
    .fill('My long workshop project name '.repeat(5))
  await page.getByRole('button', { name: 'Done' }).tap()
  const exportButton = page.getByRole('button', { name: 'Export 3MF' })
  await expect(exportButton).toBeInViewport({ ratio: 1 })
  const project = await page.locator('.project-trigger').boundingBox()
  expect(project!.x + project!.width).toBeLessThanOrEqual((await exportButton.boundingBox())!.x)
  await exportButton.tap()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: /Selected element/ }).tap()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: /Download element/ }).tap(),
  ])
  expect(file.suggestedFilename()).toMatch(/\.3mf$/)
  expect(await file.failure()).toBeNull()
  await page.getByRole('button', { name: 'Release marble' }).tap()
  await expect(page.locator('.sim-info')).toContainText('Caught in tray', { timeout: 15000 })
})

test('phone can inspect a bare track and download its separate mounting hardware', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 665 })
  await page.goto('./?example=feet')
  await page.getByText('Workspace ready', { exact: true }).waitFor()
  const toggle = page.getByRole('button', { name: 'Mounts', exact: true })
  await toggle.tap()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  for (const [option, suffix] of [
    ['Element without mounts', 'element'],
    ['Mounts only', 'hardware'],
  ]) {
    await page.getByRole('button', { name: 'Export 3MF' }).tap()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: new RegExp(option) }).tap()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: /^Download / }).tap(),
    ])
    expect(download.suggestedFilename()).toBe('straight-track-' + suffix + '.3mf')
    expect(await download.failure()).toBeNull()
  }
})

test('retired workshop links open the V6 workshop with fixed mounting', async ({ page }) => {
  for (const alias of ['feet', 'sidegrip']) {
    await page.goto('./?example=' + alias)
    await expect(page.locator('.project-trigger')).toHaveText('V6 direct-hook workshop')
    await page.locator('.settings-top').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Mounting system · SKÅDIS V6 direct hooks')).toBeVisible()
    await expect(dialog.getByRole('combobox')).toHaveCount(0)
    await dialog.getByRole('button', { name: 'Done' }).click()
  }
})

test('phone inspects V6 sockets, downloads the reference pair and runs the workshop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 665 })
  await page.goto('./?example=v6')
  await page.getByText('Workspace ready', { exact: true }).waitFor()
  const views = page.getByRole('navigation', { name: 'Workspace views' })
  await views.getByRole('button', { name: 'Inspector' }).tap()
  await expect(page.getByRole('img', { name: 'Rear sockets lifted off V6 hooks' })).toBeVisible()
  await page.getByRole('button', { name: 'Seated', exact: true }).tap()
  await expect(page.getByRole('img', { name: 'Rear sockets seated on V6 hooks' })).toBeVisible()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: /Download V6 reference hooks/ }).tap(),
  ])
  expect(file.suggestedFilename()).toBe('direct-hook-v6-pair.3mf')
  expect(await file.failure()).toBeNull()
  await views.getByRole('button', { name: 'Wall' }).tap()
  await page.getByRole('button', { name: 'Release marble' }).tap()
  await expect(page.locator('.sim-info')).toContainText('Caught in tray', { timeout: 15000 })
})

test('height grid edits use whole millimetres and reopen on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./?example=height-grid')
  const inspector = page
    .getByRole('navigation', { name: 'Workspace views' })
    .getByRole('button', { name: 'Inspector' })
  await inspector.tap()
  const inlet = page.getByRole('spinbutton', { name: 'Inlet hook height' })
  const outlet = page.getByRole('spinbutton', { name: 'Outlet hook height' })
  await expect(inlet).toHaveValue('14')
  await expect(outlet).toHaveValue('12')
  await inlet.fill('15')
  await inlet.press('Enter')
  await outlet.fill('13')
  await outlet.press('Enter')
  await expect(page.getByText('15 mm / 13 mm hooks', { exact: false })).toBeVisible()
  await page.reload()
  await inspector.tap()
  await expect(inlet).toHaveValue('15')
  await expect(outlet).toHaveValue('13')
})
