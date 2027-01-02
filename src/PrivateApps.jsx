import React, { useState } from 'react'
import { CheckCircle2, ChevronDown, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { tr } from './i18n.js'
import { SimCaption } from './SimCaption.jsx'
import { blankApp, detectPrivateApp, uceDefaults, validateUCE } from './privateApps.js'

export const newAppTitle = 'Nouvelle application privée'
export const editAppTitle = 'Modifier l’application privée'
const split = value => value.split(/[,;\n]/).map(s => s.trim()).filter(Boolean)

export function PrivateAppEditor({ initial, data = uceDefaults, configs, apply, close }) {
  const [draft, setDraft] = useState(initial ?? blankApp)
  const [groups, setGroups] = useState(draft.groups.join(', '))
  const [error, setError] = useState('')
  function update(key, value) {
    setDraft({ ...draft, [key]:value })
    setError('')
  }
  function save(event) {
    event.preventDefault()
    const item = { ...draft, groups:split(groups) }
    const apps = initial ? data.apps.map(app => app.id === initial.id ? item : app) : [item, ...data.apps]
    const selected = !initial || data.selected === initial.id ? item.id.trim() : data.selected
    try {
      apply(validateUCE({ ...data, apps, selected }))
    } catch (e) { setError(e.message) }
  }
  const field = (key, label, calls, placeholder, required = false, list) => (
    <label><SimCaption calls={calls}>{tr(label)}</SimCaption>
      <input required={required} autoFocus={key === 'name'} maxLength={255} spellCheck={false} list={list}
        placeholder={placeholder} value={draft[key]} onChange={event => update(key, event.target.value)} />
    </label>
  )
  const flag = (key, label, calls) => (
    <label className="simFlag">
      <input type="checkbox" checked={draft[key]} onChange={event => update(key, event.target.checked)} />
      <SimCaption calls={calls}>{tr(label)}</SimCaption>
    </label>
  )
  return <form className="modalBody uceEditor" onSubmit={save}>
    <div className="pair">
      {field('name','Nom','UCE.Name','Atlas RH',true)}
      {field('id','Identifiant unique','UCE.ID','app-105',true)}
      {field('domain','Domaine','UCE.GetPrivateApp','portal.example.org',true)}
      {field('protocol','Protocole','UCE.GetProtocol','HTTPS',true,'uceProtocols')}
      {field('connector','Connecteur','UCE.UsedConnector','Paris-01')}
      {field('certConfig','ID de configuration TLS','UCE.GetCertConfig','cert-portal',false,'uceCerts')}
    </div>
    <datalist id="uceProtocols">{['HTTPS','HTTP','SSH','RDP','TCP','UDP'].map(p => <option key={p}>{p}</option>)}</datalist>
    <datalist id="uceCerts">{configs.filter(c => c.type === 'MWG.ClientContextRevProxySetting')
      .map(c => <option key={c.id}>{c.id}</option>)}</datalist>
    <label><SimCaption calls="UCE.AppGroups">{tr('Groupes d’applications')}</SimCaption>
      <input value={groups} placeholder="RH, Interne" onChange={e => { setGroups(e.target.value); setError('') }} />
    </label>
    <div className="pair">
      {flag('browser','Accès par navigateur','UCE.GetBrowserAccess')}
      {flag('doubleEncrypt','Double chiffrement','UCE.DoubleEncrypt')}
      {flag('sticky','Routage persistant','UCE.IsSticky')}
      {flag('marked','Isolation RBI','UCE.IsMarkedForRBI')}
    </div>
    <small>{tr('Utilisez un domaine exact ou *.example.org. Séparez les groupes par des virgules. Saisissez uniquement des données fictives.')}</small>
    {error && <span role="alert" className="error">{error}</span>}
    <div className="actions">
      <button type="button" className="secondary" onClick={close}>{tr('Annuler')}</button>
      <button className="primary">{tr(initial ? 'Enregistrer' : 'Créer et sélectionner')}</button>
    </div>
  </form>
}

export function PrivateApps({ ctx, setCtx, edit }) {
  const data = ctx.uce ?? uceDefaults
  const [search, setSearch] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [profiles, setProfiles] = useState(null)
  const [error, setError] = useState('')
  const current = detectPrivateApp(data, ctx.url)
  function change(patch) {
    setDeleting(null)
    setCtx({ ...ctx, uce:{ ...data, ...patch } })
  }
  function remove(id) {
    change({ apps:data.apps.filter(app => app.id !== id), selected:data.selected === id ? null : data.selected })
  }
  const query = search.trim().toLowerCase()
  const results = data.apps.filter(app => [app.name, app.domain, app.id, ...app.groups]
    .some(value => value.toLowerCase().includes(query)))
  return <>
    <label><SimCaption calls="UCE.GetPrivateApp UCE.IsPrivateApp">{tr('Application privée simulée')}</SimCaption>
      <span className="select">
        <select value={data.selected === null ? 'auto' : 'id:' + data.selected}
          onChange={e => change({ selected:e.target.value === 'auto' ? null : e.target.value.slice(3) })}>
          <option value="auto">{tr('Détection par domaine')}</option>
          <option value="id:">{tr('Aucune application')}</option>
          {data.apps.map(app => <option key={app.id} value={'id:' + app.id}>{app.name} · {app.id}</option>)}
        </select>
        <ChevronDown size={14} />
      </span>
    </label>
    {data.selected === null &&
      <label><SimCaption field="url">{tr('URL cible')}</SimCaption>
        <input value={ctx.url} spellCheck={false} onChange={e => setCtx({ ...ctx, url:e.target.value })} />
      </label>}
    <div className="uceSummary" aria-live="polite">
      {current ? <><b className="good">{current.name}</b> · {current.protocol} · {current.domain}
        <small>{[current.id, current.connector, ...current.groups].filter(Boolean).join(' · ')}</small></>
        : <small>{tr('Aucune application privée détectée.')}</small>}
      {data.selected !== null && <button className="textBtn" onClick={() => change({ selected:null })}>
        {tr('Revenir à la détection par domaine')}</button>}
    </div>
    <div className="row uceTools">
      <b>{tr('Applications privées UCE')} · {data.apps.length}</b>
      <button className="secondary" disabled={data.apps.length >= 1000}
        onClick={() => { setSearch(''); setDeleting(null); edit(null) }}>
        <Plus size={15} />{tr('Ajouter')}
      </button>
    </div>
    <div className="uceList">
      <span className="input"><Search size={15} />
        <input type="search" value={search} placeholder={tr('Nom, domaine, ID ou groupe')}
          aria-label={tr('Rechercher une application')} onChange={e => setSearch(e.target.value)} />
      </span>
      {!results.length && <small>{tr('Aucune correspondance')}</small>}
      <div className="uceRows">
        {results.map(app => <div key={app.id} className="uceRow">
          {deleting === app.id ? <>
            <span>{tr('Supprimer')} {app.name} ?</span>
            <button onClick={() => setDeleting(null)}>{tr('Annuler')}</button>
            <button className="error" onClick={() => remove(app.id)}>{tr('Supprimer')}</button>
          </> : <>
            <button className="uceSelect" aria-pressed={data.selected === app.id}
              onClick={() => change({ selected:app.id })}>
              <span><b>{app.name}</b> · {app.id}<small>{app.domain} · {app.protocol}</small></span>
              {current?.id === app.id && <CheckCircle2 className="good" size={16} />}
            </button>
            <button className="icon" title={tr('Modifier') + ' ' + app.name} onClick={() => edit(app)}>
              <Pencil size={15} />
            </button>
            <button className="icon" title={tr('Supprimer') + ' ' + app.name} onClick={() => setDeleting(app.id)}>
              <Trash2 size={15} />
            </button>
          </>}
        </div>)}
      </div>
    </div>
    <label><SimCaption calls="UCE.GetClientDeviceProfiles UCE.ContainsProfile">{tr('Profils du terminal')}</SimCaption>
      <input placeholder="Managed, VPN" value={profiles ?? data.profiles.join(', ')} onBlur={() => { if (!error) setProfiles(null) }} onChange={e => {
        setProfiles(e.target.value)
        try {
          const values = validateUCE({ ...data, profiles:split(e.target.value) })
          change({ profiles:values.profiles })
          setError('')
        } catch (err) { setError(err.message) }
      }} />
    </label>
    {error && <small role="alert" className="error">{error}</small>}
    <label><SimCaption calls="UCE.GetTagID UCE.ApplyTagID">{tr('Tag initial')}</SimCaption>
      <input type="number" min={0} step={1} value={data.tagId} onFocus={e => e.target.select()} onChange={e => {
        const value = Number(e.target.value)
        if (Number.isSafeInteger(value) && value >= 0) change({ tagId:value })
      }} />
    </label>
  </>
}
