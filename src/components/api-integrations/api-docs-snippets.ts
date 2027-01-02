// Turns one request description into the same call in cURL, JavaScript and Python, so every example in the
// documentation is written once and the three always agree.

export type Lang = 'curl' | 'js' | 'python'

export const LANGS: { id: Lang; label: string }[] = [
  { id: 'curl', label: 'cURL' },
  { id: 'js', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
]

export interface SampleRequest {
  method: 'GET' | 'POST'
  /** Path after the base URL, with real example values: tickets/5510231 */
  path: string
  query?: Record<string, string | number>
  body?: unknown
  /** false for login, which needs no token */
  auth?: boolean
}

const queryString = (query?: Record<string, string | number>) => {
  const entries = Object.entries(query ?? {})
  return entries.length ? '?' + entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&') : ''
}

/** Indented JSON that keeps lists of plain values on one line: "numbers": [7, 21, 45] */
export function prettyJson(value: unknown, pad = ''): string {
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    if (value.every((v) => typeof v !== 'object' || v === null)) return `[${value.map((v) => JSON.stringify(v)).join(', ')}]`
    return `[\n${value.map((v) => `${pad}  ${prettyJson(v, pad + '  ')}`).join(',\n')}\n${pad}]`
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (!entries.length) return '{}'
    return `{\n${entries.map(([k, v]) => `${pad}  ${JSON.stringify(k)}: ${prettyJson(v, pad + '  ')}`).join(',\n')}\n${pad}}`
  }
  return JSON.stringify(value)
}

const isIdentifier = (key: string) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)

/** A JavaScript object literal: keys unquoted where they can be */
function jsLiteral(value: unknown, pad = ''): string {
  if (Array.isArray(value)) {
    if (value.every((v) => typeof v !== 'object' || v === null)) return `[${value.map((v) => jsLiteral(v)).join(', ')}]`
    return `[\n${value.map((v) => `${pad}  ${jsLiteral(v, pad + '  ')}`).join(',\n')},\n${pad}]`
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (!entries.length) return '{}'
    return `{\n${entries.map(([k, v]) => `${pad}  ${isIdentifier(k) ? k : `'${k}'`}: ${jsLiteral(v, pad + '  ')}`).join(',\n')},\n${pad}}`
  }
  return typeof value === 'string' ? `'${value.replace(/'/g, "\\'")}'` : String(value)
}

/** A Python literal: True/False/None */
function pyLiteral(value: unknown, pad = ''): string {
  if (value === null || value === undefined) return 'None'
  if (value === true) return 'True'
  if (value === false) return 'False'
  if (Array.isArray(value)) {
    if (value.every((v) => typeof v !== 'object' || v === null)) return `[${value.map((v) => pyLiteral(v)).join(', ')}]`
    return `[\n${value.map((v) => `${pad}    ${pyLiteral(v, pad + '    ')}`).join(',\n')},\n${pad}]`
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (!entries.length) return '{}'
    return `{\n${entries.map(([k, v]) => `${pad}    "${k}": ${pyLiteral(v, pad + '    ')}`).join(',\n')},\n${pad}}`
  }
  return typeof value === 'string' ? JSON.stringify(value) : String(value)
}

export function snippet(lang: Lang, base: string, r: SampleRequest): string {
  const auth = r.auth !== false
  const url = `${base}/${r.path}`

  if (lang === 'curl') {
    const lines = [r.method === 'GET' ? `curl "${url}${queryString(r.query)}"` : `curl -X POST "${url}${queryString(r.query)}"`]
    if (auth) lines.push('-H "Authorization: Bearer $MAXILOTTO_TOKEN"')
    if (r.body !== undefined) {
      lines.push('-H "Content-Type: application/json"')
      lines.push(`-d '${prettyJson(r.body, '  ')}'`)
    }
    return lines.join(' \\\n  ')
  }

  if (lang === 'js') {
    const headers: string[] = []
    if (auth) headers.push('Authorization: `Bearer ${process.env.MAXILOTTO_TOKEN}`')
    if (r.body !== undefined) headers.push("'Content-Type': 'application/json'")
    const options: string[] = []
    if (r.method === 'POST') options.push("  method: 'POST',")
    if (headers.length) options.push(`  headers: { ${headers.join(', ')} },`)
    if (r.body !== undefined) options.push(`  body: JSON.stringify(${jsLiteral(r.body, '  ')}),`)
    const call = options.length ? `await fetch('${url}${queryString(r.query)}', {\n${options.join('\n')}\n})` : `await fetch('${url}${queryString(r.query)}')`
    return `const res = ${call}\nconst data = await res.json()\nconsole.log(res.status, data)`
  }

  const args = [`    "${url}",`]
  if (auth) args.push(`    headers={"Authorization": f"Bearer {os.environ['MAXILOTTO_TOKEN']}"},`)
  if (r.query && Object.keys(r.query).length) args.push(`    params=${pyLiteral(r.query, '    ')},`)
  if (r.body !== undefined) args.push(`    json=${pyLiteral(r.body, '    ')},`)
  args.push('    timeout=30,')
  return `${auth ? 'import os\n' : ''}import requests\n\nres = requests.${r.method === 'GET' ? 'get' : 'post'}(\n${args.join('\n')}\n)\nprint(res.status_code, res.json())`
}
