// Builds one static web page per dish and language for the Yumwell website, so recipes can be
// found on Google and lead to the app. Pages carry schema.org Recipe data, hreflang links and a sitemap.
// Usage: npx -y tsx tools/dish-pages.ts ~/Desktop/yumwell-site
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { INGREDIENTS, RECIPES } from '../src/features/recipes/data'
import type { Recipe } from '../src/features/recipes/types'

const out = process.argv[2]
if (!out) throw new Error('Usage: tsx tools/dish-pages.ts <site folder>')

const SITE = 'https://khanh181296.github.io/yumwell'
const PLAY = 'https://play.google.com/store/apps/details?id=com.khanhduc.yumwell'
const LANGS = ['en', 'vi', 'es', 'ko', 'ja', 'zh'] as const
type Lang = (typeof LANGS)[number]
const HTML_LANG: Record<Lang, string> = {
  en: 'en',
  vi: 'vi',
  es: 'es',
  ko: 'ko',
  ja: 'ja',
  zh: 'zh-Hans',
}

const COPY: Record<
  Lang,
  {
    recipe: string
    time: string
    serves: string
    cta: string
    lead: string
    all: string
    allLead: string
    min: string
  }
> = {
  en: {
    recipe: 'recipe',
    time: 'Time',
    serves: 'Serves',
    cta: 'Cook it step by step in Yumwell',
    lead: 'Timers for every step, a shopping list and a weekly menu. Free on Google Play.',
    all: 'All recipes',
    allLead:
      'Vietnamese, Chinese, Korean, Japanese, Thai and Western home cooking, with step-by-step instructions.',
    min: 'min',
  },
  vi: {
    recipe: 'cách làm',
    time: 'Thời gian',
    serves: 'Khẩu phần',
    cta: 'Nấu từng bước với app Yumwell',
    lead: 'Hẹn giờ từng bước, danh sách đi chợ và thực đơn tuần. Miễn phí trên Google Play.',
    all: 'Tất cả món ăn',
    allLead: 'Món Việt, Trung, Hàn, Nhật, Thái và Âu Mỹ nấu tại nhà, có hướng dẫn từng bước.',
    min: 'phút',
  },
  es: {
    recipe: 'receta',
    time: 'Tiempo',
    serves: 'Raciones',
    cta: 'Cocínala paso a paso en Yumwell',
    lead: 'Temporizador en cada paso, lista de la compra y menú semanal. Gratis en Google Play.',
    all: 'Todas las recetas',
    allLead:
      'Cocina casera vietnamita, china, coreana, japonesa, tailandesa y occidental, paso a paso.',
    min: 'min',
  },
  ko: {
    recipe: '레시피',
    time: '시간',
    serves: '인분',
    cta: 'Yumwell에서 단계별로 요리하기',
    lead: '단계별 타이머, 장보기 목록, 주간 식단까지. Google Play에서 무료.',
    all: '전체 레시피',
    allLead: '베트남, 중국, 한국, 일본, 태국, 서양 집밥을 단계별로.',
    min: '분',
  },
  ja: {
    recipe: 'レシピ',
    time: '時間',
    serves: '人分',
    cta: 'Yumwellで手順どおりに作る',
    lead: '手順ごとのタイマー、買い物リスト、週の献立。Google Playで無料。',
    all: 'すべてのレシピ',
    allLead: 'ベトナム、中華、韓国、和食、タイ、洋食の家庭料理を手順つきで。',
    min: '分',
  },
  zh: {
    recipe: '做法',
    time: '时间',
    serves: '份量',
    cta: '在 Yumwell 里一步步做',
    lead: '每一步都有计时器，还有购物清单和每周菜单。Google Play 免费下载。',
    all: '全部菜谱',
    allLead: '越南、中式、韩式、日式、泰式和西式家常菜，附分步做法。',
    min: '分钟',
  },
}

const translations = Object.fromEntries(
  LANGS.map((lang) => [
    lang,
    JSON.parse(
      readFileSync(path.join(import.meta.dirname, `../src/translations/${lang}.json`), 'utf8'),
    ),
  ]),
) as Record<
  Lang,
  {
    units: Record<string, string>
    recipe: Record<string, string>
    cuisines: Record<string, string>
  }
>

const pick = (text: { en: string } & Partial<Record<Lang, string>>, lang: Lang) =>
  text[lang] ?? text.en
const esc = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const dir = (lang: Lang) => (lang === 'en' ? '' : `${lang}/`)
const url = (lang: Lang, file: string) => `${SITE}/${dir(lang)}recipes/${file}`

function amount(item: Recipe['ingredients'][number], lang: Lang) {
  const units = translations[lang].units
  if (item.amount === null || item.unit === 'toTaste') return units.toTaste ?? ''
  const number = new Intl.NumberFormat(HTML_LANG[lang], { maximumFractionDigits: 2 }).format(
    item.amount,
  )
  const unit = units[item.unit] ?? item.unit
  return unit ? `${number} ${unit}` : number
}

function minutes(total: number, lang: Lang) {
  const h = Math.floor(total / 60)
  const m = total % 60
  if (!h) return `${m} ${COPY[lang].min}`
  return lang === 'en' || lang === 'es'
    ? `${h} h ${m ? `${m} ${COPY[lang].min}` : ''}`.trim()
    : `${h}h${m ? ` ${m} ${COPY[lang].min}` : ''}`
}

const STYLE = `:root{--bg:#fff8f1;--fg:#3b2a20;--muted:#7a6252;--card:#fff;--line:#f0dccd;--brand:#ff7849}
@media (prefers-color-scheme:dark){:root{--bg:#1e1714;--fg:#f6e9df;--muted:#c4ab98;--card:#2a211d;--line:#3d302a;--brand:#ff9164}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 "Nunito",system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:24px 16px 64px}a{color:var(--brand)}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;flex-wrap:wrap}header a.brand{text-decoration:none;color:var(--fg);font-weight:800;font-size:22px}
.langs a{margin-left:10px;font-size:14px}.hero{width:100%;aspect-ratio:1;object-fit:cover;border-radius:24px;display:block}
h1{font-size:32px;line-height:1.2;margin:20px 0 8px}h2{font-size:22px;margin-top:28px}.lead{color:var(--muted)}
.meta{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.meta span{background:var(--card);border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-weight:700;font-size:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px;margin:16px 0}
ul.ing{list-style:none;padding:0;margin:0}ul.ing li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line)}ul.ing li:last-child{border:0}ul.ing b{white-space:nowrap}
ol.steps{padding-left:22px}ol.steps li{margin:0 0 14px}
.cta{text-align:center}.btn{display:inline-block;background:var(--brand);color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:800}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}.grid a{text-decoration:none;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.grid img{width:100%;aspect-ratio:1;object-fit:cover;display:block}.grid span{display:block;padding:8px 10px;font-weight:700;line-height:1.3}
footer{color:var(--muted);font-size:14px;margin-top:40px}`

function shell(
  lang: Lang,
  file: string,
  title: string,
  description: string,
  body: string,
  image?: string,
  jsonLd?: object,
) {
  const alternates = LANGS.map(
    (other) => `<link rel="alternate" hreflang="${HTML_LANG[other]}" href="${url(other, file)}">`,
  ).join('')
  const root = lang === 'en' ? '../' : '../../'
  const langLinks = LANGS.filter((other) => other !== lang)
    .map(
      (other) =>
        `<a href="${root}${dir(other)}recipes/${file}" hreflang="${HTML_LANG[other]}">${other.toUpperCase()}</a>`,
    )
    .join('')
  return `<!doctype html><html lang="${HTML_LANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url(lang, file)}">${alternates}<link rel="alternate" hreflang="x-default" href="${url('en', file)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">${image ? `<meta property="og:image" content="${image}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800&display=swap" rel="stylesheet">
<style>${STYLE}</style>${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}</head>
<body><main><header><a class="brand" href="${root}${dir(lang)}">🍜 Yumwell</a><nav class="langs">${langLinks}</nav></header>
${body}
<div class="card cta"><h2>${esc(COPY[lang].cta)}</h2><p>${esc(COPY[lang].lead)}</p><p><a class="btn" href="${PLAY}">Google Play</a></p></div>
<footer>© 2026 Yumwell · Wellbits Studio · <a href="${root}${dir(lang)}recipes/">${esc(COPY[lang].all)}</a></footer></main></body></html>
`
}

function recipePage(recipe: Recipe, lang: Lang) {
  const name = pick(recipe.name, lang)
  const description = pick(recipe.description, lang)
  const cuisine = translations[lang].cuisines[recipe.cuisine] ?? recipe.cuisine
  const image = `${SITE}/dishes/${recipe.id}.webp`
  const root = lang === 'en' ? '../' : '../../'
  const ingredients = recipe.ingredients.map((item) => ({
    name: pick(INGREDIENTS[item.id]?.name ?? { en: item.id }, lang),
    amount: amount(item, lang),
  }))
  const steps = recipe.steps.map((step) => pick(step.text, lang))
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name,
    description,
    image: [image],
    inLanguage: HTML_LANG[lang],
    recipeCuisine: cuisine,
    totalTime: `PT${recipe.minutes + (recipe.marinateMinutes ?? 0)}M`,
    cookTime: `PT${recipe.minutes}M`,
    recipeYield: String(recipe.servings),
    keywords: [name, cuisine, recipe.type].join(', '),
    ...(recipe.vegetarian ? { suitableForDiet: 'https://schema.org/VegetarianDiet' } : {}),
    recipeIngredient: ingredients.map((item) => `${item.amount} ${item.name}`.trim()),
    recipeInstructions: steps.map((text) => ({ '@type': 'HowToStep', text })),
    author: { '@type': 'Organization', name: 'Yumwell' },
  }
  const body = `<img class="hero" src="${root}dishes/${recipe.id}.webp" alt="${esc(name)}" width="720" height="720">
<h1>${recipe.emoji} ${esc(name)}</h1><p class="lead">${esc(description)}</p>
<div class="meta"><span>🌏 ${esc(cuisine)}</span><span>⏱️ ${COPY[lang].time}: ${minutes(recipe.minutes, lang)}</span><span>🍽️ ${COPY[lang].serves}: ${recipe.servings}</span></div>
<div class="card"><h2>${esc(translations[lang].recipe.ingredients ?? 'Ingredients')}</h2><ul class="ing">${ingredients
    .map((item) => `<li><span>${esc(item.name)}</span><b>${esc(item.amount)}</b></li>`)
    .join('')}</ul></div>
<div class="card"><h2>${esc(translations[lang].recipe.steps ?? 'Steps')}</h2><ol class="steps">${steps
    .map((text) => `<li>${esc(text)}</li>`)
    .join('')}</ol></div>`
  return shell(
    lang,
    `${recipe.id}.html`,
    `${name} – ${COPY[lang].recipe} | Yumwell`,
    description,
    body,
    image,
    jsonLd,
  )
}

function indexPage(lang: Lang) {
  const cards = RECIPES.map(
    (recipe) =>
      `<a href="${recipe.id}.html"><img src="${lang === 'en' ? '../' : '../../'}dishes/${recipe.id}.webp" alt="${esc(pick(recipe.name, lang))}" loading="lazy"><span>${recipe.emoji} ${esc(pick(recipe.name, lang))}</span></a>`,
  ).join('')
  return shell(
    lang,
    '',
    `${COPY[lang].all} | Yumwell`,
    COPY[lang].allLead,
    `<h1>${esc(COPY[lang].all)}</h1><p class="lead">${esc(COPY[lang].allLead)}</p><div class="grid">${cards}</div>`,
  )
}

const urls: string[] = []
for (const lang of LANGS) {
  const folder = path.join(out, dir(lang), 'recipes')
  mkdirSync(folder, { recursive: true })
  writeFileSync(path.join(folder, 'index.html'), indexPage(lang))
  urls.push(url(lang, ''))
  for (const recipe of RECIPES) {
    writeFileSync(path.join(folder, `${recipe.id}.html`), recipePage(recipe, lang))
    urls.push(url(lang, `${recipe.id}.html`))
  }
}
writeFileSync(
  path.join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    `${SITE}/`,
    ...urls,
  ]
    .map((loc) => `  <url><loc>${loc}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
)
writeFileSync(
  path.join(out, 'robots.txt'),
  `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`,
)
console.info(`Wrote ${urls.length} pages for ${RECIPES.length} dishes`)
