import { tr } from './i18n.js'
import React, { useState, useEffect, useRef } from 'react'
import {
  Database,
  Plus,
  Search,
  Trash2,
  ArrowDownToLine,
  Check,
  Save,
  Braces,
  List,
  Upload,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { CsvImport } from './CsvImport.jsx'
import { CategoryPicker } from './CategoryPicker.jsx'
import { mediaLabel, mediaSelection } from './mediaCatalog.js'
import { exportCsv } from './listCsv.js'
import { Icon, Select, Modal } from './panels.jsx'
import { listTypes, usages, listID, makeList, listCollision } from './lists.js'
import { index } from './catalog.js'

const emptyPair = () => ['', '']
const pageSize = 50
function draftFor(list) {
  const map = list?.kind === 'MAP'
  return {
    name: list?.name || '',
    kind: list?.kind || 'STRING',
    content: !map && list ? list.values.join('\n') : '',
    otherContent: {},
    mediaKeys: list?.mediaKeys,
    pairs: map && list.values.length ? list.values : [emptyPair()],
  }
}

export function ListManager({ lists, initial, commit, insert, close }) {
  const first = lists.find((l) => l.id === initial)
  const [selected, select] = useState(first?.id)
  const [draft, setDraft] = useState(() => draftFor(first))
  const [filter, search] = useState('')
  const [error, setError] = useState('')
  const [deleting, confirmDelete] = useState(false)
  const [saved, setSaved] = useState(false)
  const [csvFile, setCsvFile] = useState(null)
  const [imported, setImported] = useState(null)
  const [page, setPage] = useState(0)
  const picker = useRef(null)
  const rowsRef = useRef(null)
  const current = lists.find((l) => l.id === selected)
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftFor(current))
  const { name, kind, pairs, content } = draft
  const spec = listTypes.get(kind)
  const hasOtherContent = Object.keys(draft.otherContent).length > 0
  const lastPage = Math.floor((pairs.length - 1) / pageSize)
  const activePage = Math.min(page, lastPage)
  const offset = activePage * pageSize
  useEffect(() => {
    if (rowsRef.current) rowsRef.current.scrollTop = 0
  }, [activePage])
  const unchanged = current?.name === name
  const listId = unchanged ? current.id : listID(name)
  const collides = !unchanged && listCollision(lists, listId, selected)
  const length =
    kind === 'MAP'
      ? pairs.filter(([k, v]) => k || v).length
      : content.split('\n').filter((s) => s.trim()).length
  const filtered = lists.filter((l) =>
    [l.name, l.id, l.kind].some((s) => s.toLowerCase().includes(filter.toLowerCase())),
  )
  function change(data) {
    setImported(null)
    setDraft({ ...draft, ...data })
    setSaved(false)
    setError('')
    confirmDelete(false)
  }
  function mayLeave() {
    return !dirty || window.confirm(tr('Abandonner les modifications non enregistrées de cette liste ?'))
  }
  function changeKind(next) {
    // Garder un brouillon distinct pour chaque catalogue et pour la saisie libre.
    const section = (type) => type === 'Category' || type === 'MediaType' ? type : 'free'
    if (section(next) === section(kind)) return change({ kind: next })
    const otherContent = { ...draft.otherContent }
    if (content) otherContent[section(kind)] = content
    const restored = otherContent[section(next)] ?? ''
    delete otherContent[section(next)]
    change({ kind: next, content: restored, otherContent })
  }
  function open(list, force = false) {
    if (!force && !mayLeave()) return
    setPage(0)
    setImported(null)
    setCsvFile(null)
    select(list?.id)
    setDraft(draftFor(list))
    setSaved(false)
    setError('')
    confirmDelete(false)
  }
  function updatePair(i, col, value) {
    change({ pairs: pairs.map((pair, j) => (i === j ? pair.map((v, k) => (col === k ? value : v)) : pair)) })
  }
  function store() {
    try {
      const list = makeList(draft, lists, selected)
      const next = current ? lists.map((l) => (l === current ? list : l)) : [...lists, list]
      commit(next)
      open(list, true)
      search('')
      setSaved(true)
    } catch (e) {
      setError(e.message)
    }
  }
  function remove() {
    try {
      const next = lists.filter((l) => l !== current)
      commit(next)
      open(next[0], true)
    } catch (e) {
      setError(e.message)
    }
  }
  function chooseCsv(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setCsvFile(file)
    setError('')
    confirmDelete(false)
  }
  function applyCsv(data, count) {
    setPage(0)
    change(data)
    setCsvFile(null)
    setImported(count)
  }
  function downloadCsv() {
    try {
      const list = makeList(draft, lists, selected)
      const csv = exportCsv(list)
      const link = document.createElement('a')
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      link.href = url
      link.download = list.id + '.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }
  function leave() {
    if (csvFile) {
      setCsvFile(null)
      return
    }
    if (mayLeave()) close()
  }
  useEffect(() => {
    function escape(event) {
      if (event.key === 'Escape') leave()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  })
  return (
    <Modal title={tr('Listes SSE')} wide close={leave}>
      <div className="listManager">
        <div className="listNav">
          <button className="secondary full" onClick={() => open()}>
            <Plus />
            {tr('Nouvelle liste')}
          </button>
          <span className="input">
            <Search size={14} />
            <input
              aria-label={tr('Rechercher une liste')}
              placeholder={tr('Rechercher…')}
              value={filter}
              onChange={(e) => search(e.target.value)}
            />
          </span>
          <div className="resourceList">
            {filtered.map((l) => (
              <button
                key={l.id}
                className={selected === l.id ? 'active' : ''}
                onClick={() => open(l)}
                title={l.id}
              >
                {l.kind === 'MAP' ? <Braces size={16} /> : <List size={16} />}
                <span>
                  {l.name}
                  <small>
                    {l.kind} · {l.values.length}
                  </small>
                </span>
              </button>
            ))}
            {!filtered.length && (
              <p>
                {lists.length
                  ? tr('Aucun résultat')
                  : tr('Les listes enregistrées ici seront disponibles dans tous les fichiers de ce navigateur.')}
              </p>
            )}
          </div>
        </div>
        <input
          hidden
          ref={picker}
          aria-label={tr('Fichier CSV')}
          type="file"
          accept=".csv,text/csv"
          onChange={chooseCsv}
        />
        {csvFile ? (
          <CsvImport
            file={csvFile}
            draft={draft}
            canChooseType={!current && !length && !hasOtherContent}
            apply={applyCsv}
            cancel={() => setCsvFile(null)}
          />
        ) : (
          <div className="listForm">
            <div className="row">
              <Database size={16} className="accent" />
              <b>{current ? tr('Modifier la liste') : tr('Créer une liste')}</b>
              <div className="spacer" />
              {saved && (
                <span className="good savedList">
                  <Check size={14} />
                  {tr('Enregistrée')}
                </span>
              )}
              {current && (
                <Icon icon={Trash2} title={tr('Supprimer la liste')} onClick={() => confirmDelete(true)} />
              )}
            </div>
            {deleting && (
              <div className="removeList">
                <p>{tr('Supprimer «')} {current.name} {tr('» ? Les références dans le code resteront inchangées.')}</p>
                <button className="secondary" onClick={() => confirmDelete(false)}>
                  {tr('Annuler')}
                </button>
                <button className="secondary error" onClick={remove}>
                  {tr('Supprimer')}
                </button>
              </div>
            )}
            <div className="listMeta">
              <label>
                {tr('Nom de la liste')}
                <input
                  autoFocus
                  spellCheck={false}
                  placeholder={tr('Ex. Domaines bloqués')}
                  value={name}
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>
              <label>
                Type
                <Select value={kind} options={[...listTypes.keys()]} onChange={changeKind} />
              </label>
            </div>
            <div className="listID">
              <span>ID</span>
              <code>{listId || '—'}</code>
              <code>{spec.type}</code>
            </div>
            {name && !listId && (
              <small className="error">{tr('Ajoutez une lettre de A à Z, un chiffre ou un underscore.')}</small>
            )}
            {unchanged && listId !== listID(name) && (
              <small className="warn">
                {tr('Ancien ID conservé pour éviter un conflit. Renommez la liste pour générer un nouvel ID.')}
              </small>
            )}
            {collides && (
              <span role="alert" className="error">
                {tr('L’ID «')} {listId} {tr('» est déjà utilisé.')}
              </span>
            )}
            {hasOtherContent && (
              <small className="warn">
                {tr('Les autres saisies sont mises de côté. Revenez au type correspondant pour les retrouver avant d’enregistrer.')}
              </small>
            )}
            {current && listId !== current.id && (
              <small className="warn">{tr('Le nouvel ID devra être reporté dans les règles existantes.')}</small>
            )}
            <div className="csvTools">
              <button type="button" className="secondary" onClick={() => picker.current.click()}>
                <Upload />
                {tr('Importer CSV')}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={!listId || collides}
                title={tr('Télécharger les valeurs affichées au format CSV')}
                onClick={downloadCsv}
              >
                <Download />
                {tr('Exporter CSV')}
              </button>
            </div>
            {imported !== null && (
              <small role="status" className="good">
                {imported} {imported === 1 ? tr('entrée importée') : tr('entrées importées')}.{' '}
                {dirty ? tr('Enregistrez pour conserver les modifications.') : tr('Contenu inchangé.')}
              </small>
            )}
            {kind === 'MediaType' ? (
              <CategoryPicker
                key={'media-' + selected}
                media
                values={mediaSelection(content ? content.split('\n') : [], draft.mediaKeys)}
                onChange={(keys) => change({
                  content: keys.map(mediaLabel).join('\n'),
                  mediaKeys: keys.map((key) => typeof key === 'number' ? key : null),
                })}
              />
            ) : kind === 'Category' ? (
              <CategoryPicker
                key={'category-' + selected}
                values={content ? content.split('\n') : []}
                onChange={(values) => change({ content: values.join('\n') })}
              />
            ) : kind === 'MAP' ? (
              <div className="pairEditor">
                <div className="row">
                  <b>{tr('Dictionnaire')}</b>
                  <span className="count">{length}</span>
                  <div className="spacer" />
                  <button
                    className="textBtn"
                    onClick={() => {
                      change({ pairs: [...pairs, emptyPair()] })
                      setPage(Math.floor(pairs.length / pageSize))
                      requestAnimationFrame(() => {
                        const el = rowsRef.current
                        if (el) el.scrollTop = el.scrollHeight
                      })
                    }}
                  >
                    <Plus />
                    {tr('Ajouter une entrée')}
                  </button>
                </div>
                <div className="mapRows" ref={rowsRef}>
                  {pairs.slice(offset, offset + pageSize).map(([k, v], j) => {
                    const i = offset + j
                    return (
                      <div className="row" key={i}>
                        <textarea
                          rows={1}
                          aria-label={tr('Clé ') + (i + 1)}
                          placeholder={tr('Clé unique')}
                          value={k}
                          onChange={(e) => updatePair(i, 0, e.target.value)}
                        />
                        <textarea
                          rows={1}
                          aria-label={tr('Valeur ') + (i + 1)}
                          placeholder={tr('Valeur')}
                          value={v}
                          onChange={(e) => updatePair(i, 1, e.target.value)}
                        />
                        <Icon
                          icon={Trash2}
                          title={tr('Retirer la ligne ') + (i + 1)}
                          onClick={() =>
                            change({
                              pairs: pairs.length === 1 ? [emptyPair()] : pairs.filter((_, j) => i !== j),
                            })
                          }
                        />
                      </div>
                    )
                  })}
                </div>
                {lastPage > 0 && (
                  <div className="row csvPages">
                    <Icon
                      icon={ChevronLeft}
                      title={tr('Page précédente')}
                      disabled={!activePage}
                      onClick={() => setPage(activePage - 1)}
                    />
                    <small>
                      Page {activePage + 1} / {lastPage + 1}
                    </small>
                    <Icon
                      icon={ChevronRight}
                      title={tr('Page suivante')}
                      disabled={activePage === lastPage}
                      onClick={() => setPage(activePage + 1)}
                    />
                  </div>
                )}
              </div>
            ) : (
              <label>
                <span className="row">
                  {tr('Valeurs')} <span className="count">{length}</span>
                  <div className="spacer" />
                  <small>{tr('Une valeur par ligne')}</small>
                </span>
                <textarea
                  spellCheck={false}
                  aria-label={tr('Valeurs de la liste')}
                  placeholder={tr(spec.placeholder)}
                  value={content}
                  onChange={(e) => change({ content: e.target.value })}
                />
              </label>
            )}
            {kind === 'IPRANGE' && (
              <small>{tr('IPv4 ou IPv6 au format CIDR, adresse seule ou plage début-fin.')}</small>
            )}
            {kind === 'REGEX' && (
              <small>{tr('La simulation utilise la syntaxe RE2 et compare la chaîne entière.')}</small>
            )}
            {kind === 'SMARTMATCH' && (
              <small>{tr('Simulation locale sur l’hôte, le chemin ou l’URL. Utilisez * comme joker.')}</small>
            )}
            {error && (
              <span role="alert" className="error">
                {error}
              </span>
            )}
            <div className="actions">
              {dirty && (
                <button className="secondary" onClick={() => open(current, true)}>
                  {tr('Annuler')}
                </button>
              )}
              <button
                className="primary"
                onClick={store}
                disabled={collides || !listId || (!!current && !dirty)}
              >
                <Save />
                {tr('Enregistrer')}
              </button>
            </div>
            {current && !dirty && (
              <div className="usages">
                <div className="sectionTitle">{tr('Insérer dans le code')}</div>
                {usages(current).map(([label, expr]) => {
                  const local = expr.includes('(') && index.get(expr.split('(')[0])?.[0]?.builtin
                  return (
                    <button
                      key={label}
                      title={tr('Insérer · ') + expr}
                      onClick={() => insert(expr, label === 'Déclaration')}
                    >
                      <span>
                        {tr(label)}
                        {local && <small>Studio</small>}
                      </span>
                      <code>{expr}</code>
                      <ArrowDownToLine size={15} />
                    </button>
                  )
                })}
                {(kind === 'MAP' || kind === 'SMARTMATCH') && (
                  <small>{tr('Les appels marqués Studio sont des extensions locales.')}</small>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
