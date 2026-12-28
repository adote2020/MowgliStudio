import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { undo, redo } from '@codemirror/commands'
import { openSearchPanel } from '@codemirror/search'
import { startCompletion } from '@codemirror/autocomplete'
import {
  Files,
  Search,
  BookOpen,
  Settings,
  Keyboard,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  GripVertical,
  FilePlus2,
  FolderOpen,
  FolderClosed,
  X,
  Ellipsis,
  CloudCheck,
  CheckCheck,
  Play,
  Sparkles,
  PanelRight,
  PanelBottom,
  Terminal,
  Trash2,
  CircleCheck,
  CircleX,
  TriangleAlert,
  Box,
  Braces,
  FileCode2,
  CodeXml,
  Plus,
  FlaskConical,
  Maximize2,
  Minimize2,
  Menu,
  Info,
  HardDrive,
  ArrowRight,
  Bug,
  Split,
  Database,
  Globe2,
  SlidersHorizontal,
} from 'lucide-react'
import { Modal, Icon, Select, Simulator, Generator, Library, decisions } from './panels.jsx'
import { CodeEditor } from './editor.jsx'
import { examples, defaults } from './samples.js'
import { analyzeProject, analyzePolicy, ROOT_POLICY } from './language.js'
import { simulate } from './runtime.js'
import { Debugger } from './Debugger.jsx'
import { ListManager } from './ListManager.jsx'
import { ConfigurationManager } from './ConfigurationManager.jsx'
import { defaultConfigs } from './configuration.js'
import { fontSizes, installProject, projectExtension } from './project.js'
import { ProjectTransfer } from './ProjectTransfer.jsx'
import { ChildRuleForm, childTitle } from './ChildRuleForm.jsx'
import { upgradeLists } from './lists.js'
import { moveRule } from './ruleMove.js'
import './style.css'
import './lists.css'

const key = 'mowgli-studio-v1'
function read() {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
const projectDialog = 'Transfert de projet'
const clock = () => new Date().toLocaleTimeString('fr-FR', { hour12: false })
function execute(p, ctx, files) {
  const start = performance.now(),
    r = simulate(p, ctx)
  return {
    ...r,
    ms: Math.max(0.01, performance.now() - start)
      .toFixed(2)
      .replace('.', ','),
    time: clock(),
    files,
    entry: p.rootPrograms ? 'Toutes les règles' : p.file,
    ctx,
  }
}
function Logo() {
  return (
    <svg width="35" height="35" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path fill="#c6a9ff" d="M2 32V7l8-3 10 14 10-14 8 3v25l-8 4V17L20 31 10 17v19z" />
      <path fill="#9161f2" d="M2 7l8 10v19l-8-4zm36 0-8 10v19l8-4z" />
      <path fill="#a87bff" d="M10 4l10 14v13L2 7z" />
      <path fill="#7945dd" d="M20 18 30 4l-10 27z" />
    </svg>
  )
}
function RuleBranch({ row, selected, select, context, drag, nested = false }) {
  const [expanded, setExpanded] = useState(true)
  const { file, name, line, children, missing, reference } = row
  const label = missing || row.showName ? name : file
  const title = missing
    ? 'Vérifier INCLUDE "' + name + '"'
    : (nested ? 'Règle enfant · ' : '') + file + ' · ligne ' + line + (name ? ' · ' + name : '')
  return (
    <div className="ruleBranch">
      <div className="ruleRow" {...drag.dropZone(row, setExpanded)}>
        {children.length > 0 && (
          <button
            className="ruleToggle"
            aria-expanded={expanded}
            aria-label={(expanded ? 'Réduire ' : 'Développer ') + label}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronDown /> : <ChevronRight />}
          </button>
        )}
        <button
          title={
            missing
              ? title
              : title + '\nGlisser sur une règle pour l’inclure, ou entre deux règles pour les réordonner.'
          }
          draggable={!missing}
          onDragStart={(e) => drag.start(e, row)}
          onDragEnd={drag.end}
          aria-haspopup={missing ? undefined : 'menu'}
          onContextMenu={missing ? undefined : (e) => context(e, row, setExpanded)}
          className={'file ' + (!missing && selected(row) ? 'chosen ' : '') + (missing ? 'error' : '')}
          onClick={() => select(row)}
        >
          {missing ? <TriangleAlert /> : reference ? <ArrowRight /> : <FileCode2 />}
          <span>{label}</span>
          {!missing && <GripVertical className="grip" aria-hidden="true" />}
        </button>
      </div>
      {expanded && children.length > 0 && (
        <div className="ruleChildren">
          {children.map((child, i) => (
            <RuleBranch
              key={child.file + ':' + child.name + ':' + i}
              row={child}
              selected={selected}
              select={select}
              context={context}
              drag={drag}
              nested
            />
          ))}
        </div>
      )}
    </div>
  )
}
const openDefault = Object.keys(examples).slice(0, 2)
const icons = {
  good: CircleCheck,
  error: CircleX,
  warn: TriangleAlert,
  info: Info,
  step: ArrowRight,
  debug: Bug,
  condition: Split,
}
const infoLog = (message, type = 'info', line, time = clock()) => ({ message, type, line, time })
const screenSmall = () => window.innerWidth <= 930
function App() {
  const [session, setSession] = useState(() => ({ initial: read(), revision: 0 }))
  function replace(project, name) {
    installProject(project, (json) => localStorage.setItem(key, json))
    // Une session neuve sépare les caches, les historiques d’édition et le débogueur.
    setSession((previous) => ({ initial: project, revision: previous.revision + 1, name }))
  }
  return (
    <Workspace
      key={session.revision}
      existing={session.initial}
      importedName={session.name}
      replace={replace}
    />
  )
}
function Workspace({ existing, importedName, replace }) {
  const [files, setFiles] = useState(() => ({ [ROOT_POLICY]: '', ...(existing?.files || examples) }))
  const [file, setFile] = useState(existing?.file || openDefault[0])
  const [tabs, setTabs] = useState(existing?.tabs || openDefault)
  const isRoot = file === ROOT_POLICY
  const rules = Object.keys(files).filter((name) => name !== ROOT_POLICY)
  const [ctx, setCtx] = useState(existing?.ctx || defaults)
  const [lists, setLists] = useState(() => upgradeLists(existing?.lists || []))
  const [incoming, setIncoming] = useState(null)
  const [configs, setConfigs] = useState(existing?.configs ?? defaultConfigs)
  const manageConfigs = () => modal('Configuration')
  const [initialList, chooseList] = useState(null)
  const [settings, configure] = useState(
    existing?.settings || { size: 14, wrap: screenSmall(), theme: 'Sombre' },
  )
  const [saved, setSaved] = useState(true)
  const [left, showLeft] = useState(window.innerWidth > 1070),
    [right, showRight] = useState(!screenSmall())
  const [bottom, showBottom] = useState(true),
    [focus, focusMode] = useState(false)
  const [open, expand] = useState(true),
    [outline, showOutline] = useState(true)
  const [child, setChild] = useState(null)
  const dragged = useRef(null)
  const [dropHint, hint] = useState(null)
  const lastMove = useRef(null)
  const [dialog, modal] = useState(''),
    [menu, toggle] = useState('')
  const [page, setPage] = useState('Console'),
    [cursor, setCursor] = useState([1, 1])
  const [draft, setDraft] = useState(''),
    [note, notify] = useState('')
  const [height, resize] = useState(null)
  useEffect(() => {
    const narrow = matchMedia('(max-width: 930px)')
    const compact = matchMedia('(max-width: 1070px)')
    const updateRight = () => showRight(!narrow.matches)
    const updateLeft = () => showLeft(!compact.matches)
    narrow.addEventListener('change', updateRight)
    compact.addEventListener('change', updateLeft)
    return () => {
      narrow.removeEventListener('change', updateRight)
      compact.removeEventListener('change', updateLeft)
    }
  }, [])
  const editor = useRef(null),
    cache = useRef(new Map()),
    parsed = useRef(new Map()),
    pick = useRef(null),
    pickProject = useRef(null),
    timer = useRef(null)
  const src = files[file],
    program = useMemo(
      () => analyzeProject(files, file, lists, parsed.current, configs),
      [files, file, lists, configs],
    )
  const errors = program.issues.filter((a) => a.severity === 'error').length,
    warnings = program.issues.length - errors
  const [result, setResult] = useState(() => (!existing ? execute(program, ctx, files) : null))
  const validResult = result && result.files === files && result.ctx === ctx ? result : null
  const [step, setStep] = useState(null)
  const debugOpen = page === 'Débogage' && bottom && !focus
  const stepIndex = validResult
    ? Math.min(step ?? preferredStep(validResult), validResult.history.length - 1)
    : 0
  function preferredStep(r) {
    const failed = r.history.findIndex((s) => s.ok === false)
    return r.decision === 'unknown' || failed === -1 ? r.history.length - 1 : failed
  }
  function showLocation(name, line, focus = true, column = 1) {
    if (!name || name === file) return go(line, column, focus)
    if (!Object.hasOwn(files, name)) return
    setTabs((t) => (t.includes(name) ? t : [...t, name]))
    setFile(name)
    requestAnimationFrame(() => {
      if (latest.current.file === name) go(line, column, focus)
    })
  }
  function inspect(i) {
    setStep(i)
    panel('Débogage')
    if (screenSmall()) {
      showRight(false)
      showLeft(false)
    }
    const location = validResult?.history[i]
    if (location) showLocation(location.file, location.line, false)
  }
  const [messages, setMessages] = useState(() =>
    result
      ? output(result)
      : [
          importedName
            ? infoLog('Projet importé · ' + importedName, 'good')
            : infoLog('Espace de travail restauré en local.'),
        ],
  )
  function output(r) {
    const log = (msg, type, line) => infoLog(msg, type, line, r.time)
    return [
      log('Validation réussie · ' + r.entry, 'good'),
      log('Simulation · ' + ctx.trigger, 'info'),
      ...r.logs.map((l) => ({ ...log(l.message, l.type, l.line), step: l.step, file: l.file })),
      {
        ...log(
          decisions[r.decision][0] + ' · ' + r.reason,
          r.decision === 'allowed' ? 'good' : r.decision === 'blocked' ? 'error' : 'warn',
          r.line,
        ),
        step: r.history.length - 1,
        file: r.file,
      },
    ]
  }
  const latest = useRef({})
  latest.current = { files, file, tabs, ctx, settings, lists, configs }
  function manageLists(id) {
    chooseList(id)
    modal('Listes SSE')
  }
  function commitResources(field, next) {
    try {
      localStorage.setItem(key, JSON.stringify({ ...latest.current, [field]: next }))
    } catch {
      throw Error('Enregistrement impossible. Vérifiez l’espace de stockage local du navigateur.')
    }
    if (field === 'lists') setLists(next)
    else setConfigs(next)
    invalidate()
  }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(latest.current))
      setSaved(true)
      return true
    } catch {
      setSaved(false)
      return false
    }
  }
  useEffect(() => {
    persist()
  }, [files, file, tabs, ctx, settings, lists, configs])
  const toast = (m, move = null) => {
    lastMove.current = move
    notify(m)
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () => {
        lastMove.current = null
        notify('')
      },
      move ? 7000 : 2700,
    )
  }
  const save = () =>
    toast(
      persist() ? 'Espace enregistré dans ce navigateur.' : 'Stockage indisponible. Exportez votre projet.',
    )
  function invalidate() {
    if (result) {
      setMessages([infoLog('Données modifiées · relancez la simulation.')])
      setResult(null)
    }
  }
  function edit(code) {
    invalidate()
    setFiles((f) => ({ ...f, [file]: code }))
  }
  useEffect(() => {
    document.querySelector('.tab.current')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [file])
  const close = () => {
    setChild(null)
    setIncoming(null)
    modal('')
    toggle('')
  }
  function activate(name) {
    close()
    if (name !== file) {
      setResult(null)
      setMessages([infoLog('Ouverture de ' + name)])
      setPage('Console')
    }
    setFile(name)
    setTabs((t) => (t.includes(name) ? t : [...t, name]))
    if (screenSmall()) showLeft(false)
  }
  function selectRule(row) {
    activate(row.file)
    if (row.line > 1 || row.showName || row.missing) showLocation(row.file, row.line)
  }
  function ruleMenu(e, row, setExpanded) {
    e.preventDefault()
    const anchor = e.currentTarget.getBoundingClientRect()
    setChild({ row, setExpanded, x: e.clientX || anchor.left, y: e.clientY || anchor.bottom })
    toggle('rule')
  }
  function applyMove(next, undoing = false) {
    if (next === files) return
    try {
      localStorage.setItem(key, JSON.stringify({ ...latest.current, files: next }))
    } catch {
      return toast('Déplacement annulé. Vérifiez le stockage local du navigateur.')
    }
    invalidate()
    setFiles(next)
    toast(
      undoing ? 'Déplacement annulé.' : 'Règle déplacée.',
      undoing ? null : { before: files, after: next },
    )
  }
  const drag = {
    start(e, row) {
      dragged.current = row
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('application/x-mowgli-rule', row.file)
    },
    end() {
      dragged.current = null
      hint(null)
    },
    dropZone(row, show) {
      const position = (e) => {
        if (!row) return 'root'
        const bounds = e.currentTarget.getBoundingClientRect()
        const y = (e.clientY - bounds.top) / bounds.height
        return y < 0.27 ? 'before' : y > 0.73 ? 'after' : 'inside'
      }
      return {
        'data-drop': dropHint?.row === row ? dropHint?.position : undefined,
        onDragOver(e) {
          if (!dragged.current || row?.missing || dragged.current === row) return
          e.preventDefault()
          e.dataTransfer.dropEffect = 'move'
          const pos = position(e)
          if (dropHint?.row !== row || dropHint?.position !== pos) hint({ row, position: pos })
        },
        onDragLeave(e) {
          if (!e.currentTarget.contains(e.relatedTarget)) hint((old) => (old?.row === row ? null : old))
        },
        onDrop(e) {
          if (!dragged.current) return
          e.preventDefault()
          const pos = position(e)
          try {
            const next = moveRule(files, program.includes, dragged.current, row, pos)
            applyMove(next)
            if (pos === 'inside' || pos === 'root') show(true)
          } catch (error) {
            toast(error.message)
          } finally {
            drag.end()
          }
        },
      }
    },
  }
  function saveChild(plan) {
    const parent = child.row.file
    const next = { ...files, [parent]: plan.parentSource, [plan.file]: plan.code }
    // Persister le parent et son enfant ensemble avant de changer d’onglet.
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ ...latest.current, files: next, file: plan.file, tabs: [...tabs, plan.file] }),
      )
    } catch {
      throw Error('Enregistrement impossible. Vérifiez le stockage local du navigateur.')
    }
    const state = parent === file ? editor.current.state : cache.current.get(parent)
    if (plan.change && state?.doc.toString() === parsed.current.get(parent).source) {
      const transaction = state.update({ changes: plan.change })
      if (parent === file) editor.current.dispatch(transaction)
      else cache.current.set(parent, transaction.state)
    }
    cache.current.delete(plan.file)
    child.setExpanded(true)
    setFiles(next)
    activate(plan.file)
    requestAnimationFrame(() => {
      if (latest.current.file === plan.file) go(2, 5)
    })
  }
  function closeTab(name) {
    if (tabs.length === 1) {
      showLeft(true)
      return
    }
    const rest = tabs.filter((f) => f !== name)
    setTabs(rest)
    if (name === file) activate(rest.at(-1))
  }
  function unique(name) {
    let n = 1,
      alt = name
    while (Object.hasOwn(files, alt)) alt = name.replace(/(\.[^.]+)?$/, '-' + n++ + '$1')
    return alt
  }
  function create(name, code = '') {
    const n = unique(name)
    cache.current.delete(n)
    setFiles({ ...files, [n]: code })
    activate(n)
    expand(true)
  }
  function requestName(rename = false) {
    setDraft(rename ? file : unique('nouvelle-regle.mwg'))
    modal(rename ? 'Renommer le fichier' : 'Nouveau fichier')
  }
  function submitName(e) {
    e.preventDefault()
    let name = draft.trim()
    if (!name || /[\\/:*?"<>|]/.test(name)) return toast('Choisissez un nom de fichier valide.')
    if (!name.includes('.')) name += '.mwg'
    if (Object.hasOwn(files, name)) return toast('Ce nom existe déjà.')
    if (dialog === 'Nouveau fichier') return create(name)
    const all = Object.fromEntries(Object.entries(files).map(([k, v]) => [k === file ? name : k, v]))
    setFiles(all)
    setTabs(tabs.map((t) => (t === file ? name : t)))
    setFile(name)
    close()
  }
  function remove() {
    const rest = { ...files }
    delete rest[file]
    const next = rules.find((name) => name !== file)
    setFiles(rest)
    setTabs(tabs.filter((t) => t !== file))
    activate(next)
  }
  async function load(e) {
    const item = e.target.files[0]
    e.target.value = ''
    if (!item) return
    if (e.target === pickProject.current || item.name.toLowerCase().endsWith(projectExtension)) {
      setIncoming(item)
      modal(projectDialog)
      return
    }
    if (item.size > 512000) return toast('Fichier trop volumineux (500 Ko maximum).')
    try {
      create(item.name, await item.text())
    } catch {
      toast('Lecture impossible.')
    }
  }
  function download() {
    const local = program.calls.filter(
      (c) =>
        (c.name === 'MWG.Exit' && !c.args.length) ||
        [
          'DEBUG',
          'MWG.GetMapByNameExists',
          'MWG.SmartMatchListByName',
          'MWG.SmartMatchListByNameExists',
        ].includes(c.name),
    )
    const checks = [...new Set(local.map((c) => (c.name === 'MWG.Exit' ? 'MWG.Exit()' : c.name)))]
    if (program.settings.length) checks.push('objets de configuration du tenant')
    if (checks.length) toast('À vérifier avant déploiement · ' + checks.join(', '))
    const url = URL.createObjectURL(new Blob([src], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = isRoot ? 'Root Policy.mwg' : file
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  function go(line, col = 1, focusEditor = true) {
    if (!line) return
    const v = editor.current,
      l = v.state.doc.line(Math.min(line, v.state.doc.lines))
    v.dispatch({ selection: { anchor: Math.min(l.to, l.from + col - 1) }, scrollIntoView: true })
    if (focusEditor) v.focus()
    if (screenSmall()) {
      showRight(false)
      showLeft(false)
    }
  }
  function insert(code, end = false) {
    const v = editor.current
    const { from, to } = end ? { from: v.state.doc.length, to: v.state.doc.length } : v.state.selection.main
    v.dispatch({
      changes: { from, to, insert: code },
      selection: { anchor: from + code.length },
      scrollIntoView: true,
    })
    close()
    v.focus()
  }
  function insertList(code, declaration) {
    if (declaration) {
      const { doc, selection } = editor.current.state
      const { from, to } = selection.main
      const head = doc.sliceString(doc.lineAt(from).from, from)
      const tail = doc.sliceString(to, doc.lineAt(to).to)
      const indent = head.match(/^\s*/)[0]
      if (head.trim()) code = '\n' + indent + code
      if (tail.trim()) code += '\n' + indent
    }
    insert(code)
  }
  function panel(p) {
    if (p === 'Débogage' && screenSmall()) {
      showRight(false)
      showLeft(false)
    }
    setPage(p)
    showBottom(true)
    focusMode(false)
  }
  function validate() {
    close()
    if (!program.valid) {
      setResult(null)
      panel('Problèmes')
      const issue = program.issues.find((a) => a.severity === 'error')
      showLocation(issue.file, issue.line, true, issue.column)
      return false
    }
    panel(warnings ? 'Problèmes' : 'Console')
    setMessages([
      infoLog('Validation locale réussie · ' + file, 'good'),
      infoLog(program.roots.length + ' instruction(s) à la racine · ' + warnings + ' avertissement(s)'),
    ])
    return true
  }
  function simulateNow() {
    if (validate()) runSimulation(program)
  }
  function simulateAll() {
    close()
    const policy = analyzePolicy(files, lists, parsed.current, configs)
    const issue = policy.issues.find((i) => i.severity === 'error')
    if (issue) {
      setResult(null)
      panel('Problèmes')
      showLocation(issue.file || policy.file, issue.line, true, issue.column)
      toast(issue.message)
      return
    }
    runSimulation(policy)
  }
  function runSimulation(target) {
    const r = execute(target, ctx, files)
    setResult(r)
    setStep(null)
    setMessages(output(r))
    panel('Console')
    showRight(true)
    if (screenSmall()) showLeft(false)
  }
  function explorer() {
    showLeft(!left || focus)
    focusMode(false)
    if (screenSmall()) showRight(false)
  }
  function simulator() {
    showRight(!right || focus)
    focusMode(false)
    if (screenSmall()) showLeft(false)
  }
  const cmd = (fn) => () => {
    editor.current.focus()
    fn(editor.current)
  }
  const ref = () => modal('Référence MOWGLI'),
    generator = () => modal('Générer une règle')
  const menus = {
    Fichier: [
      ['Nouveau fichier', () => requestName(), 'Alt+N'],
      ['Importer un fichier…', () => pick.current.click()],
      ['Enregistrer', save, 'Ctrl+S'],
      ['Exporter le fichier', download],
      ['Renommer…', () => requestName(true), '', isRoot],
      ['Supprimer…', () => modal('Supprimer le fichier'), '', isRoot || rules.length === 1],
      ['Importer un projet…', () => pickProject.current.click()],
      ['Exporter le projet…', () => modal(projectDialog)],
    ],
    Édition: [
      ['Annuler', cmd(undo), 'Ctrl+Z'],
      ['Rétablir', cmd(redo), 'Ctrl+Y'],
      ['Rechercher', cmd(openSearchPanel), 'Ctrl+F'],
      ['Suggestions', cmd(startCompletion), 'Ctrl+Espace'],
    ],
    Affichage: [
      ['Explorateur', explorer],
      [ROOT_POLICY, () => activate(ROOT_POLICY)],
      ['Configuration', manageConfigs],
      ['Listes SSE', () => manageLists(lists[0]?.id)],
      ['Simulateur', simulator],
      ['Console', () => showBottom(!bottom)],
      ['Mode concentration', () => focusMode(!focus)],
      ['Paramètres', () => modal('Paramètres')],
    ],
    Aide: [
      ['Référence MOWGLI', ref],
      ['Raccourcis clavier', () => modal('Raccourcis clavier')],
      ['À propos', () => modal('À propos')],
    ],
  }
  useEffect(() => {
    function keydown(e) {
      if (e.key === 'Escape') {
        if (dialog === 'Listes SSE' || dialog === 'Configuration') return
        if (dialog || menu) close()
        else if (focus) focusMode(false)
        return
      }
      if (dialog) return
      if (e.ctrlKey || e.metaKey) {
        const act = { s: save, Enter: simulateNow }[e.key]
        if (act) {
          e.preventDefault()
          act()
        }
      } else if (e.altKey && e.key === 'n') {
        e.preventDefault()
        requestName()
      } else if (e.key === 'F8') {
        e.preventDefault()
        validate()
      }
    }
    window.addEventListener('keydown', keydown, true)
    return () => window.removeEventListener('keydown', keydown, true)
  })
  function dropdown(k, items) {
    return (
      menu === k && (
        <div className="dropdown">
          {items.map(([name, fn, kbd, disabled]) => (
            <button
              key={name}
              disabled={disabled}
              onClick={() => {
                toggle('')
                fn()
              }}
            >
              {name}
              <small>{kbd}</small>
            </button>
          ))}
        </div>
      )
    )
  }
  function resizePanel(e) {
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.onpointermove = (a) => {
      if (a.buttons)
        resize(Math.max(100, Math.min(window.innerHeight * 0.65, window.innerHeight - a.clientY - 26)))
    }
  }
  const currentRoutine = program.symbols.find(
    (s) => s.kind === 'routine' && program.line(s.t.from) <= cursor[0] && cursor[0] <= program.line(s.close),
  )
  const firstRoutine = currentRoutine || program.symbols.find((s) => s.kind === 'routine')
  const selectedRule = (row) => row.file === file && (!row.multiple || row.name === currentRoutine?.name)
  return (
    <div
      className={'app ' + (settings.theme === 'Clair' ? 'light' : '')}
      style={{ '--fontSize': settings.size + 'px' }}
      onMouseDown={(e) => {
        if (!e.target.closest('.menuWrap')) toggle('')
      }}
    >
      {menu === 'rule' && child && (
        <div
          className="menuWrap dropdown ruleMenu"
          role="menu"
          aria-label="Actions de la règle"
          style={{
            left: Math.max(4, Math.min(child.x, window.innerWidth - 246)),
            top: Math.max(4, Math.min(child.y, window.innerHeight - 54)),
          }}
        >
          <button
            autoFocus
            role="menuitem"
            onClick={() => {
              toggle('')
              modal(childTitle)
            }}
          >
            <FilePlus2 size={16} /> {childTitle}…
          </button>
        </div>
      )}
      <input type="file" ref={pick} hidden onChange={load} />
      <input
        type="file"
        ref={pickProject}
        accept=".mowgli.json,.json,application/json"
        hidden
        onChange={load}
      />
      <header>
        <div className="brand">
          <Logo />
          <span>
            Mowgli <em>Studio</em>
          </span>
        </div>
        <nav>
          {Object.keys(menus).map((k) => (
            <div key={k} className="menuWrap">
              <button onClick={() => toggle(menu === k ? '' : k)}>{k}</button>
              {dropdown(k, menus[k])}
            </div>
          ))}
        </nav>
        <div className="menuWrap compact">
          <Icon icon={Menu} title="Menu" onClick={() => toggle(menu ? '' : 'all')} />
          {dropdown('all', Object.values(menus).flat())}
        </div>
        <div className="spacer" />
        <button className="saved" title="Enregistrement automatique dans ce navigateur" onClick={save}>
          <CloudCheck size={17} />
          {saved ? 'Enregistré' : 'Non enregistré'}
        </button>
        <div className="tools">
          <button className="secondary gen" title="Générer une règle" onClick={generator}>
            <Sparkles />
            <span>Générer</span>
          </button>
          <button className="secondary" title="Valider (F8)" onClick={validate}>
            <CheckCheck />
            <span>Valider</span>
          </button>
          <button className="primary" title="Simuler (Ctrl+Entrée)" onClick={simulateNow}>
            <Play fill="currentColor" />
            <span>Simuler</span>
          </button>
        </div>
      </header>
      <main>
        {!focus && (
          <div className="rail">
            <Icon icon={Files} title="Explorateur" active={left} onClick={explorer} />
            <Icon icon={Search} title="Rechercher dans le fichier" onClick={cmd(openSearchPanel)} />
            <Icon icon={Database} title="Listes SSE" onClick={() => manageLists(lists[0]?.id)} />
            <Icon icon={SlidersHorizontal} title="Configuration" onClick={manageConfigs} />
            <Icon icon={BookOpen} title="Référence MOWGLI" onClick={ref} />
            <Icon icon={FlaskConical} title="Simulateur" onClick={simulator} />
            <div className="spacer" />
            <Icon icon={Keyboard} title="Raccourcis clavier" onClick={() => modal('Raccourcis clavier')} />
            <Icon icon={Settings} title="Paramètres" onClick={() => modal('Paramètres')} />
          </div>
        )}
        {!focus && left && (
          <aside className="explorer">
            <div className="explorerHead">
              Explorateur
              <div className="spacer" />
              <Icon icon={FilePlus2} title="Nouveau fichier" onClick={() => requestName()} />
              <div className="menuWrap">
                <Icon
                  title="Actions sur le fichier"
                  icon={Ellipsis}
                  onClick={() => toggle(menu === 'files' ? '' : 'files')}
                />
                {dropdown('files', menus.Fichier)}
              </div>
            </div>
            <div className="tree">
              <button
                className={'rootPolicy ' + (isRoot ? 'chosen' : '')}
                onClick={() => activate(ROOT_POLICY)}
                title="Déclarer les variables et listes globales"
                aria-label="Root Policy"
              >
                <Globe2 className="accent" />
                Root Policy
                <span className="count">{program.globals.length}</span>
                {(isRoot ? !program.valid : program.policy?.valid === false) && <CircleX className="error" />}
              </button>
              <button className="rootPolicy" onClick={manageConfigs}>
                <SlidersHorizontal className="accent" />
                Configuration
                <span className="count">{configs.length}</span>
              </button>
              <div className="row ruleFolder">
                <button
                  className="folder"
                  {...drag.dropZone(null, expand)}
                  title="Déposer ici pour placer une règle à la racine"
                  onClick={() => expand(!open)}
                >
                  {open ? <ChevronDown /> : <ChevronRight />}
                  {open ? <FolderOpen /> : <FolderClosed />}Règles proxy
                </button>
                <Icon icon={Play} title="Simuler toutes les règles" onClick={simulateAll} />
              </div>
              {open &&
                program.includes.roots.map((row) => (
                  <RuleBranch
                    key={row.file + ':' + (row.showName ? row.name : '')}
                    row={row}
                    selected={selectedRule}
                    select={selectRule}
                    context={ruleMenu}
                    drag={drag}
                  />
                ))}
            </div>
            <section className="resourceSection">
              <div className="row">
                <button className="sectionTitle" onClick={() => manageLists(lists[0]?.id)}>
                  <Database size={15} />
                  Listes SSE<span className="count">{lists.length}</span>
                </button>
                <div className="spacer" />
                <Icon icon={Plus} title="Créer une liste" onClick={() => manageLists()} />
              </div>
              {lists.length === 0 ? (
                <button className="startList" onClick={() => manageLists()}>
                  Créer une liste…
                </button>
              ) : (
                <div className="resources">
                  {lists.map((l) => (
                    <button key={l.id} title={l.id} onClick={() => manageLists(l.id)}>
                      <span>{l.name}</span>
                      <small>{l.kind}</small>
                    </button>
                  ))}
                </div>
              )}
            </section>
            <section className="outline">
              <button className="sectionTitle" onClick={() => showOutline(!outline)}>
                {outline ? <ChevronDown /> : <ChevronRight />}Structure
              </button>
              {outline &&
                program.symbols.map((s, i) => (
                  <button
                    key={i}
                    className={s.kind}
                    title={
                      (s.type || 'ROUTINE') +
                      ' ' +
                      s.name +
                      (s.attributes?.displayName ? ' · ' + s.attributes.displayName : '')
                    }
                    onClick={() => go(program.line(s.t.from))}
                  >
                    {s.kind === 'routine' ? (
                      <>
                        <ChevronDown />
                        <Box />
                      </>
                    ) : (
                      <Braces />
                    )}
                    <span>{s.name}</span>
                  </button>
                ))}
            </section>
            <button className="refLink" onClick={ref}>
              <BookOpen size={16} />
              Référence MOWGLI
            </button>
          </aside>
        )}
        <div className="center">
          <div className="tabbar">
            <div className="tabs">
              {tabs.map((t) => (
                <div className={'tab ' + (t === file ? 'current' : '')} key={t}>
                  <button title={t} onClick={() => activate(t)}>
                    {t === ROOT_POLICY ? <Globe2 /> : <FileCode2 />}
                    <span>{t}</span>
                  </button>
                  {tabs.length > 1 && <Icon icon={X} title={'Fermer ' + t} onClick={() => closeTab(t)} />}
                </div>
              ))}
            </div>
            <Icon icon={Plus} title="Créer un fichier" onClick={() => requestName()} />
            <div className="spacer" />
            <Icon
              icon={focus ? Minimize2 : Maximize2}
              title="Mode concentration"
              onClick={() => focusMode(!focus)}
            />
            <Icon icon={PanelRight} title="Afficher ou masquer le simulateur" onClick={simulator} />
          </div>
          <div className="crumbs">
            {isRoot ? (
              <>
                <Globe2 className="accent" />
                Variables et listes globales
                <div className="spacer" />
                <button className="rootList" onClick={() => manageLists(lists[0]?.id)}>
                  <Database />
                  Insérer une liste
                </button>
              </>
            ) : (
              <>
                Règles proxy
                <ChevronRight />
                <FileCode2 className="accent" />
                {file}
              </>
            )}
            {firstRoutine && (
              <>
                <ChevronRight />
                <Box className="orange" />
                {firstRoutine.name}
              </>
            )}
            {!isRoot && <div className="spacer" />}
          </div>
          <CodeEditor
            file={file}
            program={program}
            onChange={edit}
            onCursor={setCursor}
            editor={editor}
            cache={cache}
            wrapLines={settings.wrap}
            debugLine={
              debugOpen && validResult?.history[stepIndex]?.file === file
                ? validResult.history[stepIndex].line
                : 0
            }
          />
          {!focus && (
            <section
              className={'console ' + (!bottom ? 'collapsed' : debugOpen ? 'debugOpen' : '')}
              style={bottom && height ? { height } : undefined}
            >
              {bottom && <div className="drag" onPointerDown={resizePanel} />}
              <div className="consoleTabs">
                {['Console', 'Problèmes', 'Variables', 'Débogage'].map((p, i) => (
                  <button
                    key={p}
                    className={p === page ? 'selected' : ''}
                    onClick={() => (i === 3 ? inspect(stepIndex) : panel(p))}
                  >
                    {i === 0 && <Terminal size={16} />}
                    {i === 3 && <Bug size={15} />}
                    {p}
                    {i === 1 && (
                      <span className={'count ' + (errors ? 'error' : '')}>{program.issues.length}</span>
                    )}
                    {i === 2 && !!validResult?.vars.length && (
                      <span className="count">{validResult.vars.length}</span>
                    )}
                  </button>
                ))}
                <div className="spacer" />
                {page === 'Console' && (
                  <Icon icon={Trash2} title="Effacer la console" onClick={() => setMessages([])} />
                )}
                <Icon
                  icon={bottom ? ChevronDown : ChevronUp}
                  title="Réduire ou ouvrir la console"
                  onClick={() => showBottom(!bottom)}
                />
              </div>
              {debugOpen && (
                <Debugger result={validResult} index={stepIndex} select={inspect} simulate={simulateNow} />
              )}
              {bottom && !debugOpen && (
                <div
                  className="logs"
                  key={page + messages[0]?.time}
                  ref={(el) => {
                    if (el && page === 'Console') el.scrollTop = el.scrollHeight
                  }}
                >
                  {page === 'Console' &&
                    (messages.length ? (
                      messages.map((m, i) => {
                        const I = icons[m.type]
                        return (
                          <button
                            key={i}
                            className={'log ' + m.type}
                            title={m.step != null ? 'Examiner cette étape' : undefined}
                            onClick={() =>
                              m.step != null && validResult ? inspect(m.step) : showLocation(m.file, m.line)
                            }
                          >
                            <time>{m.time}</time>
                            <I />
                            <span>{m.message}</span>
                            {!!m.line && (
                              <small>
                                {m.file && m.file !== file && m.file + ' · '}L. {m.line}
                              </small>
                            )}
                          </button>
                        )
                      })
                    ) : (
                      <p>Console vide.</p>
                    ))}
                  {page === 'Problèmes' &&
                    (program.issues.length ? (
                      program.issues.map((a, i) => (
                        <button
                          key={i}
                          className={'log ' + (a.severity === 'error' ? 'error' : 'warn')}
                          onClick={() => showLocation(a.file, a.line, true, a.column)}
                        >
                          {a.severity === 'error' ? <CircleX /> : <TriangleAlert />}
                          <span>{a.message}</span>
                          <small>
                            {a.file && a.file + ' · '}L. {a.line} · Col. {a.column}
                          </small>
                        </button>
                      ))
                    ) : (
                      <p className="good">Aucun problème détecté par le validateur local.</p>
                    ))}
                  {page === 'Variables' &&
                    (validResult?.vars.length ? (
                      validResult.vars.map((v) => (
                        <div className="log variable" key={v.name}>
                          <b>{v.name}</b>
                          <small>
                            {v.type}
                            {v.global && <span className="globalTag">Globale</span>}
                          </small>
                          <span>{v.value}</span>
                        </div>
                      ))
                    ) : (
                      <p>Aucune variable à afficher. Lancez une simulation.</p>
                    ))}
                </div>
              )}
            </section>
          )}
        </div>
        {!focus && right && (
          <Simulator
            lists={lists}
            ctx={ctx}
            setCtx={(c) => {
              invalidate()
              setCtx(c)
            }}
            result={validResult}
            go={() => inspect(validResult.history.length - 1)}
            close={simulator}
            run={simulateNow}
          />
        )}
      </main>
      <footer>
        <button onClick={() => panel('Problèmes')} className={errors ? 'error' : warnings ? 'warn' : 'good'}>
          {errors ? <CircleX /> : warnings ? <TriangleAlert /> : <CircleCheck />}
          {errors
            ? errors + (errors === 1 ? ' erreur' : ' erreurs')
            : warnings
              ? warnings + (warnings === 1 ? ' avertissement' : ' avertissements')
              : 'Aucune erreur'}
        </button>
        <span className="local">
          <HardDrive />
          Local
        </span>
        <div className="spacer" />
        <span>
          Ln {cursor[0]}, Col {cursor[1]}
        </span>
        <span className="extras">Espaces : 4</span>
        <span className="extras">UTF-8</span>
        <button onClick={ref}>
          <CodeXml />
          MOWGLI
        </button>
        <Icon
          title="Panneau inférieur"
          icon={PanelBottom}
          onClick={() => {
            focusMode(false)
            showBottom(!bottom)
          }}
        />
      </footer>
      {dialog === 'Listes SSE' && (
        <ListManager
          lists={lists}
          initial={initialList}
          commit={(next) => commitResources('lists', next)}
          insert={insertList}
          close={close}
        />
      )}
      {dialog === 'Configuration' && (
        <ConfigurationManager
          configs={configs}
          commit={(next) => commitResources('configs', next)}
          close={close}
          insert={insert}
        />
      )}
      {dialog === projectDialog && (
        <ProjectTransfer current={latest.current} source={incoming} replace={replace} close={close} />
      )}
      {dialog && dialog !== 'Listes SSE' && dialog !== 'Configuration' && dialog !== projectDialog && (
        <Modal title={dialog} close={close} wide={['Générer une règle', 'Référence MOWGLI'].includes(dialog)}>
          {dialog === childTitle ? (
            <ChildRuleForm
              programs={parsed.current}
              row={child.row}
              active={child.row.file === file ? currentRoutine?.name : undefined}
              save={saveChild}
              close={close}
            />
          ) : dialog === 'Générer une règle' ? (
            <Generator insert={isRoot ? null : insert} create={create} />
          ) : dialog === 'Référence MOWGLI' ? (
            <Library insert={insert} />
          ) : (
            <div className="modalBody">
              {['Nouveau fichier', 'Renommer le fichier'].includes(dialog) && (
                <form onSubmit={submitName}>
                  <label>
                    Nom du fichier
                    <input
                      autoFocus
                      onFocus={(e) => e.target.select()}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  </label>
                  <div className="actions">
                    <button className="primary">{dialog === 'Nouveau fichier' ? 'Créer' : 'Renommer'}</button>
                  </div>
                </form>
              )}
              {dialog === 'Supprimer le fichier' && (
                <>
                  <p>Supprimer définitivement {file} du navigateur ?</p>
                  <div className="actions">
                    <button className="secondary" onClick={close}>
                      Annuler
                    </button>
                    <button className="secondary error" onClick={remove}>
                      Supprimer
                    </button>
                  </div>
                </>
              )}
              {dialog === 'Paramètres' && (
                <>
                  <label>
                    Apparence
                    <Select
                      options={['Sombre', 'Clair']}
                      value={settings.theme}
                      onChange={(theme) => configure({ ...settings, theme })}
                    />
                  </label>
                  <label>
                    Taille du code
                    <Select
                      options={fontSizes}
                      value={settings.size}
                      onChange={(size) => configure({ ...settings, size })}
                    />
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={settings.wrap}
                      onChange={(e) => configure({ ...settings, wrap: e.target.checked })}
                    />
                    Retour automatique à la ligne
                  </label>
                </>
              )}
              {dialog === 'Raccourcis clavier' &&
                [
                  ...menus.Fichier,
                  ...menus.Édition,
                  ['Valider', null, 'F8'],
                  ['Simuler', null, 'Ctrl+Entrée'],
                  ['Accepter une suggestion', null, 'Tab'],
                ]
                  .filter((a) => a[2])
                  .map(([a, , b]) => (
                    <div key={a} className="row">
                      {a}
                      <div className="spacer" />
                      <kbd>{b}</kbd>
                    </div>
                  ))}
              {dialog === 'À propos' && (
                <>
                  <b>Mowgli Studio · 0.11.0</b>
                  <p>
                    IDE indépendant pour le langage de politique Skyhigh SSE. Les fichiers et les paramètres
                    sont enregistrés dans ce navigateur. Utilisez Fichier → Exporter le projet pour les
                    partager ou les sauvegarder.
                  </p>
                  <p>
                    La simulation initialise les variables de Root Policy puis exécute le fichier actif pour
                    un seul déclencheur. CALL exécute une routine immédiatement. INCLUDE lance les règles
                    enfants en fin de routine. Les services distants et réglages du tenant ne sont pas
                    exécutés. Vérifiez vos règles dans un environnement de test Skyhigh avant déploiement.
                  </p>
                  <button className="secondary" onClick={ref}>
                    Consulter la référence
                  </button>
                </>
              )}
            </div>
          )}
        </Modal>
      )}
      {note && (
        <div className="toast" role="status">
          {note}
          {lastMove.current?.after === files && (
            <button className="textBtn" onClick={() => applyMove(lastMove.current.before, true)}>
              Annuler
            </button>
          )}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
