/**
 * The only seller record (ADR 0002 §12). Every value is an obvious placeholder:
 * example.com, a zeroed register and VAT id, and the German stand-in names.
 * Legal pages read this file and do not repeat the values anywhere else.
 */
export const DEMO_NOTICE = 'Демо: продавец вымышленный, платежи тестовые'

export const SELLER = {
  companyName: 'Beispiel Review GmbH',
  legalForm: 'GmbH',
  street: 'Musterstraße 1',
  postalCode: '10115',
  city: 'Berlin',
  country: 'Germany',
  managingDirector: 'Max Mustermann',
  email: 'legal@example.com',
  phone: '+49 30 00000000',
  registerCourt: 'Amtsgericht Charlottenburg',
  registerNumber: 'HRB 000000 B',
  vatId: 'DE000000000',
} as const

export function sellerAddress(): string {
  return `${SELLER.street}, ${SELLER.postalCode} ${SELLER.city}, ${SELLER.country}`
}
