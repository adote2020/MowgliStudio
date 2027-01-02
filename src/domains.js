export const hostname = value => value.trim().toLowerCase().replace(/\.$/, '')
export function validDomain(domain) {
  if (domain === '*') return true
  const host = domain.replace(/^\*\./, '')
  return host.length <= 253 && host.split('.').every(part =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))
}
