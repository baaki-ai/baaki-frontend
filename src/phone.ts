import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
  type PhoneNumber,
} from 'libphonenumber-js/min'

export type { CountryCode }

const names = new Intl.DisplayNames('en', { type: 'region' })

export const homeCountry: CountryCode = 'IN'
export const countries = getCountries().sort((a, b) => countryName(a).localeCompare(countryName(b)))

export function countryName(country: CountryCode) {
  return names.of(country) ?? country
}

export function describeCountry(country: CountryCode) {
  return `${countryName(country)} (+${getCountryCallingCode(country)})`
}

/** The country only matters when the text has no country code. Undefined if the number isn't complete. */
export function readPhone(text: string, country = homeCountry) {
  const number = parsePhoneNumberFromString(text, country)
  return number?.isValid() ? number : undefined
}

/** 98765 43210, without the country code. */
export function withoutCountryCode(number: PhoneNumber) {
  return number.formatInternational().slice(`+${number.countryCallingCode}`.length).trim()
}

/** +919876543210 becomes +91 98765 43210. Emails, and old numbers that aren't complete, stay as they are. */
export function formatContact(contact: string) {
  return readPhone(contact)?.formatInternational() ?? contact
}
