/**
 * Consent copy for ADR 0002 §9 points 1, 3, 4 and 5, plus the Checkout
 * checkbox (point 2) and the confirmation after payment (point 5).
 * Version is the value a later `billing_consents` row records. This module
 * only publishes the text.
 */
export const CONSENT_VERSION = '2026-11-28'

export const IMMEDIATE_START_TEXT =
  'I ask you to start the service immediately. I understand that if I withdraw within 14 days I pay for what was already provided, and that I lose the right of withdrawal once the service has been fully performed. Full performance means the credit grant for that payment has been spent in full (nothing left, and no active hold on it).'

export const AUTO_RECHARGE_TEXT =
  'I allow this amount to be charged to the card when the balance is below the threshold, and not above the monthly cap. Each auto-recharge starts the service immediately; if I withdraw, the used part is kept. The balance here is every available credit, including the subscription pack and the bonus, so a subscriber is charged when that whole remainder is below the threshold.'

export const SAVE_CARD_TEXT =
  'Save the card for later top-ups. The card is stored by Stripe. Without a further action from me it is charged only while auto-recharge is on. Pressing "Link a card" is the same agreement, without a separate checkbox.'

export const SUBSCRIPTION_RENEWAL_TEXT =
  'The subscription renews automatically. I can cancel it at any time before the next renewal. The price and the period are the ones shown before payment. Cancellation is online: in the Stripe Customer Portal and from the product.'

export const POST_PAYMENT_CONFIRMATION =
  'Payment confirmed. A subscription renews automatically until you cancel it online, in the Stripe Customer Portal or from the product. Where you have a 14-day right of withdrawal, you can withdraw a top-up, the first subscription payment, or an auto-recharge from the product or by writing to the email in the Impressum. The used part of that payment is kept and the unspent remainder is returned. The right ends only when the grant for that payment has been spent in full.'

/** Stripe `custom_text.terms_of_service_acceptance`. Must stay within 1200 characters. */
export const CHECKOUT_ACCEPTANCE_MESSAGE =
  'I agree to the Terms of Service (/legal/terms) and the Refund & Cancellation Policy (/legal/refund).'

export const CONSENT_TEXTS = [
  { id: 'immediate_start', point: '1', text: IMMEDIATE_START_TEXT },
  { id: 'auto_recharge', point: '3', text: AUTO_RECHARGE_TEXT },
  { id: 'save_card', point: '4', text: SAVE_CARD_TEXT },
  { id: 'subscription_renewal', point: '5', text: SUBSCRIPTION_RENEWAL_TEXT },
] as const
