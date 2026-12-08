import { escapeHtml } from './content.js'

export const firstNameToken = '{{first_name}}'
export const salutationToken = '{{salutation}}'
const salutationPattern = /\{\{\s*salutation\s*\}\}/
const token = /\{\{\s*first_name\s*\}\}/g
const shared = /^(?:admin|accounts?|billing|care|contact|customer(?:[_.-]?service)?|enquir(?:y|ies)|finance|hello|help|hr|info|mail|marketing|no[_.-]?reply|office|orders?|reception|sales|service|shop|support|team|webmaster|wholesale)(?:[.+_-]|\d|$)/i
const ordinaryName = /^\p{L}[\p{L}\p{M}]*(?:['’\-]\p{L}[\p{L}\p{M}]*)*$/u

function reliableName(value, company, family = false) {
  const name = typeof value === 'string' ? value.trim() : ''
  const organization = typeof company === 'string' ? company.trim().toLowerCase() : ''
  const validParts = (family ? name.split(/\s+/) : [name]).every(part => ordinaryName.test(part))
  return name && name.length <= 60 && validParts && !shared.test(name) &&
    !/^(?:unknown|none|guest|name|friend|subscriber|mr|mrs|ms|miss|dr|prof)$/i.test(name) &&
    name.toLowerCase() !== organization ? name : ''
}

export const isGenericNewsletterAddress = email => typeof email === 'string' && shared.test(email.trim().split('@')[0])

export function newsletterFirstName(contact) {
  return contact?.role_address || shared.test((contact?.email || '').split('@')[0]) ? 'Hi' :
    reliableName(contact?.first_name, contact?.company) || 'Hi'
}

export function newsletterAssignedName(contact) {
  if (!contact || contact.role_address || !isGenericNewsletterAddress(contact.email)) return null
  const firstName = reliableName(contact.first_name, contact.company)
  const lastName = reliableName(contact.last_name, contact.company, true)
  const company = typeof contact.company === 'string' ? contact.company.trim().toLowerCase() : ''
  const nonPerson = /\b(?:company|limited|ltd|gmbh|inc|corp|corporation|team|department)\b/i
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

export function renderNewsletterSalutation(value, salutation, html = false) {
  return value.replace(new RegExp(salutationPattern, 'g'), () => html ? escapeHtml(salutation || 'Hi') : salutation || 'Hi')
}

export function renderNewsletterGreeting(value, firstName, html = false) {
  return value.replace(token, () => html ? escapeHtml(firstName || 'Hi') : firstName || 'Hi')
}
