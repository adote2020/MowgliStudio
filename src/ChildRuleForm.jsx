import { tr } from './i18n.js'
import React, { useState } from 'react'
import { parentRoutines, prepareChild } from './childRule.js'
import { Select } from './panels.jsx'

export const childTitle = 'Créer une règle enfant'

export function ChildRuleForm({ programs, row, active, save, close }) {
  const parents = parentRoutines(programs.get(row.file), row).map((r) => r.name)
  const [parent, choose] = useState(parents.includes(active) ? active : parents[0])
  const [name, edit] = useState('')
  const [failure, report] = useState('')
  const plan = prepareChild(programs, row.file, parent, name)
  function submit(e) {
    e.preventDefault()
    if (!plan.file) return
    try {
      save(plan)
    } catch (error) {
      report(error.message)
    }
  }
  return (
    <form className="modalBody childRule" onSubmit={submit}>
      {parents.length > 1 ? (
        <label>
          {tr('Routine parente dans')} {row.file}
          <Select value={parent} onChange={choose} options={parents} />
        </label>
      ) : (
        <p>
          {tr('Règle parente')} <strong>{parent || row.file}</strong>
          {parent && <small> · {row.file}</small>}
        </p>
      )}
      <label>
        {tr('Nom de la règle enfant')}
        <input
          autoFocus
          required
          value={name}
          placeholder={tr('Ex. Translator')}
          onChange={(e) => {
            edit(e.target.value)
            report('')
          }}
        />
      </label>
      {plan.empty ? (
        <small>{tr('Les espaces seront remplacés par des tirets bas dans le nom technique.')}</small>
      ) : plan.error ? (
        <span className="error" role="alert">
          {plan.error}
        </span>
      ) : (
        <div className="includePreview">
          <p>
            {tr('Fichier')} <strong>{plan.file}</strong> {tr('· Déclencheur')} <code>ANY</code>
          </p>
          <small>{plan.change ? tr('Ajout en fin de règle parente') : tr('Inclusion existante conservée')}</small>
          <pre>{plan.command}</pre>
        </div>
      )}
      {failure && (
        <span className="error" role="alert">
          {failure}
        </span>
      )}
      <div className="actions">
        <button className="secondary" type="button" onClick={close}>
          {tr('Annuler')}
        </button>
        <button className="primary" type="submit" disabled={!plan.file}>
          {tr('Créer la règle')}
        </button>
      </div>
    </form>
  )
}
