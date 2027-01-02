import React, { useState } from 'react'
import { ChevronRight, Network, Pencil, Plus, Trash2 } from 'lucide-react'
import { tr } from './i18n.js'
import { SimCaption } from './SimCaption.jsx'
import { PrivateApps } from './PrivateApps.jsx'
import { uceDefaults } from './privateApps.js'
import { serviceDefaults, validateServices } from './uceServices.js'

function UCEEntries({ coaching, services, change }) {
  const key = coaching ? 'sessions' : 'egress'
  const rows = services[key]
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(null)
  function edit(index) {
    setDeleting(null)
    setError('')
    setDraft({ index, ...(rows[index] ?? (coaching ? { id:'', ttl:60 } : { id:'', ip:'', available:true })) })
  }
  function save(event) {
    event.preventDefault()
    const { index, ...entry } = draft
    if (coaching) entry.ttl = Number(entry.ttl)
    const next = [...rows]
    next[index] = entry
    try {
      change(validateServices({ ...services, [key]:next }))
      setDraft(null)
    } catch (e) { setError(e.message) }
  }
  const action = coaching ? 'UCE.StartCoachingSession' : 'UCE.ApplyCustomEgress UCE.EnforceCustomEgressIP'
  const read = coaching ? 'UCE.IsCoachingSessionActive' : 'UCE.CustomEgressAvailable'
  function toggle(i) {
    change({ [key]:rows.map((entry, n) => n === i ? { ...entry, available:!entry.available } : entry) })
  }
  return <>
    <div className="row uceTools">
      <b>{tr(coaching ? 'Sessions initiales' : 'Profils de sortie')} · {rows.length}</b>
      <button className="secondary" disabled={!!draft || rows.length >= 1000} onClick={() => edit(rows.length)}>
        <Plus size={15} />{tr('Ajouter')}
      </button>
    </div>
    {draft && <form className="uceEntry" onSubmit={save}>
      <label><SimCaption calls={action}>{tr('Identifiant unique')}</SimCaption>
        <input required autoFocus maxLength={255} spellCheck={false} value={draft.id}
          placeholder={coaching ? 'training' : 'Paris'} onChange={e => setDraft({ ...draft, id:e.target.value })} />
      </label>
      {coaching ? <label><SimCaption calls={read}>{tr('Durée restante (s)')}</SimCaption>
        <input required type="number" min={0} step={1} value={draft.ttl}
          onChange={e => setDraft({ ...draft, ttl:e.target.value })} />
      </label> : <>
        <label><SimCaption calls="MWG.OutboundIPFromPool">{tr('IP dédiée')}</SimCaption>
          <input required spellCheck={false} placeholder="192.0.2.35" value={draft.ip}
            onChange={e => setDraft({ ...draft, ip:e.target.value.trim() })} />
        </label>
        <label className="simFlag">
          <input type="checkbox" checked={draft.available} onChange={e => setDraft({ ...draft, available:e.target.checked })} />
          <SimCaption calls={read}>{tr('Disponible')}</SimCaption>
        </label>
      </>}
      {error && <small className="error" role="alert">{error}</small>}
      <div className="actions">
        <button type="button" className="secondary" onClick={() => setDraft(null)}>{tr('Annuler')}</button>
        <button className="primary">{tr('Enregistrer')}</button>
      </div>
    </form>}
    <div className="uceRows">
      {!rows.length && <small>{tr(coaching ? 'Aucune session au démarrage.' : 'Aucune IP dédiée configurée.')}</small>}
      {rows.map((row, i) => <div className="uceRow uceServiceRow" key={row.id}>
        {deleting === i ? <>
          <span>{tr('Supprimer')} {row.id} ?</span>
          <button onClick={() => setDeleting(null)}>{tr('Annuler')}</button>
          <button className="error" onClick={() => {
            change({ [key]:rows.filter((_, n) => i !== n) })
            setDeleting(null)
          }}>{tr('Supprimer')}</button>
        </> : <>
          <div><b>{row.id}</b><small>{coaching ? row.ttl + ' s' : row.ip}</small></div>
          {!coaching && <button className={row.available ? 'good' : 'warn'} disabled={!!draft}
            aria-label={tr('Disponible') + ' · ' + row.id} aria-pressed={row.available}
            title="UCE.CustomEgressAvailable" onClick={() => toggle(i)}>
            {tr(row.available ? 'Disponible' : 'Indisponible')}
          </button>}
          <button className="icon" title={tr('Modifier') + ' ' + row.id} disabled={!!draft} onClick={() => edit(i)}>
            <Pencil size={15} />
          </button>
          <button className="icon" title={tr('Supprimer') + ' ' + row.id} disabled={!!draft} onClick={() => setDeleting(i)}>
            <Trash2 size={15} />
          </button>
        </>}
      </div>)}
    </div>
  </>
}

function ConnectionInfo({ services, change }) {
  const [draft, setDraft] = useState(null)
  const saved = JSON.stringify(services.connections, null, 2)
  const [error, setError] = useState('')
  function apply() {
    try {
      change(validateServices({ ...services, connections:JSON.parse(draft) }))
      setDraft(null)
      setError('')
    } catch (e) { setError(e.message) }
  }
  return <details className="uceConnections">
    <summary><ChevronRight />{tr('Réponses JSON par destination')}</summary>
    <small>{tr('Chaque clé est un hôte ou un identifiant. Son objet JSON remplace la réponse calculée pour cette clé.')}</small>
    <label><SimCaption calls="UCE.GetOutboundConnectionInfo">{tr('Connexions sortantes')}</SimCaption>
      <textarea spellCheck={false} rows={6} value={draft ?? saved}
        onChange={e => { setDraft(e.target.value); setError('') }} />
    </label>
    {error && <small role="alert" className="error">{error}</small>}
    <div className="row">
      <button className="textBtn" onClick={() => {
        setDraft(JSON.stringify({ 'demo.example.org':{ outboundIP:'203.0.113.8', region:'EU' }, ...services.connections }, null, 2))
        setError('')
      }}>{tr('Insérer un exemple')}</button>
      <div className="spacer" />
      <button className="secondary" disabled={draft === null || draft === saved} onClick={apply}>{tr('Appliquer')}</button>
    </div>
  </details>
}

export function UCEFields({ ctx, setCtx, edit, chooseNetwork }) {
  const [tab, select] = useState('apps')
  const data = ctx.uce ?? uceDefaults
  const services = data.services ?? serviceDefaults
  const change = patch => setCtx({ ...ctx, uce:{ ...data, services:{ ...services, ...patch } } })
  const number = (key, title, calls) => <label><SimCaption calls={calls}>{tr(title)}</SimCaption>
    <input type="number" min={0} step={1} value={services[key]} onFocus={e => e.target.select()} onChange={e => {
      const n = Number(e.target.value)
      if (Number.isSafeInteger(n) && n >= 0) change({ [key]:n })
    }} />
  </label>
  return <>
    <div className="enginePicker uceTabs">
      {Object.entries({ apps:'Applications', egress:'IP de sortie', coaching:'Coaching' }).map(([id, title]) =>
        <button key={id} aria-pressed={id === tab} onClick={event => {
          select(id)
          event.currentTarget.closest('.simScroll').scrollTop = 0
        }}>{tr(title)}</button>)}
    </div>
    {tab === 'apps' ? <PrivateApps ctx={ctx} setCtx={setCtx} edit={edit} /> : tab === 'egress' ? <>
      <label><SimCaption calls="UCE.IngressCountry">{tr('Pays du point d’entrée')}</SimCaption>
        <input key={services.country} maxLength={2} defaultValue={services.country} onFocus={e => e.target.select()}
          onBlur={e => {
            const country = e.target.value.toUpperCase()
            if (/^[A-Z]{2}$/.test(country)) change({ country })
            else e.target.value = services.country
          }} />
      </label>
      <button className="secondary simCloudShortcut" onClick={() => chooseNetwork('egress')}>
        <Network size={16} />{tr('IP partagée')} · {ctx.network?.OutboundIPFromPool?.[0] ?? '192.0.2.1'}
        <ChevronRight size={14} />
      </button>
      <UCEEntries key="egress" services={services} change={change} />
      <small><SimCaption calls="UCE.CustomEgressAvailable UCE.EnforceCustomEgressIP">
        {tr('Si le profil est indisponible, la sortie devient partagée. Avec MWG.BlockSetting, la transaction est bloquée.')}
      </SimCaption></small>
      <ConnectionInfo services={services} change={change} />
    </> : <>
      <div className="simPair">
        {number('seats', 'Licences UCE', 'UCE.LicensedSeats')}
        {number('responseDelay', 'Délai avant Web.Response (s)', 'UCE.IsCoachingSessionActive')}
      </div>
      <small>{tr('Le délai avance uniquement les sessions de coaching au passage de la requête à la réponse. Les pauses de débogage ne comptent pas.')}</small>
      <UCEEntries key="coaching" coaching services={services} change={change} />
      <small><SimCaption calls="UCE.StartCoachingSession UCE.IsCoachingSessionActive">
        {tr('Une durée positive démarre ou renouvelle une session pour cette simulation.')}
      </SimCaption></small>
    </>}
  </>
}
