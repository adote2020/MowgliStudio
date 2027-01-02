import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight, FileType, Bug, CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, CirclePause,
  CircleStop, CornerDownLeft, Minus, Pause, Play, Plus, Scan, ShieldCheck,
  ShieldX, SkipForward, Square, StepForward, TriangleAlert, Workflow,
} from 'lucide-react'
import { tr } from './i18n.js'
import { Icon, decisions } from './panels.jsx'
import { layoutFlow } from './ruleFlow.js'
import './ruleFlow.css'

const states = {
  done: ['Terminée', CheckCircle2, 'var(--green)'],
  end: ['END', CornerDownLeft, 'var(--green)'],
  exit: ['EXIT', CircleStop, 'var(--gold)'],
  waiting: ['En attente', CircleDashed, 'var(--accent)'],
  interrupted: ['Interrompue', CircleStop, 'var(--muted)'],
  paused: ['En pause', CirclePause, 'var(--gold)'],
  trigger: ['Déclencheur ignoré', SkipForward, 'var(--muted)'],
  disabled: ['Désactivée', SkipForward, 'var(--muted)'],
  redirected: ['Redirection', ArrowUpRight, 'var(--call)'],
  responded: ['Réponse générée', FileType, 'var(--call)'],
  blocked: ['Bloqué', ShieldX, 'var(--red)'],
  allowed: ['Autorisé', ShieldCheck, 'var(--green)'],
  unknown: ['Erreur', TriangleAlert, 'var(--red)'],
}
const width = 178, height = 52, gap = 96, spacing = 66, pad = 16
const left = (card) => pad + card.column * (width + gap)
const top = (card) => pad + card.row * spacing
const skipped = (card) => card.status === 'trigger' || card.status === 'disabled'

export function RuleFlow({ result, simulate, ...controls }) {
  if (!result || !result.flow.nodes.length)
    return (
      <div className="debugEmpty flowEmpty">
        <Workflow size={24} />
        {result ? result.reason || tr('Aucune règle parcourue.') : tr('Lancez une simulation pour visualiser les appels et les règles enfants.')}
        {!result && <button className="secondary" onClick={simulate}><Play />{tr('Simuler')}</button>}
      </div>
    )
  return <Diagram result={result} {...controls} />
}

function Diagram({ result, visit, inspect, step, stepForward, stop }) {
  const { nodes, omitted } = result.flow
  const { cards, rows, columns } = useMemo(() => layoutFlow(nodes), [nodes])
  const viewport = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(null)
  const [selection, select] = useState(null)
  const [playing, play] = useState(false)
  const current = selection?.nodes === nodes ? selection.id : (result.history[step]?.flowId ?? 0)
  const selected = cards[current]
  const last = cards.length - 1
  const path = new Set()
  for (let card = selected; card; card = cards[card.parent]) path.add(card.id)
  const chartWidth = columns * (width + gap) - gap + pad * 2
  const chartHeight = (rows - 1) * spacing + height + pad * 2
  const fit = Math.min(1, size.w / chartWidth, size.h / chartHeight)
  const scale = zoom ?? Math.max(0.8, fit)
  const stepFor = (card) => {
    if (card.stopLine) return card.stopStep ?? result.history.length - 1
    const index = result.history.findIndex((s) => s.flowId === card.id)
    return index < 0 ? undefined : index
  }
  function choose(id, replay = false) {
    const card = cards[id]
    select({ nodes, id })
    play(replay && id < last)
    visit(card.file, card.stopLine ?? card.line, stepFor(card))
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const box = viewport.current
    const x = (left(selected) + width / 2) * scale
    const y = (top(selected) + height / 2) * scale
    if (x - width * scale / 2 < box.scrollLeft || x + width * scale / 2 > box.scrollLeft + box.clientWidth)
      box.scrollLeft = x - box.clientWidth / 2
    if (y - height * scale / 2 < box.scrollTop || y + height * scale / 2 > box.scrollTop + box.clientHeight)
      box.scrollTop = y - box.clientHeight / 2
  }, [selected, scale, size])
  useEffect(() => {
    if (!playing || selection?.nodes !== nodes || current >= last) return
    const timer = setTimeout(() => choose(current + 1, true), 1100)
    return () => clearTimeout(timer)
  }, [playing, selection, nodes, current, last])
  const running = playing && selection?.nodes === nodes
  const selectedStep = result.history[step]?.flowId === current ? step : stepFor(selected)
  const [label, Verdict] = decisions[result.decision]
  return (
    <div className="ruleFlow">
      <div className="flowToolbar">
        <Icon icon={ChevronLeft} title={tr('Passage précédent')} disabled={!current} onClick={() => choose(current - 1)} />
        <Icon icon={running ? Pause : Play} title={running ? tr('Suspendre la lecture') : tr('Rejouer le parcours')}
          disabled={!last} onClick={() => running ? play(false) : choose(current === last ? 0 : current, true)} />
        <Icon icon={ChevronRight} title={tr('Passage suivant')} disabled={current === last} onClick={() => choose(current + 1)} />
        <span className="flowCounter">{current + 1} / {cards.length}</span>
        {!!omitted && <small className="warn">+{omitted} {tr('passages omis')}</small>}
        <span className="flowEntry" title={result.entry}>{selected.trigger} · {result.entry}</span>
        <span className={'flowVerdict ' + result.decision} title={result.reason}>
          <Verdict size={14} />{tr(label)}
        </span>
        {result.session && <>
          <Icon icon={StepForward} title={tr('Pas à pas') + ' (F10)'} onClick={stepForward} />
          <Icon icon={Square} title={tr('Arrêter') + ' (' + tr('Maj+F5') + ')'} onClick={stop} />
        </>}
        <Icon icon={Bug} title={tr('Examiner cette étape')} disabled={selectedStep == null}
          onClick={() => inspect(selectedStep)} />
        <div className="navDivider" />
        <Icon icon={Minus} title={tr('Zoom arrière')} disabled={scale <= 0.4} onClick={() => setZoom(Math.max(0.4, scale - 0.1))} />
        <button className="flowZoom" title={tr('Taille réelle')} onClick={() => setZoom(1)}>{Math.round(scale * 100)}%</button>
        <Icon icon={Plus} title={tr('Zoom avant')} disabled={scale >= 1.6} onClick={() => setZoom(Math.min(1.6, scale + 0.1))} />
        <Icon icon={Scan} title={tr('Ajuster le schéma')} onClick={() => setZoom(Math.max(0.15, fit))} />
      </div>
      <div className="flowViewport" ref={viewport}>
        <div className="flowBounds" style={{ width: chartWidth * scale, height: chartHeight * scale }}>
          <div className="flowCanvas" style={{ width: chartWidth, height: chartHeight, transform: 'scale(' + scale + ')' }}>
            <svg width={chartWidth} height={chartHeight} aria-hidden="true">
              {cards.map((card) => {
                const parent = cards[card.parent]
                if (!parent) return null
                const x = left(parent) + width, y = top(parent) + height / 2
                const end = left(card), cy = top(card) + height / 2
                return (
                  <g key={card.id} className={card.kind} opacity={path.has(card.id) ? 1 : 0.55}>
                    <path d={`M${x},${y} C${x + 24},${y} ${x + 10},${cy} ${x + 34},${cy} H${end - 5}`}
                      fill="none" stroke="currentColor" strokeDasharray={skipped(card) ? '4 3' : undefined} />
                    <path d={`M${end - 7},${cy - 4} l6,4 -6,4Z`} fill="currentColor" />
                  </g>
                )
              })}
            </svg>
            {cards.map((card) => {
              const [state, Mark, color] = states[card.status]
              const parent = cards[card.parent]
              const line = card.stopLine ?? card.line
              const location = card.file + ' · ' + tr('Ligne') + ' ' + line
              return (
                <React.Fragment key={card.id}>
                  {parent && card.kind && (
                    <button className={'flowLink ' + card.kind}
                      style={{ left: left(card) - 65, top: top(card) + height / 2 - 9 }}
                      title={parent.file + ' · ' + tr('Ligne') + ' ' + card.from}
                      onClick={() => {
                        play(false)
                        select({ nodes, id: parent.id })
                        visit(parent.file, card.from, card.callStep)
                      }}>
                      {card.kind}
                    </button>
                  )}
                  <button className={'flowCard' + (skipped(card) ? ' skipped' : '')}
                    aria-pressed={card.id === current}
                    title={[card.trigger, card.name, location, tr(state), card.stopLine && (card.reason ?? result.reason)].filter(Boolean).join('\n')}
                    style={{ left: left(card), top: top(card), width, height, '--status': color }}
                    onClick={() => choose(card.id)}>
                    <span className="flowOrder">{card.id + 1}</span>
                    <b>{card.name}</b>
                    <Mark size={15} />
                    <small><span>{tr(state)}</span> · {card.trigger?.replace('Web.', '')} · {line}</small>
                  </button>
                </React.Fragment>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
