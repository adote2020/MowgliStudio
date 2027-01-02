import { tr } from './i18n.js'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import { azureType, exampleDirectory, formatDirectory, parseDirectory, userKey } from './azureDirectory.js'
import { SlidersHorizontal, Plus, Search, Save, Trash2, ArrowDownToLine, RotateCcw } from 'lucide-react'
import { Modal, Icon, Select } from './panels.jsx'
import { applicationType, cloudServiceId, configDescription, configId, configUses, makeConfig, defaultConfigs, settingTypes, internal } from './configuration.js'
import './configuration.css'
import { exampleTransfers, transferType } from './fileTransfers.js'
import { mediaGroups, mediaLabel } from './mediaCatalog.js'

const transferMedia = [...new Set(mediaGroups.flatMap(([, keys]) => keys.map(mediaLabel)))].sort()

function Transfers({ rows = [], change }) {
  function edit(i, field, value) {
    change(rows.map((item, index) => i === index ? { ...item, [field]: value } : item))
  }
  return (
    <section className="transferEditor">
      <div className="row">
        <b>{tr('Transferts de fichiers')} · {rows.length}</b>
        <div className="spacer" />
        {!rows.length && <button type="button" className="accent" onClick={() => change(exampleTransfers)}>
          {tr('Insérer un exemple')}
        </button>}
      </div>
      <small>{tr('Associez un domaine à un type de média. Utilisez *.example.org pour les sous-domaines ou * pour tous les domaines.')}</small>
      <datalist id="transferTypes">
        {transferMedia.map(type => <option value={type} key={type} />)}
      </datalist>
      {!!rows.length && <div className="transferRows">
        <div><b>{tr('Domaine')}</b><b>{tr('Type de média')}</b></div>
        {rows.map((entry, i) => (
          <div key={i}>
            <input required spellCheck="false" aria-label={tr('Domaine') + ' ' + (i + 1)}
              placeholder="files.example.org" value={entry.domain}
              onChange={event => edit(i, 'domain', event.target.value)} />
            <input required spellCheck="false" aria-label={tr('Type de média') + ' ' + (i + 1)}
              placeholder="application/pdf" value={entry.mediaType} list="transferTypes"
              onChange={event => edit(i, 'mediaType', event.target.value)} />
            <Icon type="button" title={tr('Supprimer') + ' · ' + (i + 1)} icon={Trash2}
              onClick={() => change(rows.filter((_, n) => n !== i))} />
          </div>
        ))}
      </div>}
      <button type="button" className="secondary" disabled={rows.length >= 1000}
        onClick={() => change([...rows, { domain: '', mediaType: '' }])}>
        <Plus />{tr('Ajouter une entrée')}
      </button>
      <code>Contains(…, MWG.Host(MWG.Url()), MediaType.Ensured())</code>
    </section>
  )
}

const empty = { id: '', type: internal, description: '' }

export function ConfigurationManager({ configs, commit, close, insert, initial }) {
  const first = configs.find(c => c.id === initial) ?? configs[0]
  const [selected, select] = useState(first?.id)
  const [draft, setDraft] = useState(first || empty)
  const [filter, search] = useState('')
  const [error, setError] = useState('')
  const [deleting, confirmDelete] = useState(false)
  const current = configs.find((c) => c.id === selected)
  const [json, setJson] = useState(null)
  const editor = useRef(null)
  const azure = draft.type === azureType
  const application = draft.type === applicationType
  const savedJson = useMemo(() => azure ? formatDirectory(draft.azureGroups ?? exampleDirectory) : '',
    [azure, draft.azureGroups])
  const text = json ?? savedJson
  const directory = useMemo(() => {
    if (!azure) return null
    try {
      return { data: parseDirectory(text) }
    } catch (err) {
      return { error: err.message }
    }
  }, [azure, text])
  const dirty = (azure && text !== savedJson) || JSON.stringify(draft) !== JSON.stringify(current || empty)
  const preset = defaultConfigs.find((c) => c.id === selected && c.type === current?.type)
  const missing = defaultConfigs.filter((c) => !configs.some((a) => a.id === c.id))
  const visible = configs.filter((c) =>
    [c.id, c.type, configDescription(c), c.resource, c.value].join(' ').toLowerCase().includes(filter.trim().toLowerCase()),
  )
  function abandon() {
    return !dirty || window.confirm(tr('Abandonner les modifications non enregistrées de cet objet ?'))
  }
  function leave() {
    if (abandon()) close()
  }
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') deleting ? confirmDelete(false) : leave()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  function open(c) {
    setJson(null)
    confirmDelete(false)
    setError('')
    select(c?.id)
    setDraft(c || empty)
  }
  function update(change) {
    setError('')
    setDraft({ ...draft, ...change })
  }
  function changeType(type) {
    let id = draft.id
    if (type === applicationType && !id.trim() && !configs.some((c) => c.id === cloudServiceId))
      id = cloudServiceId
    if (application && type !== applicationType && id === cloudServiceId && !current) id = ''
    if (type === transferType && !id.trim() && !configs.some(c => c.id === 'MWG.FileTransfers'))
      id = 'MWG.FileTransfers'
    update({ type, id })
  }
  function addUser() {
    const names = new Set(Object.keys(directory.data).map(userKey))
    const base = tr('nouvel.utilisateur')
    let name = base
    for (let n = 2; names.has(name); n++) name = base + n
    const next = formatDirectory({ ...directory.data, [name]: [] })
    setJson(next)
    const start = next.lastIndexOf(JSON.stringify(name)) + 1
    requestAnimationFrame(() => {
      if (!editor.current) return
      editor.current.focus()
      editor.current.setSelectionRange(start, start + name.length)
      editor.current.scrollTop = editor.current.scrollHeight
    })
  }
  function save(e) {
    e.preventDefault()
    if (directory?.error) return
    try {
      const item = makeConfig(azure ? { ...draft, azureGroups: directory.data } : draft, configs, selected)
      commit(current ? configs.map((c) => (c === current ? item : c)) : [item, ...configs])
      search('')
      open(item)
    } catch (err) {
      setError(err.message)
    }
  }
  function remove() {
    const next = configs.filter((c) => c !== current)
    try {
      commit(next)
      open(next[0])
    } catch (err) {
      setError(err.message)
    }
  }
  function restore() {
    if (!abandon()) return
    try {
      commit([...configs, ...missing])
      search('')
      open(missing[0])
    } catch (err) {
      setError(err.message)
    }
  }
  const uses = current ? configUses(current) : []
  const sample = uses.find(s => s.name === 'Contains' && s.args[2] === 'VECTOR<MediaType>') ||
    uses.find((s) => s.name === 'MWG.UrlCategories' && s.args.length === 1) || uses[0]
  return (
    <Modal title="Configuration" close={leave}>
      <div className="listManager configManager">
        <div className="listNav">
          <button
            className="secondary full"
            onClick={() => {
              if (abandon()) {
                search('')
                open()
              }
            }}
          >
            <Plus />
            {tr('Nouvel objet')}
          </button>
          <span className="input">
            <Search size={16} />
            <input
              aria-label={tr('Rechercher un objet')}
              placeholder={tr('Nom, type, moteur…')}
              value={filter}
              onChange={(e) => search(e.target.value)}
            />
          </span>
          <small>
            {visible.length} {tr('objet(s) sur')} {configs.length}
          </small>
          <div className="resourceList">
            {visible.map((c) => (
              <button
                key={c.id}
                title={c.id + ' · ' + configDescription(c)}
                className={selected === c.id ? 'active' : ''}
                onClick={() => {
                  if (abandon()) open(c)
                }}
              >
                <SlidersHorizontal size={15} />
                <span>
                  {c.id.slice(4)}
                  <small>{c.type === applicationType ? c.value : configDescription(c) || c.type}</small>
                </span>
              </button>
            ))}
            {!visible.length && <p>{tr('Aucun objet trouvé.')}</p>}
          </div>
          {!!missing.length && (
            <button className="secondary full" onClick={restore}>
              <RotateCcw />
              {tr('Rétablir les modèles absents (')}{missing.length})
            </button>
          )}
        </div>
        <form className="listForm configForm" onSubmit={save}>
          <div className="row">
            <b>
              {current
                ? preset
                  ? preset.resource
                    ? tr('Exemple Skyhigh')
                    : tr('Modèle local')
                  : tr('Objet du projet')
                : tr('Nouvel objet')}
            </b>
            <div className="spacer" />
            {current && <Icon icon={Trash2} title={tr('Supprimer l’objet')} onClick={() => confirmDelete(true)} />}
          </div>
          {deleting && (
            <div className="removeList">
              <p>{tr('Supprimer')} {selected} {tr('? Les références dans le code resteront inchangées.')}</p>
              <button type="button" className="secondary" onClick={() => confirmDelete(false)}>
                {tr('Annuler')}
              </button>
              <button type="button" className="primary" onClick={remove}>
                {tr('Supprimer')}
              </button>
            </div>
          )}
          <label>
            {tr('Identifiant MOWGLI')}
            <input
              required
              spellCheck="false"
              placeholder={application ? 'MWG.DemoApp' : tr('MWG.MonMoteur')}
              value={draft.id}
              onChange={(e) => update({ id: e.target.value })}
            />
          </label>
          <label>
            {tr('Type Skyhigh')}
            <Select value={draft.type} options={settingTypes} onChange={changeType} />
          </label>
          {application && (
            <>
              <label>
                {tr('Valeur STRING')}
                <input
                  type="text"
                  required
                  spellCheck="false"
                  placeholder="00123"
                  value={draft.value ?? ''}
                  onChange={(e) => update({ value: e.target.value })}
                />
              </label>
              <small>{tr('Pour simuler MWG.CloudServiceID(), utilisez l’identifiant MWG.CloudServiceID.')}</small>
            </>
          )}
          <label>
            Description
            <input
              value={configDescription(draft)}
              placeholder={tr('Usage de l’objet')}
              onChange={(e) => update({ description: e.target.value })}
            />
          </label>
          {draft.type === transferType &&
            <Transfers rows={draft.transfers} change={transfers => update({ transfers })} />}
          {azure && (
            <section className="azureDirectory">
              <div className="row">
                <label htmlFor="azureGroups">{tr('Annuaire Azure AD local (JSON)')}</label>
                <div className="spacer" />
                <button type="button" className="accent" disabled={!!directory.error} onClick={addUser}>
                  <Plus size={14} /> {tr('Ajouter un utilisateur')}
                </button>
              </div>
              <textarea
                ref={editor}
                id="azureGroups"
                spellCheck={false}
                aria-describedby="azureHint"
                aria-invalid={!!directory.error}
                value={text}
                onChange={(e) => {
                  setError('')
                  setJson(e.target.value)
                }}
              />
              {directory.error && <small role="alert" className="error">{directory.error}</small>}
              <small id="azureHint">
                {tr('Chaque nom est associé à une liste de groupes. Ces données fictives sont incluses dans le projet exporté. Aucune requête Graph API.')}
              </small>
            </section>
          )}
          {dirty && (
            <div className="listID">
              <code>{configId(draft.id)}</code>
              <code>{draft.type}</code>
            </div>
          )}
          {error && (
            <small role="alert" className="error">
              {error}
            </small>
          )}
          {dirty && current && configId(draft.id) !== selected && (
            <small className="warn">{tr('Renommer l’objet ne modifie pas les références dans le code.')}</small>
          )}
          <div className="actions">
            {dirty && (
              <button type="button" className="secondary" onClick={() => open(current)}>
                {tr('Annuler')}
              </button>
            )}
            <button className="primary" disabled={!dirty || deleting || !!directory?.error}>
              <Save />
              {tr('Enregistrer')}
            </button>
          </div>
          {current && !dirty && (
            <div className="usages">
              <div className="sectionTitle">{tr('Insérer dans le code')}</div>
              <button type="button" onClick={() => insert(current.id)}>
                <span>{tr('Objet')}</span>
                <code>{current.id}</code>
                <ArrowDownToLine size={16} />
              </button>
              {sample && (
                <button type="button" onClick={() => insert(sample.code)}>
                  <span>{tr('Appel')}</span>
                  <code>{sample.code}</code>
                  <ArrowDownToLine size={16} />
                </button>
              )}
              {current.resource && (
                <button type="button" onClick={() => insert('[' + JSON.stringify(current.resource) + ']')}>
                  <span>{tr('Ressource')}</span>
                  <code>["{current.resource}"]</code>
                  <ArrowDownToLine size={16} />
                </button>
              )}
              {!!uses.length && (
                <details>
                  <summary>
                    <Plus size={14} />
                    {tr('Signatures compatibles (')}{uses.length})
                  </summary>
                  {uses.map((s) => (
                    <button type="button" key={s.label} onClick={() => insert(s.code)}>
                      <code>{s.label}</code>
                    </button>
                  ))}
                </details>
              )}
            </div>
          )}
          <small>
            {tr('Ces objets sont des références locales. Vérifiez leurs noms dans votre tenant SSE. Les moteurs distants ne sont pas exécutés. Ne saisissez ni secret ni clé privée.')}
          </small>
        </form>
      </div>
    </Modal>
  )
}
