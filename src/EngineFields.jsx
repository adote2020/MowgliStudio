import React, { useState } from 'react'
import { ShieldCheck, RotateCcw, ChevronRight } from 'lucide-react'
import { tr } from './i18n.js'
import { SimCaption } from './SimCaption.jsx'
import { engineCalls } from './simulationCalls.js'
import { engineDefaults, engineExamples, engineFields, engineNames, engineProfile, validateEngines } from './engineSettings.js'

const hints = {
  av: 'Les résultats sont fictifs. Aucun fichier n’est envoyé ni analysé.',
  dlp: 'Un identifiant ou un terme par ligne. La recherche littérale ignore la casse. Le corps représente aussi les pièces jointes.',
  rbi: 'Les procédures de contrôle sont consignées dans la console. Aucune session distante n’est créée.',
  ssl: 'Le CN vide reprend l’hôte de l’URL. Un nombre de jours négatif indique un certificat expiré. Utilisez des valeurs fictives.',
}
const locationLabels = { body:'Corps et pièces jointes', headers:'En-têtes HTTP', both:'Partout' }

// Conserver la saisie intermédiaire du signe moins pour les certificats expirés.
function IntegerField({ value, min, max, set }) {
  const [draft, setDraft] = useState(null)
  return <input type="number" min={min} max={max} value={draft ?? value}
    onFocus={e => e.target.select()} onBlur={() => setDraft(null)}
    onChange={e => {
      setDraft(e.target.value)
      const n = e.target.valueAsNumber
      if (Number.isSafeInteger(n)) set(n)
    }} />
}

export function EngineFields({ value = {}, change, selectTab }) {
  const [engine, choose] = useState('av')
  const [scope, setScope] = useState('common')
  const own = value[scope]?.[engine]
  const profile = engineProfile(value,scope,engine)
  const current = profile ?? engineDefaults(engine)
  let error
  try { validateEngines(value) } catch (e) { error = e.message }
  function apply(next) {
    const groups = { ...value[scope] }
    if (next) groups[engine] = next
    else delete groups[engine]
    const result = { ...value, [scope]:groups }
    if (!Object.keys(groups).length) delete result[scope]
    change(result)
  }
  function field([key,label,initial,min = 0,max]) {
    const caption = <SimCaption calls={engineCalls[engine][key]}>{tr(label)}</SimCaption>
    const v = current[key]
    const set = input => apply({ ...current, [key]:input })
    if (typeof initial === 'boolean') return <label key={key} className="simFlag">
      <input type="checkbox" checked={v} onChange={e => set(e.target.checked)} />{caption}
    </label>
    if (Array.isArray(min)) return <label key={key}>{caption}
      <select value={v} onChange={e => set(e.target.value)}>
        {min.map(option => <option key={option} value={option}>{tr(locationLabels[option])}</option>)}
      </select>
    </label>
    if (Array.isArray(initial)) return <label key={key} className="wideField">{caption}
      <textarea rows={2} value={v.join('\n')} spellCheck={false} placeholder={tr('Une valeur par ligne')}
        onChange={e => set(e.target.value.split('\n'))} />
    </label>
    if (typeof initial === 'number') return <label key={key}>{caption}
      <IntegerField value={v} min={min} max={max} set={set} />
    </label>
    return <label key={key} className={['chain','sha1','sha256','cn'].includes(key) ? 'wideField' : ''}>
      {caption}
      <input type="text" autoComplete="off" spellCheck={false} value={v} maxLength={10000}
        onChange={e => set(e.target.value)} />
    </label>
  }
  return <>
    <div className="simHeading"><ShieldCheck size={17} />{tr('Moteurs de sécurité')}</div>
    <div className="enginePicker">
      {Object.entries(engineNames).map(([id,name]) =>
        <button key={id} aria-pressed={engine === id} onClick={() => choose(id)}>{name}</button>)}
    </div>
    <label>{tr('Appliquer les réglages à')}
      <select value={scope} onChange={e => setScope(e.target.value)}>
        <option value="common">{tr('Tous les cycles')}</option>
        <option value="request">Web.Request</option>
        <option value="response">Web.Response</option>
      </select>
    </label>
    <div className="engineSummary">
      <small>{tr(own ? (scope === 'common' ? 'Réglages communs' : 'Réglages propres au cycle')
        : profile ? 'Réglages communs hérités' : 'Aucun résultat configuré')}</small>
      <div className="spacer" />
      {own && <button className="textBtn" onClick={() => apply(null)}>
        <RotateCcw size={14} />{tr(scope === 'common' ? 'Effacer' : 'Rétablir les réglages communs')}
      </button>}
    </div>
    <div className="enginePresets">
      {engineExamples[engine].map(([label, sample]) =>
        <button key={label} className="secondary" onClick={() => apply({ ...engineDefaults(engine), ...sample })}>
          {tr(label)}
        </button>)}
    </div>
    <small>{tr(hints[engine])}</small>
    {scope === 'common' && (value.request?.[engine] || value.response?.[engine]) &&
      <small>{tr('Réglages prioritaires')} · {['request','response'].filter(k => value[k]?.[engine])
        .map(k => k === 'request' ? 'Web.Request' : 'Web.Response').join(', ')}</small>}
    {error && <small className="error" role="alert">{error}</small>}
    <div key={engine + scope} className="simPair executionFields engineFields">
      {engineFields[engine].map(field)}
    </div>
    {engine === 'rbi' && <button className="secondary simCloudShortcut" onClick={() => selectTab('risk')}>
      {tr('Réputation')} · RBI.UrlIsRisky <ChevronRight size={14} />
    </button>}
  </>
}
