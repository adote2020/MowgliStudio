import { RE2JS } from 're2js'
import { tr } from './i18n.js'
import { checkLength } from './textSimulation.js'

export function glob(text, anchored, certificate = false) {
  const pattern = text.split(/([*?])/).map(token => {
    if (token === '*') return certificate ? '[^.]+' : '.*'
    if (token === '?') return certificate ? '[^.]' : '.'
    return RE2JS.quote(token)
  }).join('')
  return anchored ? '^' + pattern + '$' : pattern
}

function collect(regex, input, mode) {
  const matcher = regex.matcher(input)
  const groups = mode === 'whole' ? 0 : regex.groupCount()
  const items = []
  let length = 0
  while (matcher.find()) {
    // FindAll aplatit les captures de toutes les occurrences. WildcardMatch ne lit que la première.
    for (let i = groups ? 1 : 0; i <= groups; i++) {
      const value = matcher.group(i) ?? ''
      length += value.length + 1
      checkLength(length)
      items.push(value)
    }
    if (mode === 'first') break
  }
  return items
}

function replaceMatches(regex, input, template, all) {
  // Accepter les références \1 de MOWGLI et $1, sans évaluer le texte de remplacement.
  const tokens = template.split(/(\\\\|\\\d+|\$\d+|\$\$|\$&)/).filter(Boolean)
  const matcher = regex.matcher(input)
  let from = 0, output = '', expansions = 0
  while (matcher.find()) {
    // Des milliers de groupes vides peuvent épuiser le navigateur sans agrandir la sortie.
    expansions += tokens.length
    if (expansions > 500000) throw Error(tr('Trop de substitutions dans une même expression régulière.'))
    output += input.slice(from, matcher.start())
    for (const token of tokens) {
      if (token === '$$' || token === '\\\\') output += token[0]
      else if (token === '$&') output += matcher.group()
      else if (/^[\\$]\d+$/.test(token)) {
        const index = Number(token.slice(1))
        output += index <= regex.groupCount() ? matcher.group(index) ?? '' : token
      } else output += token
      checkLength(output.length)
    }
    from = matcher.end()
    if (!all) break
  }
  return output + input.slice(from)
}

export function regexAPI(compile, record) {
  const pattern = (source, name) => compile(source, name).pattern()
  const commonName = text => pattern('(?i)' + glob(text, true, true), 'MWG.X509CommonNameToRegEx')
  const join = (list, separator) => {
    checkLength(list.reduce((length, item) => length + item.length, Math.max(0, list.length - 1) * separator.length))
    return list.join(separator)
  }
  const headerValues = (headers, key, source) => {
    const regex = compile(source, 'MWG.GetAllMatching')
    return (headers.get(key.toLowerCase()) ?? []).filter(value => regex.matches(value))
  }
  return {
    'RegExJSi.List': () => [],
    'RegExJSi.Matches': (patterns, input) => {
      const matches = p => compile(p, 'RegExJSi.Matches').matches(input)
      if (!Array.isArray(patterns)) return matches(patterns)
      const found = patterns.find(matches)
      record('RegExJSi.Matches', found)
      return found !== undefined
    },
    'RegExJSi.Search': (p, s) => compile(p, 'RegExJSi.Search').matcher(s).find(),
    'RegExJSi.FindAll': (p, s) => collect(compile(p, 'RegExJSi.FindAll'), s, 'groups'),
    'RegExJSi.SearchAllMatches': (p, s) => collect(compile(p, 'RegExJSi.SearchAllMatches'), s, 'whole'),
    'RegExJSi.WildcardMatch': (p, s) => collect(compile(p, 'RegExJSi.WildcardMatch'), s, 'first'),
    'RegExJSi.ReplaceAllMatches': (p, s, t) => replaceMatches(compile(p, 'RegExJSi.ReplaceAllMatches'), s, t, true),
    'RegExJSi.ReplaceFirstMatch': (p, s, t) => replaceMatches(compile(p, 'RegExJSi.ReplaceFirstMatch'), s, t, false),
    'RegExJSi.GlobToRegExJSi': (s, anchor) => pattern(glob(s, anchor), 'RegExJSi.GlobToRegExJSi'),
    'RegExJSi.Append': (list, source) => [...list, pattern(source, 'RegExJSi.Append')],
    'RegExJSi.Add': (list, source) => {
      const value = pattern(source, 'RegExJSi.Add')
      checkLength(JSON.stringify(list).length + JSON.stringify(value).length + (list.length ? 1 : 0))
      list.push(value)
    },
    'RegExJSiList.ToString': join,
    'RegExJSiListPtr.ToString': join,
    ToRegExJSiList: values => values.map(s => '^' + RE2JS.quote(s) + '$'),
    FindWildCardMatch: (values, wildcard) => {
      const regex = compile(glob(wildcard, true), 'FindWildCardMatch')
      const i = values.findIndex(value => regex.matches(value))
      record('FindWildCardMatch', values[i])
      return i
    },
    'MWG.GlobOrRegExToRegEx': source => {
      const wrapped = /^reg(?:ex)?\(([\s\S]*)\)$/i.exec(source)
      const literal = /^\/(.*)\/(i?)$/.exec(source)
      const raw = wrapped ? wrapped[1] : literal ? (literal[2] ? '(?i)' : '') + literal[1] : glob(source, true)
      return pattern(raw, 'MWG.GlobOrRegExToRegEx')
    },
    'MWG.X509CommonNameToRegEx': commonName,
    'MWG.X509CommonNamesToRegExList': values => values.map(commonName),
    'MWG.GetAllMatching': headerValues,
    'MWG.GetAnyMatching': (...args) => headerValues(...args)[0] ?? '',
    'MWG.HasMatchingHeader': (...args) => headerValues(...args).length > 0,
    'MWG.RemoveAllMatching': (headers, key, source) => {
      const regex = compile(source ?? key, 'MWG.RemoveAllMatching')
      const keys = source === undefined ? headers.keys() : [key.toLowerCase()]
      for (const name of keys) {
        const kept = (headers.get(name) ?? []).filter(value => !regex.matches(value))
        if (kept.length) headers.set(name, kept)
        else headers.delete(name)
      }
    },
  }
}
