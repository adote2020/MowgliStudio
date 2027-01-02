import { tr } from './i18n.js'
import { checkLength } from './textSimulation.js'

const pad = (n, width = 2) => String(n).padStart(width, '0')
const months = 'January February March April May June July August September October November December'.split(' ')
const days = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')
const minutes = 60_000
const validDate = date => Number.isFinite(date.getTime())
const dateError = () => Error(tr('Date ou heure ISO invalide.'))

function zoneString(offset, separator = ':') {
  const magnitude = Math.abs(offset)
  return (offset < 0 ? '-' : '+') + pad(Math.floor(magnitude / 60)) + separator + pad(magnitude % 60)
}

// L'option vide suit le fuseau du navigateur, y compris les changements d'heure.
export const zones = ['', ...Array.from({ length: 105 }, (_, i) => zoneString(i * 15 - 720))]
export const zoneLabel = value => value ? 'UTC' + value : tr('Fuseau du navigateur')

function zoneMinutes(zone) {
  if (!zone) return undefined
  if (zone === 'Z') return 0
  const match = /^([+-])(\d{2}):?(\d{2})$/.exec(zone)
  if (!match || +match[2] > 23 || +match[3] > 59) throw dateError()
  return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]))
}

function parseInstant(text, offset, endOfDay = false) {
  const parts = /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?(Z|[+-]\d\d:?\d\d)?)?$/.exec(text)
  if (!parts) throw dateError()
  const [, date, time, seconds = '00', ms = '', zone] = parts
  const local = date + 'T' + (time ? time + ':' + seconds + '.' + ms.padEnd(3, '0')
    : endOfDay ? '23:59:59.999' : '00:00:00.000')
  const wall = new Date(local + 'Z')
  // Refuser aussi les dates que le moteur JavaScript normaliserait, par exemple le 31 avril.
  if (!validDate(wall) || wall.toISOString().slice(0, -1) !== local) throw dateError()
  const shift = zoneMinutes(zone) ?? offset
  if (shift !== undefined) return wall.getTime() - shift * minutes
  const browser = new Date(local)
  if (!validDate(browser) || browser.getTime() - browser.getTimezoneOffset() * minutes !== wall.getTime())
    throw dateError()
  return browser.getTime()
}

function utcRange(date, range) {
  const match = /^(\d\d):(\d\d)(?::(\d\d))?\s*-\s*(\d\d):(\d\d)(?::(\d\d))?$/.exec(range.trim())
  const invalid = () => Error(tr('Plage UTC invalide. Utilisez HH:mm-HH:mm.'))
  if (!match) throw invalid()
  function time(i, last) {
    const h = +match[i], m = +match[i+1], s = Number(match[i+2] ?? (last ? 59 : 0))
    if (h > 23 || m > 59 || s > 59) throw invalid()
    return h * 3600 + m * 60 + s
  }
  const start = time(1,false), end = time(4,true)
  const t = date.getUTCHours() * 3600 + date.getUTCMinutes() * 60 + date.getUTCSeconds()
  return start <= end ? start <= t && t <= end : t >= start || t <= end
}

function dayInRange(day, text, min, max) {
  const invalid = () => Error(tr('Plage de jours invalide') + ' · ' + min + '–' + max)
  let present = false
  for (const token of text.split(',')) {
    const match = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(token)
    if (!match) throw invalid()
    const from = +match[1], to = Number(match[2] ?? match[1])
    if (from < min || to > max || from > to) throw invalid()
    if (day >= from && day <= to) present = true
  }
  return present
}

// La référence utilise des dates anglaises et l’exemple utilise des heures seules.
function gmtRange(instant, from, to) {
  const invalid = () => Error(tr('Plage GMT invalide.'))
  const clock = /^\d\d:\d\d(?::\d\d)?$/
  if (clock.test(from) && clock.test(to)) return utcRange(instant, from + '-' + to)
  function parse(text, last) {
    const parts = /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), )?(\d{1,2}) ([A-Za-z]+) (\d{4}) (\d{1,2}):(\d\d)(?::(\d\d))?(?: (AM|PM))?(?: GMT)?$/i.exec(text.trim())
    if (!parts) throw invalid()
    const [,day,word,year,h,m,s,period] = parts
    const month = months.findIndex(name => [name,name.slice(0,3)].some(v => v.toLowerCase() === word.toLowerCase()))
    if (month < 0 || (period && (+h < 1 || +h > 12))) throw invalid()
    const hour = period ? +h % 12 + (period.toUpperCase() === 'PM' ? 12 : 0) : +h
    const date = year + '-' + pad(month+1) + '-' + pad(day)
    const time = pad(hour) + ':' + m + ':' + (s ?? (last ? '59' : '00'))
    try { return parseInstant(date + 'T' + time, 0) + (last ? 999 : 0) }
    catch { throw invalid() }
  }
  const start = parse(from,false), end = parse(to,true)
  if (start > end) throw invalid()
  return start <= instant && instant <= end
}

function stamp(seconds) {
  const d = new Date(seconds * 1000)
  if (!validDate(d)) throw Error(tr('Horodatage Unix hors plage.'))
  return d
}
const iso = (d, ms = false) => d.toISOString().replace('T', ' ').replace(ms ? /Z$/ : /\.\d{3}Z$/, '')
const gmt = d => days[d.getUTCDay()].slice(0, 3) + ', ' + d.getUTCDate() + ' ' +
  months[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ' ' + d.toISOString().split('T')[1].slice(0,8) + ' GMT'

function formatDate(pattern, d, offset) {
  const year = pad(d.getUTCFullYear(),4), month = d.getUTCMonth(), day = d.getUTCDate()
  const weekday = days[d.getUTCDay()], hour = d.getUTCHours(), half = hour % 12 || 12
  const values = {
    yyyy:year, YYYY:year, yy:year.slice(-2), YY:year.slice(-2),
    MMMM:months[month], MMM:months[month].slice(0,3), MM:pad(month+1), M:month+1,
    dddd:weekday, ddd:weekday.slice(0,3), EEEE:weekday, EEE:weekday.slice(0,3),
    dd:pad(day), DD:pad(day), d:day, HH:pad(hour), H:hour, hh:pad(half), h:half,
    mm:pad(d.getUTCMinutes()), m:d.getUTCMinutes(), ss:pad(d.getUTCSeconds()), s:d.getUTCSeconds(),
    SSS:pad(d.getUTCMilliseconds(),3), fff:pad(d.getUTCMilliseconds(),3),
    tt:hour < 12 ? 'AM' : 'PM', a:hour < 12 ? 'AM' : 'PM',
    XXX:zoneString(offset), zzz:zoneString(offset), Z:zoneString(offset,''),
  }
  const percent = { Y:'yyyy',y:'yy',m:'MM',B:'MMMM',b:'MMM',d:'dd',A:'dddd',a:'ddd',
    H:'HH',I:'hh',M:'mm',S:'ss',p:'tt',z:'Z' }
  const result = pattern.replace(/'([^']*)'|%([a-zA-Z%])|yyyy|YYYY|yy|YY|M{1,4}|d{1,4}|DD|EEEE?|HH?|hh?|mm?|ss?|SSS|fff|tt|a|XXX|zzz|Z/g,
    (token, literal, code) => {
      if (literal !== undefined) return literal || "'"
      if (code === '%') return '%'
      return values[code ? percent[code] : token] ?? token
    })
  checkLength(result.length)
  return result
}

export function simulationClock(ctx) {
  const { simulationTime = '', timezoneOffset = '' } = ctx
  if (!zones.includes(timezoneOffset)) throw Error(tr('Décalage UTC invalide.'))
  if (simulationTime && !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?$/.test(simulationTime))
    throw dateError()
  const zone = zoneMinutes(timezoneOffset)
  const instant = new Date(simulationTime ? parseInstant(simulationTime, zone) : Date.now())
  const offset = zone ?? -instant.getTimezoneOffset()
  const local = new Date(instant.getTime() + offset * minutes)
  return { zone, instant, offset, local }
}

export function dateAPI(ctx) {
  // Un seul instant par transaction, partagé avec les sous-routines et le débogueur.
  const { zone, instant, offset, local } = simulationClock(ctx)
  const format = pattern => formatDate(pattern, local, offset)
  const first = new Date(local)
  first.setUTCMonth(0,1)
  const dayIndex = (local - first) / 86400000
  return {
    'MWG.DayOfMonthIsInRange': text => dayInRange(local.getUTCDate(), text, 1, 31),
    'MWG.DayOfWeekIsInRange': text => dayInRange(local.getUTCDay(), text, 0, 6),
    'MWG.DayOfYearIsInRange': text => dayInRange(dayIndex, text, 0, 365),
    'MWG.GMTTimeIsInRange': (from,to) => gmtRange(instant, from, to),
    'DateTime.DayOfMonth': () => local.getUTCDate(),
    'DateTime.DayOfWeek': () => local.getUTCDay() || 7,
    'DateTime.DayOfYear': () => dayIndex + 1,
    'DateTime.GetLocalTimezoneOffset': () => offset * 60,
    'DateTime.Hour': () => local.getUTCHours(),
    'DateTime.Minute': () => local.getUTCMinutes(),
    'DateTime.Second': () => local.getUTCSeconds(),
    'DateTime.MonthNumber': () => local.getUTCMonth() + 1,
    'DateTime.Year': () => local.getUTCFullYear(),
    'DateTime.YearTwoDigits': () => format('yy'),
    'DateTime.DateToString': format,
    'DateTime.TimeToString': format,
    'DateTime.ToString': format,
    'DateTime.ToNumber': () => Math.floor(instant.getTime() / 1000),
    'DateTime.ToGMTString': () => gmt(instant),
    'DateTime.ToISOString': () => iso(instant),
    'DateTime.ToISOStringWithMs': () => iso(instant,true),
    'DateTime.TimestampToGMTString': seconds => gmt(stamp(seconds)),
    'DateTime.TimestampToISOString': seconds => iso(stamp(seconds)),
    'DateTime.ToWebReporterString': () => format('dd/MMM/yyyy:HH:mm:ss Z'),
    'DateTime.TimeIsInRange': text => utcRange(instant, text),
    'DateTime.IsInRangeISO': (from,to) => {
      const a = parseInstant(from, zone), b = parseInstant(to, zone, true)
      return a <= instant && instant <= b
    },
  }
}
