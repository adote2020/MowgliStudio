import { tr } from './i18n.js'
import React, { useState } from 'react'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Play, StepForward, Square, Timer } from 'lucide-react'
import { decisions, Icon } from './panels.jsx'
import { variableKey, isChanged } from './watch.js'
import { WatchButton, Watches } from './DebugTools.jsx'

export function VariableType({ variable: v }) {
  return (
    <small>
      {v.type}
      {v.global && <span className="globalTag">{tr('Globale')}</span>}
      {v.ruleset && <span className="globalTag">Ruleset</span>}
      {v.userDefined && <span className="globalTag" title="MWG.UserDefinedVar">UDV</span>}
      {v.connection && <span className="globalTag" title="MWG.ConnectionVariablesGet">{tr('Connexion')}</span>}
      {v.property && <span className="globalTag" title="MWG.GetPropertyValue">{tr('Propriété')}</span>}
    </small>
  )
}

function ListMatch({ state: { last, cached, stored } }) {
  return (
    <div className="test">
      <small>{tr('Dernière recherche de liste')}{last && ' · ' + last.operation}</small>
      {last && <code>MWG.ListLastMatches() → <b className={last.matched ? 'good' : 'warn'}>
        {last.matched ? JSON.stringify(last.element) : tr('Aucune correspondance')}</b>
        {last.mapped !== undefined && ' → ' + JSON.stringify(last.mapped)}
      </code>}
      {cached && <code>{tr('En cache')} · {cached.list} → {cached.matched ? 'TRUE' : 'FALSE'}</code>}
      {stored && <details>
        <summary>{tr('Résultats enregistrés')} · {stored.rule} ({stored.entries.length})</summary>
        {stored.entries.map(entry => <code key={entry.list}>{entry.list} → {entry.matched
          ? 'TRUE · ' + JSON.stringify(entry.element) : 'FALSE'}</code>)}
      </details>}
    </div>
  )
}

function duration(ms) {
  if (!ms) return '≈ 0 ms'
  if (ms < 0.001) return '< 1 µs'
  return ms < 1 ? Math.round(ms * 1000) + ' µs' : ms.toFixed(2) + ' ms'
}

function RoutineTimes({ result, selected, jump }) {
  const steps = new Map()
  result.history.forEach((s,i) => { if (!steps.has(s.flowId)) steps.set(s.flowId,i) })
  const nodes = result.flow.nodes.filter(n => n.elapsedMs != null)
  const max = Math.max(0.001, ...nodes.map(n => n.elapsedMs))
  const depths = []
  return <div className="routineTimes">
    <p>{tr('Temps du simulateur hors pauses. Le total inclut les appels et les règles enfants.')}</p>
    {!!result.flow.omitted && <small className="warn">{tr('Trace incomplète. Les appels omis restent inclus dans le temps propre.')}</small>}
    <table>
      <thead><tr><th>Routine</th><th>{tr('Cycle')}</th><th>{tr('Temps propre')}</th><th>{tr('Temps total')}</th></tr></thead>
      <tbody>{nodes.map(n => {
        const depth = depths[n.id] = (depths[n.parent] ?? -1) + 1
        return <tr key={n.id} aria-current={selected === n.id}>
          <td><button className="accent" style={{paddingLeft:Math.min(depth,8)*14}}
            title={[n.file,n.line].join(' · ')} disabled={!steps.has(n.id)} onClick={() => jump(steps.get(n.id))}>
            {n.kind && <small>{n.kind} </small>}{n.name}
          </button></td>
          <td>{n.trigger}</td>
          <td title={n.selfMs ? undefined : tr('Durée inférieure à la résolution de l’horloge.')}>{duration(n.selfMs)}</td>
          <td title={n.elapsedMs ? undefined : tr('Durée inférieure à la résolution de l’horloge.')}>
            <div className="timeBar" style={{width:100*n.elapsedMs/max+'%'}} />{duration(n.elapsedMs)}
          </td>
        </tr>
      })}</tbody>
    </table>
  </div>
}

export function Debugger({ result, index, select, simulate, stepForward, stop, watch, watchOpen }) {
  const [timings, showTimings] = useState(false)
  const forward = (
    <button className="debugAction accent" onClick={stepForward} aria-label={tr('Pas à pas')} title={tr('Pas à pas') + ' (F10)'}>
      <StepForward size={15} /><b>{tr('Pas à pas')}</b>
    </button>
  )
  if (!result)
    return (
      watchOpen ? <div className="debugger">
        <div className="stepNav">
          <button className="debugAction good" onClick={simulate}><Play size={14} />{tr('Simuler')}</button>
          {forward}
        </div>
        <Watches watch={watch} />
      </div> : <div className="debugEmpty">
        {tr('Lancez une simulation pour examiner les étapes et les variables.')}
        <button className="secondary" onClick={simulate}>
          <Play />
          {tr('Simuler')}
        </button>
        {forward}
      </div>
    )
  const { history, omitted, session } = result
  const step = history[index]
  const hasTimes = !watchOpen && result.flow?.nodes.some(n => n.elapsedMs != null)
  const elapsed = result.flow?.nodes[step.flowId]?.elapsedMs
  const last = history.length - 1
  const color =
    step.terminal && result.decision === 'unknown'
      ? 'error'
      : step.ok === false
        ? 'warn'
        : step.ok === true
          ? 'good'
          : 'accent'
  return (
    <div className="debugger">
      <div className="stepNav">
        {session && (
          <button className="debugAction good" onClick={simulate} aria-label={tr('Continuer')} title={tr('Continuer') + ' (F5)'}>
            <Play size={14} fill="currentColor" /><b>{tr('Continuer')}</b>
          </button>
        )}
        {forward}
        {session && <Icon title={tr('Arrêter') + ' (' + tr('Maj+F5') + ')'} icon={Square} onClick={stop} />}
        <div className="navDivider" />
        <Icon title={tr('Première étape')} icon={ChevronFirst} disabled={!index} onClick={() => select(0)} />
        <Icon
          title={tr('Étape précédente')}
          icon={ChevronLeft}
          disabled={!index}
          onClick={() => select(index - 1)}
        />
        <span>
          {tr('Étape')} {index + 1} / {history.length}
        </span>
        <Icon
          title={tr('Étape suivante')}
          icon={ChevronRight}
          disabled={index === last}
          onClick={() => select(index + 1)}
        />
        <Icon
          title={tr('Dernière étape')}
          icon={ChevronLast}
          disabled={index === last}
          onClick={() => select(last)}
        />
        <input
          type="range"
          min={0}
          max={last}
          value={index}
          aria-label={tr('Étape de simulation')}
          onChange={(e) => select(Number(e.target.value))}
        />
        {step.line > 0 && (
          <button className="accent" onClick={() => select(index)}>
            {tr('Ligne')} {step.line}
          </button>
        )}
        {hasTimes && <button className="debugAction routineClock" aria-pressed={timings}
          aria-label={tr('Temps des routines')} title={tr('Temps des routines')} onClick={() => showTimings(!timings)}>
          <Timer size={15} /><b>{tr('Durées')}</b>{elapsed != null && duration(elapsed)}
        </button>}
      </div>
      {!!omitted && (
        <small className="warn">{omitted} {tr('étapes omises. Le dernier état reste accessible.')}</small>
      )}
      {watchOpen ? <Watches watch={watch} history={history} index={index} /> :
      hasTimes && timings ? <RoutineTimes result={result} selected={step.flowId}
        jump={i => { showTimings(false); select(i) }} /> :
      <div className="stepContent" key={index}>
        <div>
          <small>{[step.trigger, step.file, step.routine].filter(Boolean).join(' · ')}</small>
          {session && index !== last && (
            <button className="accent" onClick={() => select(last)}>
              {tr('En pause')} · {result.file} · {tr('Ligne')} {result.line}
            </button>
          )}
          <strong className={color}>
            {index === last && tr(decisions[result.decision][0]) + ' · '}
            {step.title}
            {step.branch && ' · ' + step.branch}
          </strong>
          {step.instruction && <code>{step.instruction}</code>}
          {step.listMatch && <ListMatch state={step.listMatch} />}
          {step.condition && <code>{step.condition}</code>}
          {step.tests?.map((t, i) => (
            <div key={i} className="test">
              {t.expression !== t.text && t.expression !== step.condition && <small>{t.expression}</small>}
              <code>
                {t.text}
                {!t.skipped && <b className={t.value ? 'good' : 'warn'}> → {t.value ? 'TRUE' : 'FALSE'}</b>}
              </code>
            </div>
          ))}
        </div>
        <div>
          <small>{tr('Variables à cette étape')}</small>
          {step.vars.length ? (
            step.vars.map((v) => (
              <div
                key={variableKey(v)}
                className={'snapshotVar ' + (watch ? 'watchable ' : '') + (isChanged(v, step) ? 'changed' : '')}
              >
                <WatchButton watch={watch} variable={v} />
                <code>{v.name}</code>
                <VariableType variable={v} />
                <code>{v.type === 'STRING' ? JSON.stringify(v.value) : v.value}</code>
              </div>
            ))
          ) : (
            <p>{tr('Aucune variable en cours.')}</p>
          )}
        </div>
      </div>}
    </div>
  )
}
