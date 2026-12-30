import { RE2JS } from 're2js'
import { mediaGroups, mediaLabel } from './mediaCatalog.js'
import { tr } from './i18n.js'

const groups = new Map(mediaGroups.map(([name, keys]) => [name, new Set(keys.map(mediaLabel))]))
const canonical = new Map(mediaGroups.flatMap(([, keys]) =>
  keys.map(mediaLabel).map(label => [label.toLowerCase(), label])))
const aliases = new Map([
  ['image/jpg', 'image/jpeg'], ['image/bmp', 'image/x-ms-bmp'],
  ['application/x-zip-compressed', 'application/zip'], ['application/gzip', 'application/x-gzip'],
  ['application/vnd.rar', 'application/rar'], ['application/x-rar-compressed', 'application/rar'],
  ['application/x-javascript', 'text/javascript'], ['application/javascript', 'text/javascript'],
  ['application/xml', 'text/xml'], ['audio/x-wav', 'audio/wav'],
])

export function normalizedMediaName(value) {
  const name = value.split(';', 1)[0].trim().toLowerCase()
  return canonical.get(name) ?? aliases.get(name) ?? name
}

// Associations locales. Plusieurs formats peuvent partager une extension.
const extensions = new Map()
function register(type, suffixes) {
  for (const suffix of suffixes.split(' ')) {
    if (!extensions.has(suffix)) extensions.set(suffix, [])
    extensions.get(suffix).push(type)
  }
}
for (const [type, suffixes] of Object.entries({
  'application/pdf': 'pdf', 'application/rtf': 'rtf', 'application/postscript': 'ps eps',
  'application/msword': 'doc dot', 'application/vnd.ms-excel': 'xls xlt',
  'application/vnd.ms-powerpoint': 'ppt pps pot',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.ms-word.document.macroEnabled.12': 'docm',
  'application/vnd.ms-excel.sheet.macroEnabled.12': 'xlsm',
  'application/vnd.ms-powerpoint.presentation.macroEnabled.12': 'pptm',
  'application/vnd.oasis.opendocument.text': 'odt',
  'application/vnd.oasis.opendocument.spreadsheet': 'ods',
  'application/vnd.oasis.opendocument.presentation': 'odp',
  'application/x-sqlite-db': 'db sqlite sqlite3', 'application/vnd.ms-access': 'mdb',
  'application/vnd.ms-access-2007': 'accdb', 'application/x-parquet': 'parquet',
  'application/zip': 'zip', 'application/x-7z-compressed': '7z', 'application/rar': 'rar',
  'application/x-tar': 'tar', 'application/x-gzip': 'gz tgz', 'application/x-bzip2': 'bz2 tbz2',
  'application/x-xz': 'xz txz', 'application/x-iso9660-image': 'iso',
  'application/vnd.ms-cab-compressed': 'cab', 'application/java-archive': 'jar war ear',
  'application/windows-installer-database': 'msi', 'application/vnd.android.package-archive': 'apk',
  'application/executable': 'exe', 'application/x-msdownload': 'exe dll',
  'application/x-elf': 'elf so', 'application/java-vm': 'class', 'application/wasm': 'wasm',
  'application/x-sh': 'sh', 'application/x-httpd-php': 'php', 'application/octet-stream': 'bin',
  'application/json': 'json', 'text/xml': 'xml', 'text/plain': 'txt log md',
  'text/csv': 'csv', 'text/tab-separated-values': 'tsv', 'text/html': 'html htm',
  'text/css': 'css', 'text/javascript': 'js mjs cjs', 'text/x-python': 'py',
  'text/x-java': 'java', 'text/x-csrc': 'c', 'text/calendar': 'ics', 'message/rfc822': 'eml',
  'image/jpeg': 'jpeg jpg jpe', 'image/png': 'png', 'image/gif': 'gif', 'image/svg+xml': 'svg svgz',
  'image/avif': 'avif', 'image/webp': 'webp', 'image/tiff': 'tif tiff', 'image/x-icon': 'ico',
  'image/x-ms-bmp': 'bmp', 'image/x-photoshop': 'psd',
  'audio/mpeg': 'mp3 mp2', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'audio/aac': 'aac',
  'application/ogg': 'ogg oga ogv', 'video/mp4': 'mp4 m4v', 'video/mpeg': 'mpeg mpg',
  'video/quicktime': 'mov qt', 'video/x-msvideo': 'avi', 'video/webm': 'webm',
  'video/x-matroska': 'mkv', 'video/x-flv': 'flv', 'video/3gpp': '3gp',
  'application/vnd.apple.mpegurl': 'm3u8', 'font/woff2': 'woff2', 'application/font-woff': 'woff',
})) register(type, suffixes)

function fromExtension(url, headers) {
  const disposition = headers.get('content-disposition')?.[0] ?? ''
  const encoded = /;\s*filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i.exec(disposition)
  const plain = /;\s*filename\s*=\s*(?:"([^"]+)"|([^;]+))/i.exec(disposition)
  let filename = encoded?.[1] || plain?.[1] || plain?.[2] || url.pathname.split('/').pop()
  try { filename = decodeURIComponent(filename) } catch { /* Nom non encodé. */ }
  const suffix = /\.([^./\\]+)$/.exec(filename.trim())?.[1].toLowerCase()
  return [...(extensions.get(suffix) ?? [])]
}

function findMatch(values, pattern) {
  // Seuls * et ? sont des jokers. Les points et les + des types MIME restent littéraux.
  const source = pattern.trim().toLowerCase().replace(/[\\^$.+()[\]{}|]/g, '\\$&')
    .replace(/\*/g, '.*').replace(/\?/g, '.')
  const matcher = RE2JS.compile(source)
  return values.findIndex(value => matcher.matches(value.toLowerCase()))
}

// Surcharges spécifiques à VECTOR<MediaType>. Les opérations renvoient une copie.
export const mediaVector = {
  ToString: (values, separator = ', ') => values.join(separator),
  ContainsMatch: (values, pattern) => {
    const matcher = RE2JS.compile(pattern)
    return values.some(type => matcher.matches(type))
  },
  GetRange: (values, start, end) => values.slice(start, end),
  Insert: (values, item, index) => [...values.slice(0, index), item, ...values.slice(index)],
  IsDisjoined: (values, other) => {
    const types = new Set(other)
    return !values.some(type => types.has(type))
  },
  IsSubSet: (values, other) => {
    const types = new Set(other)
    return values.every(type => types.has(type))
  },
  Join: (values, other) => values.concat(other),
  Remove: (values, target, end) => {
    if (Array.isArray(target)) {
      const types = new Set(target)
      return values.filter(type => !types.has(type))
    }
    return values.filter((_, i) => i < target || i > (end ?? target))
  },
  Reverse: values => [...values].reverse(),
  'VectorUtils.EqualsIgnoreOrder': (values, other) => {
    if (values.length !== other.length) return false
    const ordered = [...other].sort()
    return [...values].sort().every((value, i) => value === ordered[i])
  },
}

export function mediaAPI(ctx, url, current, isResponse, trace, full) {
  const ensured = ctx.mediaTypes ?? []
  const tentative = ctx.notEnsuredMediaTypes ?? []
  const detected = new Set(ensured.map(normalizedMediaName))
  const memberships = new Set()
  for (const [name, types] of groups) {
    for (const mime of detected) {
      if (types.has(mime)) {
        memberships.add(name)
        break
      }
    }
  }
  const inGroup = group => memberships.has(group)
  const header = () => normalizedMediaName(current.headers.get('content-type')?.[0] ?? '')
  const composite = () => inGroup('Archives') || [...detected].some(type =>
    /^(multipart\/|message\/rfc822$|application\/vnd\.(openxmlformats-|oasis\.opendocument\.))/.test(type))
  return {
    'MediaType.Ensured': () => [...ensured],
    'MediaType.NotEnsured': () => [...tentative],
    'MediaType.FromHeader': () => full(header()),
    'MWG.BodyMediaTypeFromHeader': () => full(header()),
    ToMediaType: normalizedMediaName,
    'MediaType.FromExtension': () => fromExtension(url, current.headers),
    'MediaType.FindMatch': findMatch,
    'MediaType.NormalizedName': normalizedMediaName,
    'MediaType.IsArchive': () => inGroup('Archives'),
    'MediaType.IsAudio': () => inGroup('Audio'),
    'MediaType.IsDatabase': () => inGroup('Databases'),
    'MediaType.IsDocument': () => inGroup('Documents'),
    'MediaType.IsExecutable': () => inGroup('Executables'),
    'MediaType.IsImage': () => inGroup('Graphics/Images'),
    'MediaType.IsText': () => inGroup('Text'),
    'MediaType.IsVideo': () => inGroup('Video'),
    'MediaType.IsCompositeobject': () => ctx.compositeObject ?? composite(),
    'MediaType.IsMagicBytesMismatch': () => detected.size > 0 && !!header() && !detected.has(header()),
    'MediaType.FixContentType': () => {
      if (!isResponse || !detected.size) {
        trace(tr('MediaType.FixContentType ignoré. Une réponse et un type confirmé sont nécessaires.'), undefined, 'warn')
        return
      }
      if (!detected.has(header())) {
        current.headers.set('content-type', [ensured[0]])
        trace('MediaType.FixContentType · Content-Type → ' + ensured[0])
      }
    },
  }
}
