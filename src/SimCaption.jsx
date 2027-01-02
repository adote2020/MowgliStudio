import React from 'react'
import { callHints, simulationCalls } from './simulationCalls.js'

// Conserver le nom accessible du contrôle et son comportement au clic.
export function SimCaption({ field, calls = simulationCalls[field], children }) {
  const hints = callHints(calls)
  return <span className="simCaption">
    {children}{' '}
    <span className="simCall" aria-hidden="true" title={hints.map(h => h.title).join('\n')}>
      {hints.map(({ text }, i) => <React.Fragment key={text}>
        {i > 0 && ' '}
        <span>{i === 0 && '('}{text}{i === hints.length - 1 ? ')' : '\u00a0·'}</span>
      </React.Fragment>)}
    </span>
  </span>
}
