import { tr } from './i18n.js'
import React from 'react'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { Icon } from './panels.jsx'

export function Debugger({ result, index, select, simulate }) {
  if (!result)
    return (
      <div className="debugEmpty">
        {tr('Lancez une simulation pour examiner les étapes et les variables.')}
        <button className="secondary" onClick={simulate}>
          <Play />
          {tr('Simuler')}
        </button>
      </div>
    )
  const { history, omitted } = result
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
          <strong className={color}>
            {step.title}
            {step.branch && ' · ' + step.branch}
          </strong>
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
                key={v.userDefined ? 'udv:' + v.name : v.name}
                className={'snapshotVar ' + (v.name === (v.userDefined ? step.changedUserDefined : step.changed) ? 'changed' : '')}
              >
                <code>{v.name}</code>
                <small>
                  {v.type}
                  {v.global && <span className="globalTag">{tr('Globale')}</span>}
                  {v.ruleset && <span className="globalTag">Ruleset</span>}
                  {v.userDefined && <span className="globalTag" title="MWG.UserDefinedVar">UDV</span>}
                </small>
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
