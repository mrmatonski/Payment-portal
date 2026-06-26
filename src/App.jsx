import { useEffect, useMemo, useState } from 'react'
import emailjs from '@emailjs/browser'
import matonLogo from './assets/maton-logo.png'
import './App.css'

const packages = [
  {
    id: 'starter',
    name: 'Starter Site',
    price: 1200,
    timeline: '1-2 weeks',
    details: ['One-page site', 'Mobile polish', 'Launch support'],
  },
  {
    id: 'growth',
    name: 'Growth Site',
    price: 2800,
    timeline: '2-4 weeks',
    details: ['Five core pages', 'CMS setup', 'SEO foundations'],
  },
  {
    id: 'commerce',
    name: 'Commerce Build',
    price: 4800,
    timeline: '4-6 weeks',
    details: ['Product catalog', 'Checkout setup', 'Admin handoff'],
  },
]

const formatUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const buildSignals = ['Design', 'React', 'Stripe', 'Firebase']
const codeLines = ['const vision = build();', 'await launch(site);', 'ship.payments.sync();']

const emailjsConfig = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID,
  ownerTemplateId:
    import.meta.env.VITE_EMAILJS_OWNER_TEMPLATE_ID ||
    import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
  clientTemplateId: import.meta.env.VITE_EMAILJS_CLIENT_TEMPLATE_ID,
  publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
  toEmail: import.meta.env.VITE_NOTIFICATION_EMAIL,
}

const ownerEmailIsConfigured = Boolean(
  emailjsConfig.serviceId && emailjsConfig.ownerTemplateId && emailjsConfig.publicKey,
)

const clientEmailIsConfigured = Boolean(
  emailjsConfig.serviceId && emailjsConfig.clientTemplateId && emailjsConfig.publicKey,
)

const apiBaseUrl =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '' : 'http://localhost:4242')

function App() {
  const [selectedPackage, setSelectedPackage] = useState(packages[1])
  const [amount, setAmount] = useState(packages[1].price)
  const [clientName, setClientName] = useState('')
  const [email, setEmail] = useState('')
  const [projectName, setProjectName] = useState('')
  const [projectNotes, setProjectNotes] = useState('')
  const [status, setStatus] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  const paymentState = useMemo(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('payment')
  }, [])

  useEffect(() => {
    setShowSuccessModal(paymentState === 'success')
  }, [paymentState])

  const pickPackage = (sitePackage) => {
    setSelectedPackage(sitePackage)
    setAmount(sitePackage.price)
  }

  const createCheckoutSession = async (event) => {
    event.preventDefault()
    setIsLoading(true)
    setStatus('')

    try {
      const response = await fetch(
        `${apiBaseUrl}/api/create-checkout-session`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount,
            clientName,
            email,
            projectName,
            projectNotes,
            packageName: selectedPackage.name,
          }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Payment could not be started.')
      }

      const emailParams = {
        amount: formatUsd.format(Number(amount || 0)),
        checkout_url: data.url,
        client_email: email,
        client_name: clientName,
        name: clientName,
        package_name: selectedPackage.name,
        payment_request_id: data.paymentRequestId || 'Not saved',
        project_name: projectName,
        project_notes: projectNotes || 'No notes provided',
        reply_to: email,
        title: projectName,
        to_email: emailjsConfig.toEmail || '',
      }

      if (ownerEmailIsConfigured) {
        try {
          await emailjs.send(
            emailjsConfig.serviceId,
            emailjsConfig.ownerTemplateId,
            emailParams,
            {
              publicKey: emailjsConfig.publicKey,
            },
          )
        } catch (error) {
          console.error('EmailJS owner notification failed.', error)
        }
      }

      if (clientEmailIsConfigured) {
        try {
          await emailjs.send(
            emailjsConfig.serviceId,
            emailjsConfig.clientTemplateId,
            emailParams,
            {
              publicKey: emailjsConfig.publicKey,
            },
          )
        } catch (error) {
          console.error('EmailJS client auto-reply failed.', error)
        }
      }

      window.location.href = data.url
    } catch (error) {
      setStatus(error.message)
      setIsLoading(false)
    }
  }

  return (
    <main>
      <section className="workspace">
        <div className="summary-panel">
          <div className="brand-row">
            <img src={matonLogo} alt="Maton" />
            <div>
              <span>Maton</span>
              <strong>Web payment terminal</strong>
            </div>
          </div>

          <div className="logo-stage">
            <div className="signal-ring" aria-hidden="true">
              {buildSignals.map((signal) => (
                <span key={signal}>{signal}</span>
              ))}
            </div>
            <img src={matonLogo} alt="" />
            <div className="code-rail" aria-hidden="true">
              {codeLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </div>
          </div>

          <div className="hero-copy">
            <p className="eyebrow">Website payment portal</p>
            <h1>Premium builds. Clean payments.</h1>
            <p className="intro">
              Send clients a polished portal, confirm the project, and launch a
              secure Stripe Checkout page in seconds.
            </p>
          </div>

          {paymentState === 'cancelled' && (
            <div className="notice">Payment cancelled. No charge was made.</div>
          )}

          <div className="metric-grid">
            <div>
              <span>Selected</span>
              <strong>{selectedPackage.name}</strong>
            </div>
            <div>
              <span>Timeline</span>
              <strong>{selectedPackage.timeline}</strong>
            </div>
            <div>
              <span>Due today</span>
              <strong>{formatUsd.format(Number(amount || 0))}</strong>
            </div>
          </div>
        </div>

        <form className="payment-panel" onSubmit={createCheckoutSession}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Secure client checkout</p>
              <h2>Start checkout</h2>
            </div>
            <span className="secure-pill">Stripe Checkout</span>
          </div>

          <div className="package-grid" aria-label="Website packages">
            {packages.map((sitePackage) => (
              <button
                className={`package-card ${
                  selectedPackage.id === sitePackage.id ? 'active' : ''
                }`}
                key={sitePackage.id}
                onClick={() => pickPackage(sitePackage)}
                type="button"
              >
                <span>{sitePackage.name}</span>
                <strong>{formatUsd.format(sitePackage.price)}</strong>
                <small>{sitePackage.timeline}</small>
              </button>
            ))}
          </div>

          <div className="field-grid">
            <label>
              Client name
              <input
                autoComplete="name"
                onChange={(event) => setClientName(event.target.value)}
                placeholder="Client or company"
                required
                type="text"
                value={clientName}
              />
            </label>
            <label>
              Client email
              <input
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="client@example.com"
                required
                type="email"
                value={email}
              />
            </label>
          </div>

          <label>
            Project name
            <input
              onChange={(event) => setProjectName(event.target.value)}
              placeholder="New website build"
              required
              type="text"
              value={projectName}
            />
          </label>

          <label>
            Project notes
            <textarea
              onChange={(event) => setProjectNotes(event.target.value)}
              placeholder="Anything you want me to know before kickoff?"
              rows="4"
              value={projectNotes}
            />
          </label>

          <label>
            Payment amount
            <input
              min="0.5"
              onChange={(event) => setAmount(event.target.value)}
              required
              step="0.01"
              type="number"
              value={amount}
            />
          </label>

          <div className="included-list">
            {selectedPackage.details.map((detail) => (
              <span key={detail}>{detail}</span>
            ))}
          </div>

          {status && <p className="form-error">{status}</p>}

          <button className="checkout-button" disabled={isLoading} type="submit">
            {isLoading ? 'Opening checkout...' : `Pay ${formatUsd.format(Number(amount || 0))}`}
          </button>
        </form>
      </section>

      {showSuccessModal && (
        <div className="modal-backdrop" role="presentation">
          <section
            aria-labelledby="payment-success-title"
            aria-modal="true"
            className="success-modal"
            role="dialog"
          >
            <button
              aria-label="Close payment confirmation"
              className="modal-close"
              onClick={() => setShowSuccessModal(false)}
              type="button"
            >
              x
            </button>
            <img src={matonLogo} alt="" />
            <p className="eyebrow">Payment received</p>
            <h2 id="payment-success-title">Thank you for your payment.</h2>
            <p>
              We received your checkout confirmation and will be in touch with
              the next steps for your website project.
            </p>
            <button
              className="modal-action"
              onClick={() => setShowSuccessModal(false)}
              type="button"
            >
              Back to portal
            </button>
          </section>
        </div>
      )}
    </main>
  )
}

export default App
