import React, { useState, useEffect } from 'react'
import { SlidersHorizontal, Plus, Search, Save, Trash2, ArrowDownToLine, RotateCcw } from 'lucide-react'
import { Modal, Icon, Select } from './panels.jsx'
import { configId, configUses, makeConfig, defaultConfigs, settingTypes, internal } from './configuration.js'
import './configuration.css'

const empty = { id: '', type: internal, description: '' }

export function ConfigurationManager({ configs, commit, close, insert }) {
  const [selected, select] = useState(configs[0]?.id)
  const [draft, setDraft] = useState(configs[0] || empty)
  const [filter, search] = useState('')
  const [error, setError] = useState('')
  const [deleting, confirmDelete] = useState(false)
  const current = configs.find((c) => c.id === selected)
  const dirty = JSON.stringify(draft) !== JSON.stringify(current || empty)
  const preset = defaultConfigs.find((c) => c.id === selected && c.type === current?.type)
  const missing = defaultConfigs.filter((c) => !configs.some((a) => a.id === c.id))
  const visible = configs.filter((c) =>
    [c.id, c.type, c.description, c.resource].join(' ').toLowerCase().includes(filter.trim().toLowerCase()),
  )
  function abandon() {
    return !dirty || window.confirm('Abandonner les modifications non enregistrées de cet objet ?')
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
    confirmDelete(false)
    setError('')
    select(c?.id)
    setDraft(c || empty)
  }
  function update(change) {
    setError('')
    setDraft({ ...draft, ...change })
  }
  function save(e) {
    e.preventDefault()
    try {
      const item = makeConfig(draft, configs, selected)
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
  const sample = uses.find((s) => s.name === 'MWG.UrlCategories' && s.args.length === 1) || uses[0]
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
            Nouvel objet
          </button>
          <span className="input">
            <Search size={16} />
            <input
              aria-label="Rechercher un objet"
              placeholder="Nom, type, moteur…"
              value={filter}
              onChange={(e) => search(e.target.value)}
            />
          </span>
          <small>
            {visible.length} objet(s) sur {configs.length}
          </small>
          <div className="resourceList">
            {visible.map((c) => (
              <button
                key={c.id}
                title={c.id + ' · ' + c.description}
                className={selected === c.id ? 'active' : ''}
                onClick={() => {
                  if (abandon()) open(c)
                }}
              >
                <SlidersHorizontal size={15} />
                <span>
                  {c.id.slice(4)}
                  <small>{c.description || c.type}</small>
                </span>
              </button>
            ))}
            {!visible.length && <p>Aucun objet trouvé.</p>}
          </div>
          {!!missing.length && (
            <button className="secondary full" onClick={restore}>
              <RotateCcw />
              Rétablir les modèles absents ({missing.length})
            </button>
          )}
        </div>
        <form className="listForm configForm" onSubmit={save}>
          <div className="row">
            <b>
              {current
                ? preset
                  ? preset.resource
                    ? 'Exemple Skyhigh'
                    : 'Modèle local'
                  : 'Objet du projet'
                : 'Nouvel objet'}
            </b>
            <div className="spacer" />
            {current && <Icon icon={Trash2} title="Supprimer l’objet" onClick={() => confirmDelete(true)} />}
          </div>
          {deleting && (
            <div className="removeList">
              <p>Supprimer {selected} ? Les références dans le code resteront inchangées.</p>
              <button type="button" className="secondary" onClick={() => confirmDelete(false)}>
                Annuler
              </button>
              <button type="button" className="primary" onClick={remove}>
                Supprimer
              </button>
            </div>
          )}
          <label>
            Identifiant MOWGLI
            <input
              required
              spellCheck="false"
              placeholder="MWG.MonMoteur"
              value={draft.id}
              onChange={(e) => update({ id: e.target.value })}
            />
          </label>
          <label>
            Type Skyhigh
            <Select value={draft.type} options={settingTypes} onChange={(type) => update({ type })} />
          </label>
          <label>
            Description
            <input
              value={draft.description}
              placeholder="Usage de l’objet"
              onChange={(e) => update({ description: e.target.value })}
            />
          </label>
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
            <small className="warn">Renommer l’objet ne modifie pas les références dans le code.</small>
          )}
          <div className="actions">
            {dirty && (
              <button type="button" className="secondary" onClick={() => open(current)}>
                Annuler
              </button>
            )}
            <button className="primary" disabled={!dirty || deleting}>
              <Save />
              Enregistrer
            </button>
          </div>
          {current && !dirty && (
            <div className="usages">
              <div className="sectionTitle">Insérer dans le code</div>
              <button type="button" onClick={() => insert(current.id)}>
                <span>Objet</span>
                <code>{current.id}</code>
                <ArrowDownToLine size={16} />
              </button>
              {sample && (
                <button type="button" onClick={() => insert(sample.code)}>
                  <span>Appel</span>
                  <code>{sample.code}</code>
                  <ArrowDownToLine size={16} />
                </button>
              )}
              {current.resource && (
                <button type="button" onClick={() => insert('[' + JSON.stringify(current.resource) + ']')}>
                  <span>Ressource</span>
                  <code>["{current.resource}"]</code>
                  <ArrowDownToLine size={16} />
                </button>
              )}
              {!!uses.length && (
                <details>
                  <summary>
                    <Plus size={14} />
                    Signatures compatibles ({uses.length})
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
            Ces objets sont des références locales. Vérifiez leurs noms dans votre tenant SSE. Les moteurs
            distants ne sont pas exécutés. Ne saisissez ni secret ni clé privée.
          </small>
        </form>
      </div>
    </Modal>
  )
}
