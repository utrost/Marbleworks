import { mkdir } from 'node:fs/promises'
import { firefox } from 'playwright'
import { catalog, type Kind } from '../src/model'

const base = new URL(process.argv[2] || 'http://127.0.0.1:5173/')
const browser = await firefox.launch()
await Promise.all(
  ['docs/images', 'docs/elements/images'].map((dir) => mkdir(dir, { recursive: true })),
)
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(new URL('?example=v6', base).href)
  await page.getByText('Workspace ready', { exact: true }).waitFor()
  // Library previews finish after the wall is ready. Wait for the final canvas to be painted.
  async function waitForPreviews() {
    await page.waitForFunction(
      (count) => {
        const canvases = [...document.querySelectorAll<HTMLCanvasElement>('.thumb')]
        return (
          canvases.length === count &&
          canvases.every((c) => {
            const pixels = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
            for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) return true
            return false
          })
        )
      },
      Object.keys(catalog).length,
      { timeout: 60000 },
    )
  }
  await waitForPreviews()
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click({ clickCount: 2 })
  await page.locator('.rear-grip').screenshot({ path: 'docs/images/v6-direct-hooks.png' })
  await page.screenshot({ path: 'docs/images/workspace.png' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await page.screenshot({ path: 'docs/images/mobile-library.png' })

  // Capture the same library canvases at documentation resolution before the worker paints them.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(() => {
    new MutationObserver(() => {
      for (const canvas of document.querySelectorAll<HTMLCanvasElement>('.thumb')) {
        if (canvas.width !== 600) {
          canvas.width = 600
          canvas.height = 320
        }
      }
    }).observe(document, { childList: true, subtree: true })
  })
  await page.reload()
  await page.addStyleTag({
    content: `
    .library {position:fixed;inset:0;z-index:10}
    .catalog {display:block}
    .card {display:block;width:602px}
    .card-art,.thumb {width:600px;height:320px}
    .card .add {display:none}
  `,
  })
  await waitForPreviews()
  for (const kind of Object.keys(catalog) as Kind[]) {
    const card = page.getByTitle('Add ' + catalog[kind].name, { exact: true })
    await card.locator('.thumb').screenshot({ path: 'docs/elements/images/' + kind + '.png' })
  }
} finally {
  await browser.close()
}
