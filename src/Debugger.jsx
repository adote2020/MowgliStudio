import { tr } from './i18n.js'
import React from 'react'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Play, StepForward, Square } from 'lucide-react'
import { decisions, Icon } from './panels.jsx'

export function variableKey(v) {
  return (v.connection ? 'connection:' : v.userDefined ? 'udv:' : 'var:') + v.name
}

function isChanged(v, step) {
  if (v.connection) return v.name === step.changedConnection
  if (v.userDefined) return v.name === step.changedUserDefined
  return v.name === step.changed
}

export function VariableType({ variable: v }) {
  return (
    <small>
      {v.type}
      {v.global && <span className="globalTag">{tr('Globale')}</span>}
      {v.ruleset && <span className="globalTag">Ruleset</span>}
      {v.userDefined && <span className="globalTag" title="MWG.UserDefinedVar">UDV</span>}
      {v.connection && <span className="globalTag" title="MWG.ConnectionVariablesGet">{tr('Connexion')}</span>}
    </small>
  )
}

export function Debugger({ result, index, select, simulate, stepForward, stop }) {
  const forward = (
    <button className="debugAction accent" onClick={stepForward} aria-label={tr('Pas à pas')} title={tr('Pas à pas') + ' (F10)'}>
      <StepForward size={15} /><b>{tr('Pas à pas')}</b>
    </button>
  )
  if (!result)
    return (
      <div className="debugEmpty">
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
      </div>
      {!!omitted && (
        <small className="warn">{omitted} {tr('étapes omises. Le dernier état reste accessible.')}</small>
      )}
      <div className="stepContent" key={index}>
        <div>
          <small>{[step.file, step.routine].filter(Boolean).join(' · ')}</small>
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
                className={'snapshotVar ' + (isChanged(v, step) ? 'changed' : '')}
              >
                <code>{v.name}</code>
                <VariableType variable={v} />
                <code>{v.type === 'STRING' ? JSON.stringify(v.value) : v.value}</code>
              </div>
            ))
          ) : (
            <p>{tr('Aucune variable en cours.')}</p>
          )}
        </div>
      </div>
    </div>
  )
}
