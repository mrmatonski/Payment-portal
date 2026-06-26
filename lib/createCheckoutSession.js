import 'dotenv/config'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import Stripe from 'stripe'

const stripeSecretKey = process.env.STRIPE_SECRET_KEY
const firebaseProjectId = process.env.FIREBASE_PROJECT_ID
const firebaseClientEmail = process.env.FIREBASE_CLIENT_EMAIL
const firebasePrivateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null
let db = null

if (firebaseProjectId && firebaseClientEmail && firebasePrivateKey) {
  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId: firebaseProjectId,
        clientEmail: firebaseClientEmail,
        privateKey: firebasePrivateKey,
      }),
    })
  }

  db = getFirestore()
}

const publicError = (message, statusCode = 400) => {
  const error = new Error(message)
  error.publicMessage = message
  error.statusCode = statusCode
  return error
}

const getClientOrigin = () =>
  process.env.CLIENT_ORIGIN ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` ||
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}` ||
  'http://localhost:5173'

export const createCheckoutSession = async (payload = {}) => {
  if (!stripe) {
    throw publicError('Stripe is not configured. Add STRIPE_SECRET_KEY to your environment.', 500)
  }

  const { amount, clientName, email, packageName, projectName, projectNotes } = payload
  const amountInCents = Math.round(Number(amount) * 100)

  if (!Number.isInteger(amountInCents) || amountInCents < 50) {
    throw publicError('Enter an amount of at least $0.50.')
  }

  let paymentRecord = null

  if (db) {
    try {
      paymentRecord = await db.collection('paymentRequests').add({
        amount: amountInCents / 100,
        amountInCents,
        clientName: clientName || '',
        email: email || '',
        packageName: packageName || '',
        projectName: projectName || '',
        projectNotes: projectNotes || '',
        status: 'checkout_pending',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      })
    } catch (error) {
      console.error('Unable to save the initial Firebase payment record.', error)
    }
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: email || undefined,
    billing_address_collection: 'auto',
    line_items: [
      {
        price_data: {
          currency: 'usd',
          product_data: {
            name: projectName || packageName || 'Website project payment',
            description: clientName ? `Client: ${clientName}` : undefined,
          },
          unit_amount: amountInCents,
        },
        quantity: 1,
      },
    ],
    metadata: {
      clientName: clientName || '',
      firebasePaymentRequestId: paymentRecord?.id || '',
      packageName: packageName || '',
      projectName: projectName || '',
      projectNotes: projectNotes || '',
    },
    success_url: `${getClientOrigin()}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${getClientOrigin()}/?payment=cancelled`,
  })

  if (paymentRecord) {
    try {
      await paymentRecord.update({
        checkoutUrl: session.url,
        status: 'checkout_started',
        stripeSessionId: session.id,
        updatedAt: Timestamp.now(),
      })
    } catch (error) {
      console.error('Unable to update the Firebase payment record.', error)
    }
  }

  return { url: session.url, paymentRequestId: paymentRecord?.id || null }
}
