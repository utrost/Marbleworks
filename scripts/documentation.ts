import { readFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { Marked } from 'marked'
import type { Plugin } from 'vite'

const pages = [
  { entry: 'docs/index.html', source: 'README.md', title: 'Designer guide' },
  { entry: 'docs/audit.html', source: 'docs/ELEMENT-AUDIT.md', title: 'Element audit' },
  { entry: 'docs/specification.html', source: 'docs/SPECIFICATION.md', title: 'Specification' },
  {
    entry: 'docs/elements/index.html',
    source: 'docs/elements/README.md',
    title: 'Element directory',
  },
]
export const documentationEntries = pages.map((p) => p.entry)
const linkFrom = (file: string, target: string) =>
  './' + relative(dirname(file), target).split(sep).join('/')

const markdown = new Marked({
  renderer: {
    heading({ depth, tokens, text }) {
      const id = text
        .toLowerCase()
        .replace(/[^\w -]/g, '')
        .trim()
        .replace(/ +/g, '-')
      return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`
    },
  },
})

export function documentation(): Plugin {
  return {
    name: 'marbleworks-documentation',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const page = pages.find((p) => resolve(p.entry) === context.filename)
        if (!page) return html
        const catalog = page.entry === 'docs/elements/index.html'
        let body = markdown.parse(readFileSync(page.source, 'utf8'), {
          async: false,
          walkTokens(t) {
            if (t.type !== 'link' && t.type !== 'image') return
            const href = t.href as string
            if (!href || /^([a-z]+:|\/|#)/i.test(href)) return
            const [file, fragment] = href.split('#')
            const target = resolve(dirname(page.source), file)
            const doc = pages.find((p) => resolve(p.source) === target)
            t.href =
              linkFrom(page.entry, doc ? doc.entry : target) + (fragment ? '#' + fragment : '')
          },
        })
        if (catalog)
          body = body.replace(
            /<h3\b[\s\S]*?(?=<h[23]\b|$)/g,
            (card) => '<article>' + card + '</article>',
          )
        const links = pages
          .map((p) => {
            const current = page === p ? ' aria-current="page"' : ''
            return `<a href="${linkFrom(page.entry, p.entry)}"${current}>${p.title}</a>`
          })
          .join('')
        const home = linkFrom(page.entry, 'index.html')
        const nav = `<header><nav aria-label="Documentation"><a class="brand" href="${home}">Marbleworks</a>${links}</nav></header>`
        return html.replace(
          '<!-- documentation -->',
          () => `${nav}<main class="${catalog ? 'directory' : 'guide'}">${body}</main>`,
        )
      },
    },
  }
}
