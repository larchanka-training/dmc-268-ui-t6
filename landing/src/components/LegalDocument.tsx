import type { ReactNode } from 'react'

import { STORAGE_AUDIT, SUBPROCESSORS, needsCookieBanner } from '../legal/audit'
import type { LegalPageId } from '../legal/catalog'
import { legalPageTitle } from '../legal/catalog'
import {
  CHECKOUT_ACCEPTANCE_MESSAGE,
  CONSENT_TEXTS,
  CONSENT_VERSION,
  POST_PAYMENT_CONFIRMATION,
} from '../legal/consents'
import { DEMO_NOTICE, SELLER, sellerAddress } from '../legal/seller'
import styles from './LegalDocument.module.css'

export function LegalDocument({ id }: { id: LegalPageId }) {
  return (
    <article className={styles.page}>
      <div className="container">
        <p className={styles.notice} role="note">
          {DEMO_NOTICE}
        </p>
        <h1>{legalPageTitle(id)}</h1>
        {pageBody(id)}
        {needsCookieBanner(STORAGE_AUDIT) ? (
          <dialog open aria-label="Cookie consent" className={styles.banner}>
            <p>An optional cookie is in use. Accept it only if you want that cookie.</p>
          </dialog>
        ) : null}
      </div>
    </article>
  )
}

function pageBody(id: LegalPageId): ReactNode {
  switch (id) {
    case 'impressum':
      return <Impressum />
    case 'privacy':
      return <Privacy />
    case 'terms':
      return <Terms />
    case 'refund':
      return <Refund />
    case 'cookies':
      return <Cookies />
    case 'withdrawal':
      return <Withdrawal />
    case 'dpa':
      return <Dpa />
    default:
      return null
  }
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function Impressum() {
  return (
    <>
      <p>Information under § 5 DDG. The seller below is fictional.</p>
      <dl className={styles.facts}>
        <Fact
          label="Company and legal form (Firma und Rechtsform)"
          value={`${SELLER.companyName} (${SELLER.legalForm})`}
        />
        <Fact label="Address" value={sellerAddress()} />
        <Fact label="Geschäftsführer" value={SELLER.managingDirector} />
        <Fact label="Email" value={SELLER.email} />
        <Fact label="Phone (second contact channel)" value={SELLER.phone} />
        <Fact label="Register court" value={SELLER.registerCourt} />
        <Fact label="Register number" value={SELLER.registerNumber} />
        <Fact label="USt-IdNr." value={SELLER.vatId} />
      </dl>
      <h2>Consumer dispute resolution</h2>
      <p>
        {SELLER.companyName} is not willing and not obliged to take part in dispute resolution
        before a consumer arbitration board (§ 36 VSBG).
      </p>
    </>
  )
}

function Privacy() {
  return (
    <>
      <p>
        This policy describes what the product actually does with personal data. The seller in the
        Impressum is fictional and payments are test payments.
      </p>
      <h2>What we receive</h2>
      <ul>
        <li>
          Sign-in through GitHub, without extra OAuth scopes: the numeric GitHub id, login, name and
          avatar URL.
        </li>
        <li>
          A session cookie named refresh_token (HttpOnly, Secure, SameSite=Strict, Path=/api/auth).
          The access token stays in page memory for about 15 minutes and is not stored in a cookie.
        </li>
        <li>
          Pull request diffs and the surrounding code, rules text and pull request metadata. That
          code is sent to the configured LLM provider so it can write the review.
        </li>
        <li>
          Payments through Stripe. The card number is entered on Stripe’s pages. We store the
          payment status, the amount and a card reference, not the full card number.
        </li>
      </ul>
      <h2>Why, and on what basis</h2>
      <ul>
        <li>To provide the review you asked for (contract, GDPR Art. 6(1)(b)).</li>
        <li>To keep the session and protect the account (legitimate interests, Art. 6(1)(f)).</li>
        <li>To keep invoices where tax law requires them (legal obligation, Art. 6(1)(c)).</li>
      </ul>
      <p>We do not sell personal data and we do not use it to train a model of our own.</p>
      <h2>How long we keep it</h2>
      <ul>
        <li>The GitHub id, login, name and avatar URL, while the account can sign in.</li>
        <li>
          Diff text and review context of a finished run: 90 days from the time the run finished.
        </li>
        <li>Cached file contents: up to 7 days.</li>
        <li>Webhook payloads: 30 days after the delivery is finished.</li>
        <li>
          The code-structure index, when it is on, stores no source text and expires 30 days after
          it was last used.
        </li>
        <li>Workspace records are deleted with the workspace. Tool responses stay until then.</li>
      </ul>
      <h2>Your rights</h2>
      <p>
        You can ask for access, correction, deletion, restriction or a copy, and you can object to
        processing based on legitimate interests. Write to {SELLER.email}. You can also complain to
        the Berlin data protection authority (Berliner Beauftragte für Datenschutz und
        Informationsfreiheit).
      </p>
      <h2>Transfers outside your country</h2>
      <p>
        GitHub is established in the United States. Stripe processes payments, including in the
        United States. The review text is sent to EUrouter at api.eurouter.ai. Where a transfer
        leaves the EEA, it uses that provider’s own transfer mechanism.
      </p>
      <h2>California (CCPA/CPRA)</h2>
      <p>
        If you live in California: we collect identifiers (GitHub id, login, name, avatar URL),
        commercial information about a test payment, and the code you ask us to review. We do not
        sell or share personal information as those terms are used in the CCPA/CPRA. You can ask to
        know, delete or correct this data by emailing {SELLER.email}. We will not discriminate
        against you for asking.
      </p>
    </>
  )
}

function Terms() {
  return (
    <>
      <p>
        These terms cover use of the review service by businesses and by consumers. The seller is
        the fictional company in the Impressum. The law of the Federal Republic of Germany applies,
        because that is the law of the seller’s seat. A consumer keeps the mandatory protections of
        the country where they live.
      </p>
      <h2>The service</h2>
      <p>
        Reviews are paid from a credit balance. A subscription renews automatically until you cancel
        it online, in the Stripe Customer Portal or from the product. Auto-recharge, once you agree
        to it, charges the saved card when the balance — every available credit, including the
        subscription pack and the bonus — falls below the threshold you set, and not above the
        monthly cap. You can turn auto-recharge off online. Changing the threshold, the amount, the
        cap or the card needs a new agreement.
      </p>
      <h2>AI output</h2>
      <p>
        A review is a model’s opinion of a diff. It is not a warranty that the code is correct,
        secure or complete, and it is not legal, security or professional advice.
      </p>
      <h2>Consumers: 14-day right of withdrawal</h2>
      <p>
        A consumer whose billing address is in the EU or EEA, and who is not accepted as a business
        on a checked VAT id, may withdraw within 14 days of the payment. The right covers the first
        subscription payment, each top-up and each auto-recharge. It survives an immediate start of
        the service. We keep the used part (credits already spent on reviews, including a deep
        review and a large-pull-request surcharge) and return the unspent remainder, minus active
        holds. The right ends only after full performance: the grant for that payment has been spent
        in full. If there was no agreement to start immediately, the refund is the whole payment.
        Businesses, and consumers outside the EU and EEA, do not get this 14-day right. The
        instructions and the model form are on the{' '}
        <a href="/legal/withdrawal">right of withdrawal</a> page. The refund rules are also in the{' '}
        <a href="/legal/refund">Refund &amp; Cancellation Policy</a>.
      </p>
      <h2>Liability</h2>
      <p>
        Nothing in these terms limits liability for intent, gross negligence, injury to life, body
        or health, or under the German Product Liability Act. Statutory rights of consumers are not
        limited. A cap applies only to other damage and only to a business customer.
      </p>
      <h2>Agreements before payment</h2>
      <p>Text version {CONSENT_VERSION}. The same version is what a stored consent record names.</p>
      <p>
        The immediate-start checkbox is shown to every customer, including a customer who has no
        right of withdrawal. It does not create that right. It mentions full performance: the grant
        for that payment has been spent in full.
      </p>
      <dl className={styles.facts}>
        {CONSENT_TEXTS.map((item) => (
          <Fact key={item.id} label={`Point ${item.point} (${item.id})`} value={item.text} />
        ))}
      </dl>
      <h2>Checkout acceptance</h2>
      <p>
        Stripe Checkout shows one required checkbox,{' '}
        <code>custom_text.terms_of_service_acceptance</code>, version {CONSENT_VERSION}:
      </p>
      <p>
        I agree to the <a href="/legal/terms">Terms of Service</a> and the{' '}
        <a href="/legal/refund">Refund &amp; Cancellation Policy</a>.
      </p>
      <p>{CHECKOUT_ACCEPTANCE_MESSAGE}</p>
      <p>
        The same checkout step links to the <a href="/legal/withdrawal">right of withdrawal</a>,
        including the model form.
      </p>
      <h2>Confirmation after payment</h2>
      <p>{POST_PAYMENT_CONFIRMATION}</p>
      <p>
        That confirmation is shown to every consumer, including a consumer outside the EU and EEA
        who has no 14-day right of withdrawal. It links to the{' '}
        <a href="/legal/withdrawal">right of withdrawal</a>.
      </p>
    </>
  )
}

function Refund() {
  return (
    <>
      <p>
        This policy is the public refund and cancellation text. It matches the consumer rules in the{' '}
        <a href="/legal/terms">Terms of Service</a>.
      </p>
      <ul>
        <li>You can cancel a subscription online at any time. It then stops renewing.</li>
        <li>
          A consumer with a 14-day right of withdrawal can withdraw the first subscription payment,
          a top-up or an auto-recharge. Starting the service immediately does not remove the right.
        </li>
        <li>
          We keep the used part and return the unspent remainder of that payment’s grant. The right
          ends only when the grant has been spent in full.
        </li>
        <li>
          Instructions and a model form: <a href="/legal/withdrawal">right of withdrawal</a>.
        </li>
      </ul>
      <p>Write to {SELLER.email} if you cannot do it from the product. The seller is fictional.</p>
    </>
  )
}

function Cookies() {
  return (
    <>
      <p>
        Audit of cookies and browser storage in this product. There is no analytics or advertising
        cookie. A consent banner is not shown, because every cookie in the audit is essential.
      </p>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Where</th>
            <th>Essential</th>
            <th>Purpose</th>
            <th>Lifetime</th>
          </tr>
        </thead>
        <tbody>
          {STORAGE_AUDIT.map((entry) => (
            <tr key={entry.name}>
              <td>{entry.name}</td>
              <td>{entry.kind}</td>
              <td>{entry.essential ? 'yes' : 'no'}</td>
              <td>{entry.purpose}</td>
              <td>{entry.lifetime}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function Withdrawal() {
  return (
    <>
      <h2>Widerrufsbelehrung</h2>
      <p>
        If you are a consumer with the 14-day right described in the{' '}
        <a href="/legal/terms">Terms of Service</a>, you may withdraw that contract within 14 days
        without giving a reason. The period starts on the day of the payment. To withdraw, tell us
        at {SELLER.email} or at {sellerAddress()} by a clear statement, or use the model form. The
        right survives an immediate start. We keep the used part and return the unspent remainder.
        The right ends only when the grant for that payment has been spent in full.
      </p>
      <h2>Muster-Widerrufsformular</h2>
      <pre className={styles.sample}>{`Muster-Widerrufsformular

An ${SELLER.companyName}, ${sellerAddress()}, ${SELLER.email}:

Hiermit widerrufe ich den von mir abgeschlossenen Vertrag über die Erbringung der folgenden Dienstleistung.

Bestellt am / erhalten am:
Name des Verbrauchers:
Anschrift des Verbrauchers:
Datum:
Unterschrift (nur bei Mitteilung auf Papier):`}</pre>
    </>
  )
}

function Dpa() {
  return (
    <>
      <p>
        This processing agreement is between the customer (controller of the repository) and{' '}
        {SELLER.companyName} (processor), for the AI review of pull requests. It lasts while the
        workspace exists. The seller is fictional.
      </p>
      <p>
        We process account data and the pull request diff, nearby code and rules text in order to
        produce the review. People whose personal data appears in that code are data subjects of the
        customer. Diffs are sent to the LLM provider listed below; that is required for the review
        and is not optional fine print.
      </p>
      <h2>Subprocessors</h2>
      <table>
        <thead>
          <tr>
            <th>Party</th>
            <th>Role</th>
            <th>Data</th>
          </tr>
        </thead>
        <tbody>
          {SUBPROCESSORS.map((party) => (
            <tr key={party.name}>
              <td>{party.name}</td>
              <td>{party.role}</td>
              <td>{party.data}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        We tell the customer before adding a subprocessor. The customer may object. We delete or
        return repository data when the workspace is deleted, subject to the retention periods in
        the <a href="/legal/privacy">Privacy Policy</a>.
      </p>
    </>
  )
}
