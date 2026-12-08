import { escapeHtml } from './content.js'

export const firstNameToken = '{{first_name}}'
export const salutationToken = '{{salutation}}'
export const newsletterSalutationLimit = 80
const salutationPattern = /\{\{\s*salutation\s*\}\}/
// A complete custom greeting takes the place of the token and its default comma.
const overridePattern = new RegExp(salutationPattern.source + '(?:((?:</[a-zA-Z]+>)*)[ \t]*[,，])?', 'g')
const token = /\{\{\s*first_name\s*\}\}/g
const shared = /^(?:admin|accounts?|billing|care|contact|customer(?:[_.-]?service)?|enquir(?:y|ies)|finance|hello|help|hr|info|mail|marketing|no[_.-]?reply|office|orders?|reception|sales|service|shop|support|team|webmaster|wholesale)(?:[.+_-]|\d|$)/i
const ordinaryName = /^\p{L}[\p{L}\p{M}]*(?:['’\-]\p{L}[\p{L}\p{M}]*)*$/u
const placeholder = /^(?:unknown|none|guest|name|friend|subscriber|mr|mrs|ms|miss|dr|prof)$/i
const nonPerson = /\b(?:company|limited|ltd|gmbh|inc|corp|corporation|team|department)\b/i
const unspecified = /^(?:surname|lastname|test|placeholder|unassigned|unnamed)$/i
const normalizedName = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toLowerCase() : ''

function reliableName(value, company, multiple = false) {
  const name = typeof value === 'string' ? value.trim() : ''
  const organization = typeof company === 'string' ? company.trim().toLowerCase() : ''
  const validParts = (multiple ? name.split(/\s+/) : [name]).every(part => ordinaryName.test(part))
  return name && name.length <= 60 && validParts && !shared.test(name) &&
    !placeholder.test(name) &&
    name.toLowerCase() !== organization ? name : ''
}

export const isGenericNewsletterAddress = email => typeof email === 'string' && shared.test(email.trim().split('@')[0])

function compoundGivenName(contact) {
  const given = reliableName(contact?.first_name, contact?.company, true)
  const family = reliableName(contact?.last_name, contact?.company, true)
  if (!given || !family || !/\s/.test(given)) return ''
  const first = normalizedName(given), last = normalizedName(family), company = normalizedName(contact.company)
  const name = first + ' ' + last
  // Reject an unsplit given-name field that repeats the stored surname.
  if ((' ' + first + ' ').includes(' ' + last + ' ') || name === company || last + ' ' + first === company ||
      nonPerson.test(name) || name.split(' ').some(part => shared.test(part) || placeholder.test(part) || unspecified.test(part))) return ''
  return given.replace(/\s+/g, ' ')
}

export function newsletterFirstName(contact, allowCompound = true) {
  const email = typeof contact?.email === 'string' ? contact.email : ''
  const generic = allowCompound ? isGenericNewsletterAddress(email) : shared.test(email.split('@')[0])
  if (contact?.role_address || generic) return 'Hi'
  return reliableName(contact?.first_name, contact?.company) || (allowCompound && compoundGivenName(contact)) || 'Hi'
}

export function newsletterAssignedName(contact, allowCompound = true) {
  if (!contact || contact.role_address || !isGenericNewsletterAddress(contact.email)) return null
  const firstName = reliableName(contact.first_name, contact.company) || (allowCompound && compoundGivenName(contact))
  const lastName = reliableName(contact.last_name, contact.company, true)
  const company = typeof contact.company === 'string' ? contact.company.trim().toLowerCase() : ''
  const name = firstName + ' ' + lastName
  return firstName && lastName && firstName.toLowerCase() !== lastName.toLowerCase() &&
    !nonPerson.test(name) && name.toLowerCase() !== company &&
    (lastName + ' ' + firstName).toLowerCase() !== company ? { firstName, lastName } : null
}

export const sameNewsletterAssignedName = (current, reviewed) => !!current && !!reviewed &&
  current.firstName === reviewed.firstName && current.lastName === reviewed.lastName

export function newsletterSalutation(firstName, assignedName) {
  if (assignedName) return 'Dear ' + assignedName.firstName
  return firstName && firstName !== 'Hi' ? 'Dear ' + firstName : 'Hi'
}

export const hasNewsletterSalutation = message => salutationPattern.test(message.html) || salutationPattern.test(message.text || '')

export function renderNewsletterSalutation(value, salutation, html = false, override = false) {
  const greeting = salutation || 'Hi'
  const rendered = html ? escapeHtml(greeting) : greeting
  if (override) return value.replace(overridePattern, (_, closingTags = '') => rendered + closingTags)
  return value.replace(new RegExp(salutationPattern, 'g'), () => rendered)
}

export function renderNewsletterGreeting(value, firstName, html = false) {
  return value.replace(token, () => html ? escapeHtml(firstName || 'Hi') : firstName || 'Hi')
}
