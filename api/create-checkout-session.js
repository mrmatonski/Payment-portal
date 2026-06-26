import { createCheckoutSession } from '../lib/createCheckoutSession.js'

const getPayload = (body) => {
  if (!body) return {}
  if (typeof body === 'string') return JSON.parse(body)
  return body
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  try {
    const result = await createCheckoutSession(getPayload(req.body))
    return res.status(200).json(result)
  } catch (error) {
    console.error(error)
    return res.status(error.statusCode || 500).json({
      error: error.publicMessage || 'Unable to create checkout session.',
    })
  }
}
