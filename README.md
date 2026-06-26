# Website Payment Portal

A Vite + React payment portal for collecting website project payments through Stripe Checkout.

## What this app does

- Shows preset website packages and lets you override the payment amount.
- Collects client name, email, and project name.
- Creates a Stripe Checkout Session from a small Node/Express backend.
- Saves checkout attempts to Firebase Firestore when Firebase is configured.
- Sends an optional EmailJS notification with the client and project details.
- Redirects the client to Stripe so card data never touches your Vite app.

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create your environment file:

   ```sh
   cp .env.example .env
   ```

3. Add your Stripe test secret key to `.env`:

   ```sh
   STRIPE_SECRET_KEY=sk_test_your_key_here
   ```

4. Add Firebase service account values if you want Firestore payment records:

   ```sh
   FIREBASE_PROJECT_ID=your-firebase-project-id
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nyour_private_key_here\n-----END PRIVATE KEY-----\n"
   ```

5. Add EmailJS browser settings if you want email notifications:

   ```sh
   VITE_EMAILJS_SERVICE_ID=service_xxxxxxx
   VITE_EMAILJS_OWNER_TEMPLATE_ID=template_owner_xxxxxxx
   VITE_EMAILJS_CLIENT_TEMPLATE_ID=template_client_xxxxxxx
   VITE_EMAILJS_PUBLIC_KEY=your_emailjs_public_key
   VITE_NOTIFICATION_EMAIL=you@example.com
   ```

6. Start the Vite app and backend together:

   ```sh
   npm run dev:full
   ```

7. Open the local Vite URL, usually `http://localhost:5173`.

## Stripe setup checklist

- Create a Stripe account.
- Use test mode first and paste your test secret key into `.env`.
- Use Stripe test card `4242 4242 4242 4242` with any future expiration date and any CVC.
- When ready to launch, switch to a live secret key and deploy both the frontend and backend.
- Set `CLIENT_ORIGIN` and `VITE_API_URL` to your deployed URLs.

## Vercel deployment checklist

This project is ready for Vercel. The production backend route lives at:

```txt
/api/create-checkout-session
```

In Vercel, set these environment variables:

```sh
STRIPE_SECRET_KEY=sk_live_or_test_key_here
CLIENT_ORIGIN=https://your-vercel-domain.vercel.app
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nyour_private_key_here\n-----END PRIVATE KEY-----\n"
VITE_EMAILJS_SERVICE_ID=service_xxxxxxx
VITE_EMAILJS_CLIENT_TEMPLATE_ID=template_9uast3s
VITE_EMAILJS_PUBLIC_KEY=your_emailjs_public_key
VITE_NOTIFICATION_EMAIL=you@example.com
```

Do not set `VITE_API_URL` on Vercel unless you want to call a separate backend. If it is unset, the app automatically uses Vercel's same-domain `/api/create-checkout-session` function.

Vercel settings:

```txt
Framework preset: Vite
Build command: npm run build
Output directory: dist
Install command: npm install
```

## Firebase setup checklist

- Create a Firebase project.
- Enable Firestore Database in the Firebase console.
- Go to Project settings, Service accounts, then generate a new private key.
- Copy `project_id`, `client_email`, and `private_key` into `.env`.
- Keep Firebase Admin credentials on the backend only. Do not add them to Vite variables.

When Firebase is configured, the backend writes documents to:

```txt
paymentRequests/{documentId}
```

Each document includes the amount, client name, email, project name, selected package, checkout status, Stripe Checkout Session id, and timestamps.

## EmailJS setup checklist

- Create or sign in to EmailJS.
- Add an email service.
- Create one email template for owner notifications.
- Create a second email template for client auto-replies.
- Copy the EmailJS service id, both template ids, and public key into `.env`.
- Restart `npm run dev:full` after changing `.env`.

Use these template variables in EmailJS:

```txt
{{amount}}
{{checkout_url}}
{{client_email}}
{{client_name}}
{{name}}
{{package_name}}
{{payment_request_id}}
{{project_name}}
{{project_notes}}
{{reply_to}}
{{title}}
{{to_email}}
```

### Owner notification template

Use this template for `VITE_EMAILJS_OWNER_TEMPLATE_ID`.

Subject:

```txt
New website payment request from {{client_name}}
```

Body:

```txt
New website payment request

Client: {{client_name}}
Email: {{client_email}}
Project: {{project_name}}
Package: {{package_name}}
Amount: {{amount}}
Payment request id: {{payment_request_id}}

Project notes:
{{project_notes}}

Stripe Checkout:
{{checkout_url}}
```

### Client auto-reply template

Use this template for `VITE_EMAILJS_CLIENT_TEMPLATE_ID`. The current configured template id is:

```txt
template_9uast3s
```

To email:

```txt
{{client_email}}
```

Reply to:

```txt
{{to_email}}
```

Subject:

```txt
Thanks for starting your website project, {{client_name}}
```

Body:

```txt
Hi {{name}},

Thank you for reaching out to us! We have received your request: "{{title}}", and we'll do our best to process it within the allotted time!!

Best regards,
Matonski
```

## Production notes

This starter creates one-time Checkout payments. Before using it with real clients, add:

- Stripe webhooks for reliable payment fulfillment records.
- Your business terms, refund policy, and client agreement flow.
- Authentication or unguessable payment links if invoices should stay private.
- A Stripe webhook that updates the matching Firestore record from `checkout_started` to `paid`.
