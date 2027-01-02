import { currentLanguage, languages, setLanguage, tr } from './i18n.js'
import { ExplorerPanel } from './ExplorerPanel.jsx'
import { NetworkEditor, networkDialog } from './NetworkEditor.jsx'
import { PrivateAppEditor, newAppTitle, editAppTitle } from './PrivateApps.jsx'
import { ProjectSearch } from './ProjectSearch.jsx'
import { TodoTree } from './TodoTree.jsx'
import { formatChanges, indentSizes } from './format.js'
import { documentationChanges } from './routineDocs.js'
import { symbolAt } from './navigation.js'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { undo, redo, isolateHistory } from '@codemirror/commands'
import { openSearchPanel } from '@codemirror/search'
import { startCompletion } from '@codemirror/autocomplete'
import {
  Files,
  Eye,
  ListTodo,
  FileText,
  Search,
  BookOpen,
  Settings,
  Keyboard,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  GripVertical,
  FilePlus2,
  Pencil,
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
  Workflow,
  Split,
  Database,
  Globe2,
  SlidersHorizontal,
} from 'lucide-react'
import {
  Modal,
  Icon,
  Select,
  Simulator,
  Generator,
  Library,
  decisions,
  categoryDialog,
  mediaDialog,
  SimulationMedia,
  SimulationCategories,
} from './panels.jsx'
import { CodeEditor } from './editor.jsx'
import { examples, defaults } from './samples.js'
import { analyzeProject, analyzePolicy, analyzeStandalone, ROOT_POLICY } from './language.js'
import { createSimulation } from './runtime.js'
import { movePoints, restoreBreakpoints, serializeBreakpoints, togglePoint } from './breakpoints.js'
import { Debugger, VariableType } from './Debugger.jsx'
import { ConditionForm, DebugPreferences, WatchButton } from './DebugTools.jsx'
import { restoreWatches, variableKey } from './watch.js'
import { RuleFlow } from './RuleFlow.jsx'
import { ListManager } from './ListManager.jsx'
import { ConfigurationManager } from './ConfigurationManager.jsx'
import { cloudServiceId, defaultConfigs } from './configuration.js'
import { withDirectory } from './azureDirectory.js'
import { fontSizes, installProject, projectExtension } from './project.js'
import { ProjectTransfer } from './ProjectTransfer.jsx'
import { ChildRuleForm, childTitle } from './ChildRuleForm.jsx'
import { prepareMissingChild } from './childRule.js'
import { upgradeLists } from './lists.js'
import { moveExplorerRule } from './ruleMove.js'
import {
  RuleCheck,
  RuleCriteria,
  MemberForm,
  memberTitle,
  standaloneRuleTitle,
  standaloneTitle,
  RulesetForm,
  Rulesets,
  rulesetTitle,
  editRulesetTitle,
} from './Rulesets.jsx'
import { headerChanges, ruleTree, skippedTransaction, updateMembership } from './ruleSettings.js'
import './style.css'
import './lists.css'

const key = 'mowgli-studio-v1'
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    // Les versions précédentes enregistraient automatiquement l'adresse d'exemple.
    if (!saved?.usernameExplicit && saved?.ctx?.user === 'jean@entreprise.fr') saved.ctx.user = ''
    return saved
  } catch {
    return null
  }
}
const projectDialog = 'Transfert de projet'
const clock = () => new Date().toLocaleTimeString(currentLanguage(), { hourCycle: 'h23' })
function execute(p, ctx, files, points, single = false, previous, conditional = true) {
  const runner = previous?.runner ?? createSimulation(p, ctx)
  const start = performance.now()
  const r = runner.resume(points, single, conditional)
  const ms = Math.max(0.01, performance.now() - start) + (previous?.ms ?? 0)
  return {
    ...r,
    session: r.decision === 'paused' ? { runner, target: p, ms } : null,
    ms,
    time: clock(),
    files,
    entry: p.ruleset ? 'Ruleset · ' + p.ruleset.name : p.rootPrograms ? standaloneTitle : p.file,
    skipped: skippedTransaction(p, ctx),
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
function RuleBranch({ row, group, selected, select, context, drag, change, nested = false }) {
  const [expanded, setExpanded] = useState(true)
  const { file, name, line, children, missing, reference } = row
  const label = missing || row.showName ? name : file
  const canCreate = missing && !row.ambiguous
  const title = missing
    ? tr('Vérifier INCLUDE "') + name + '"'
    : (nested ? tr('Règle enfant · ') : '') + file + tr(' · ligne ') + line + (name ? ' · ' + name : '')
  return (
    <div className="ruleBranch">
      <div className="ruleRow" {...drag.dropZone(row, setExpanded, group)}>
        {children.length > 0 && (
          <button
            className="ruleToggle"
            aria-expanded={expanded}
            aria-label={(expanded ? tr('Réduire ') : tr('Développer ')) + label}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronDown /> : <ChevronRight />}
          </button>
        )}
        {!missing && <RuleCheck row={row} label={label} change={change} />}
        <button
          title={
            missing
              ? title + (canCreate ? tr('\nClic droit pour créer la règle manquante.') : '')
              : title + tr('\nGlisser sur un groupe pour déplacer, entre deux règles pour réordonner ou au centre pour inclure.')
          }
          draggable={!missing}
          data-child={tr('+ Enfant')}
          onDragStart={(e) => drag.start(e, row, group)}
          onDragEnd={drag.end}
          aria-haspopup={!missing || canCreate ? 'menu' : undefined}
          onContextMenu={!missing || canCreate ? (e) => context(e, row, setExpanded) : undefined}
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
              group={group}
              selected={selected}
              select={select}
              context={context}
              change={change}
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
    installProject({ ...project, usernameExplicit: true }, (json) => localStorage.setItem(key, json))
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
  const [locale, setLocale] = useState(currentLanguage)
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = tr('Mowgli Studio · IDE pour Skyhigh SSE')
  }, [locale])
  function chooseLanguage(next) {
    const saved = setLanguage(next)
    setLocale(currentLanguage())
    if (!saved) toast(tr('Langue appliquée pour cette session seulement. Stockage local indisponible.'))
  }
  const [files, updateFiles] = useState(() => ({ [ROOT_POLICY]: '', ...(existing?.files || examples) }))
  const [points, setPoints] = useState(() => restoreBreakpoints(existing?.breakpoints, files))
  const breakpoints = useMemo(() => serializeBreakpoints(points), [points])
  const [conditionLine, setConditionLine] = useState(null)
  const [watches, setWatches] = useState(() => restoreWatches(existing?.watches))
  function setFiles(next, update) {
    invalidate()
    if (points.size) setPoints((old) => movePoints(old, files, next, update))
    updateFiles(next)
  }
  function toggleBreakpoint(line) {
    const { doc, selection } = editor.current.state
    line ??= doc.lineAt(selection.main.head).number
    setPoints((old) => togglePoint(old, file, line))
  }
  function editPoint(line) {
    if (!conditional) return toast(tr('Activez les points d’arrêt conditionnels dans les paramètres.'))
    const { doc, selection } = editor.current.state
    setConditionLine(line ?? doc.lineAt(selection.main.head).number)
    modal('Point d’arrêt conditionnel')
  }
  function savePoint(condition) {
    setPoints(old => togglePoint(old, file, conditionLine, condition))
    close()
    editor.current.focus()
  }
  const [file, setFile] = useState(existing?.file || openDefault[0])
  const [tabs, setTabs] = useState(existing?.tabs || openDefault)
  const isRoot = file === ROOT_POLICY
  const rules = Object.keys(files).filter((name) => name !== ROOT_POLICY)
  const [ctx, setCtx] = useState(() => ({ ...defaults, ...existing?.ctx }))
  const [groups, setGroups] = useState(existing?.rulesets ?? [])
  const [editingGroup, setEditingGroup] = useState(null)
  const [editingApp, setEditingApp] = useState(null)
  const [scope, setScope] = useState(null)
  const [lists, setLists] = useState(() => upgradeLists(existing?.lists || []))
  const [incoming, setIncoming] = useState(null)
  const [configs, setConfigs] = useState(() => existing?.configs?.map(withDirectory) ?? defaultConfigs)
  const [resourceName, setResourceName] = useState('')
  const manageConfigs = () => openResource('Configuration')
  function openResource(title, name = '') {
    setResourceName(name)
    modal(title)
  }
  const [initialList, chooseList] = useState(null)
  const [settings, configure] = useState(
    existing?.settings || { size: 14, wrap: screenSmall(), theme: 'Sombre' },
  )
  const [side, setSide] = useState(null)
  const [searchOptions, setSearchOptions] = useState({ query: '', matchCase: false, wholeWord: false })
  const backStack = useRef([])
  useEffect(() => {
    // Les positions des références sont liées à une version précise du projet.
    setSide(old => old?.item ? null : old)
    backStack.current = []
  }, [files, groups, lists, configs])
  const [saved, setSaved] = useState(true)
  const [left, showLeft] = useState(window.innerWidth > 1070),
    [right, showRight] = useState(!screenSmall())
  const [bottom, showBottom] = useState(true),
    [focus, focusMode] = useState(false)
  const [open, expand] = useState(true),
    [outline, showOutline] = useState(true)
  const [target, setTarget] = useState(null)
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
  const src = files[file]
  const { program, activeGroup, standalone, includes } = useMemo(() => {
    const base = analyzeProject(files, file, lists, parsed.current, configs)
    const tree = ruleTree(base.includes.roots, groups)
    const activeGroup = groups.find((group) => group.name === scope) ?? tree.byFile.get(file)
    const program = activeGroup
      ? analyzeProject(files, file, lists, parsed.current, configs, activeGroup)
      : base
    return { program, activeGroup, standalone: tree.standalone, includes: base.includes }
  }, [files, file, lists, configs, groups, scope, locale])
  const errors = program.issues.filter((a) => a.severity === 'error').length,
    warnings = program.issues.length - errors
  const [result, setResult] = useState(() => (!existing ? execute(program, ctx, files) : null))
  const validResult = result && result.files === files && result.ctx === ctx ? result : null
  const paused = validResult?.session
  const [step, setStep] = useState(null)
  const advanced = settings.debugTools !== false
  const conditional = advanced && settings.conditional !== false
  const watchEnabled = advanced && settings.watch !== false
  const watch = watchEnabled ? {
    keys: watches, program,
    toggle(key) {
      setWatches(old => old.includes(key) ? old.filter(k => k !== key) : [...old, key])
    },
  } : null
  useEffect(() => {
    if (!watchEnabled && page === 'Watch') setPage('Débogage')
  }, [watchEnabled, page])
  const watchOpen = watchEnabled && page === 'Watch' && bottom && !focus
  const debugOpen = watchOpen || (page === 'Débogage' && bottom && !focus)
  const flowOpen = page === 'Parcours' && bottom && !focus
  const [flowLocation, setFlowLocation] = useState(null)
  function visitRule(name, line, index) {
    setStep(index ?? null)
    setFlowLocation({ file: name, line })
    showLocation(name, line, false)
  }
  const stepIndex = validResult
    ? Math.min(step ?? preferredStep(validResult), validResult.history.length - 1)
    : 0
  const variables = step != null && validResult ? validResult.history[stepIndex].vars : validResult?.vars
  const highlighted = flowOpen && validResult && flowLocation
    ? flowLocation
    : (debugOpen || paused) && validResult?.history[stepIndex]
  function preferredStep(r) {
    const failed = r.history.findIndex((s) => s.ok === false)
    return r.decision === 'unknown' || failed === -1 ? r.history.length - 1 : failed
  }
  function showLocation(name, line, focus = true, column = 1, length = 0) {
    if (!name || name === file) return go(line, column, focus, length)
    if (!Object.hasOwn(files, name)) return
    setTabs((t) => (t.includes(name) ? t : [...t, name]))
    setFile(name)
    requestAnimationFrame(() => {
      if (latest.current.file === name) go(line, column, focus, length)
    })
  }
  function inspect(i, tab = 'Débogage') {
    setStep(validResult ? i : null)
    panel(tab)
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
            ? infoLog(() => tr('Projet importé · ') + importedName, 'good')
            : infoLog(() => tr('Espace de travail restauré en local.')),
        ],
  )
  function output(r) {
    const log = (msg, type, line) => infoLog(msg, type, line, r.time)
    return [
      r.skipped
        ? log(() => tr('Simulation ignorée · ') + r.entry, 'info')
        : log(() => tr('Validation réussie · ') + r.entry, 'good'),
      log('Simulation · ' + ctx.trigger, 'info'),
      ...r.logs.map((l) => ({ ...log(l.message, l.type, l.line), step: l.step, file: l.file })),
      {
        ...log(
          () => r.requestMessage ?? (tr(decisions[r.decision][0]) + ' · ' + r.reason),
          r.requestMessage || r.decision === 'allowed' ? 'good' : r.decision === 'blocked' ? 'error' : ['redirected', 'responded'].includes(r.decision) ? 'info' : 'warn',
          r.line,
        ),
        step: r.history.length - 1,
        file: r.file,
      },
    ]
  }
  const latest = useRef({})
  latest.current = { files, file, tabs, ctx, settings, lists, configs, rulesets: groups, breakpoints, watches, usernameExplicit: true }
  function manageLists(id) {
    chooseList(id)
    modal('Listes SSE')
  }
  function commitResources(field, next) {
    try {
      localStorage.setItem(key, JSON.stringify({ ...latest.current, [field]: next }))
    } catch {
      throw Error(tr('Enregistrement impossible. Vérifiez l’espace de stockage local du navigateur.'))
    }
    if (field === 'lists') setLists(next)
    else if (field === 'rulesets') setGroups(next)
    else setConfigs(next)
    invalidate()
  }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(latest.current))
      if (!saved) setSaved(true)
      return true
    } catch {
      if (saved) setSaved(false)
      return false
    }
  }
  useEffect(() => {
    persist()
  }, [files, file, tabs, ctx, settings, lists, configs, groups, breakpoints, watches])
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
  function applyChanges(changes) {
    const view = editor.current
    if (changes.length) view.dispatch({ changes, annotations: isolateHistory.of('full'), scrollIntoView: true })
    view.focus()
  }
  function formatDocument() {
    try {
      const changes = formatChanges(program, settings.indent)
      applyChanges(changes)
      if (!changes.length) toast(tr('Le code est déjà formaté.'))
    } catch (error) {
      toast(error.message)
    }
  }
  function save() {
    let warning
    if (settings.formatOnSave) {
      try {
        const changes = formatChanges(program, settings.indent)
        if (changes.length) flushSync(() => applyChanges(changes))
      } catch (error) {
        warning = error.message
      }
    }
    toast(persist() ? warning || tr('Espace enregistré dans ce navigateur.') :
      tr('Stockage indisponible. Exportez votre projet.'))
  }
  function documentRoutine(options = {}) {
    try {
      const position = editor.current.state.selection.main.head
      const changes = documentationChanges(program, { position, ...options })
      applyChanges(changes)
      toast(changes.length ? tr('Documentation mise à jour.') : tr('Documentation déjà à jour.'))
    } catch (error) {
      toast(error.message)
    }
  }
  // Ouvrir la règle avant d'insérer le commentaire pour conserver son historique d'annulation.
  const [docRequest, requestDocs] = useState(null)
  useEffect(() => {
    if (docRequest && docRequest.file === file) {
      requestDocs(null)
      documentRoutine({ name: docRequest.routine, all: !docRequest.routine })
    }
  }, [docRequest, file])
  function invalidate() {
    if (result) {
      setMessages([infoLog(() => tr('Données modifiées · relancez la simulation.'))])
      setResult(null)
    }
  }
  function edit(code, update) {
    setFiles({ ...files, [file]: code }, update)
  }
  useEffect(() => {
    const activeTab = document.querySelector('.tab.current')
    if (!activeTab) return
    const reveal = () => activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(activeTab.parentElement)
    return () => observer.disconnect()
  }, [file])
  const close = () => {
    setTarget(null)
    setIncoming(null)
    modal('')
    toggle('')
  }
  function activate(name, group = null) {
    close()
    setScope(group)
    if (!paused && (name !== file || group !== scope)) {
      setResult(null)
      setMessages([infoLog(() => tr('Ouverture de ') + name)])
      if (!flowOpen && !watchOpen) setPage('Console')
    }
    setFile(name)
    setTabs((t) => (t.includes(name) ? t : [...t, name]))
    if (screenSmall()) showLeft(false)
  }
  function selectRule(row, group) {
    activate(row.file, group?.name)
    if (row.line > 1 || row.showName || row.missing) showLocation(row.file, row.line)
  }
  function openContextMenu(e, kind, item) {
    e.preventDefault()
    const anchor = e.currentTarget.getBoundingClientRect()
    setTarget({ ...item, x: e.clientX || anchor.left, y: e.clientY || anchor.bottom })
    toggle(kind)
  }
  function ruleMenu(e, item, setExpanded) {
    openContextMenu(e, 'rule', { ...item, setExpanded })
  }
  function createFromMenu() {
    toggle('')
    if (target.row?.missing) {
      try {
        const plan = prepareMissingChild(parsed.current, target.row, settings.indent ?? 4)
        if (!plan.file) return toast(plan.error || tr('Règle introuvable.'))
        saveNewRule(plan)
      } catch (error) {
        toast(error.message)
      }
      return
    }
    if (target.parentGroup) {
      const { row, parentGroup } = target
      const parent = analyzeProject(files, row.file, lists, parsed.current, configs, parentGroup)
      setTarget({ ...target, programs: new Map(parsed.current).set(row.file, parent) })
    }
    modal(target.standalone ? standaloneRuleTitle : target.group ? memberTitle : childTitle)
  }
  function changeHeader(row, options) {
    try {
      const { changes, raw } = headerChanges(parsed.current, row, options)
      const current = row.file === file
      const state = current ? editor.current.state : cache.current.get(row.file)
      if (state?.doc.toString() === parsed.current.get(row.file).source) {
        const transaction = state.update({ changes })
        if (current) {
          editor.current.dispatch(transaction)
          return
        }
        cache.current.set(row.file, transaction.state)
      }
      setFiles({ ...files, [row.file]: raw })
    } catch (error) {
      toast(error.message)
    }
  }
  function editGroup(group) {
    setEditingGroup(group)
    modal(group ? editRulesetTitle : rulesetTitle)
  }
  function saveGroup(next, original = editingGroup) {
    const updated = original
      ? groups.map((group) => (group === original ? next : group)).filter(Boolean)
      : [...groups, next]
    try {
      commitResources('rulesets', updated)
      if (original && activeGroup === original) {
        const stillMember = next && ruleTree(includes.roots, [next]).byFile.get(file)
        setScope(stillMember?.name ?? null)
      }
      close()
    } catch (error) {
      toast(error.message)
    }
  }
  function applyMove(next, undoing = false) {
    if (next.files === files && next.groups === groups) return
    try {
      localStorage.setItem(key, JSON.stringify({ ...latest.current, files: next.files, rulesets: next.groups }))
    } catch {
      return toast(tr('Déplacement annulé. Vérifiez le stockage local du navigateur.'))
    }
    setFiles(next.files)
    setGroups(next.groups)
    if (next.file === file) setScope(next.scope)
    toast(
      undoing ? tr('Déplacement annulé.') : tr('Règle déplacée.'),
      undoing ? null : { before: { files, groups, scope, file }, after: next },
    )
  }
  const drag = {
    start(e, row, group) {
      dragged.current = { row, group, includes }
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('application/x-mowgli-rule', row.file)
    },
    end() {
      dragged.current = null
      hint(null)
    },
    dropZone(row, show, group) {
      const matches = (item) => item?.row === row && item?.group === group
      const position = (e) => {
        if (!row) return 'root'
        const bounds = e.currentTarget.getBoundingClientRect()
        const y = (e.clientY - bounds.top) / bounds.height
        return y < 1 / 3 ? 'before' : y > 2 / 3 ? 'after' : 'inside'
      }
      return {
        'data-drop': matches(dropHint) ? dropHint.position : undefined,
        onDragOver(e) {
          if (!dragged.current || row?.missing || matches(dragged.current)) return
          e.preventDefault()
          e.dataTransfer.dropEffect = 'move'
          const pos = position(e)
          if (!matches(dropHint) || dropHint.position !== pos) hint({ row, group, position: pos })
        },
        onDragLeave(e) {
          if (!e.currentTarget.contains(e.relatedTarget)) hint((old) => (matches(old) ? null : old))
        },
        onDrop(e) {
          if (!dragged.current) return
          e.preventDefault()
          const pos = position(e)
          try {
            const source = dragged.current
            if (source.includes !== includes) throw Error(tr('Le projet a changé. Recommencez le déplacement.'))
            const next = moveExplorerRule(
              files,
              groups,
              includes,
              source,
              { row, group },
              pos,
              (name, owner) => analyzeProject(files, name, lists, parsed.current, configs, owner).valid,
            )
            if (next.alsoRemoved?.length) {
              const names = next.alsoRemoved.join('\n')
              const message = tr('Ce déplacement retire aussi « ') + source.row.file + tr(' » des Rulesets suivants.')
              if (!window.confirm(message + '\n\n' + names + tr('\n\nContinuer ?'))) return
            }
            const containsActive = (r) => r.file === file || r.children.some(containsActive)
            const movesActive = source.group === activeGroup || next.alsoRemoved?.includes(activeGroup?.name)
            if (movesActive && containsActive(source.row)) {
              next.file = file
              next.scope = group?.name ?? null
            }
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
  function saveNewRule(plan) {
    const parent = target.row?.file
    const next = { ...files, [plan.file]: plan.code }
    if (parent) next[parent] = plan.parentSource
    const rulesets = plan.group ? groups.map((g) => (g === target.group ? plan.group : g)) : groups
    // Enregistrer le fichier et son rattachement ensemble avant de changer d’onglet.
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          ...latest.current,
          files: next,
          rulesets,
          file: plan.file,
          tabs: [...tabs, plan.file],
        }),
      )
    } catch {
      throw Error(tr('Enregistrement impossible. Vérifiez le stockage local du navigateur.'))
    }
    const state = parent === file ? editor.current.state : cache.current.get(parent)
    if (plan.change && state?.doc.toString() === parsed.current.get(parent).source) {
      const transaction = state.update({ changes: plan.change })
      if (parent === file) editor.current.dispatch(transaction)
      else cache.current.set(parent, transaction.state)
    }
    cache.current.delete(plan.file)
    target.setExpanded(true)
    setGroups(rulesets)
    setFiles(next)
    activate(plan.file, plan.group?.name ?? target.parentGroup?.name)
    requestAnimationFrame(() => {
      if (latest.current.file !== plan.file) return
      if (plan.group || target.standalone)
        document.querySelector('.ruleRow .file.chosen')?.scrollIntoView({ block: 'nearest' })
      go(2, plan.cursor?.column ?? 5, true, plan.cursor?.length ?? 0)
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
  const closeRuleTabsLabel = 'Fermer tous les onglets de règles'
  const hasRuleTabs = tabs.some((name) => name !== ROOT_POLICY)
  function closeRuleTabs() {
    activate(ROOT_POLICY)
    setTabs([ROOT_POLICY])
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
    setDraft(rename ? file : unique(tr('nouvelle-regle.mwg')))
    modal(rename ? 'Renommer le fichier' : 'Nouveau fichier')
  }
  function submitName(e) {
    e.preventDefault()
    let name = draft.trim()
    if (!name || /[\\/:*?"<>|]/.test(name)) return toast(tr('Choisissez un nom de fichier valide.'))
    if (!name.includes('.')) name += '.mwg'
    if (Object.hasOwn(files, name)) return toast(tr('Ce nom existe déjà.'))
    if (dialog === 'Nouveau fichier') return create(name)
    const all = Object.fromEntries(Object.entries(files).map(([k, v]) => [k === file ? name : k, v]))
    invalidate()
    if (points.has(file)) {
      const next = new Map(points)
      next.set(name, next.get(file))
      next.delete(file)
      setPoints(next)
    }
    updateFiles(all)
    setGroups(updateMembership(groups, file, name))
    setTabs(tabs.map((t) => (t === file ? name : t)))
    setFile(name)
    close()
  }
  function remove() {
    const rest = { ...files }
    delete rest[file]
    const next = rules.find((name) => name !== file)
    setFiles(rest)
    setGroups(updateMembership(groups, file))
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
    if (item.size > 512000) return toast(tr('Fichier trop volumineux (500 Ko maximum).'))
    try {
      create(item.name, await item.text())
    } catch {
      toast(tr('Lecture impossible.'))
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
    if (program.settings.length) checks.push(tr('objets de configuration du tenant'))
    if (checks.length) toast(tr('À vérifier avant déploiement · ') + checks.join(', '))
    const url = URL.createObjectURL(new Blob([src], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = isRoot ? 'Root Policy.mwg' : file
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  function go(line, col = 1, focusEditor = true, length = 0) {
    if (!line) return
    const v = editor.current,
      l = v.state.doc.line(Math.min(line, v.state.doc.lines))
    const head = Math.min(l.to, l.from + col - 1)
    v.dispatch({ selection: { anchor: Math.min(head + length, v.state.doc.length), head }, scrollIntoView: true })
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
    if (p !== 'Parcours') setFlowLocation(null)
    if (['Débogage', 'Watch', 'Parcours'].includes(p) && screenSmall()) {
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
      infoLog(() => tr('Validation locale réussie · ') + file, 'good'),
      infoLog(() => program.roots.length + tr(' instruction(s) à la racine · ') + warnings + tr(' avertissement(s)')),
    ])
    return true
  }
  function simulateNow() {
    advance(false)
  }
  function advance(single) {
    if (paused) return runSimulation(paused.target, single, paused)
    if (activeGroup) return simulateAll(activeGroup, single)
    if (validate()) runSimulation(program, single)
  }
  function stopDebug() {
    setResult(null)
    setStep(null)
    setMessages((old) => [...old, infoLog(() => tr('Simulation arrêtée.'))])
    panel('Console')
  }
  function simulateAll(group, single = false) {
    close()
    if (group && !group.members.length) return toast(tr('Ajoutez une règle au Ruleset.'))
    if (!group && !standalone.length) return toast(tr('Aucune règle autonome à simuler.'))
    const policy = group
      ? analyzePolicy(files, lists, parsed.current, configs, group)
      : analyzeStandalone(files, standalone, lists, parsed.current, configs)
    if (group && group !== activeGroup) setScope(group.name)
    if (!group) setScope(null)
    const issue = policy.issues.find((i) => i.severity === 'error')
    if (issue && !skippedTransaction(policy, ctx)) {
      setResult(null)
      panel('Problèmes')
      showLocation(issue.file || policy.file, issue.line, true, issue.column)
      toast(issue.message)
      return
    }
    if (group && group !== activeGroup && !group.members.includes(file)) showLocation(policy.file, 1, false)
    if (!group && activeGroup) showLocation(policy.file, 1, false)
    runSimulation(policy, single)
  }
  function runSimulation(target, single, session) {
    const r = execute(target, ctx, files, points, single, session, conditional)
    setResult(r)
    setFlowLocation(null)
    setMessages(output(r))
    if (r.session || session || single || watchOpen) {
      setStep(r.history.length - 1)
      panel(flowOpen ? 'Parcours' : watchOpen ? 'Watch' : 'Débogage')
      showLocation(r.file, r.line, false)
      return
    }
    setStep(null)
    if (flowOpen) return panel('Parcours')
    panel('Console')
    showRight(true)
    if (screenSmall()) showLeft(false)
  }
  function explorer() {
    showLeft(!left || focus || !!side)
    setSide(null)
    focusMode(false)
    if (screenSmall()) showRight(false)
  }
  function showSearch(item = null) {
    if (!item) {
      const state = editor.current.state
      const { from, to } = state.selection.main
      const selection = state.sliceDoc(from, to)
      if (selection && !selection.includes('\n')) setSearchOptions(old => ({ ...old, query: selection }))
    }
    toggle('')
    setSide({ item })
    showLeft(true)
    focusMode(false)
    if (screenSmall()) showRight(false)
  }
  function showTodos() {
    toggle('')
    setSide({ todos: true })
    showLeft(true)
    focusMode(false)
    if (screenSmall()) showRight(false)
  }
  function visit(row, remember = true, origin = editor.current.state.selection.main.head) {
    if (remember) {
      const line = editor.current.state.doc.lineAt(origin)
      backStack.current.push({ file, line: line.number, column: origin - line.from + 1, group: scope })
      if (backStack.current.length > 100) backStack.current.shift()
    }
    setScope(row.group ?? null)
    showLocation(row.file, row.line, true, row.column, row.to - row.from || 0)
    if (window.innerWidth <= 1070) showLeft(false)
  }
  function goBack() {
    const last = backStack.current.pop()
    if (last) visit(last, false)
  }
  function navigate(all = false, pos = editor.current.state.selection.main.head) {
    const item = symbolAt({ files, file, groups, activeGroup, lists, configs, cache: parsed.current }, pos)
    if (!item) return toast(tr('Aucun symbole identifiable à cet emplacement.'))
    if (all) return showSearch(item)
    if (item.kind === 'list') return manageLists(item.name)
    if (item.kind === 'config') return openResource('Configuration', item.name)
    if (item.kind === 'catalog') return openResource('Référence MOWGLI', item.name)
    const definitions = item.rows.filter(row => row.definition)
    if (!definitions.length) return toast(tr('Aucune définition trouvée dans le projet.'))
    if (definitions.length > 1) return showSearch(item)
    visit(definitions[0], true, pos)
  }
  const expandedSim = left && !!side?.sim
  function openSimulator(tab = 'request') {
    setSide({ sim: tab })
    showLeft(true)
    focusMode(false)
    if (screenSmall()) showRight(false)
  }
  function closeExpanded() {
    setSide(null)
    showLeft(window.innerWidth > 1070)
  }
  function toggleExpanded() {
    if (expandedSim && !focus) closeExpanded()
    else openSimulator()
  }
  function simulator() {
    if (expandedSim) {
      closeExpanded()
      showRight(true)
      focusMode(false)
      return
    }
    showRight(!right || focus)
    focusMode(false)
    if (screenSmall()) showLeft(false)
  }
  function renderSimulator() {
    return <Simulator
      tab={expandedSim ? side.sim : null}
      selectTab={openSimulator}
      configuredId={configs.find(config => config.id === cloudServiceId)?.value}
      chooseCategories={() => modal(categoryDialog)}
      chooseMedia={() => modal(mediaDialog)}
      chooseNetwork={target => modal(target === 'egress' ? 'IP partagée' : networkDialog)}
      editApp={app => {
        setEditingApp(app)
        modal(app ? editAppTitle : newAppTitle)
      }}
      ctx={ctx}
      setCtx={(c) => {
        invalidate()
        setCtx(c)
      }}
      result={validResult}
      go={() => inspect(validResult.history.length - 1)}
      close={expandedSim ? closeExpanded : simulator}
      run={simulateNow}
    />
  }
  const cmd = (fn) => () => {
    editor.current.focus()
    fn(editor.current)
  }
  const ref = () => openResource('Référence MOWGLI'),
    generator = () => modal('Générer une règle')
  const menus = {
    Fichier: [
      ['Nouveau fichier', () => requestName(), 'Alt+N'],
      [rulesetTitle + '…', () => editGroup(null)],
      ['Importer un fichier…', () => pick.current.click()],
      ['Enregistrer', save, 'Ctrl+S'],
      ['Exporter le fichier', download],
      [closeRuleTabsLabel, closeRuleTabs, '', !hasRuleTabs],
      ['Renommer…', () => requestName(true), '', isRoot],
      ['Supprimer…', () => modal('Supprimer le fichier'), '', isRoot || rules.length === 1],
      ['Importer un projet…', () => pickProject.current.click()],
      ['Exporter le projet…', () => modal(projectDialog)],
    ],
    Édition: [
      [tr('Annuler la modification'), cmd(undo), 'Ctrl+Z'],
      ['Rétablir', cmd(redo), 'Ctrl+Y'],
      ['Formater le document', formatDocument, 'Maj+Alt+F'],
      ['Documenter la routine', () => documentRoutine(), 'Maj+Alt+D', isRoot],
      ['Documenter toutes les routines du fichier', () => documentRoutine({ all: true }), '', isRoot],
      ['Rechercher', cmd(openSearchPanel), 'Ctrl+F'],
      ['Rechercher dans le projet', () => showSearch(), 'Ctrl+Maj+F'],
      ['Aller à la définition', () => navigate(), 'F12'],
      ['Trouver toutes les références', () => navigate(true), 'Maj+F12'],
      ['Position précédente', goBack, 'Alt+←'],
      ['Suggestions', cmd(startCompletion), 'Ctrl+Espace'],
      ['Basculer un point d’arrêt', toggleBreakpoint, 'F9'],
      ['Point d’arrêt conditionnel', () => editPoint(), 'Maj+F9', !conditional],
      ['Supprimer tous les points d’arrêt', () => setPoints(new Map()), '', !points.size],
      ['Pas à pas', () => advance(true), 'F10'],
      ['Continuer', simulateNow, 'F5', !paused],
      ['Arrêter', stopDebug, 'Maj+F5', !paused],
    ],
    Affichage: [
      ['Explorateur', explorer],
      ['TODO Tree', showTodos],
      [ROOT_POLICY, () => activate(ROOT_POLICY)],
      ['Configuration', manageConfigs],
      ['Listes SSE', () => manageLists(lists[0]?.id)],
      ['Simulateur', toggleExpanded],
      ...(watch ? [['Watch', () => inspect(stepIndex, 'Watch')]] : []),
      ['Parcours', () => panel('Parcours')],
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
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && ['f', 'd'].includes(e.key.toLowerCase())) {
        e.preventDefault()
        toggle('')
        if (e.key.toLowerCase() === 'f') formatDocument()
        else documentRoutine()
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        showSearch()
        return
      }
      if (e.key === 'F12' || (e.altKey && e.key === 'ArrowLeft' && backStack.current.length)) {
        e.preventDefault()
        toggle('')
        if (e.key === 'F12') navigate(e.shiftKey)
        else goBack()
        return
      }
      if (e.ctrlKey || e.metaKey) {
        const act = { s: save, Enter: simulateNow }[e.key]
        if (act) {
          e.preventDefault()
          act()
        }
      } else if (e.altKey && e.key === 'n') {
        e.preventDefault()
        requestName()
      } else if (e.key === 'F9' || e.key === 'F10' || (paused && e.key === 'F5')) {
        e.preventDefault()
        if (e.repeat) return
        toggle('')
        if (e.key === 'F9') e.shiftKey ? editPoint() : toggleBreakpoint()
        else if (e.key === 'F10') advance(true)
        else if (e.shiftKey) stopDebug()
        else simulateNow()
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
              {tr(name)}
              <small>{tr(kbd)}</small>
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
  function renderRule(row, group) {
    return (
      <RuleBranch
        key={row.file + ':' + (row.showName ? row.name : '')}
        row={row}
        group={group}
        selected={(r) => activeGroup === group && selectedRule(r)}
        select={(r) => selectRule(r, group)}
        context={(e, row, expand) => ruleMenu(e, { row, parentGroup: group }, expand)}
        change={changeHeader}
        drag={drag}
      />
    )
  }
  return (
    <div
      className={'app ' + (settings.theme === 'Clair' ? 'light' : '')}
      style={{ '--fontSize': settings.size + 'px' }}
      onMouseDown={(e) => {
        if (!e.target.closest('.menuWrap')) toggle('')
      }}
    >
      {menu === 'tabs' && target && (
        <div
          className="menuWrap dropdown ruleMenu"
          role="menu"
          aria-label={tr('Actions des onglets')}
          style={{
            width: 'min(286px, calc(100vw - 8px))',
            left: Math.max(4, Math.min(target.x, window.innerWidth - 290)),
            top: Math.max(4, Math.min(target.y, window.innerHeight - 50)),
          }}
        >
          <button autoFocus role="menuitem" disabled={!hasRuleTabs} onClick={closeRuleTabs}>
            <X size={16} /> {tr(closeRuleTabsLabel)}
          </button>
        </div>
      )}
      {menu === 'rule' && target && (
        <div
          className="menuWrap dropdown ruleMenu"
          role="menu"
          aria-label={target.standalone ? standaloneTitle : target.group ? tr('Actions du Ruleset') : tr('Actions de la règle')}
          style={{
            left: Math.max(4, Math.min(target.x, window.innerWidth - 246)),
            top: Math.max(4, Math.min(target.y, window.innerHeight - (target.standalone || target.row?.missing ? 50 : target.group ? 86 : 335))),
          }}
        >
          {target.row && !target.row.missing && (
            <RuleCriteria
              program={parsed.current.get(target.row.file)}
              row={target.row}
              change={changeHeader}
            />
          )}
          <button
            autoFocus
            role="menuitem"
            onClick={createFromMenu}
          >
            <FilePlus2 size={16} />
            {target.row?.missing ? tr('Créer la règle manquante') : tr(target.row ? childTitle : 'Créer une règle') + '…'}
          </button>
          {target.row && !target.row.missing && (
            <button role="menuitem" onClick={() => {
              requestDocs(target.row)
              activate(target.row.file, target.parentGroup?.name)
            }}>
              <FileText size={16} />
              {tr(target.row.ambiguous ? 'Documenter les routines' : 'Documenter la routine')}
            </button>
          )}
          {target.group && (
            <button
              role="menuitem"
              onClick={() => {
                toggle('')
                editGroup(target.group)
              }}
            >
              <Pencil size={16} /> {tr(editRulesetTitle)}…
            </button>
          )}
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
              <button onClick={() => toggle(menu === k ? '' : k)}>{tr(k)}</button>
              {dropdown(k, menus[k])}
            </div>
          ))}
        </nav>
        <div className="menuWrap compact">
          <Icon icon={Menu} title="Menu" onClick={() => toggle(menu ? '' : 'all')} />
          {dropdown('all', Object.values(menus).flat())}
        </div>
        <div className="spacer" />
        <button className="saved" title={tr('Enregistrement automatique dans ce navigateur')} onClick={save}>
          <CloudCheck size={17} />
          {saved ? tr('Enregistré') : tr('Non enregistré')}
        </button>
        <div className="tools">
          <button className="secondary gen" title={tr('Générer une règle')} onClick={generator}>
            <Sparkles />
            <span>{tr('Générer')}</span>
          </button>
          <button className="secondary" title={tr('Valider (F8)')} onClick={validate}>
            <CheckCheck />
            <span>{tr('Valider')}</span>
          </button>
          <button
            className="primary"
            title={
              paused ? tr('Continuer') + ' (F5)' : activeGroup
                ? tr('Simuler le Ruleset ') + activeGroup.name + tr(' (Ctrl+Entrée)')
                : tr('Simuler (Ctrl+Entrée)')
            }
            onClick={simulateNow}
          >
            <Play fill="currentColor" />
            <span>{paused ? tr('Continuer') : activeGroup ? tr('Simuler le Ruleset') : tr('Simuler')}</span>
          </button>
        </div>
      </header>
      <main>
        {!focus && (
          <div className="rail">
            <Icon icon={Files} title={tr('Explorateur')} active={left && !side} onClick={explorer} />
            <Icon icon={Search} title={tr('Rechercher dans le projet')} active={left && !!side && !side.todos && !expandedSim} onClick={() => showSearch()} />
            <Icon icon={ListTodo} title="TODO Tree" active={left && side?.todos} onClick={showTodos} />
            <Icon icon={Database} title={tr('Listes SSE')} onClick={() => manageLists(lists[0]?.id)} />
            <Icon icon={SlidersHorizontal} title="Configuration" onClick={manageConfigs} />
            <Icon icon={BookOpen} title={tr('Référence MOWGLI')} onClick={ref} />
            <Icon icon={FlaskConical} title={tr('Simulateur')} active={expandedSim} onClick={toggleExpanded} />
            <div className="spacer" />
            <Icon icon={Keyboard} title={tr('Raccourcis clavier')} onClick={() => modal('Raccourcis clavier')} />
            <Icon icon={Settings} title={tr('Paramètres')} onClick={() => modal('Paramètres')} />
          </div>
        )}
        {!focus && left && (
          <ExplorerPanel key={expandedSim ? 'simulation' : 'explorer'} expanded={expandedSim} simulatorOpen={right && !expandedSim}>
            {expandedSim ? renderSimulator() : side?.todos ? (
              <TodoTree files={files} programs={parsed.current} open={row => visit(row)}
                close={() => { setSide(null); editor.current.focus() }} />
            ) : side ? (
              <ProjectSearch files={files} mode={side} options={searchOptions} change={setSearchOptions}
                open={row => visit(row)} close={() => { setSide(null); editor.current.focus() }}
                search={() => showSearch()} />
            ) : <>
            <div className="explorerHead">
              {tr('Explorateur')}
              <div className="spacer" />
              <Icon icon={FilePlus2} title={tr('Nouveau fichier')} onClick={() => requestName()} />
              <div className="menuWrap">
                <Icon
                  title={tr('Actions sur le fichier')}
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
                title={tr('Déclarer les variables et listes globales')}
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
              <div className="row ruleFolder" {...drag.dropZone(null, expand)}>
                <button
                  className="folder"
                  title={tr('Clic droit pour créer une règle autonome.') + '\n' + tr('Déposer ici pour ajouter une règle à la fin de Standalone Rule')}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  onContextMenu={(e) => ruleMenu(e, { standalone: true }, expand)}
                  onClick={() => expand(!open)}
                >
                  {open ? <ChevronDown /> : <ChevronRight />}
                  {open ? <FolderOpen /> : <FolderClosed />}
                  {standaloneTitle}
                </button>
                <Icon
                  icon={Play}
                  title={tr('Simuler les règles autonomes')}
                  disabled={!standalone.length}
                  onClick={() => simulateAll()}
                />
              </div>
              {open && standalone.map((row) => renderRule(row))}
              <Rulesets
                dropZone={drag.dropZone}
                groups={groups}
                roots={includes.roots}
                edit={editGroup}
                create={(group, setExpanded) => {
                  setTarget({ group, setExpanded })
                  modal(memberTitle)
                }}
                context={(e, group, expand) => ruleMenu(e, { group }, expand)}
                toggle={(group) => saveGroup({ ...group, enabled: !group.enabled }, group)}
                run={simulateAll}
                active={activeGroup?.name}
                render={renderRule}
              />
            </div>
            <section className="resourceSection">
              <div className="row">
                <button className="sectionTitle" onClick={() => manageLists(lists[0]?.id)}>
                  <Database size={15} />
                  {tr('Listes SSE')}<span className="count">{lists.length}</span>
                </button>
                <div className="spacer" />
                <Icon icon={Plus} title={tr('Créer une liste')} onClick={() => manageLists()} />
              </div>
              {lists.length === 0 ? (
                <button className="startList" onClick={() => manageLists()}>
                  {tr('Créer une liste…')}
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
                {outline ? <ChevronDown /> : <ChevronRight />}{tr('Structure')}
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
              {tr('Référence MOWGLI')}
            </button>
            </>}
          </ExplorerPanel>
        )}
        <div className="center">
          <div className="tabbar">
            <div className="tabs" onContextMenu={(e) => openContextMenu(e, 'tabs')}>
              {tabs.map((t) => (
                <div className={'tab ' + (t === file ? 'current' : '')} key={t}>
                  <button title={t} onClick={() => activate(t)}>
                    {t === ROOT_POLICY ? <Globe2 /> : <FileCode2 />}
                    <span>{t}</span>
                  </button>
                  {tabs.length > 1 && <Icon icon={X} title={tr('Fermer ') + t} onClick={() => closeTab(t)} />}
                </div>
              ))}
            </div>
            <Icon icon={Plus} title={tr('Créer un fichier')} onClick={() => requestName()} />
            <div className="spacer" />
            <Icon
              icon={focus ? Minimize2 : Maximize2}
              title={tr('Mode concentration')}
              onClick={() => focusMode(!focus)}
            />
            <Icon icon={PanelRight} title={tr('Afficher ou masquer le simulateur')} onClick={simulator} />
          </div>
          <div className="crumbs">
            {isRoot ? (
              <>
                <Globe2 className="accent" />
                {tr('Variables et listes globales')}
                <div className="spacer" />
                <button className="rootList" onClick={() => manageLists(lists[0]?.id)}>
                  <Database />
                  {tr('Insérer une liste')}
                </button>
              </>
            ) : (
              <>
                {activeGroup ? 'Ruleset · ' + activeGroup.name : standaloneTitle}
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
            locale={locale}
            file={file}
            program={program}
            onChange={edit}
            onCursor={setCursor}
            editor={editor}
            cache={cache}
            lines={points.get(file)}
            togglePoint={toggleBreakpoint}
            conditional={conditional}
            editPoint={editPoint}
            debugStep={advanced && settings.inlineValues !== false && (debugOpen || paused) ? validResult?.history[stepIndex] : null}
            wrapLines={settings.wrap}
            indentSize={settings.indent ?? 4}
            errorLens={settings.errorLens !== false}
            onDefinition={pos => navigate(false, pos)}
            debugLine={highlighted?.file === file ? highlighted.line : 0}
          />
          {!focus && (
            <section
              className={'console ' + (!bottom ? 'collapsed' : debugOpen || flowOpen ? 'debugOpen' : '')}
              style={bottom && height ? { height } : undefined}
            >
              {bottom && <div className="drag" onPointerDown={resizePanel} />}
              <div className="consoleTabs">
                {['Console', 'Problèmes', 'Variables', 'Débogage', 'Parcours', ...(watch ? ['Watch'] : [])].map((p, i) => (
                  <button
                    key={p}
                    className={p === page ? 'selected' : ''}
                    onClick={() => (p === 'Débogage' || p === 'Watch' ? inspect(stepIndex, p) : panel(p))}
                  >
                    {i === 0 && <Terminal size={16} />}
                    {i === 3 && <Bug size={15} />}
                    {i === 4 && <Workflow size={15} />}
                    {p === 'Watch' && <Eye size={15} />}
                    {tr(p)}
                    {p === 'Watch' && !!watches.length && <span className="count">{watches.length}</span>}
                    {i === 1 && (
                      <span className={'count ' + (errors ? 'error' : '')}>{program.issues.length}</span>
                    )}
                    {i === 2 && !!variables?.length && (
                      <span className="count">{variables.length}</span>
                    )}
                  </button>
                ))}
                <div className="spacer" />
                {page === 'Console' && (
                  <Icon icon={Trash2} title={tr('Effacer la console')} onClick={() => setMessages([])} />
                )}
                <Icon
                  icon={bottom ? ChevronDown : ChevronUp}
                  title={tr('Réduire ou ouvrir la console')}
                  onClick={() => showBottom(!bottom)}
                />
              </div>
              {debugOpen && (
                <Debugger
                  result={validResult}
                  index={stepIndex}
                  watch={watch}
                  watchOpen={watchOpen}
                  select={i => inspect(i, watchOpen ? 'Watch' : 'Débogage')}
                  simulate={simulateNow}
                  stepForward={() => advance(true)}
                  stop={stopDebug}
                />
              )}
              {flowOpen && (
                <RuleFlow
                  result={validResult}
                  simulate={simulateNow}
                  visit={visitRule}
                  inspect={inspect}
                  step={step}
                  stepForward={() => advance(true)}
                  stop={stopDebug}
                />
              )}
              {bottom && !debugOpen && !flowOpen && (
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
                            title={m.step != null ? tr('Examiner cette étape') : undefined}
                            onClick={() =>
                              m.step != null && validResult ? inspect(m.step) : showLocation(m.file, m.line)
                            }
                          >
                            <time>{m.time}</time>
                            <I />
                            <span>{typeof m.message === 'function' ? m.message() : m.message}</span>
                            {!!m.line && (
                              <small>
                                {m.file && m.file !== file && m.file + ' · '}{tr('L.')} {m.line}
                              </small>
                            )}
                          </button>
                        )
                      })
                    ) : (
                      <p>{tr('Console vide.')}</p>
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
                            {a.file && a.file + ' · '}{tr('L.')} {a.line} · Col. {a.column}
                          </small>
                        </button>
                      ))
                    ) : (
                      <p className="good">{tr('Aucun problème détecté par le validateur local.')}</p>
                    ))}
                  {page === 'Variables' &&
                    (variables?.length ? (
                      variables.map((v) => (
                        <div className="log variable" key={variableKey(v)}>
                          <WatchButton watch={watch} variable={v} />
                          <b>{v.name}</b>
                          <VariableType variable={v} />
                          <span>{v.value}</span>
                        </div>
                      ))
                    ) : (
                      <p>{validResult ? tr('Aucune variable en cours.') : tr('Aucune variable à afficher. Lancez une simulation.')}</p>
                    ))}
                </div>
              )}
            </section>
          )}
        </div>
        {!focus && right && !expandedSim && renderSimulator()}
      </main>
      <footer>
        <button onClick={() => panel('Problèmes')} className={errors ? 'error' : warnings ? 'warn' : 'good'}>
          {errors ? <CircleX /> : warnings ? <TriangleAlert /> : <CircleCheck />}
          {errors
            ? errors + (errors === 1 ? tr(' erreur') : tr(' erreurs'))
            : warnings
              ? warnings + (warnings === 1 ? tr(' avertissement') : tr(' avertissements'))
              : tr('Aucune erreur')}
        </button>
        <span className="local">
          <HardDrive />
          Local
        </span>
        <div className="spacer" />
        <span>
          Ln {cursor[0]}, Col {cursor[1]}
        </span>
        <span className="extras">{tr('Espaces : ')}{settings.indent ?? 4}</span>
        <span className="extras">UTF-8</span>
        <button onClick={ref}>
          <CodeXml />
          MOWGLI
        </button>
        <Icon
          title={tr('Panneau inférieur')}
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
          initial={resourceName}
          configs={configs}
          commit={(next) => commitResources('configs', next)}
          close={close}
          insert={insert}
        />
      )}
      {dialog === projectDialog && (
        <ProjectTransfer current={latest.current} source={incoming} replace={replace} close={close} />
      )}
      {dialog === 'Point d’arrêt conditionnel' && (
        <ConditionForm line={conditionLine} program={program} lines={points.get(file)}
          save={savePoint} remove={() => savePoint()} close={close} />
      )}
      {dialog && !['Listes SSE', 'Configuration', projectDialog, 'Point d’arrêt conditionnel'].includes(dialog) && (
        <Modal
          title={tr(dialog)}
          close={close}
          wide={[
            newAppTitle,
            editAppTitle,
            'Générer une règle',
            'Référence MOWGLI',
            rulesetTitle,
            editRulesetTitle,
            memberTitle,
            standaloneRuleTitle,
          ].includes(dialog)}
        >
          {dialog === rulesetTitle || dialog === editRulesetTitle ? (
            <RulesetForm
              initial={editingGroup}
              groups={groups}
              roots={includes.roots}
              save={saveGroup}
              close={close}
            />
          ) : dialog === newAppTitle || dialog === editAppTitle ? (
            <PrivateAppEditor initial={editingApp} data={ctx.uce} configs={configs} close={close} apply={uce => {
              invalidate()
              setCtx({ ...ctx, uce })
              close()
            }} />
          ) : dialog === networkDialog || dialog === 'IP partagée' ? (
            <NetworkEditor ctx={ctx} initialTab={dialog === 'IP partagée' ? 1 : 0} close={close} apply={next => {
              invalidate()
              setCtx(next)
              close()
            }} />
          ) : dialog === mediaDialog ? (
            <SimulationMedia ctx={ctx} lists={lists} close={close} apply={next => {
              invalidate()
              setCtx(next)
              close()
            }} />
          ) : dialog === categoryDialog ? (
            <SimulationCategories
              ctx={ctx}
              lists={lists}
              close={close}
              apply={(next) => {
                invalidate()
                setCtx(next)
                close()
              }}
            />
          ) : dialog === memberTitle || dialog === standaloneRuleTitle ? (
            <MemberForm group={target.group} programs={parsed.current} save={saveNewRule} close={close} />
          ) : dialog === childTitle ? (
            <ChildRuleForm
              programs={target.programs ?? parsed.current}
              row={target.row}
              active={target.row.file === file ? currentRoutine?.name : undefined}
              save={saveNewRule}
              close={close}
            />
          ) : dialog === 'Générer une règle' ? (
            <Generator insert={isRoot ? null : insert} create={create} />
          ) : dialog === 'Référence MOWGLI' ? (
            <Library insert={insert} initial={resourceName} />
          ) : (
            <div className="modalBody">
              {['Nouveau fichier', 'Renommer le fichier'].includes(dialog) && (
                <form onSubmit={submitName}>
                  <label>
                    {tr('Nom du fichier')}
                    <input
                      autoFocus
                      onFocus={(e) => e.target.select()}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  </label>
                  <div className="actions">
                    <button className="primary">{dialog === 'Nouveau fichier' ? tr('Créer') : tr('Renommer')}</button>
                  </div>
                </form>
              )}
              {dialog === 'Supprimer le fichier' && (
                <>
                  <p>{tr('Supprimer définitivement')} {file} {tr('du navigateur ?')}</p>
                  <div className="actions">
                    <button className="secondary" onClick={close}>
                      {tr('Annuler')}
                    </button>
                    <button className="secondary error" onClick={remove}>
                      {tr('Supprimer')}
                    </button>
                  </div>
                </>
              )}
              {dialog === 'Paramètres' && (
                <>
                  <label>
                    {tr('Langue')}
                    <Select
                      options={Object.keys(languages)}
                      labelFor={(code) => languages[code]}
                      value={locale}
                      onChange={chooseLanguage}
                    />
                  </label>
                  <label>
                    {tr('Apparence')}
                    <Select
                      labelFor={tr}
                      options={['Sombre', 'Clair']}
                      value={settings.theme}
                      onChange={(theme) => configure({ ...settings, theme })}
                    />
                  </label>
                  <label>
                    {tr('Taille du code')}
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
                    {tr('Retour automatique à la ligne')}
                  </label>
                  <label>
                    {tr('Indentation')}
                    <Select options={indentSizes} value={settings.indent ?? 4}
                      labelFor={n => n + tr(' espaces')} onChange={n => configure({ ...settings, indent: Number(n) })} />
                  </label>
                  <label className="check">
                    <input type="checkbox" checked={!!settings.formatOnSave}
                      onChange={e => configure({ ...settings, formatOnSave: e.target.checked })} />
                    {tr('Formater à l’enregistrement (Ctrl+S)')}
                  </label>
                  <label className="check">
                    <input type="checkbox" checked={settings.errorLens !== false}
                      onChange={e => configure({ ...settings, errorLens: e.target.checked })} />
                    {tr('Error Lens · Diagnostics en fin de ligne')}
                  </label>
                  <DebugPreferences settings={settings} configure={configure} />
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
                      {tr(a)}
                      <div className="spacer" />
                      <kbd>{tr(b)}</kbd>
                    </div>
                  ))}
              {dialog === 'À propos' && (
                <>
                  <b>Mowgli Studio · 0.36.0</b>
                  <p>
                    {tr('IDE indépendant pour le langage de politique Skyhigh SSE. Les fichiers et les paramètres sont enregistrés dans ce navigateur. Utilisez Fichier → Exporter le projet pour les partager ou les sauvegarder.')}
                  </p>
                  <p>
                    {tr('La simulation initialise les variables de Root Policy puis exécute le fichier actif ou les règles du Ruleset dans l’ordre. CALL exécute une routine immédiatement. INCLUDE lance les règles enfants en fin de routine. Les services distants et réglages du tenant ne sont pas exécutés. Vérifiez vos règles dans un environnement de test Skyhigh avant déploiement.')}
                  </p>
                  <button className="secondary" onClick={ref}>
                    {tr('Consulter la référence')}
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
          {lastMove.current?.after.files === files && lastMove.current.after.groups === groups && (
            <button className="textBtn" onClick={() => applyMove(lastMove.current.before, true)}>
              {tr('Annuler le déplacement')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
