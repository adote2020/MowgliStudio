import React, { useState } from 'react'
import { ChevronRight, Cloud, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { tr } from './i18n.js'
import { appRisks, urlRisks, sources, bodyRatings, cloudDefaults, cloudExample, validateCloud, validActivity } from './cloudSimulation.js'

const labels = {
  High: 'Élevé', Medium: 'Moyen', Low: 'Faible', Minimal: 'Minimal', Unverified: 'Non vérifié',
  Unknown: 'Inconnue', Good: 'Bonne', Bad: 'Mauvaise', Network: 'Réseau et DNS',
}

function Choice({ label, value, choices, set }) {
  return <label>{tr(label)}
    <select value={value} onChange={e => set(e.target.value)}>
      {choices.map(option => <option key={option} value={option}>{tr(labels[option] ?? option)}</option>)}
    </select>
  </label>
}
function Score({ label, value, set }) {
  return <label>{tr(label)}
    <input type="number" step={1} value={value} onChange={e => {
      const n = e.target.valueAsNumber
      if (Number.isSafeInteger(n)) set(String(n))
      else if (!e.target.value) set('0')
    }} onFocus={e => e.target.select()} />
  </label>
}

function Overrides({ cloud, update }) {
  const empty = { url: '', score: '0', risk: 'Unverified', label: '' }
  const [draft, setDraft] = useState(empty)
  const [error, setError] = useState('')
  const change = (key, value) => {
    setError('')
    setDraft({ ...draft, [key]: value })
  }
  function add() {
    try {
      const next = validateCloud({ ...cloud, overrides: [...cloud.overrides, draft] })
      update(next.overrides)
      setDraft(empty)
      setError('')
    } catch {
      setError(tr('Saisissez une URL complète et unique.'))
    }
  }
  return <details>
    <summary><ChevronRight />{tr('Réputation par URL')} <span className="count">{cloud.overrides.length}</span></summary>
    <small>{tr('Ces valeurs ont priorité pour les URL indiquées, sans le fragment #.')}</small>
    {cloud.overrides.map((row, i) => <div className="simOverride" key={row.url}>
      <div><strong>{row.url}</strong><br />{row.score} · {tr(labels[row.risk])} · {row.label || row.risk}</div>
      <button aria-label={tr('Supprimer') + ' ' + row.url}
        onClick={() => update(cloud.overrides.filter((_, n) => n !== i))}><Trash2 size={15} /></button>
    </div>)}
    <label>URL<input value={draft.url} placeholder="https://example.org/" onChange={e => change('url', e.target.value)} /></label>
    <div className="simPair">
      <Score label="Score GTI" value={draft.score} set={v => change('score', v)} />
      <Choice label="Risque URL" choices={urlRisks} value={draft.risk} set={v => change('risk', v)} />
    </div>
    <label>{tr('Libellé de réputation')}<input value={draft.label} placeholder={draft.risk} onChange={e => change('label', e.target.value)} /></label>
    {error && <small className="error" role="alert">{error}</small>}
    <button className="secondary" onClick={add}><Plus size={15} />{tr('Ajouter cette URL')}</button>
  </details>
}

export function CloudFields({ value, change, configuredId, reputation }) {
  const c = { ...cloudDefaults, ...value }
  const set = key => v => change({ ...c, [key]: v })
  const field = (key, label, placeholder = '') => (
    <label>{tr(label)}
      <input spellCheck={false} value={c[key]} placeholder={placeholder} onChange={e => set(key)(e.target.value)} />
    </label>
  )
  const flag = (key, label, force = false) => (
    <label className="simFlag">
      <input type="checkbox" checked={force || c[key]} disabled={force} onChange={e => set(key)(e.target.checked)} />
      {tr(label)}
    </label>
  )
  const title = (Icon, text) => <div className="simHeading"><Icon size={16} />{tr(text)}</div>
  if (reputation) return <>
    {title(ShieldCheck, 'Réputation URL et risques')}
    <div className="simPair">
      <Score label="Score GTI" value={c.urlScore} set={set('urlScore')} />
      <Choice label="Risque URL" choices={urlRisks} value={c.urlRisk} set={set('urlRisk')} />
    </div>
    <div className="simPair">
      {field('urlLabel', 'Libellé de réputation', c.urlRisk)}
      <Choice label="Source de catégorisation" choices={sources} value={c.source} set={set('source')} />
    </div>
    {flag('lookup', 'Simuler une requête de catégorisation Cloud', c.source === 'Cloud')}
    <Overrides cloud={c} update={set('overrides')} />
    {title(ShieldCheck, 'Contenu et isolation')}
    <div className="simPair">
      <Choice label="Réputation du contenu" choices={bodyRatings} value={c.body} set={set('body')} />
      <Score label="Score du fichier TIE" value={c.tie} set={set('tie')} />
    </div>
    {flag('riskyUrl', 'URL à risque pour RBI')}
    {flag('riskySession', 'Session web à risque dans RBI')}
  </>
  return <>
    <div className="row">
      {title(Cloud, 'Application Cloud')}
      <div className="spacer" />
      {!value && <button className="textBtn" onClick={() => change(cloudExample)}>{tr('Insérer un exemple')}</button>}
    </div>
    <div className="simPair">
      {field('serviceName', 'Nom du service', 'Demo Drive')}
      {configuredId ? <label>{tr('ID du service')} · Configuration<input readOnly value={configuredId} /></label>
        : field('serviceId', 'ID du service', '00123')}
    </div>
    <div className="simPair">
      {field('appName', 'Nom de l’application', c.serviceName)}
      {field('appId', 'ID de l’application', configuredId || c.serviceId)}
    </div>
    <div className="simPair">
      {field('category', 'Catégorie du service')}
      {field('categoryId', 'ID de catégorie')}
    </div>
    <div className="simPair">
      {field('subcategory', 'Sous-catégorie')}
      {field('subcategoryId', 'ID de sous-catégorie')}
    </div>
    <div className="simPair">
      <Score label="Score de risque" value={c.appScore} set={set('appScore')} />
      <Choice label="Risque de l’application" value={c.appRisk} choices={appRisks} set={set('appRisk')} />
    </div>
    <small>{tr('Le score et le niveau de risque sont indépendants.')}</small>
    <label>{tr('Activité initiale')}
      <input value={c.activity} placeholder="Upload" spellCheck={false} onChange={e => {
        const token = e.target.value
        if (!token || validActivity(token)) set('activity')(token)
      }} />
      <small>{tr('Commencez par une lettre. Les tirets et underscores sont acceptés.')}</small>
    </label>
    <label>{tr('Groupes de services')}
      <textarea rows={3} value={c.groups} spellCheck={false} onChange={e => set('groups')(e.target.value)}
        placeholder={'Storage\nCollaboration = 00123, 00456'} />
      <small>{tr('Un groupe par ligne pour le service courant, ou Groupe = ID1, ID2 pour définir les membres.')}</small>
    </label>
    {flag('inCloud', 'Environnement Cloud')}
  </>
}
