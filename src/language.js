import { currentLanguage, tr } from './i18n.js'
import { types, index, match, triggers, keywords, split } from './catalog.js'
import { listTypes, lookups, listError, listIDs } from './lists.js'
import { defaultConfigs, settingTypes, configId } from './configuration.js'
import { linkIncludes } from './includes.js'
import { parseJsonValue } from './jsonSimulation.js'
import { serviceTypes } from './cloudSimulation.js'

function appLiteral(id, value) {
  return ['MWG.ApplicationType', 'MWG.ApplicationCategoryType', 'MWG.ApplicationSubCategoryType'].includes(id.type)
    && value.kind === 'literal' && value.type === 'STRING'
}

const priority = {
  OR: 1,
  AND: 2,
  '==': 3,
  '!=': 3,
  '<': 3,
  '>': 3,
  '<=': 3,
  '>=': 3,
  '+': 4,
  '-': 4,
  '*': 5,
  '/': 5,
}
const tokenPattern = /\/\/[^\n]*|#[^\n]*|"(?:\\[^\n]|[^"\\\n])*"?|[A-Za-z_]\w*|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|==|!=|>=|<=|\S/g
export function lex(src, lists = [], includeComments = false) {
  const out = []
  // Traiter comme un jeton les ID connus, y compris les noms accentués ou avec tiret.
  const special = lists
    .flatMap(listIDs)
    .filter((id) => !/^[A-Za-z_]\w*$/.test(id))
    .sort((a, b) => b.length - a.length)
  const pattern = special.length
    ? new RegExp(
        '(?:' +
          special.map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') +
          ')(?![\\p{L}\\p{M}\\p{N}_])|' +
          tokenPattern.source,
        'gu',
      )
    : tokenPattern
  for (const m of src.matchAll(pattern)) {
    if (m[0].startsWith('#') || m[0].startsWith('//')) {
      if (includeComments) out.push({ v: m[0], from: m.index, to: m.index + m[0].length, comment: true })
      continue
    }
    out.push({ v: m[0], from: m.index, to: m.index + m[0].length })
  }
  out.push({ v: '', from: src.length, to: src.length })
  return out
}
export const ROOT_POLICY = 'Root Policy'
const temporaryWriters = new Set(['MWG.SetUserDefinedVar', 'MWG.ConnectionVariablesAdd', 'MWG.SetPropertyValue',
  'MWG.SetPropertyLongValue', 'MWG.SetUserDefinedInitDone'])
export const attributeNames = ['enabled', 'displayName', 'prerun']

// Les déclarations visibles dépendent de l'ordre du Ruleset, pas de l'ordre des onglets.
export function rulesetVariables({ bindings }, position) {
  if (!bindings) return []
  const range = bindings.ranges.findLast((r) => r.from <= position)
  return range?.variables ?? bindings.initial
}

function parse(src, lists, file, globals = [], configs = defaultConfigs, bindings, options = {}) {
  const objects = new Map(configs.map((c) => [c.id, c]))
  const settings = []
  function setting(t, config) {
    const node = { kind: 'setting', config, type: config.type, t, from: t.from, to: at(-1).to }
    settings.push(node)
    return node
  }
  const inherited = new Map(globals.map((s) => [s.name, { type: s.type, file: ROOT_POLICY }]))
  const references = []
  function variable(t) {
    const origin = scope.get(t.v)
    if (origin) references.push({ t, origin })
    return origin?.type
  }
  const ids = new Map(lists.flatMap((l) => listIDs(l).map((id) => [id, l])))
  const ts = lex(src, lists),
    issues = [],
    symbols = [],
    calls = [],
    invocations = [],
    roots = []
  let i = 0,
    scope = new Map(inherited),
    routine = '',
    loop = 0
  const at = (d = 0) => ts[i + d] || ts.at(-1),
    is = (s) => at().v === s
  const next = () => ts[i++],
    eat = (s) => is(s) && next()
  function report(t, message, severity = 'error') {
    if (issues.length < 80) issues.push({ from: t.from, to: t.to, message, severity })
  }
  const fail = (m, t = at()) => {
    report(t, m)
    throw 'syntax'
  }
  function need(s) {
    return eat(s) || fail('« ' + s + tr(' » attendu.'))
  }
  function id() {
    if (!/^[A-Za-z_]/.test(at().v) || keywords.includes(at().v)) fail(tr('Identifiant attendu.'))
    return next()
  }
  function qualified() {
    let s = id().v
    while (eat('.')) s += '.' + id().v
    return s
  }
  function check(t, got, want) {
    if (got !== '?' && want !== '?' && got !== want) report(t, 'Type ' + want + tr(' attendu, ') + got + tr(' reçu.'))
  }
  function type() {
    const t = at(),
      name = qualified()
    if (!types.has(name)) report(t, tr('Type inconnu « ') + name + ' ».')
    if (name !== 'MAP' && name !== 'VECTOR') return name
    need('<')
    let item = type(),
      sorted = false
    if (name === 'MAP') {
      if (!['STRING', 'NUMBER'].includes(item)) report(t, tr('Clé de MAP attendue en STRING ou NUMBER.'))
      need(',')
      item += ',' + type()
    } else if (eat(',')) {
      need('SORTED')
      sorted = true
    }
    need('>')
    t.sorted = sorted
    return name + '<' + item + '>'
  }
  function call(t, name, subject) {
    const nameEnd = at(-1).to
    const args = subject ? [subject] : []
    const open = eat('(')
    if (open) {
      if (!is(')'))
        do {
          args.push(expression())
        } while (eat(','))
      need(')')
    }
    let choices = [name]
    if (name === 'DEBUG' && subject) report(t, tr('Utilisez DEBUG(valeur) comme instruction autonome.'))
    if (subject) {
      const ns = subject.type.split('.')[0]
      choices = [ns + '.' + name, name].filter((n) => index.has(n))
      if (subject.type === 'RegExJSi.List' && name === 'ToString') choices.unshift('RegExJSiList.ToString')
    }
    const candidates = choices
      .flatMap((n) => index.get(n) || [])
      .filter((sig) => subject || !sig.memberExample)
    const actual = args.map((a) => a.type)
    if (actual.includes('VOID')) report(t, tr('Une procédure ne renvoie aucune valeur.'))
    let result = '?'
    for (const sig of candidates) {
      const r = match(sig, actual)
      if (r) {
        name = sig.name
        result = r
        break
      }
    }
    if (!candidates.length) report(t, tr('Identifiant inconnu « ') + name + ' ».')
    else if (result === '?' && !actual.includes('?')) {
      report(
        t,
        tr('Appel incompatible (') +
          actual.join(', ') +
          tr('). Attendu : ') +
          candidates
            .slice(0, 3)
            .map((s) => s.label)
            .join(tr(' ou ')) +
          '.',
      )
    }
    const node = { kind: 'call', name, nameEnd, args, type: result, t, from: t.from, to: at(-1).to, open: open?.from }
    const lookup = lookups.get(name)
    if (lookup && !lookup.exists && args[0]?.kind === 'literal' && args[0].type === 'STRING') {
      const list =
        lookup.field === 'id' ? ids.get(args[0].value) : lists.find((l) => l.name === args[0].value)
      if (list && list.kind !== lookup.kind) report(args[0].t, listError(list, lookup))
    }
    calls.push(node)
    return node
  }
  function atom() {
    const t = at(),
      s = t.v
    if (eat('(')) {
      const x = expression()
      need(')')
      return x
    }
    if (eat('NOT') || eat('-')) {
      const x = expression(6),
        type = s === '-' ? 'NUMBER' : 'BOOLEAN'
      check(t, x.type, type)
      return { kind: 'unary', op: s, x, type, t }
    }
    if (s.startsWith('"')) {
      next()
      if (!/^"(?:\\.|[^"\\])*"$/.test(s)) report(t, tr('Chaîne non terminée.'))
      const value = s.slice(1, -1).replace(/\\(x[\da-fA-F]{2}|.)/g, (_, a) => {
        if (a.length === 3) return String.fromCharCode(parseInt(a.slice(1), 16))
        if (!'nrt"\\'.includes(a)) report(t, tr('Séquence d’échappement invalide.'))
        return { n: '\n', r: '\r', t: '\t' }[a] ?? a
      })
      return { kind: 'literal', value, type: 'STRING', t }
    }
    if (ids.has(s) && !scope.has(s)) {
      const list = ids.get(s)
      references.push({ t, list })
      next()
      return { kind: 'list', name: s, type: listTypes.get(list.kind).type, t, list }
    }
    if (/^\d/.test(s)) {
      next()
      return { kind: 'literal', value: Number(s), type: 'NUMBER', t }
    }
    if (!scope.has(s) && eat('NULL')) return { kind: 'literal', value: undefined, type: 'UCE.PrivateApp', t }
    if (eat('TRUE') || eat('FALSE')) return { kind: 'literal', value: s === 'TRUE', type: 'BOOLEAN', t }
    id()
    if (scope.has(s)) return { kind: 'var', name: s, type: variable(t), t }
    let name = s
    if (is('.') && !index.has(name)) {
      next()
      name += '.' + id().v
    }
    const config = objects.get(name)
    if (config) {
      if (eat('(')) need(')')
      return setting(t, config)
    }
    if (name === 'MWG.InteralSetting' && objects.has('MWG.InternalSetting')) {
      issues.push({
        from: t.from,
        to: at(-1).to,
        severity: 'error',
        message: tr('« MWG.InteralSetting » est mal orthographié. Utilisez MWG.InternalSetting.'),
        replacement: 'MWG.InternalSetting',
      })
      return { kind: 'external', type: '?', t }
    }
    return call(t, name)
  }
  function expression(min = 1) {
    const start = at().from
    let a = atom()
    while (eat('.')) {
      const t = id()
      a = call(t, t.v, a)
    }
    a.start = start
    a.end = at(-1).to
    while (Object.hasOwn(priority, at().v) && priority[at().v] >= min) {
      const t = next(),
        op = t.v,
        p = priority[op],
        b = expression(p + 1)
      if (!(p === 3 && (appLiteral(a, b) || appLiteral(b, a)))) check(t, b.type, a.type)
      if (p < 3) check(t, a.type, 'BOOLEAN')
      if (p > 3 && !(op === '+' && a.type === 'STRING')) check(t, a.type, 'NUMBER')
      if (p === 3 && !['==', '!='].includes(op) && !['NUMBER', 'BOOLEAN', 'STRING', '?'].includes(a.type))
        report(t, tr('Comparaison incompatible.'))
      a = { kind: 'binary', op, a, b, type: p <= 3 ? 'BOOLEAN' : a.type, t, start, end: at(-1).to }
    }
    return a
  }
  function init(typeName) {
    const t = at(),
      vec = typeName.startsWith('VECTOR<'),
      map = typeName.startsWith('MAP<')
    if (typeName === 'JSON' && (is('{') || is('['))) {
      // Les délimiteurs dans les chaînes sont déjà isolés par le lexeur.
      const stack = []
      do {
        if (!at().v) fail(tr('Objet ou tableau JSON invalide.'), t)
        const token = next()
        if (token.v === '{' || token.v === '[') stack.push(token.v === '{' ? '}' : ']')
        else if ((token.v === '}' || token.v === ']') && token.v !== stack.pop())
          fail(tr('Objet ou tableau JSON invalide.'), token)
      } while (stack.length)
      const text = src.slice(t.from, at(-1).to)
      if (text.length > 100000) fail(tr('Valeur trop volumineuse.'), t)
      const value = parseJsonValue(text)
      if (value === undefined) report(t, tr('Objet ou tableau JSON invalide.'))
      return { kind: 'literal', type: 'JSON', value, t }
    }
    if (eat('[')) {
      const ref = expression()
      // Une référence SSE entre crochets contient une seule expression.
      // Les exemples Contains et MediaType.FindMatch utilisent aussi des vecteurs littéraux.
      const media = typeName === 'VECTOR<MediaType>'
      if (vec && serviceTypes.has(typeName.slice(7, -1))) {
        const items = [ref]
        while (eat(',')) items.push(expression())
        need(']')
        for (const item of items) {
          if (item.kind !== 'literal' || item.type !== 'STRING') check(item.t, item.type, typeName.slice(7, -1))
        }
        return { kind: 'vector', items, type: typeName, t }
      }
      if ((typeName === 'VECTOR<MWG.UrlCategory>' && is(',')) ||
          (media && (is(',') || (ref.kind === 'literal' && typeof ref.value === 'string' && ref.value.includes('/'))))) {
        const items = [ref]
        while (eat(',')) items.push(expression())
        need(']')
        for (const item of items) {
          if (item.kind !== 'literal' || item.type !== 'STRING')
            report(item.t, tr(media ? 'Type MIME entre guillemets attendu.' : 'Libellé de catégorie entre guillemets attendu.'))
        }
        return { kind: 'vector', items, type: typeName, t }
      }
      need(']')
      check(t, ref.type, 'STRING')
      if (settingTypes.includes(typeName) && ref.kind === 'literal' && ref.type === 'STRING') {
        const config = objects.get(configId(ref.value))
        if (config) {
          check(t, config.type, typeName)
          return setting(t, config)
        }
      }
      report(t, tr('Ressource SSE externe, indisponible en simulation.'), 'warning')
      return { kind: 'external', type: typeName, t }
    }
    if (map && is('(')) {
      const [key, val] = split(typeName.slice(4, -1)),
        pairs = []
      do {
        need('(')
        const k = expression()
        need(',')
        const v = expression()
        need(')')
        check(k.t, k.type, key)
        check(v.t, v.type, val)
        pairs.push([k, v])
      } while (eat(','))
      return { kind: 'map', pairs, type: typeName, t }
    }
    const first = expression()
    if (serviceTypes.has(typeName) && first.kind === 'literal' && first.type === 'STRING')
      return { ...first, type: typeName }
    if (vec && first.type !== typeName) {
      const items = [first]
      while (eat(',')) items.push(expression())
      for (const a of items) check(a.t, a.type, typeName.slice(7, -1))
      return { kind: 'vector', items, type: typeName, t }
    }
    check(t, first.type, typeName)
    return first
  }
  function block(required = false) {
    const braced = !!eat('{')
    if (!braced && required) fail(tr('« { » attendu.'))
    const parent = scope
    scope = new Map(parent)
    try {
      if (!braced) return [statement()]
      const body = sequence(true)
      need('}')
      return body
    } finally {
      scope = parent
    }
  }
  function policyDeclarations(body) {
    const declarations = new Map()
    for (const node of body) {
      if (node.kind === 'declare') declarations.set(node.name, node)
      else if (node.kind === 'if') {
        for (const decl of node.declarations) declarations.set(decl.name, decl)
      } else if (node.kind !== 'exec' || node.x.kind !== 'call' || !temporaryWriters.has(node.x.name)) {
        report(node.t, tr('Root Policy accepte les déclarations globales et les procédures d’initialisation de variables et de propriétés, avec ou sans condition IF.'))
      }
    }
    return declarations
  }
  let attributeHints
  function routineAttributes(header) {
    const attributes = {}
    if (!eat('[')) return attributes
    header.attributesFrom = at(-1).to
    do {
      // La complétion analyse le texte jusqu'au curseur, parfois au milieu d'un nom.
      if (!at().v || (!at(1).v && /^[A-Za-z_]\w*$/.test(at().v))) {
        attributeHints = attributeNames.filter((name) => !Object.hasOwn(attributes, name))
      }
      const key = id()
      const name = key.v
      const known = attributeNames.includes(name)
      if (name === 'enable') report(key, tr('Attribut « enable » inconnu. Utilisez « enabled ».'))
      else if (!known) report(key, tr('Attribut de routine inconnu « ') + name + ' ».')
      else if (Object.hasOwn(attributes, name)) report(key, tr('Attribut « ') + name + tr(' » déjà défini.'))
      need('=')
      if (!at().v.startsWith('"')) fail(tr('Valeur d’attribut attendue entre guillemets.'))
      const { value, t } = atom()
      if (known) {
        if (name !== 'displayName' && !/^(true|false)$/i.test(value))
          report(t, '« ' + name + tr(' » attend "true" ou "false".'))
        attributes[name] = value
        if (name === 'enabled') header.enabled = t
      }
    } while (eat(','))
    if (is('{')) report(at(), tr('« ] » attendu avant le corps de la routine.'))
    else need(']')
    return attributes
  }
  function statement() {
    const t = at(),
      s = t.v
    options.beforeStatement?.(t.from, scope)
    if (eat('ROUTINE')) {
      if (loop) report(t, tr('Déclaration de routine dans une boucle non prise en charge.'))
      const n = id(),
        name = n.v
      if (!/^[A-Za-z]/.test(name)) report(n, tr('Le nom doit commencer par une lettre.'))
      if (symbols.some((a) => a.kind === 'routine' && a.name === name)) report(n, tr('Routine déjà déclarée.'))
      need('ON')
      const header = { from: at().from }
      const events = []
      if (eat('ANY')) events.push('ANY')
      else {
        need('(')
        if (!is(')'))
          do {
            const start = at(),
              event = qualified()
            if (!triggers.includes(event)) report(start, tr('Déclencheur inconnu « ') + event + ' ».')
            events.push(event)
          } while (eat(','))
        need(')')
      }
      header.to = at(-1).to
      const attributes = routineAttributes(header)
      const node = { kind: 'routine', name, nameToken: n, t, events, attributes, header, visible: [...scope.keys()] }
      symbols.push(node)
      const old = routine
      routine = name
      try {
        node.body = block(true)
        node.close = at(-1).from
      } finally {
        routine = old
      }
      return node
    }
    if (eat('IF')) {
      const cond = expression()
      check(cond.t, cond.type, 'BOOLEAN')
      need('THEN')
      const node = { kind: 'if', t, cond, yes: block(), no: eat('ELSE') ? block() : [] }
      if (file === ROOT_POLICY) {
        // Les deux branches ont été analysées séparément. Publier leurs types après le IF.
        const declarations = policyDeclarations(node.yes)
        for (const [name, decl] of policyDeclarations(node.no)) {
          const other = declarations.get(name)
          if (other) check(decl.t, decl.type, other.type)
          else declarations.set(name, decl)
        }
        node.declarations = [...declarations.values()]
        for (const decl of node.declarations) {
          decl.conditional = true
          scope.set(decl.name, { type: decl.type, file })
        }
      }
      return node
    }
    if (eat('LOOP') || eat('FOR')) {
      let name
      if (s === 'FOR') {
        const token = id()
        name = token.v
        variable(token)
        need('IN')
      }
      const x = expression()
      if (name) {
        need('DO')
        if (!scope.has(name)) report(t, tr('Variable de boucle inconnue.'))
        else check(x.t, x.type, 'VECTOR<' + scope.get(name).type + '>')
      } else check(x.t, x.type, 'NUMBER')
      loop++
      try {
        return { kind: 'loop', name, x, body: block(), t }
      } finally {
        loop--
      }
    }
    if (eat('CONTINUE') || eat('BREAK') || eat('EXIT')) {
      if (s !== 'EXIT' && !loop) report(t, s + tr(' exige une boucle.'))
      return { kind: s, t }
    }
    if (eat('END')) {
      let target = 1
      if (eat('(')) {
        if (/^\d+$/.test(at().v)) target = Number(next().v)
        else target = id().v
        need(')')
      }
      return { kind: 'END', target, t }
    }
    if (eat('INCLUDE')) {
      if (!at().v.startsWith('"')) fail(tr('INCLUDE attend un nom de règle entre guillemets.'))
      const x = atom()
      x.end = x.t.to
      if (!x.value.trim()) report(x.t, tr('Le nom de la règle enfant est vide.'))
      const node = { kind: 'INCLUDE', x, t, owner: routine }
      invocations.push(node)
      return node
    }
    if (eat('CALL')) {
      const x = expression()
      check(t, x.type, 'STRING')
      const node = { kind: 'CALL', x, t }
      invocations.push(node)
      return node
    }
    if (at(1).v === '=') {
      next()
      next()
      if (!scope.has(s))
        report(
          t,
          ids.has(s)
            ? tr('La liste « ') + s + tr(' » est en lecture seule. Modifiez-la dans Listes SSE.')
            : tr('Variable non déclarée « ') + s + ' ».',
        )
      const tp = variable(t) || '?'
      return { kind: 'assign', name: s, type: tp, x: init(tp), t }
    }
    let n = 1
    while (at(n).v === '.') n += 2
    const prefix = ts
      .slice(i, i + n)
      .map((t) => t.v)
      .join('')
    if (
      types.has(prefix) &&
      (['VECTOR', 'MAP'].includes(prefix) || (/^[A-Za-z_]/.test(at(n).v) && !keywords.includes(at(n).v)))
    ) {
      const tp = type(),
        nt = id(),
        name = nt.v
      if (inherited.has(name)) report(nt, tr('Variable globale « ') + name + tr(' » déjà déclarée dans Root Policy.'))
      else if (scope.has(name)) {
        const origin = bindings && rulesetVariables({ bindings }, t.from).find((s) => s.name === name)
        report(
          nt,
          origin
            ? tr('Variable « ') + name + tr(' » déjà déclarée dans ') + origin.file + ' (Ruleset).'
            : tr('Variable déjà déclarée « ') + name + ' ».',
        )
      }
      const x = eat('=') ? init(tp) : null
      scope.set(name, { type: tp, file, from: nt.from })
      const node = { kind: 'declare', name, nameToken: nt, type: tp, t, x, sorted: t.sorted, routine }
      symbols.push(node)
      return node
    }
    const x = expression()
    if (x.type !== 'VOID' && x.type !== '?') report(t, tr('La valeur de retour doit être utilisée.'))
    return { kind: 'exec', x, t }
  }
  function sequence(nested) {
    const body = []
    let previous
    while (at().v && !(nested && is('}')) && issues.length < 80) {
      const start = i
      try {
        if (!nested && bindings) {
          const variables = rulesetVariables({ bindings }, at().from)
          if (variables !== previous) {
            scope = new Map(inherited)
            for (const s of variables) scope.set(s.name, s)
            previous = variables
          }
        }
        body.push(statement())
      } catch (err) {
        if (err !== 'syntax') throw err
        if (i === start) i++
        while (at().v && !is('}') && !src.slice(at(-1).to, at().from).includes('\n')) i++
      }
    }
    return body
  }
  if (options.expressionOnly) {
    let node
    try {
      node = expression()
      if (at().v) fail(tr('Une seule expression MOWGLI est attendue.'))
    } catch (e) {
      if (e instanceof RangeError) throw Error(tr('Imbrication trop profonde.'))
      if (e !== 'syntax') throw e
    }
    if (issues.length) throw Error(issues[0].message)
    if (calls.some(c => c.type === 'VOID' || c.name === 'Math.Random'))
      throw Error(tr('Les procédures et Math.Random sont interdits dans une condition de débogage.'))
    if (node.type !== 'BOOLEAN') throw Error(tr('La condition doit renvoyer un BOOLEAN.'))
    return node
  }
  try {
    roots.push(...sequence(false))
  } catch (e) {
    if (!(e instanceof RangeError)) throw e
    report(at(), tr('Imbrication trop profonde.'))
  }
  if (file === ROOT_POLICY) globals = [...policyDeclarations(roots).values()]
  else if (!roots.length && !issues.length) report(at(), tr('Aucune instruction à valider.'))
  const lines = [0]
  for (let j = 0; j < src.length; j++) if (src[j] === '\n') lines.push(j + 1)
  const line = (p) => {
    let l = 0,
      h = lines.length
    while (l < h) {
      const mid = (l + h) >> 1
      if (lines[mid] <= p) l = mid + 1
      else h = mid
    }
    return l
  }
  for (const a of issues) {
    a.line = line(a.from)
    a.column = a.from - lines[a.line - 1] + 1
  }
  return {
    file,
    bindings,
    globals,
    roots,
    issues,
    symbols,
    references,
    calls,
    invocations,
    line,
    lists,
    configs,
    settings,
    attributeHints,
    source: src,
    valid: !issues.some((a) => a.severity === 'error'),
  }
}

export function breakpointExpression(text, program, line, live) {
  if (!text.trim() || text.length > 1000 || /[\r\n]/.test(text))
    throw Error(tr('Saisissez une condition sur une ligne (1 000 caractères maximum).'))
  const { source, lists, file, globals, configs, bindings } = program
  let scope
  if (live) scope = [...globals, ...live]
  else {
    // À la saisie, reprendre la portée exacte avant l’instruction, y compris dans les branches.
    parse(source, lists, file, file === ROOT_POLICY ? [] : globals, configs, bindings, {
      beforeStatement(pos, visible) {
        if (!scope && program.line(pos) === line)
          scope = [...visible].map(([name, v]) => ({ name, type: v.type }))
      },
    })
    if (!scope) throw Error(tr('Choisissez une ligne contenant une instruction.'))
  }
  return parse(text, lists, undefined, scope, configs, undefined, { expressionOnly: true })
}

export function analyze(src, lists = [], globals = [], configs = defaultConfigs, bindings) {
  const entry = parse(src, lists, undefined, globals, configs, bindings)
  return link(entry, [entry])
}

// Les onglets ouverts ne déterminent pas les routines disponibles.
// Conserver uniquement les arbres de syntaxe, jamais les résultats de la résolution.
function parsedPrograms(files, lists, cache, configs) {
  for (const key of cache.keys()) if (!Object.hasOwn(files, key)) cache.delete(key)
  function parsed(key, policy) {
    const prev = cache.get(key)
    const raw = files[key]
    if (
      prev &&
      prev.locale === currentLanguage() &&
      prev.raw === raw &&
      prev.lists === lists &&
      prev.policy === policy &&
      prev.configs === configs
    )
      return prev
    // CodeMirror compte une seule position par fin de ligne, y compris pour les fichiers Windows.
    const tree = parse(raw.replace(/\r\n?/g, '\n'), lists, key, policy?.globals, configs)
    const result = { ...tree, raw, policy, locale: currentLanguage() }
    cache.set(key, result)
    return result
  }
  const policy = Object.hasOwn(files, ROOT_POLICY) ? parsed(ROOT_POLICY) : undefined
  // Une modification des déclarations invalide la portée de tous les fichiers dépendants.
  return Object.keys(files)
    .filter((key) => key !== ROOT_POLICY)
    .map((key) => parsed(key, policy))
}

export function analyzeProject(
  files,
  file,
  lists = [],
  cache = new Map(),
  configs = defaultConfigs,
  ruleset,
) {
  let programs = parsedPrograms(files, lists, cache, configs)
  const entry = cache.get(file ?? ruleset?.members[0]) ?? programs[0]
  if (!ruleset || file === ROOT_POLICY) return link(entry, programs, file === null)

  // La première passe résout l'arbre, même si des noms sont encore inconnus.
  // Ne jamais réutiliser les portées d'un groupe dans un autre ou en mode individuel.
  const scopes = rulesetScopes(link(entry, programs, true, ruleset))
  programs = programs.map((p) => {
    const bindings = scopes.get(p.file)
    if (!bindings) return p
    const tree = parse(p.source, lists, p.file, p.globals, configs, bindings)
    return { ...tree, raw: p.raw, policy: p.policy }
  })
  const selected = programs.find((p) => p.file === entry.file)
  return link(selected, programs, file === null, ruleset)
}

export function analyzePolicy(files, lists, cache, configs, ruleset) {
  return analyzeProject(files, null, lists, cache, configs, ruleset)
}

// Conserver le catalogue complet pour les CALL et INCLUDE explicites, sans lancer
// ni valider les autres Rulesets lors de la simulation des racines autonomes.
export function analyzeStandalone(files, roots, lists = [], cache = new Map(), configs = defaultConfigs) {
  const programs = parsedPrograms(files, lists, cache, configs)
  const members = [...new Set(roots.map((row) => row.file))]
  return link(cache.get(members[0]) ?? programs[0], programs, true, undefined, members)
}

function rulesetScopes(layout) {
  const scopes = new Map()
  const declared = new Map()
  const visited = new Set()
  const called = new Set()
  const { includes, resolveRoutine } = layout
  // Un CALL peut modifier les variables déjà visibles mais garde ses propres déclarations locales.
  function calls(program, node, depth) {
    if (node.kind === 'CALL' && node.x.kind === 'literal') {
      const target = resolveRoutine(node.x.value, program, true)
      if (target.node) visit(target.program, target.node, false, depth + 1)
    } else if (node.kind === 'if') {
      for (const n of [...node.yes, ...node.no]) calls(program, n, depth)
    } else if (node.kind === 'loop') {
      for (const n of node.body) calls(program, n, depth)
    }
  }
  function visit(program, routine, publish, depth) {
    const key = routine || program
    if (depth > 40 || visited.has(key) || (!publish && called.has(key))) return
    if (publish) visited.add(key)
    else called.add(key)
    if (!scopes.has(program.file))
      scopes.set(program.file, { initial: [...declared.values()], ranges: [], exported: new Set() })
    const bindings = scopes.get(program.file)
    const mark = (from) => bindings.ranges.push({ from, variables: [...declared.values()] })
    if (routine) mark(routine.t.from)
    for (const node of routine?.body ?? program.roots) {
      if (node.kind === 'routine') {
        if (!includes.localChildren.has(node)) visit(program, node, publish, depth + 1)
        mark(node.close + 1)
      } else if (publish && node.kind === 'declare') {
        const { name, type, t } = node
        if (!declared.has(name))
          declared.set(name, { name, type, file: program.file, line: program.line(t.from), from: node.nameToken.from })
        bindings.exported.add(t.from)
      } else calls(program, node, depth)
    }
    // Les INCLUDE sont différés jusqu'à la fin du corps, même dans une branche.
    for (const n of program.invocations) {
      if (n.kind !== 'INCLUDE' || n.owner !== (routine?.name ?? '')) continue
      const child = includes.targets.get(n)
      if (child?.node)
        visit(child.program, child.node.kind === 'routine' ? child.node : null, publish, depth + 1)
    }
  }
  for (const root of layout.rootPrograms) visit(root, null, true, 0)
  for (const scope of scopes.values()) scope.ranges.sort((a, b) => a.from - b.from)
  return scopes
}

// Ne proposer que les clés connues sans exécuter les règles.
export function staticKey(node) {
  const pending = [node], parts = []
  while (pending.length) {
    const part = pending.pop()
    if (part.type !== 'STRING') return
    if (part.kind === 'binary' && part.op === '+') pending.push(part.b, part.a)
    else if (part.kind === 'literal' && typeof part.value === 'string') parts.push(part.value)
    else return
  }
  return parts.join('')
}

function temporaryRefs(programs, ...writers) {
  const refs = new Map()
  for (const program of programs) {
    for (const call of program.calls) {
      if (!writers.includes(call.name) || call.type !== 'VOID' || call.args.length !== 2) continue
      const name = staticKey(call.args[0])
      if (!name) continue
      if (!refs.has(name)) refs.set(name, [])
      refs.get(name).push({ file: program.file, line: program.line(call.from), type: call.args[1].type })
    }
  }
  return refs
}

function link(entry, programs, allRules = false, ruleset, members = ruleset?.members) {
  const routines = new Map()
  function register(program, node) {
    if (node.kind !== 'routine') return
    if (!routines.has(node.name)) routines.set(node.name, [])
    routines.get(node.name).push({ program, node })
  }
  for (const p of programs) {
    for (const node of p.roots) register(p, node)
  }

  function resolveRoutine(name, caller, allowInvalid = false) {
    const matches = routines.get(name)
    if (!matches)
      return { message: tr('Routine « ') + name + tr(' » introuvable dans le projet.'), severity: 'warning' }
    const local = matches.find((m) => m.program.file === caller.file)
    if (!local && matches.length > 1)
      return {
        message:
          tr('Routine « ') + name + tr(' » ambiguë dans ') + matches.map((m) => m.program.file).join(', ') + '.',
        severity: 'error',
      }
    const target = local || matches[0]
    if (!allowInvalid && !local && !target.program.valid) {
      const problem = target.program.issues.find((i) => i.severity === 'error')
      return {
        message: target.program.file + tr(' · ligne ') + problem.line + ' · ' + problem.message,
        severity: 'error',
      }
    }
    return target
  }

  const issues = (entry.policy?.issues || []).map((issue) => ({ ...issue, file: ROOT_POLICY }))
  const scope = allRules && members && new Set(members)
  const includes = linkIncludes(entry, programs, routines, issues, allRules, scope)
  const roots = new Map(includes.roots.map((row) => [row.file, row.target.program]))
  const rootPrograms = members
    ? members.map((name) => roots.get(name)).filter(Boolean)
    : allRules
      ? [...roots.values()]
      : undefined
  for (const caller of !allRules ? [entry] : members ? rootPrograms : programs) {
    for (const issue of caller.issues) issues.push(caller === entry ? issue : { ...issue, file: caller.file })
    for (const { x, t, kind } of caller.invocations) {
      if (kind !== 'CALL') continue
      if (x.kind !== 'literal' || x.type !== 'STRING') continue
      if (caller.symbols.some((s) => s.kind === 'routine' && s.name === x.value && s.t.from < t.from))
        continue
      const { message, severity } = resolveRoutine(x.value, caller)
      if (message)
        issues.push({
          from: t.from,
          to: t.to,
          message,
          severity,
          file: caller.file,
          line: caller.line(t.from),
          column: t.from - caller.source.lastIndexOf('\n', t.from - 1),
        })
    }
  }
  // La politique initialise les mémoires temporaires avant les règles, sans créer de symboles globaux.
  const policy = entry.file === ROOT_POLICY ? entry : entry.policy
  const temporarySources = policy ? [policy, ...programs] : programs
  const routineRefs = []
  for (const name of routines.keys()) {
    const { program, node } = resolveRoutine(name, entry)
    if (node) routineRefs.push({ name, file: program.file, line: program.line(node.t.from) })
  }
  return {
    ...entry,
    issues,
    valid: !issues.some((i) => i.severity === 'error'),
    resolveRoutine,
    programs,
    routineRefs,
    userDefinedRefs: () => temporaryRefs(temporarySources, 'MWG.SetUserDefinedVar'),
    connectionRefs: () => temporaryRefs(temporarySources, 'MWG.ConnectionVariablesAdd'),
    propertyRefs: () => temporaryRefs(temporarySources, 'MWG.SetPropertyValue', 'MWG.SetPropertyLongValue'),
    includes,
    rootPrograms,
    ruleset,
  }
}
