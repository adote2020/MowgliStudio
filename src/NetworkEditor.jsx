import React, { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { tr } from './i18n.js'
import { SimCaption } from './SimCaption.jsx'
import { sampleDNS, validateNetwork, networkFields, metrics, dnsIndex } from './networkSimulation.js'
import './network.css'

export const networkDialog = 'Réseau et DNS'
const sections = ['Base DNS locale', 'Connexion', 'Mesures']
const split = text => text.split(/[\s,;]+/).filter(Boolean)
const headings = ['Nom d’hôte', 'Adresses IPv4 et IPv6', 'ms', 'Zone', 'Catégorisation']
const fields = {
  ClientEGressIP: 'IP de sortie du client',
  ClientEGressPort: 'Port de sortie du client',
  OriginalDestinationIP: 'IP de destination initiale',
  OutboundIPFromPool: 'IP de sortie du proxy',
  OutboundPort: 'Port de sortie du proxy',
  ClientLocation: 'Emplacement du client',
  ClientLocationID: 'Identifiant de l’emplacement',
  ConnectionTracingID: 'Identifiant de trace',
  DiscardedHost: 'Hôte écarté',
}
function draft(network) {
  return {
    ...network,
    OutboundIPFromPool: network?.OutboundIPFromPool?.join(', ') ?? '',
    dns: (network?.dns ?? sampleDNS).map(row => ({ ...row, addresses: row.addresses.join(', ') })),
  }
}
function parse(d) {
  const values = {
    ...d,
    OutboundIPFromPool: split(d.OutboundIPFromPool),
    dns: d.dns.map(row => ({ ...row, addresses: split(row.addresses), ms: Number(row.ms) })),
  }
  for (const key of ['ClientEGressPort', 'OutboundPort', ...Object.keys(metrics)])
    if (values[key] !== undefined && values[key] !== '') values[key] = Number(values[key])
  return validateNetwork(values)
}

export function NetworkEditor({ ctx, close, apply, initialTab = 0 }) {
  const [data, setData] = useState(() => draft(ctx.network))
  const [tab, setTab] = useState(initialTab)
  const [query, setQuery] = useState('')
  const change = (key, value) => setData({ ...data, [key]: value })
  const placeholders = {
    ClientEGressIP: ctx.ip, ClientEGressPort: '49152', OutboundPort: '49153',
    OriginalDestinationIP: tr('Première IP résolue'), OutboundIPFromPool: '192.0.2.1, 2001:db8::1',
  }
  let network, error, answer
  try {
    network = parse(data)
    if (query.trim()) {
      const index = dnsIndex(network.dns)
      const result = index.preview(query.trim())
      answer = result?.join(', ') || tr('Aucun résultat DNS local')
    }
  } catch (e) {
    error = e.message
  }

  return (
    <div className="modalBody networkEditor">
      <div className="networkTabs">
        {sections.map((key, i) => <button key={key} aria-pressed={tab === i} onClick={() => setTab(i)}>
          {tr(key)} {i === 0 && <b className="count">{data.dns.length}</b>}
        </button>)}
      </div>
      {tab === 0 ? <>
        <p>{tr('Séparez les adresses par des virgules. La recherche inverse est automatique. Aucune requête DNS externe.')}</p>
        <div className="dnsRows">
          <div className="dnsRow dnsHead">{headings.map(key => <span key={key}>{tr(key)}</span>)}</div>
          {data.dns.map((row, i) => {
            const update = (key, value) => change('dns', data.dns.map((item, j) => i === j ? { ...item, [key]: value } : item))
            const label = col => tr(headings[col]) + ' ' + (i + 1)
            return <div key={i} className="dnsRow">
              {['host', 'addresses', 'ms', 'location'].map((key, col) =>
                <input key={key} aria-label={label(col)} spellCheck={false} value={row[key]}
                  type={key === 'ms' ? 'number' : 'text'} min={key === 'ms' ? 0 : undefined}
                  placeholder={['example.org', '192.0.2.10', '0', 'FR'][col]}
                  onChange={e => update(key, e.target.value)} />)}
              <select aria-label={label(4)} value={row.source} onChange={e => update('source', e.target.value)}>
                <option value="">—</option>
                <option value="forward">{tr('DNS direct')}</option>
                <option value="reverse">{tr('DNS inverse')}</option>
              </select>
              <button aria-label={tr('Supprimer') + ' ' + (row.host || i + 1)}
                onClick={() => change('dns', data.dns.filter((_, j) => i !== j))}><Trash2 size={15} /></button>
            </div>
          })}
          <button className="textBtn" onClick={() => change('dns',
            [...data.dns, { host: '', addresses: '', ms: 0, location: '', source: '' }])}>
            <Plus size={15} />{tr('Ajouter un hôte')}
          </button>
        </div>
        <label><SimCaption field="network">{tr('Tester un nom ou une IP')}</SimCaption>
          <input spellCheck={false} value={query} placeholder="example.org / 192.0.2.10" onChange={e => setQuery(e.target.value)} />
        </label>
        {answer && <output>{answer}</output>}
      </> : <>
        <p>{tr(tab === 1 ? 'Les adresses de sortie du proxy sont séparées par des virgules. Le premier indice est 0.'
          : 'Ces valeurs restent fixes pendant la simulation. Les mesures vides valent zéro.')}</p>
        <div className="networkFields">
          {(tab === 1 ? networkFields : Object.keys(metrics)).map(key => (
            <label key={key} title={'MWG.' + key}>
              <SimCaption calls={'MWG.' + key}>{tab === 1 ? tr(fields[key]) : key + ' (' + metrics[key] + ')'}</SimCaption>
              <input spellCheck={false} value={data[key] ?? ''} placeholder={tab === 1 ? placeholders[key] : '0'}
                type={tab === 2 || key.endsWith('Port') ? 'number' : 'text'}
                min={tab === 2 ? 0 : key.endsWith('Port') ? 1 : undefined} max={key.endsWith('Port') ? 65535 : undefined}
                onChange={e => change(key, e.target.value)} />
            </label>
          ))}
          {tab === 1 && <label className="networkIM">
            <input type="checkbox" checked={!!data.ConnectionProtocolIsIM}
              onChange={e => change('ConnectionProtocolIsIM', e.target.checked)} />
            <SimCaption calls="MWG.ConnectionProtocolIsIM">{tr('Messagerie instantanée')}</SimCaption>
          </label>}
        </div>
      </>}
      {error && <small className="error" role="alert">{error}</small>}
      <div className="actions">
        <button className="secondary" onClick={close}>{tr('Annuler')}</button>
        <button className="primary" disabled={!!error} onClick={() => apply({ ...ctx, network })}>{tr('Appliquer')}</button>
      </div>
    </div>
  )
}
