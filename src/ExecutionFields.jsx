import React from 'react'
import { ChevronRight, Fingerprint, Braces, Workflow } from 'lucide-react'
import { tr } from './i18n.js'
import { SimCaption } from './SimCaption.jsx'
import { executionCalls } from './simulationCalls.js'
import { authStates, executionDefaults, jsonFields, readObject, sections } from './executionSettings.js'

const states = {
  Auto: 'Selon le nom d’utilisateur', Authenticated: 'Authentifié', Anonymous: 'Anonyme', Failed: 'Échec',
}
const panels = {
  context: [Workflow, 'Contexte d’exécution'],
  auth: [Fingerprint, 'Authentification'],
  properties: [Braces, 'Propriétés avancées'],
}

function ObjectField({ name, value, set }) {
  const [label, sample] = jsonFields[name]
  const example = JSON.stringify(sample, null, 2)
  let error
  try { readObject(name, value) } catch (e) { error = e.message }
  return <div className="simObject">
    <div className="row">
      <label htmlFor={'execution-' + name}><SimCaption calls={executionCalls[name]}>{tr(label)}</SimCaption></label>
      <div className="spacer" />
      {!value.trim() && <button className="textBtn" onClick={() => set(example)}>{tr('Insérer un exemple')}</button>}
    </div>
    <textarea id={'execution-' + name} value={value} spellCheck={false} rows={Math.min(9, example.split('\n').length)}
      placeholder={example} aria-invalid={!!error} onChange={event => set(event.target.value)} />
    {error && <small className="error" role="alert">{error}</small>}
  </div>
}

export function ExecutionFields({ tab, value = {}, change, children }) {
  const [Icon, title] = panels[tab]
  const current = { ...executionDefaults, ...value }
  function field([name,label]) {
    const v = current[name]
    const set = next => change({ ...value, [name]: next })
    if (Object.hasOwn(jsonFields, name))
      return <ObjectField key={name} name={name} value={v} set={set} />
    if (name === 'state')
      return <label key={name}><SimCaption calls={executionCalls[name]}>{tr(label)}</SimCaption>
        <select value={v} onChange={e => set(e.target.value)}>
          {authStates.map(key => <option key={key} value={key}>{tr(states[key])}</option>)}
        </select>
      </label>
    if (typeof v === 'boolean')
      return <label key={name} className="simFlag">
        <input type="checkbox" checked={v} onChange={e => set(e.target.checked)} /><SimCaption calls={executionCalls[name]}>{tr(label)}</SimCaption>
      </label>
    const numeric = typeof v === 'number'
    return <label key={name}><SimCaption calls={executionCalls[name]}>{tr(label)}</SimCaption>
      <input spellCheck={false} autoComplete="off" type={numeric ? 'number' : 'text'} value={v}
        disabled={name.startsWith('failure') && current.state !== 'Failed'}
        onFocus={e => { if (numeric) e.target.select() }}
        onChange={e => {
          const input = e.target.value
          if (!numeric) set(input)
          else if (Number.isSafeInteger(Number(input))) set(Number(input))
        }} />
    </label>
  }
  return <>
    <div className="simHeading"><Icon size={16} />{tr(title)}</div>
    {tab === 'auth' && <>
      <small>{tr('Utilisez uniquement des données fictives. Les champs sont enregistrés dans le navigateur et dans les projets exportés.')}</small>
      <div className="simPair">{children}</div>
    </>}
    {tab === 'properties' && <small>{tr('Insérez un exemple ou saisissez un objet JSON. Les modifications effectuées par les règles durent une simulation.')}</small>}
    {sections[tab].map(([heading, fields], i) => {
      const body = <div className="simPair executionFields">{fields.map(field)}</div>
      return i === 0 ? <React.Fragment key={heading}>{body}</React.Fragment> :
        <details key={heading} className="executionGroup">
          <summary><ChevronRight />{tr(heading)}</summary>{body}
        </details>
    })}
  </>
}
