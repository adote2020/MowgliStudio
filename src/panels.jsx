import { currentLanguage, tr } from './i18n.js'
import { SimCaption } from './SimCaption.jsx'
import { CloudFields } from './CloudFields.jsx'
import { UCEFields } from './UCEServices.jsx'
import { uceDefaults } from './privateApps.js'
import { ExecutionFields } from './ExecutionFields.jsx'
import { InternetFields } from './InternetFields.jsx'
import { EngineFields } from './EngineFields.jsx'
import { autoResponse, isResponseCycle } from './internet.js'
import { coverageCsv, simulationLabels } from './coverage.js'
import './simulator.css'
import { sampleDNS } from './networkSimulation.js'
import { networkDialog } from './NetworkEditor.jsx'
import React, { useState } from 'react'
import {
  X,
  Plus,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  Globe,
  Tag,
  FileType,
  UserRound,
  Network,
  Monitor,
  ShieldCheck,
  ShieldX,
  ShieldQuestion,
  ShieldMinus,
  Pause,
  FlaskConical,
  Maximize2,
  Cloud,
  ExternalLink,
  Search,
  FilePlus2,
  CornerDownLeft,
  BookOpen,
  Clock3,
  ArrowUpRight,
  Trash2,
  Play,
} from 'lucide-react'
import { triggers, references, signatures, help } from './catalog.js'
import { defaults, fields, operations, generate, template, httpMethods, httpVersions, authenticationMethods, clientInfoExample } from './samples.js'
import { parseClientInfo, simulationStatus } from './runtime.js'
import { categoryMapping } from './dataSimulation.js'
import { zones, zoneLabel } from './dateSimulation.js'
import { analyze } from './language.js'
import { simulatedCategories, urlCategories, withCategories } from './urlCategories.js'
import { CategoryPicker } from './CategoryPicker.jsx'
import { mediaLabel, mediaSelection } from './mediaCatalog.js'

export const decisions = {
  redirected: ['Redirection', ArrowUpRight],
  responded: ['Réponse générée', FileType],
  paused: ['En pause', Pause],
  allowed: ['Autorisé', ShieldCheck],
  blocked: ['Bloqué', ShieldX],
  neutral: ['Sans décision', ShieldMinus],
  unknown: ['Indéterminé', ShieldQuestion],
}
export function Icon({ title, icon: I, onClick, active = false, children, ...rest }) {
  return (
    <button
      type="button"
      className={'icon ' + (active ? 'active' : '')}
      aria-label={title}
      title={title}
      onClick={onClick}
      {...rest}
    >
      {I ? <I /> : children}
    </button>
  )
}
export function Select({ value, onChange, options, labelFor = String, ...props }) {
  return (
    <span className="select">
      <select {...props} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((x) => (
          <option key={x} value={x}>{labelFor(x)}</option>
        ))}
      </select>
      <ChevronDown size={14} />
    </span>
  )
}
export function Modal({ title, close, children, wide = false }) {
  return (
    <div
      className="backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className={'dialog ' + (wide ? 'wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="dialogTitle">
          <h2>{title}</h2>
          <Icon icon={X} title={tr('Fermer')} onClick={close} />
        </div>
        {children}
      </div>
    </div>
  )
}
export const categoryDialog = 'Catégories URL simulées'
export const mediaDialog = 'Types de média simulés'

export function SimulationMedia({ ctx, lists, apply, close }) {
  const [tentative, setTentative] = useState(false)
  const [confirmed, setConfirmed] = useState(() => mediaSelection(ctx.mediaTypes ?? [], ctx.mediaKeys))
  const [possible, setPossible] = useState(() => mediaSelection(ctx.notEnsuredMediaTypes ?? [], ctx.notEnsuredMediaKeys))
  const [composite, setComposite] = useState(String(ctx.compositeObject ?? 'auto'))
  const values = tentative ? possible : confirmed
  const available = lists.filter(l => l.kind === 'MediaType' && l.values.length &&
    mediaSelection(l.values, l.mediaKeys).every(Number.isInteger))
  function update(next) {
    const chosen = new Set(next.map(mediaLabel))
    const other = (tentative ? confirmed : possible).filter(key => !chosen.has(mediaLabel(key)))
    setConfirmed(tentative ? other : next)
    setPossible(tentative ? next : other)
  }
  function save() {
    const next = {
      ...ctx, mediaTypes: confirmed.map(mediaLabel), mediaKeys: confirmed,
      notEnsuredMediaTypes: possible.map(mediaLabel), notEnsuredMediaKeys: possible,
    }
    if (composite === 'auto') delete next.compositeObject
    else next.compositeObject = composite === 'true'
    apply(next)
  }
  return (
    <div className="modalBody simCategories">
      <div className="mediaMode">
        <button type="button" aria-pressed={!tentative} onClick={() => setTentative(false)}>
          {tr('Confirmés')} <span className="count">{confirmed.length}</span>
        </button>
        <button type="button" aria-pressed={tentative} onClick={() => setTentative(true)}>
          {tr('Possibles')} <span className="count">{possible.length}</span>
        </button>
        <div className="spacer" />
        {!!available.length && <select aria-label={tr('Charger une liste SSE')} value="" onChange={e => {
          const list = available.find(l => l.id === e.target.value)
          if (list) update(mediaSelection(list.values, list.mediaKeys))
        }}>
          <option value="" disabled>{tr('Charger une liste SSE')}</option>
          {available.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>}
      </div>
      <div className="simCategoryInfo">
        <code>{tentative ? 'MediaType.NotEnsured()' : 'MediaType.Ensured()'}</code>{' '}
        {tr('renvoie les types dans l’ordre de sélection. Un type coché est retiré de l’autre sélection.')}
      </div>
      <CategoryPicker media simulation values={values} onChange={update} />
      <div className="mediaMode">
        <label><SimCaption field="compositeObject">{tr('Objet composite')}</SimCaption>
          <Select options={['auto', 'true', 'false']} labelFor={v => v === 'auto' ? tr('Automatique') : v.toUpperCase()}
            value={composite} onChange={setComposite} />
        </label>
        <div className="spacer" />
        <button className="secondary" onClick={close}>{tr('Annuler')}</button>
        <button className="primary" onClick={save}>{tr('Appliquer ·')} {confirmed.length + possible.length}</button>
      </div>
    </div>
  )
}

function SimulationPickerField({ field, title, icon: SymbolIcon, values, empty, open }) {
  return (
    <div className="simCategoryField">
      <SimCaption field={field}>{tr(title)}</SimCaption>
      <button type="button" className="simCategoryButton" aria-haspopup="dialog"
        aria-label={tr(title) + ' · ' + values.length}
        title={values.join('\n') || tr(empty)} onClick={open}>
        <SymbolIcon size={15} />
        <span>{values.join(', ') || tr(empty)}</span>
        {values.length > 0 && <b className="count">{values.length}</b>}
        <ChevronRight size={15} />
      </button>
    </div>
  )
}

export function SimulationCategories({ ctx, lists, apply, close }) {
  const [values, setValues] = useState(() => simulatedCategories(ctx))
  const [gtiMapping, setMapping] = useState(ctx.gtiMapping ?? '')
  let mappingError
  try { categoryMapping(gtiMapping) } catch (error) { mappingError = error.message }
  const [custom, setCustom] = useState('')
  const label = custom.trim()
  const historical = new Set(lists.filter((l) => l.kind === 'Category').flatMap((l) => l.values))
  return (
    <div className="modalBody simCategories">
      <CategoryPicker simulation values={values} onChange={setValues} />
      <div className="simCategoryInfo">
        <p>
          <code>MWG.UrlCategories()</code> {tr('renvoie les catégories dans l’ordre de sélection.')}
        </p>
        <p>
          <code>MWG.Url().Category()</code>{' '}
          {values.length ? (
            <>
              {tr('renvoie')} <strong>{values[0]}</strong>.
            </>
          ) : (
            tr('reste indéterminée si le vecteur est vide.')
          )}
        </p>
      </div>
      <details>
        <summary>
          <ChevronRight />
          {tr('Ajouter un libellé de test')}
        </summary>
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault()
            if (!label || values.includes(label)) return
            setValues([...values, label])
            setCustom('')
          }}
        >
          <input
            aria-label={tr('Libellé de test')}
            list="historicalCategories"
            value={custom}
            placeholder={tr('Ex. Social Media')}
            onChange={(event) => setCustom(event.target.value)}
          />
          <datalist id="historicalCategories">
            {[...historical]
              .filter((value) => !urlCategories.has(value))
              .map((value) => (
                <option key={value} value={value} />
              ))}
          </datalist>
          <button className="secondary" disabled={!label || values.includes(label)}>
            <Plus />
            {tr('Ajouter')}
          </button>
        </form>
      </details>
      <details>
        <summary><ChevronRight />{tr('Correspondances GTI (facultatif)')}</summary>
        <label>
          <SimCaption field="gtiMapping">{tr('Associez chaque ID numérique à un libellé de catégorie.')}</SimCaption>
          <textarea rows={3} value={gtiMapping} spellCheck={false} aria-invalid={!!mappingError}
            placeholder={'{"12345": "Test"}'} onChange={event => setMapping(event.target.value)} />
        </label>
      </details>
      {mappingError && <small className="error" role="alert">{mappingError}</small>}
      <div className="actions">
        <button className="secondary" onClick={close}>
          {tr('Annuler')}
        </button>
        <button className="primary" disabled={!!mappingError}
          onClick={() => apply(withCategories({ ...ctx, gtiMapping }, values))}>
          {tr('Appliquer ·')} {values.length}
        </button>
      </div>
    </div>
  )
}
function HttpResult({ http }) {
  return (
    <details className="httpResult">
      <summary><ChevronRight />{tr('Transaction HTTP')}</summary>
      {http.redirect && <p>{http.redirect.ruleset} → {http.redirect.rule}</p>}
      <strong>{tr('Requête')}</strong>
      <p>MWG.ClientIP · {http.clientIp}</p>
      {http.network?.destination && <p>MWG.DestinationIP · {http.network.destination} · {http.network.ms} ms</p>}
      {http.network?.egress && <p>
        {http.network.egress.dedicated ? tr('IP dédiée') + ' · ' + http.network.egress.id : tr('IP partagée')}
        {' → '}{http.network.egress.ip}
      </p>}
      {http.coaching?.map(({ id, remaining }) => <p key={id}>
        Coaching · {id} · {remaining ? remaining + ' s' : tr('Session expirée')}
      </p>)}
      {http.network?.nextHops?.map(({ host, port }, i) => <p key={i}>Proxy · {host} · {port}</p>)}
      <pre>{http.firstLine}{'\n'}{http.url}{'\n'}{http.requestHeaders}
        {http.requestBody && '\n\n' + http.requestBody}</pre>
      {http.status !== undefined && <>
        <strong>{tr('Réponse')} · {http.status}</strong>
        <pre>{http.responseHeaders}{http.responseBody && '\n\n' + http.responseBody}</pre>
      </>}
      {http.blockHeaders && <><strong>MWG.BlockHeaders</strong><pre>{http.blockHeaders}</pre></>}
      {http.tunnel && <p>MWG.HTTPTunnelEnabled · TRUE</p>}
      {http.webSocketSupport && <p>MWG.EnableWebSocketSupport · TRUE</p>}
    </details>
  )
}
const simulatorTabs = {
  request: 'Requête', http: 'HTTP', internet: 'Internet',
  client: 'Client', auth: 'Auth', context: 'Contexte',
  cloud: 'Cloud', risk: 'Réputation', properties: 'Propriétés', uce: 'UCE', engines: 'Moteurs',
}
export function Simulator({ ctx, setCtx, result, go, close, run, chooseCategories, chooseMedia, chooseNetwork, editApp, tab, selectTab, configuredId }) {
  const categories = simulatedCategories(ctx)
  const media = [...(ctx.mediaTypes ?? []), ...(ctx.notEnsuredMediaTypes ?? []).map(type => type + ' (?)')]
  const { error: scpError } = parseClientInfo(ctx.scpClientInfo)
  const set = (key) => (value) => setCtx({ ...ctx, [key]: value })
  const select = (key, opts) => <Select value={ctx[key]} options={opts} onChange={set(key)} />
  const input = (key, I) => (
    <span className="input">
      {I && <I size={15} />}
      <input spellCheck="false" value={ctx[key]} onChange={(e) => set(key)(e.target.value)} />
    </span>
  )
  const [label, Mark] = decisions[result?.decision] || []
  const response = isResponseCycle(ctx)
  const internetShortcut = <button className="secondary simCloudShortcut" onClick={() => selectTab('internet')}>
    <Globe size={16} />{tr('Internet local')} · {tr('Réponse')} HTTP {ctx.status}<ChevronRight size={14} />
  </button>
  return (
    <aside className={tab ? 'simPanel simExpanded' : 'simPanel'}>
      <div className="panelTitle">
        <FlaskConical size={17} className="accent" />
        {tr('Simulateur')}
        <div className="spacer" />
        {!tab && <Icon icon={Maximize2} title={tr('Agrandir le simulateur')} onClick={() => selectTab()} />}
        <Icon icon={RotateCcw} title={tr('Réinitialiser le contexte')} onClick={() => setCtx(ctx.uce
          ? { ...defaults, uce:{ ...uceDefaults, apps:ctx.uce.apps,
            ...(ctx.uce.services && { services:{ ...ctx.uce.services, sessions:[], responseDelay:0 } }) } } : { ...defaults })} />
        <Icon icon={X} title={tr('Masquer le simulateur')} onClick={close} />
      </div>
      {tab && <div className="simTabs">
        {Object.entries(simulatorTabs).map(([id, title]) =>
          <button key={id} className={id === 'engines' ? 'engineTab' : undefined} aria-pressed={tab === id} title={tr(id === 'auth' ? 'Authentification' : id === 'uce' ? 'Applications privées UCE' : title)}
            onClick={() => selectTab(id)}>{tr(title)}</button>)}
      </div>}
      <div className="simScroll" key={tab || 'compact'}>
        <div className="fields">
          {(!tab || tab === 'request') && <>
            <label><SimCaption field="trigger">{tr('Déclencheur')}</SimCaption>{select('trigger', triggers)}</label>
            {ctx.trigger === 'EmbeddedObject' && (
              <label><SimCaption field="initial">{tr('Déclencheur initial')}</SimCaption>{select('initial', triggers.slice(0, 2))}</label>
            )}
            {ctx.trigger === 'Web.Request' && <label className="simFlag">
              <input type="checkbox" checked={autoResponse(ctx)} onChange={e => set('autoResponse')(e.target.checked)} />
              {tr('Simuler automatiquement Web.Response')}
            </label>}
            {(!tab || response || autoResponse(ctx)) && internetShortcut}
            <label><SimCaption field="url">{tr('URL cible')}</SimCaption>{input('url', Globe)}</label>
            <details className="simClock">
              <summary>
                <ChevronRight />{tr('Horloge de simulation')}
                {(ctx.simulationTime || ctx.timezoneOffset || ctx.randomSeed) && <Clock3 size={14} className="accent" />}
              </summary>
              <label>
                <SimCaption field="simulationTime">{tr('Date et heure locales')}</SimCaption>
                <input type="datetime-local" step="0.001" min="0001-01-01T00:00" max="9999-12-31T23:59:59.999"
                  value={ctx.simulationTime} onChange={event => set('simulationTime')(event.target.value)} />
              </label>
              <label><SimCaption field="timezoneOffset">{tr('Décalage UTC')}</SimCaption>
                <Select value={ctx.timezoneOffset} options={zones} labelFor={zoneLabel} onChange={set('timezoneOffset')} />
              </label>
              {ctx.simulationTime
                ? <button className="secondary" onClick={() => set('simulationTime')('')}>
                    <RotateCcw size={14} />{tr('Utiliser l’heure actuelle')}
                  </button>
                : <small>{tr('Sans date fixe, chaque simulation utilise l’heure de son démarrage.')}</small>}
              <label><SimCaption field="randomSeed">{tr('Graine aléatoire (facultative)')}</SimCaption>
                <input value={ctx.randomSeed ?? ''} maxLength={128} onChange={e => set('randomSeed')(e.target.value)} />
              </label>
              <small>{tr('Une même graine reproduit les tirages de MWG.RandomNumber à chaque simulation.')}</small>
            </details>
            <SimulationPickerField field="urlCategories" title={categoryDialog} icon={Tag} values={categories} open={chooseCategories}
              empty={ctx.urlCategories ? 'Aucune catégorie' : 'Choisir des catégories…'} />
            <SimulationPickerField field="mediaTypes" title={mediaDialog} icon={FileType} values={media} open={chooseMedia}
              empty={ctx.mediaTypes ? 'Aucun type de média sélectionné' : 'Choisir des types de média…'} />
            <label>
              <SimCaption field="method">{tr('Méthode HTTP')}</SimCaption>
              {select('method', httpMethods)}
            </label>
            {!tab && <button className="secondary simCloudShortcut" onClick={() => selectTab('cloud')}>
              <Cloud size={16} />{tr('Cloud, réputation et risques')}<ChevronRight size={14} />
            </button>}
            {!tab && <button className="secondary simCloudShortcut" onClick={() => selectTab('uce')}>
              <Network size={16} />{tr('Applications privées UCE')}<ChevronRight size={14} />
            </button>}
            {!tab && <button className="secondary simCloudShortcut" onClick={() => selectTab('engines')}>
              <ShieldCheck size={16} />{tr('Moteurs')} · AV, DLP, RBI, SSL<ChevronRight size={14} />
            </button>}
          </>}
          {(!tab || tab === 'client') && <>
            <label><SimCaption field="ip">{tr('Adresse IP client')}</SimCaption>{input('ip', Network)}</label>
            <label><SimCaption field="clientHostname">Client Hostname</SimCaption>{input('clientHostname', Monitor)}</label>
            <SimulationPickerField field="network" title={networkDialog} icon={Network} open={chooseNetwork}
              values={(ctx.network?.dns ?? sampleDNS).map(row => row.host)} empty="Ajouter un hôte" />
            <div className="scpField">
              <div className="row">
                <label htmlFor="scpClientInfo"><SimCaption field="scpClientInfo">SCP Client Info</SimCaption></label>
                <div className="spacer" />
                {!ctx.scpClientInfo.trim() && (
                  <button
                    type="button"
                    className="textBtn"
                    onClick={() => set('scpClientInfo')(JSON.stringify(clientInfoExample, null, 2))}
                  >
                    {tr('Insérer un exemple')}
                  </button>
                )}
              </div>
              <textarea
                id="scpClientInfo"
                rows={3}
                spellCheck="false"
                placeholder={'{\n  "systemname": "desktop-demo"\n}'}
                aria-invalid={!!scpError}
                aria-describedby={scpError ? 'scpError' : undefined}
                value={ctx.scpClientInfo}
                onChange={(e) => set('scpClientInfo')(e.target.value)}
              />
              {scpError && <small id="scpError" className="error" role="status">{scpError}</small>}
            </div>
            <label>
              <SimCaption field="authenticationMethod">Authentication Method</SimCaption>
              {select('authenticationMethod', authenticationMethods)}
            </label>
            <label title="MWG.Username() → STRING"><SimCaption field="user">{tr('Nom d’utilisateur')}</SimCaption>{input('user', UserRound)}</label>
            <label>
              <SimCaption field="groups">{tr('Groupe Utilisateurs')}</SimCaption>
              <textarea
                rows={2}
                spellCheck="false"
                placeholder={tr('ENTREPRISE\\Support\nAccès Web')}
                aria-describedby="userGroupsHint"
                value={ctx.groups ?? ''}
                onChange={(e) => set('groups')(e.target.value)}
              />
            </label>
            <small id="userGroupsHint">{tr('Groupes AD séparés par des virgules ou des retours à la ligne.')}</small>
          </>}
          {tab === 'internet' && <InternetFields ctx={ctx} setCtx={setCtx} />}
          {tab === 'engines' && <EngineFields value={ctx.engines} change={set('engines')} selectTab={selectTab} />}
          {tab === 'uce' && <UCEFields ctx={ctx} setCtx={setCtx} edit={editApp} chooseNetwork={chooseNetwork} />}
          {(!tab || tab === 'http') && <>
            {tab && internetShortcut}
            {!tab && response && <label><SimCaption field="status">{tr('Statut HTTP')}</SimCaption>{input('status')}</label>}
            <details open={!!tab}>
              <summary>
                <ChevronRight />
                {tr('En-têtes HTTP')} <span className="count">{ctx.headers.split('\n').filter(Boolean).length}</span>
              </summary>
              <label>
                <SimCaption field="headers">{tr('Requête')}</SimCaption>
                <textarea rows={3} value={ctx.headers} onChange={(e) => set('headers')(e.target.value)} />
                <small>Cookie: lang=fr; theme=dark</small>
              </label>
              {!tab && response && (
                <label>
                  <SimCaption field="responseHeaders">{tr('Réponse')}</SimCaption>
                  <textarea
                    rows={3}
                    value={ctx.responseHeaders}
                    onChange={(e) => set('responseHeaders')(e.target.value)}
                  />
                  <small>Set-Cookie: lang=fr; Path=/</small>
                </label>
              )}
            </details>
            <details open={!!tab}>
              <summary><ChevronRight />{tr('Corps et version HTTP')}</summary>
              <label><SimCaption field="httpVersion">{tr('Version HTTP')}</SimCaption>{select('httpVersion', httpVersions)}</label>
              <label>
                <SimCaption field="requestBody">{tr('Corps de la requête')}</SimCaption>
                <textarea rows={4} spellCheck={false} value={ctx.requestBody}
                  onChange={(e) => set('requestBody')(e.target.value)} />
                {ctx.method === 'POST' && <small>application/x-www-form-urlencoded · lang=fr&amp;id=42</small>}
              </label>
              {!tab && response && <label>
                <SimCaption field="responseBody">{tr('Corps de la réponse')}</SimCaption>
                <textarea rows={4} spellCheck={false} value={ctx.responseBody}
                  onChange={(e) => set('responseBody')(e.target.value)} />
              </label>}
            </details>
            <details>
              <summary><ChevronRight />{tr('Proxy HTTP')}</summary>
              <label title="MWG.ProxyPort()"><SimCaption field="proxyPort">{tr('Port du proxy')}</SimCaption>{input('proxyPort')}</label>
              <label><SimCaption field="endUserUrl">{tr('URL utilisateur')}</SimCaption>{input('endUserUrl')}</label>
              <label><SimCaption field="globalResourceUrl">{tr('URL de la ressource globale')}</SimCaption>{input('globalResourceUrl')}</label>
              <label title="MWG.ProtocolFailureDescription()"><SimCaption field="protocolFailure">{tr('Erreur de protocole')}</SimCaption>{input('protocolFailure')}</label>
            </details>
          </>}
          {(tab === 'cloud' || tab === 'risk') && <CloudFields
            value={ctx.cloud} configuredId={configuredId} change={set('cloud')} reputation={tab === 'risk'} />}
          {['context', 'auth', 'properties'].includes(tab) &&
            <ExecutionFields tab={tab} value={ctx.execution} change={set('execution')}>
              <label><SimCaption field="authenticationMethod">Authentication Method</SimCaption>{select('authenticationMethod', authenticationMethods)}</label>
              <label><SimCaption field="user">{tr('Nom d’utilisateur')}</SimCaption>{input('user', UserRound)}</label>
            </ExecutionFields>}
        </div>
        {(!tab || result) && <div className="resultSection">
          <div className="sectionTitle">
            {tr('Résultat')}{' '}
            {result?.trigger && <small>{result.trigger}</small>}
            {result && (
              <small>
                <Clock3 size={12} />
                {result.ms.toLocaleString(currentLanguage(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ms
              </small>
            )}
          </div>
          {result ? (
            <div className={'verdict ' + result.decision}>
              <Mark size={24} />
              <div>
                <strong>{tr(label)}</strong>
                <p>{result.reason}</p>
                {!!result.line && (
                  <button className="lineLink" onClick={() => go(result.line)}>
                    {result.file !== result.entry && result.file + ' · '}{tr('Ligne')} {result.line}{' '}
                    <ArrowUpRight size={13} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <button className="secondary full" onClick={run}>
              <Play size={15} />
              {tr('Lancer la simulation')}
            </button>
          )}
          {result?.http && <HttpResult http={result.http} />}
        </div>}
      </div>
      {tab && <div className="simRun">
        {result && <button className={'simStatus ' + result.decision}
          onClick={e => e.currentTarget.closest('.simExpanded').querySelector('.resultSection').scrollIntoView({ block: 'nearest' })}>
          <Mark size={16} />{tr(label)}
        </button>}
        <div className="spacer" />
        <button className="primary" onClick={run}><Play size={15} />
          {tr(result?.decision === 'paused' ? 'Continuer' : 'Lancer la simulation')}
        </button>
      </div>}
    </aside>
  )
}
export function Generator({ insert, create }) {
  const [rule, set] = useState(() => ({ ...template, name: tr(template.name), reason: tr(template.reason) }))
  const code = generate(rule),
    ok = /^[a-zA-Z]\w*$/.test(rule.name) && analyze(code).valid
  const change = (o) => set({ ...rule, ...o })
  return (
    <div className="modalBody generator">
      <div className="pair">
        <label>
          {tr('Nom de la routine')}
          <input autoFocus value={rule.name} onChange={(e) => change({ name: e.target.value })} />
        </label>
        <label>
          <SimCaption field="trigger">{tr('Déclencheur')}</SimCaption>
          <Select
            options={[...triggers, 'ANY']}
            value={rule.trigger}
            onChange={(trigger) => change({ trigger })}
          />
        </label>
      </div>
      <div className="row">
        <b>Conditions</b>
        <div className="spacer" />
        {rule.conditions.length > 1 && (
          <Select
            aria-label={tr('Combiner')}
            options={['AND', 'OR']}
            value={rule.join}
            onChange={(join) => change({ join })}
          />
        )}
        <button
          className="textBtn"
          onClick={() => change({ conditions: [...rule.conditions, { ...template.conditions[0] }] })}
        >
          <Plus />
          {tr('Ajouter')}
        </button>
      </div>
      {rule.conditions.map((c, i) => {
        const update = (o) =>
          change({ conditions: rule.conditions.map((a, j) => (i === j ? { ...a, ...o } : a)) })
        return (
          <div className="condition" key={i}>
            <Select
              aria-label={tr('Champ')}
              options={Object.keys(fields)}
              labelFor={tr}
              value={c.field}
              onChange={(field) => update(field === 'Authentication Method'
                ? { field, value: defaults.authenticationMethod }
                : { field })}
            />
            <Select
              aria-label={tr('Opérateur')}
              options={Object.keys(operations)}
              labelFor={tr}
              value={c.op}
              onChange={(op) => update({ op })}
            />
            {c.field === 'En-tête' && (
              <input
                aria-label={tr('Nom de l’en-tête')}
                value={c.header}
                onChange={(e) => update({ header: e.target.value })}
              />
            )}
            {c.field === 'SCP Client Info' && (
              <input
                aria-label={tr('Clé JSON')}
                placeholder={tr('Clé JSON')}
                value={c.scpKey ?? 'systemname'}
                onChange={(e) => update({ scpKey: e.target.value })}
              />
            )}
            {c.field === 'Authentication Method' ? (
              <Select aria-label={tr('Valeur')} options={authenticationMethods} value={c.value}
                onChange={(value) => update({ value })} />
            ) : (
              <input aria-label={tr('Valeur')} value={c.value} onChange={(e) => update({ value: e.target.value })} />
            )}
            {rule.conditions.length > 1 && (
              <Icon
                icon={Trash2}
                title={tr('Supprimer la condition')}
                onClick={() => change({ conditions: rule.conditions.filter((_, k) => k !== i) })}
              />
            )}
          </div>
        )
      })}
      <div className="pair">
        <label>
          Action
          <Select
            options={['Bloquer', 'Autoriser']}
            labelFor={tr}
            value={rule.action === 'Block' ? 'Bloquer' : 'Autoriser'}
            onChange={(a) =>
              change({
                action: a === 'Bloquer' ? 'Block' : 'Allow',
                reason: a === 'Bloquer' ? tr('Domaine interdit') : tr('Accès autorisé'),
              })
            }
          />
        </label>
        <label>
          {tr('Motif')}
          <input value={rule.reason} onChange={(e) => change({ reason: e.target.value })} />
        </label>
      </div>
      <pre>{code}</pre>
      {!ok && <p className="error">{tr('Vérifiez le nom de la routine et les valeurs saisies.')}</p>}
      {rule.action === 'Allow' && <small>{tr('MWG.Allow interrompt aussi les déclencheurs suivants.')}</small>}
      <div className="actions">
        {insert && (
          <button className="secondary" disabled={!ok} onClick={() => insert('\n\n' + code, true)}>
            <CornerDownLeft />
            {tr('Ajouter au fichier')}
          </button>
        )}
        <button className="primary" disabled={!ok} onClick={() => create(rule.name + '.mwg', code)}>
          <FilePlus2 />
          {tr('Créer un fichier')}
        </button>
      </div>
    </div>
  )
}
function exportCoverage(matches) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([coverageCsv(matches)], { type: 'text/csv;charset=utf-8' }))
  link.href = url
  link.download = 'MowgliStudio-coverage.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const simulationHints = {
  available: 'Cette signature est simulée localement.',
  partial: 'Simulation limitée à une approximation ou à la trace de l’appel.',
  configurable: 'Le résultat dépend des données du simulateur, des listes ou de la configuration du projet.',
  unavailable: 'Signature reconnue par l’éditeur sans simulation locale.',
}
const libraryEntries = signatures.map(s => ({
  ...s, status: simulationStatus(s), searchName: s.name.toLowerCase(), searchLabel: s.label.toLowerCase(),
}))
export function Library({ insert, initial = '' }) {
  const [q, setQ] = useState(initial),
    [mode, setMode] = useState('Tout'),
    [status, setStatus] = useState('all')
  const search = q.trim().toLowerCase()
  const matches = libraryEntries.filter(
    (s) =>
      (status === 'all' || status === s.status) &&
      (mode === 'Tout' || (mode === 'Procédures') === (s.result === 'VOID')) &&
      (s.searchLabel.includes(search) || s.searchName.includes(search)),
  )
  if (search) {
    // Afficher les fonctions recherchées avant les signatures qui mentionnent seulement leur type.
    const rank = s => s.searchName === search ? 0 : s.searchName.startsWith(search) ? 1 :
      s.searchName.includes(search) ? 2 : 3
    matches.sort((a, b) => rank(a) - rank(b))
  }
  return (
    <div className="modalBody library">
      <div className="row libraryFilters">
        <span className="input">
          <Search size={16} />
          <input
            autoFocus
            aria-label={tr('Rechercher une signature, un type…')}
            placeholder={tr('Rechercher une signature, un type…')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </span>
        <Select
          aria-label={tr('Type de référence')}
          options={['Tout', 'Fonctions', 'Procédures']}
          labelFor={tr}
          value={mode}
          onChange={setMode}
        />
        <Select
          aria-label={tr('Simulation locale')}
          options={Object.keys(simulationLabels)}
          labelFor={key => tr(simulationLabels[key])}
          value={status}
          onChange={setStatus}
        />
      </div>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <small aria-live="polite">{matches.length} {tr('signatures · Cliquez pour insérer au curseur')}</small>
        <div className="spacer" />
        <button className="textBtn" disabled={!matches.length} onClick={() => exportCoverage(matches)}>
          {tr('Exporter la couverture (CSV)')}
        </button>
      </div>
      <div className="matches" key={JSON.stringify([q, mode, status])}>
        {!matches.length && <p>{tr('Aucune signature ne correspond à ces filtres.')}</p>}
        {matches.map((s) => (
          <button
            key={s.label}
            onClick={() =>
              insert(s.memberExample || s.name + '(' + s.args.map((a, i) => 'arg' + (i + 1)).join(', ') + ')')
            }
          >
            <div>
              <code>{s.label}</code>
              {help[s.name] && <p>{tr(help[s.name])}</p>}
            </div>
            <span className={'simulationBadge ' + s.status} title={tr(simulationHints[s.status])}>
              {tr(simulationLabels[s.status])}
            </span>
            <Plus size={15} />
          </button>
        ))}
      </div>
      <b>
        <BookOpen size={16} /> {tr('Documentation Skyhigh')}
      </b>
      <div className="links">
        {Object.entries(references).map(([k, v]) => (
          <a target="_blank" rel="noreferrer" key={k} href={'https://success.skyhighsecurity.com/docs/' + v}>
            {tr(k)} <ExternalLink size={12} />
          </a>
        ))}
      </div>
    </div>
  )
}
