/**
 * Consent copy for ADR 0002 §9 points 1, 3, 4 and 5, plus the Checkout
 * checkbox (point 2) and the confirmation after payment (point 5).
 * Version is the value a later `billing_consents` row records. This module
 * only publishes the text. Stripe Checkout renders markdown links in
 * `custom_text` (see Stripe's Checkout custom-text guide).
 */
export const CONSENT_VERSION = '2026-12-12'

export const IMMEDIATE_START_TEXT =
  'I ask you to start the service immediately. I understand that if I withdraw within 14 days I pay for what was already provided, and that I lose the right of withdrawal once the service has been fully performed. Full performance means the credit grant for that payment has been spent in full (nothing left, and no active hold on it).'

export const AUTO_RECHARGE_TEXT =
  'I allow this amount to be charged to the card when the balance is below the threshold, and not above the monthly cap. Each auto-recharge starts the service immediately; if I withdraw, the used part is kept. The balance here is every available credit, including the subscription pack and the bonus, so a subscriber is charged when that whole remainder is below the threshold.'

export const SAVE_CARD_TEXT =
  'Save the card for later top-ups. The card is stored by Stripe. Without a further action from me it is charged only while auto-recharge is on. Pressing "Link a card" is the same agreement, without a separate checkbox.'

export const SUBSCRIPTION_RENEWAL_TEXT =
  'The subscription renews automatically. I can cancel it at any time before the next renewal. The price and the period are the ones shown before payment. Cancellation is online: in the Stripe Customer Portal and from the product.'

const STAGING_ORIGIN = 'https://staging.dmc268-t6.axyi.ru'

function originBase(origin: string): string {
  return origin.replace(/\/$/, '')
}

/**
 * Checkout checkbox. Absolute markdown links, because Stripe shows this on
 * checkout.stripe.com. Must stay within 1200 characters.
 */
export function checkoutAcceptanceMessage(origin: string): string {
  const base = originBase(origin)
  return `I agree to the [Terms of Service](${base}/legal/terms) and the [Refund & Cancellation Policy](${base}/legal/refund). This checkout links to the [right of withdrawal](${base}/legal/withdrawal), including the model form. You can turn auto-recharge off online from the product before the next charge.`
}

/** Confirmation after payment (ADR 0002 §9 point 5), including how to turn auto-recharge off. */
export function postPaymentConfirmation(origin: string): string {
  const base = originBase(origin)
  return `Payment confirmed. A subscription renews automatically until you cancel it online, in the Stripe Customer Portal or from the product. You can turn auto-recharge off online from the product before the next charge. Where you have a 14-day right of withdrawal, you can withdraw a top-up, the first subscription payment, or an auto-recharge from the product or by writing to the email in the Impressum. The instructions are on the [right of withdrawal](${base}/legal/withdrawal) page. The used part of that payment is kept and the unspent remainder is returned. The right ends only when the grant for that payment has been spent in full.`
}

/** Every published consent string, in a stable order, for the version pin. */
export function consentTextsForVersion(origin: string = STAGING_ORIGIN): readonly string[] {
  return [
    IMMEDIATE_START_TEXT,
    AUTO_RECHARGE_TEXT,
    SAVE_CARD_TEXT,
    SUBSCRIPTION_RENEWAL_TEXT,
    postPaymentConfirmation(origin),
    checkoutAcceptanceMessage(origin),
  ]
}

export const CONSENT_TEXTS = [
  { id: 'immediate_start', point: '1', text: IMMEDIATE_START_TEXT },
  { id: 'auto_recharge', point: '3', text: AUTO_RECHARGE_TEXT },
  { id: 'save_card', point: '4', text: SAVE_CARD_TEXT },
  { id: 'subscription_renewal', point: '5', text: SUBSCRIPTION_RENEWAL_TEXT },
] as const
