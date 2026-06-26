import 'dotenv/config'
import express from 'express'
import { createCheckoutSession } from './lib/createCheckoutSession.js'

const app = express()
const port = Number(process.env.PORT || 4242)

app.use(express.json())

app.post('/api/create-checkout-session', async (req, res) => {
  try {
    const result = await createCheckoutSession(req.body)
    return res.json(result)
  } catch (error) {
    console.error(error)
    return res.status(error.statusCode || 500).json({
      error: error.publicMessage || 'Unable to create checkout session.',
    })
  }
})

const server = app.listen(port, () => {
  console.log(`Payment server running on http://localhost:${port}`)
})

server.on('error', (error) => {
  console.error('Payment server failed to start.', error)
  process.exitCode = 1
})

globalThis.paymentServer = server
