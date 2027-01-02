import React, { useState } from 'react'
import { ChevronDown, Globe, Undo2 } from 'lucide-react'
import { tr } from './i18n.js'
import { SimCaption } from './SimCaption.jsx'
import {
  autoResponse, byteLength, isResponseCycle, noPayload, responseError, responseExamples, responseFormat, withExample, withFormat,
} from './internet.js'

export function InternetFields({ ctx, setCtx }) {
  const [previous, setPrevious] = useState(null)
  const { status, responseHeaders, responseBody, trigger } = ctx
  const active = isResponseCycle(ctx)
  const format = responseFormat(responseHeaders)
  const error = responseError(ctx)
  const suppressed = noPayload(ctx.method, status)
  const update = patch => setCtx({ ...ctx, ...patch })
  let invalidJson = false
  if (format === 'JSON' && responseBody && !suppressed) {
    try { JSON.parse(responseBody) } catch { invalidJson = true }
  }
  function insert(index) {
    if (index === '') return
    setPrevious({ status, responseHeaders, responseBody, trigger })
    setCtx(withExample(ctx, responseExamples[index]))
  }
  return <>
    <div className="simHeading"><Globe size={16} />{tr('Internet local')}
      <div className="spacer" />
      {autoResponse(ctx) ? <code className="accent">Web.Request → Web.Response</code> :
        active ? <code className="accent">Web.Response</code> :
        <button className="textBtn" onClick={() => update({ trigger: 'Web.Response' })}>
          {tr('Activer Web.Response')}
        </button>}
    </div>
    <small>{autoResponse(ctx) ? tr('Cette réponse locale est utilisée si la requête atteint Internet.') :
      active ? tr('Réponse simulée sans connexion réseau.') :
      tr('Insérez un exemple ou activez Web.Response pour utiliser cette réponse.')}</small>
    <div className="simObject internetExample">
      <div className="row">
        <label htmlFor="internetExample">{tr('Insérer un exemple')}</label>
        <div className="spacer" />
        {previous && <button className="textBtn" onClick={() => { update(previous); setPrevious(null) }}>
          <Undo2 size={14} />{tr('Annuler l’insertion')}
        </button>}
      </div>
      <span className="select">
        <select id="internetExample" value="" onChange={e => insert(e.target.value)}>
          <option value="" disabled>{tr('Choisir une réponse…')}</option>
          {responseExamples.map((item, i) => <option key={i} value={i}>{item.status} · {tr(item.title)}</option>)}
        </select>
        <ChevronDown size={14} />
      </span>
    </div>
    <div className="simPair internetStatus">
      <label><SimCaption field="status">{tr('Statut HTTP')}</SimCaption>
        <input inputMode="numeric" maxLength={3} value={status} onChange={e => update({ status: e.target.value })} />
      </label>
      <label><SimCaption field="responseFormat">{tr('Format du corps')}</SimCaption>
        <span className="select">
          <select value={format} onChange={e => update({ responseHeaders: withFormat(responseHeaders, e.target.value) })}>
            <option>HTML</option><option>JSON</option>
            <option value="Text">{tr('Texte')}</option>
            <option value="Other">{tr('Autre')}</option>
          </select>
          <ChevronDown size={14} />
        </span>
      </label>
    </div>
    <label className="internetCode"><SimCaption field="responseHeaders">{tr('En-têtes du serveur')}</SimCaption>
      <textarea rows={6} spellCheck={false} value={responseHeaders} placeholder="Content-Type: text/html"
        onChange={e => update({ responseHeaders: e.target.value })} />
    </label>
    <div className="simObject">
      <div className="row">
        <label htmlFor="internetBody"><SimCaption field="responseBody">{tr('Corps de la réponse')}</SimCaption></label>
        <div className="spacer" />
        <small>{byteLength(responseBody)} {tr('octets')} · UTF-8</small>
      </div>
      <textarea id="internetBody" rows={8} spellCheck={false} value={responseBody} aria-invalid={invalidJson}
        onChange={e => update({ responseBody: e.target.value })} />
      {invalidJson && <small className="error" role="status">{tr('JSON invalide. Le corps sera transmis tel quel.')}</small>}
      {suppressed && !error && <small>{tr('Le corps est ignoré pour cette méthode ou ce statut HTTP.')}</small>}
    </div>
    {error && <small className="error" role="alert">{error}</small>}
    <small>{tr('Content-Length est calculé automatiquement si absent, sans Transfer-Encoding.')}</small>
  </>
}
