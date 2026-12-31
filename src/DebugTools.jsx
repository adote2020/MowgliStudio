import React, { useMemo, useState } from 'react'
import { Eye, EyeOff, Plus, X } from 'lucide-react'
import { tr } from './i18n.js'
import { Icon, Modal } from './panels.jsx'
import { breakpointExpression } from './language.js'
import { parseWatch, variableKey, variableText, watchName, watchRows } from './watch.js'
import './debugTools.css'

export function DebugPreferences({ settings, configure }) {
  const options = [
    ['watch', 'Surveillance des variables (Watch)'],
    ['inlineValues', 'Valeurs en ligne pendant le débogage'],
    ['conditional', 'Points d’arrêt conditionnels'],
  ]
  function check(key, label, disabled = false) {
    return <label className="check" key={key}>
      <input type="checkbox" checked={settings[key] !== false} disabled={disabled}
        onChange={e => configure({ ...settings, [key]: e.target.checked })} />
      {tr(label)}
    </label>
  }
  return <div className="debugPreferences">
    {check('debugTools', 'Débogage avancé')}
    {options.map(([key, label]) => check(key, label, settings.debugTools === false))}
  </div>
}

export function ConditionForm({ line, program, lines, save, remove, close }) {
  const [text, setText] = useState(lines?.get?.(line) ?? '')
  const [error, fail] = useState('')
  function submit(e) {
    e.preventDefault()
    const condition = text.trim()
    if (condition) {
      try {
        breakpointExpression(condition, program, line)
      } catch (e) {
        fail(e.message)
        return
      }
    }
    save(condition)
  }
  return <Modal title={tr('Point d’arrêt conditionnel')} close={close}>
    <form className="modalBody pointForm" onSubmit={submit}>
      <div>
        <small>{program.file} · {tr('Ligne')} {line}</small>
        <code>{program.source.split('\n')[line - 1]}</code>
      </div>
      <label>{tr('Condition MOWGLI')}
        <input autoFocus value={text} spellCheck={false} maxLength={1000} placeholder={'compteur >= 3'}
          onChange={e => { setText(e.target.value); fail('') }} />
      </label>
      <p>{tr('La simulation s’arrête avant la ligne si la condition vaut TRUE. Laissez le champ vide pour un arrêt simple.')}</p>
      {error && <span className="error" role="alert">{error}</span>}
      <div className="actions">
        {lines?.has(line) && <button className="error" type="button" onClick={remove}>{tr('Supprimer')}</button>}
        <div className="spacer" />
        <button type="button" className="secondary" onClick={close}>{tr('Annuler')}</button>
        <button className="primary">{tr('Enregistrer')}</button>
      </div>
    </form>
  </Modal>
}

export function WatchButton({ watch, variable }) {
  if (!watch) return null
  const key = variableKey(variable)
  const active = watch.keys.includes(key)
  return <Icon icon={active ? Eye : EyeOff} active={active} aria-pressed={active}
    title={tr(active ? 'Ne plus surveiller' : 'Surveiller') + ' · ' + watchName(key)}
    onClick={() => watch.toggle(key)} />
}

export function Watches({ watch, history, index }) {
  const [input, setInput] = useState('')
  const [error, fail] = useState('')
  const { keys, program } = watch
  const step = history?.[index]
  const projectKeys = useMemo(() => {
    const names = new Set()
    for (const s of [...program.globals, ...program.symbols])
      if (s.kind === 'declare') names.add('var:' + s.name)
    for (const name of program.userDefinedRefs().keys()) names.add('udv:' + name)
    for (const name of program.connectionRefs().keys()) names.add('connection:' + name)
    for (const name of program.propertyRefs().keys()) names.add('property:' + name)
    return names
  }, [program])
  const choices = useMemo(() => [...new Set([...(step?.vars.map(variableKey) ?? []), ...projectKeys])].map(watchName),
    [step, projectKeys])
  function add(e) {
    e.preventDefault()
    const key = parseWatch(input)
    if (!key) return fail(tr('Saisissez un nom de variable ou un appel de lecture avec une clé entre guillemets.'))
    if (keys.includes(key)) return fail(tr('Variable déjà surveillée.'))
    watch.toggle(key)
    setInput('')
    fail('')
  }
  return <div className="watches">
    <form className="watchForm" onSubmit={add}>
      <input aria-label={tr('Variable à surveiller')} spellCheck={false} list="watchChoices"
        placeholder={tr('Variable, MWG.UserDefinedVar("clé") ou MWG.ConnectionVariablesGet("clé")')}
        value={input} onChange={e => { setInput(e.target.value); fail('') }} />
      <datalist id="watchChoices">{choices.map(name => <option key={name} value={name} />)}</datalist>
      <button className="secondary"><Plus size={14} />{tr('Ajouter')}</button>
    </form>
    {error && <div className="error" role="alert">{error}</div>}
    {!keys.length ? <p>{tr('Ajoutez un nom ici ou utilisez l’œil dans Variables ou Débogage pour le suivre à chaque étape.')}</p> :
      <table>
        <thead><tr><th>{tr('Variable')}</th><th>Type</th><th>{tr('Valeur')}</th><th>{tr('Valeur précédente')}</th><th /></tr></thead>
        <tbody>
          {watchRows(keys, history, index).map(({ key, variable, before, changed }) =>
            <tr key={key} className={changed ? 'changed' : ''}>
              <td><code>{watchName(key)}</code></td>
              <td>{variable?.type ?? '—'}</td>
              <td>{variable ? <code>{variableText(variable)}</code> : <small>{tr(step ? 'Hors portée' : 'En attente')}</small>}</td>
              <td>{changed && before ? <code>{variableText(before)}</code> : '—'}</td>
              <td><Icon icon={X} title={tr('Ne plus surveiller') + ' · ' + watchName(key)} onClick={() => watch.toggle(key)} /></td>
            </tr>)}
        </tbody>
      </table>}
  </div>
}
