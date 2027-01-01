import { tr } from './i18n.js'
import { configDescription } from './configuration.js'
import React, { useLayoutEffect, useRef } from 'react'
import { EditorState, Compartment, Facet, Transaction } from '@codemirror/state'
import { listTypes, lookups, listIDs } from './lists.js'
import { Decoration, EditorView, keymap, hoverTooltip, showTooltip, placeholder, gutter, GutterMarker, WidgetType } from '@codemirror/view'
import { documentChange } from './breakpoints.js'
import { inlineValues, isChanged, variableText } from './watch.js'
import { basicSetup } from 'codemirror'
import { indentWithTab } from '@codemirror/commands'
import {
  foldService,
  StreamLanguage,
  syntaxHighlighting,
  HighlightStyle,
  indentUnit,
} from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { setDiagnostics } from '@codemirror/lint'
import { autocompletion, snippetCompletion, acceptCompletion } from '@codemirror/autocomplete'
import { keywords, types, index, signatures, triggers, help, match } from './catalog.js'
import { analyze, lex, ROOT_POLICY, attributeNames, rulesetVariables } from './language.js'
import { completeUserDefined } from './userDefinedCompletion.js'

const language = StreamLanguage.define({
  startState: () => ({ prev: '', depth: 0, header: false }),
  token(stream, state) {
    if (stream.eatSpace()) return null
    const prev = state.prev
    if (stream.match(/^(?:#|\/\/).*/)) return 'comment'
    if (stream.match(/^"(?:\\.|[^"\\])*"?/)) {
      state.prev = ''
      return 'string'
    }
    if (stream.match(/^\d+(?:\.\d+)?/)) {
      state.prev = ''
      return 'number'
    }
    if (stream.match(/^[a-zA-Z_]\w*/)) {
      const name = (state.prev = stream.current())
      if (name === 'ROUTINE') state.header = true
      if (prev === 'ROUTINE') return 'def'
      if (state.header && (prev === '[' || prev === ',') && attributeNames.includes(name))
        return 'propertyName'
      if (keywords.includes(name)) return 'keyword'
      if (types.has(name)) return 'typeName'
      if (prev === '.' || stream.peek() === '.' || index.has(name)) return 'propertyName'
      return 'variableName'
    }
    const ch = (state.prev = stream.next())
    if (ch === '{' || ch === ']') state.header = false
    if (ch === '{') state.depth++
    if (ch === '}') state.depth = Math.max(0, state.depth - 1)
    return '(){}[]'.includes(ch) ? 'bracket' : null
  },
  indent: (state, text, context) => (state.depth - Number(/^\s*}/.test(text))) * context.unit,
  languageData: {
    commentTokens: { line: '//' },
    closeBrackets: { brackets: ['(', '[', '{', '"'] },
    indentOnInput: /^\s*}$/,
  },
})
const colors = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--kw)', fontWeight: 600 },
  { tag: tags.comment, color: 'var(--comment)', fontStyle: 'italic' },
  { tag: tags.typeName, color: 'var(--type)' },
  { tag: tags.propertyName, color: 'var(--call)' },
  { tag: tags.string, color: 'var(--str)' },
  { tag: tags.definition(tags.variableName), color: 'var(--gold)' },
  { tag: tags.number, color: 'var(--gold)' },
  { tag: tags.bracket, color: 'var(--brace)' },
])
function makeSnippets() {
  return [
    snippetCompletion('ROUTINE #{' + tr('Nom') + '} ON (#{Web.Request}) {\n\t#{code}\n}', {
      label: 'ROUTINE',
      type: 'keyword',
      detail: tr('Nouvelle routine'),
    }),
    snippetCompletion('IF #{condition} THEN {\n\t#{code}\n}', {
      label: 'IF',
      type: 'keyword',
      detail: 'Condition',
    }),
    snippetCompletion('LOOP #{10} {\n\t#{code}\n}', { label: 'LOOP', type: 'keyword' }),
    snippetCompletion('FOR #{item} IN #{' + tr('liste') + '} DO {\n\t#{code}\n}', { label: 'FOR', type: 'keyword' }),
  ]
}
const details = (list) =>
  list
    .slice(0, 5)
    .map((x) => x.label)
    .join('\n') +
  (list.length > 5 ? '\n+ ' + (list.length - 5) + ' signatures' : '') +
  (help[list[0]?.name] ? '\n' + tr(help[list[0].name]) : '')
const resources = Facet.define({ combine: (values) => values[0] || [] })
const listConfig = new Compartment()
const project = Facet.define({ combine: (values) => values[0] })
function complete(context) {
  const before = context.state.sliceDoc(0, context.pos)
  const tail = before.split('\n').pop()
  const lists = context.state.facet(resources)
  const projectState = context.state.facet(project).current
  const temporary = completeUserDefined(context, before, projectState)
  if (temporary) return temporary
  const invocation = tail.match(/\b(CALL|INCLUDE)(?:\s*\(\s*|\s+)(?:"([^"]*)|(\w*))$/)
  if (invocation && !/(?:#|\/\/)/.test(tail.slice(0, invocation.index))) {
    const quoted = invocation[2] !== undefined
    const hasEnd = quoted && context.state.sliceDoc(context.pos, context.pos + 1) === '"'
    const refs = invocation[1] === 'INCLUDE' ? projectState.includes.refs : projectState.routineRefs
    const options = refs.map(({ name, file, line }) => ({
      label: name,
      type: 'function',
      detail: file + tr(' · L. ') + line,
      apply: (quoted ? '' : '"') + JSON.stringify(name).slice(1, -1) + (hasEnd ? '' : '"'),
    }))
    if (options.length) return { from: context.pos - (invocation[2] ?? invocation[3]).length, options }
  }
  const argument = before.match(/\b(MWG\.\w+)\s*\(\s*("?)((?:[^"\\\n]|\\.)*)$/)
  const lookup = lookups.get(argument?.[1])
  if (lookup) {
    const quoted = !!argument[2]
    const from = context.pos - argument[3].length
    const hasEnd = quoted && context.state.sliceDoc(context.pos, context.pos + 1) === '"'
    const options = lists
      .filter((l) => l.kind === lookup.kind)
      .map((l) => {
        const label = l[lookup.field]
        return {
          label,
          type: 'constant',
          detail: l.kind,
          apply: (quoted ? '' : '"') + label + (hasEnd ? '' : '"'),
        }
      })
    if (options.length) return { from, options }
  }
  if (/(?:#|\/\/)[^"]*$/.test(tail) || tail.replace(/\\"/g, '').split('"').length % 2 === 0) return null
  const last = context.matchBefore(/[\p{L}\p{M}\p{N}_.-]*/u)
  if (!last.text && !context.explicit && !/[\[,]\s*$/.test(tail)) return null
  const globals = projectState.policy?.globals || []
  const { configs } = projectState
  const shared = rulesetVariables(projectState, context.pos)
  const parsed = analyze(before, lists, globals, configs, projectState.bindings)
  if (parsed.attributeHints) {
    const values = { enabled: 'true', displayName: tr('Nom'), prerun: 'false' }
    const hasValue = /^\s*=/.test(
      context.state.sliceDoc(context.pos, context.state.doc.lineAt(context.pos).to),
    )
    const options = parsed.attributeHints.map((label) => {
      const item = { label, type: 'property', detail: tr('Attribut de routine') }
      return hasValue ? item : snippetCompletion(label + '="#{' + values[label] + '}"', item)
    })
    return { from: last.from, options }
  }
  if (!last.text && !context.explicit) return null
  const expected = index.get(before.match(/\b(MWG\.\w+)\s*\(\s*(?:MWG\.)?\w*$/)?.[1])?.map((s) => s.args[0])
  const configOptions = configs
    .filter((c) => !index.has(c.id) && (!expected || expected.includes(c.type)))
    .map((c) => ({
      label: c.id,
      type: 'constant',
      detail: c.type,
      info: 'Configuration · ' + (configDescription(c) || c.id),
      boost: expected ? 45 : 0,
    }))
  const vars = [
    ...globals,
    ...shared,
    ...parsed.symbols.filter((a) => a.kind === 'declare' && !shared.some((s) => s.name === a.name)),
  ]
  const dot = last.text.lastIndexOf('.'),
    prefix = last.text.slice(0, dot)
  let from = last.from,
    options = []
  if (dot >= 0 || /\)\.\w*$/.test(tail)) {
    from += dot + 1
    const point = from - 1
    const tp =
      parsed.calls.findLast((a) => a.to === point)?.type ||
      vars.findLast((a) => a.name === prefix)?.type ||
      listTypes.get(lists.find((l) => listIDs(l).includes(prefix))?.kind)?.type
    const pool = new Map()
    for (const sig of signatures) {
      if (sig.name === 'DEBUG' || (sig.memberExample && !tp)) continue
      if (tp && tp !== '?') {
        if (!sig.args.length || !match(sig, [tp, ...sig.args.slice(1).map(() => '?')])) continue
        if (sig.name.includes('.') && !sig.name.startsWith(tp.split('.')[0] + '.') &&
            !(tp === 'RegExJSi.List' && sig.name === 'RegExJSiList.ToString')) continue
      } else if (!prefix || !sig.name.startsWith(prefix + '.')) continue
      const key = sig.name.split('.').pop()
      if (!pool.has(key)) pool.set(key, [])
      pool.get(key).push(sig)
    }
    for (const [key, list] of pool) options.push(option(key, list, !!tp))
    if (prefix === 'MWG' && !tp)
      options.push(...configOptions.map((c) => ({ ...c, label: c.label.slice(4) })))
    if (prefix === 'Web')
      options.push(...triggers.slice(0, 2).map((t) => ({ label: t.slice(4), type: 'event' })))
  } else {
    const snippets = makeSnippets()
    options = [
      ...snippets,
      ...configOptions.filter((c) => !types.has(c.label) || expected),
      ...lists.map((l) => ({
        label: l.id,
        detail: listTypes.get(l.kind).type,
        info: tr('Liste SSE · ') + l.name + ' · ' + l.values.length + tr(' entrée(s)'),
        type: 'constant',
        boost: 20,
      })),
      ...vars.map((s) => ({
        label: s.name,
        type: 'variable',
        detail: globals.includes(s) ? s.type + ' · Root Policy' : s.file ? s.type + ' · Ruleset · ' + s.file : s.type,
        info: s.conditional ? tr('Déclaration conditionnelle') + ' · Valid(' + s.name + ')' : undefined,
        boost: 15,
      })),
      ...keywords
        .filter((k) => !snippets.some((s) => s.label === k))
        .map((label) => ({ label, type: 'keyword' })),
      ...triggers.map((label) => ({ label, type: 'event' })),
      ...[...types]
        .filter((label) => !expected || !configs.some((c) => c.id === label))
        .map((label) => ({ label, type: 'type' })),
    ]
    for (const [key, list] of index) if (!list[0].memberExample) options.push(option(key, list, false))
  }
  return { from, options }
}
function option(label, list, receiver) {
  const min = Math.min(...list.map((s) => s.args.length)) - (receiver ? 1 : 0)
  const base = {
    label,
    type: list[0].result === 'VOID' ? 'method' : 'function',
    detail: label === 'DEBUG' ? 'Studio · local' : list[0].result === 'VOID' ? tr('Procédure') : list[0].result,
    info: details(list),
  }
  if (receiver && list[0].memberExample) return { ...base, apply: label + '()' }
  return min > 0 ? snippetCompletion(label + '(' + Array(min).fill('#{}').join(', ') + ')', base) : base
}
function tooltip(pos, str) {
  return {
    pos,
    above: true,
    create() {
      const dom = document.createElement('div')
      dom.className = 'signature'
      dom.textContent = str
      return { dom }
    },
  }
}
const info = hoverTooltip(
  (view, pos) => {
    const lists = view.state.facet(resources)
    const p = view.state.facet(project).current
    const invocation = p.invocations.find((a) => a.t.from <= pos && pos < a.x.end)
    if (invocation) {
      if (invocation.kind === 'INCLUDE') {
        const child = p.includes.targets.get(invocation)
        if (child?.node)
          return tooltip(
            invocation.t.from,
            tr('Règle enfant · ') +
              child.node.name +
              '\n' +
              child.program.file +
              tr(' · ligne ') +
              child.program.line(child.node.t.from) +
              tr('\nExécutée en fin de routine.'),
          )
      }
      const ref = p.routineRefs.find((r) => r.name === invocation.x.value)
      if (ref)
        return tooltip(invocation.t.from, 'ROUTINE ' + ref.name + '\n' + ref.file + tr(' · ligne ') + ref.line)
    }
    const object = p.settings.find((s) => s.from <= pos && pos < s.to)?.config
    if (object)
      return tooltip(
        pos,
        object.id + ' · ' + object.type + '\nConfiguration · ' + (configDescription(object) || tr('Objet du projet')),
      )
    const token = lex(p.source, lists).find((t) => t.from <= pos && pos < t.to)
    const global = p.globals.find((s) => s.name === token?.v)
    if (global)
      return tooltip(
        token.from,
        global.type +
          ' ' +
          global.name +
          tr('\nGlobale · Root Policy · ligne ') +
          (p.policy || p).line(global.t.from) +
          (global.conditional ? '\n' + tr('Déclaration conditionnelle') + ' · Valid(' + global.name + ')' : ''),
      )
    const shared = rulesetVariables(p, pos).find((s) => s.name === token?.v)
    if (shared)
      return tooltip(
        token.from,
        shared.type + ' ' + shared.name + '\nRuleset · ' + shared.file + tr(' · ligne ') + shared.line,
      )
    const resource = lists.find((l) => listIDs(l).includes(token?.v))
    if (resource)
      return tooltip(
        token.from,
        tr('Liste SSE · ') +
          resource.name +
          '\n' +
          listTypes.get(resource.kind).type +
          ' · ' +
          resource.values.length +
          tr(' entrée(s)'),
      )
    const name = view.state.wordAt(pos)
    const call = p.calls
      .filter((c) => c.from <= pos && pos <= c.to)
      .sort((a, b) => a.to - a.from - (b.to - b.from))[0]
    if (call && index.has(call.name)) return tooltip(call.from, details(index.get(call.name)))
    const sym = p.symbols.find((s) => s.name === (name && view.state.sliceDoc(name.from, name.to)))
    return sym ? tooltip(name.from, (sym.type || 'ROUTINE') + ' ' + sym.name) : null
  },
  { hoverTime: 350 },
)
const parameters = showTooltip.compute(['doc', 'selection'], (state) => {
  const pos = state.selection.main.head
  const m = /([\w.]+)\(([^()]*)$/.exec(state.sliceDoc(state.doc.lineAt(pos).from, pos))
  if (!m) return null
  let list = index.get(m[1])
  if (!list && m[1].includes('.')) {
    const probe = analyze(
      state.sliceDoc(0, pos - m[2].length) + '()',
      state.facet(resources),
      state.facet(project).current.policy?.globals,
      state.facet(project).current.configs,
      state.facet(project).current.bindings,
    )
    const call = probe.calls.at(-1)
    if (call) list = index.get(call.name)
  }
  if (!list) return null
  const k = m[2].split(',').length
  const useful = list.filter((a) => a.args.length >= k)
  return tooltip(pos, 'Argument ' + k + '   ·   ' + details(useful.length ? useful : list))
})
const folds = foldService.of((state, start, end) => {
  if (!state.sliceDoc(start, end).trim().endsWith('{')) return null
  let depth = 0
  for (const t of lex(state.sliceDoc(end - 1))) {
    if (t.v === '{') depth++
    if (t.v === '}' && !--depth) return { from: end, to: end - 1 + t.from }
  }
  return null
})
// Une réorganisation dans l’explorateur peut modifier plusieurs documents à la fois.
// Conserver la sélection et réserver l'annulation de ce changement au projet.
function syncDocument(state, source) {
  return state.update({
    changes: documentChange(state.doc.toString(), source),
    annotations: [Transaction.remote.of(true), Transaction.addToHistory.of(false)],
  })
}
const lens = new Compartment()
class InlineIssue extends WidgetType {
  constructor(issues) {
    super()
    const first = issues.find(i => i.severity === 'error') ?? issues[0]
    this.severity = first.severity
    this.label = (first.severity === 'error' ? '⊗ ' : '⚠ ') + first.message +
      (issues.length > 1 ? ' (+' + (issues.length - 1) + ')' : '')
    this.details = issues.map(i => i.message).join('\n')
  }
  eq(other) {
    return this.details === other.details && this.label === other.label
  }
  toDOM() {
    const span = document.createElement('span')
    span.className = 'cm-errorLens ' + this.severity
    span.title = this.details
    span.textContent = this.label
    return span
  }
}
function inlineIssues(doc, issues) {
  const lines = new Map()
  for (const issue of issues) {
    const end = doc.lineAt(issue.from).to
    if (!lines.has(end)) lines.set(end, [])
    lines.get(end).push(issue)
  }
  const marks = Decoration.set([...lines].map(([end, group]) =>
    Decoration.widget({ widget: new InlineIssue(group), side: 1 }).range(end)), true)
  return EditorView.decorations.compute(['doc'], state => state.doc === doc ? marks : Decoration.none)
}
class InlineValue extends WidgetType {
  constructor(values, step) {
    super()
    this.details = values.map(v => {
      const prefix = v.property ? 'PROP · ' : v.connection ? 'CONN · ' : v.userDefined ? 'UDV · ' : ''
      return prefix + v.name + ' = ' + variableText(v)
    }).join('   ·   ')
    this.changed = values.some(v => isChanged(v, step))
  }
  eq(other) {
    return this.details === other.details && this.changed === other.changed
  }
  toDOM() {
    const span = document.createElement('span')
    span.className = 'cm-liveValue' + (this.changed ? ' changed' : '')
    span.title = this.details
    span.textContent = '→ ' + (this.details.length > 78 ? this.details.slice(0, 77) + '…' : this.details)
    return span
  }
}
const wrap = new Compartment()
const debug = new Compartment()
const points = new Compartment()
const pointLines = Facet.define({ combine: (values) => values[0] })
const redDot = new (class extends GutterMarker {
  elementClass = 'hasPoint'
})()
class ConditionalDot extends GutterMarker {
  constructor(condition, enabled) {
    super()
    this.condition = condition
    this.enabled = enabled
    this.elementClass = 'conditionDot' + (enabled ? '' : ' inactive')
  }
  eq(other) {
    return this.condition === other.condition && this.enabled === other.enabled
  }
  toDOM() {
    const dot = document.createElement('span')
    dot.title = this.condition
    dot.setAttribute('aria-label', this.condition)
    return dot
  }
}
function breakpointGutter(toggle, edit) {
  return gutter({
    class: 'cm-breakpoints',
    renderEmptyElements: true,
    lineMarker(view, line) {
      const { state } = view
      const { lines, enabled } = state.facet(pointLines) || {}
      const number = state.doc.lineAt(line.from).number
      const condition = lines?.get?.(number)
      if (condition) return new ConditionalDot(condition, enabled)
      return lines?.has(number) ? redDot : null
    },
    lineMarkerChange: (u) => u.startState.facet(pointLines) !== u.state.facet(pointLines),
    domEventHandlers: {
      mousedown(view, line, e) {
        if (e.button !== 0) return false
        toggle.current(view.state.doc.lineAt(line.from).number)
        return true
      },
      contextmenu(view, line, e) {
        e.preventDefault()
        edit.current(view.state.doc.lineAt(line.from).number)
        return true
      },
    },
  })
}
const editorLocale = new Compartment()
const frenchPhrases = {
  Find: 'Rechercher', Replace: 'Remplacer', next: 'Suivant', previous: 'Précédent',
  all: 'Tout', 'match case': 'Respecter la casse', regexp: 'Expression régulière',
  'by word': 'Mot entier', replace: 'Remplacer', 'replace all': 'Tout remplacer',
  close: 'Fermer', 'Go to line': 'Aller à la ligne', go: 'Aller',
  'current match': 'Occurrence actuelle', 'on line': 'à la ligne',
  'replaced match on line $': 'Occurrence remplacée à la ligne $',
  'replaced $ matches': '$ occurrences remplacées', 'Selection deleted': 'Sélection supprimée',
  'Control character': 'Caractère de contrôle', Completions: 'Suggestions',
  'No diagnostics': 'Aucun diagnostic', 'Fold line': 'Replier la ligne',
  'Unfold line': 'Déplier la ligne', unfold: 'Déplier', 'folded code': 'Code replié',
  'Folded lines': 'Lignes repliées de', 'Unfolded lines': 'Lignes dépliées de', to: 'à',
}
export function CodeEditor({ file, program, onChange, onCursor, editor, cache, wrapLines, debugLine, debugStep, locale, lines, togglePoint, editPoint, conditional, errorLens, onDefinition, indentSize }) {
  const { source, lists } = program
  const host = useRef(null),
    active = useRef(program),
    update = useRef(onChange)
  active.current = program
  update.current = onChange
  const toggle = useRef(togglePoint)
  toggle.current = togglePoint
  const edit = useRef(editPoint)
  edit.current = editPoint
  const definition = useRef(onDefinition)
  definition.current = onDefinition
  useLayoutEffect(() => {
    const stored = cache.current.get(file)
    const state = stored
      ? stored.doc.toString() === source
        ? stored
        : syncDocument(stored, source).state
      : EditorState.create({
          doc: source,
          extensions: [
            editorLocale.of([]),
            lens.of([]),
            EditorView.domEventHandlers({
              mousedown(e, view) {
                if (e.button !== 0 || !(e.ctrlKey || e.metaKey) || !view.contentDOM.contains(e.target)) return false
                const pos = view.posAtCoords({ x: e.clientX, y: e.clientY })
                if (pos == null) return false
                e.preventDefault()
                definition.current(pos)
                return true
              },
            }),
            points.of([]),
            breakpointGutter(toggle, edit),
            keymap.of([{ key: 'Tab', run: acceptCompletion }, indentWithTab]),
            basicSetup,
            language,
            syntaxHighlighting(colors),
            info,
            parameters,
            folds,
            wrap.of([]),
            debug.of([]),
            autocompletion({
              override: [complete],
              activateOnTyping: true,
              activateOnCompletion: (c) =>
                c.type === 'function' && /^(?:MWG\.)?(?:UserDefinedVar|ConnectionVariables(?:Get|Have|Remove))$/.test(c.label),
              maxRenderedOptions: 30,
            }),
            listConfig.of(resources.of(lists)),
            project.of(active),
            EditorView.updateListener.of((u) => {
              if (u.docChanged && !u.transactions.some((t) => t.annotation(Transaction.remote)))
                update.current(u.state.doc.toString(), u)
              if (u.selectionSet || u.docChanged) cursor(u.state)
            }),
          ],
        })
    function cursor(s) {
      const p = s.selection.main.head,
        l = s.doc.lineAt(p)
      onCursor([l.number, p - l.from + 1])
    }
    const view = (editor.current = new EditorView({ state, parent: host.current }))
    cursor(state)
    return () => {
      cache.current.set(file, view.state)
      view.destroy()
      editor.current = null
    }
  }, [file])
  useLayoutEffect(() => {
    const view = editor.current
    view.dispatch({ effects: points.reconfigure(pointLines.of({ lines, enabled: conditional })) })
    view.dom.querySelector('.cm-breakpoints').title = tr('Basculer un point d’arrêt') + ' (F9)' +
      (conditional ? '\n' + tr('Clic droit pour définir une condition') : '')
  }, [file, lines, locale, conditional])
  useLayoutEffect(() => {
    const extensions = [
      indentUnit.of(' '.repeat(indentSize)),
      EditorState.tabSize.of(indentSize),
      EditorView.contentAttributes.of({ 'aria-label': tr('Éditeur MOWGLI'), spellcheck: 'false' }),
      EditorState.phrases.of(locale === 'fr' ? frenchPhrases : {}),
    ]
    if (file === ROOT_POLICY) extensions.push(placeholder(
      tr('Déclarez ici les valeurs partagées par toutes les routines.\nElles sont réinitialisées à chaque simulation.\n\nNUMBER compteur = 0\nSTRING domaine = MWG.Url.Host\nVECTOR<STRING> sites = "example.org", "example.net"'),
    ))
    editor.current.dispatch({ effects: editorLocale.reconfigure(extensions) })
  }, [file, locale, indentSize])
  useLayoutEffect(() => {
    editor.current.dispatch({ effects: listConfig.reconfigure(resources.of(lists)) })
  }, [lists, file])
  useLayoutEffect(() => {
    const view = editor.current
    if (view.state.doc.toString() !== source) view.dispatch(syncDocument(view.state, source))
    const issues = program.issues.filter((a) => !a.file || a.file === file)
    view.dispatch({ effects: lens.reconfigure(errorLens ? inlineIssues(view.state.doc, issues) : []) })
    view.dispatch(
      setDiagnostics(
        view.state,
        issues
          .map((issue) =>
            issue.replacement
              ? {
                  ...issue,
                  actions: [
                    {
                      name: tr('Remplacer par ') + issue.replacement,
                      apply(view, from, to) {
                        view.dispatch({ changes: { from, to, insert: issue.replacement } })
                      },
                    },
                  ],
                }
              : issue,
          ),
      ),
    )
  }, [program, errorLens])
  useLayoutEffect(() => {
    editor.current.dispatch({ effects: wrap.reconfigure(wrapLines ? [EditorView.lineWrapping] : []) })
  }, [wrapLines, file])
  useLayoutEffect(() => {
    const view = editor.current
    const doc = view.state.doc
    const marks = []
    if (debugLine && debugLine <= doc.lines)
      marks.push(Decoration.line({ class: 'cm-debugLine' }).range(doc.line(debugLine).from))
    for (const [line, values] of inlineValues(debugStep, program)) {
      if (line > 0 && line <= doc.lines)
        marks.push(Decoration.widget({ widget: new InlineValue(values, debugStep), side: 2 }).range(doc.line(line).to))
    }
    const decorations = Decoration.set(marks, true)
    const effects = [debug.reconfigure(marks.length ? EditorView.decorations.compute(['doc'],
      state => state.doc === doc ? decorations : Decoration.none) : [])]
    if (debugLine && debugLine <= doc.lines)
      effects.push(EditorView.scrollIntoView(doc.line(debugLine).from, { y: 'nearest' }))
    view.dispatch({ effects })
  }, [debugLine, debugStep, file, program])
  return <div ref={host} className="editor" />
}
