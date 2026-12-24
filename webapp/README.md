# Image Resizer web app

Static web port of the Image Resizer extension. Image processing remains in the browser. Stripe Payment Links and the existing Supabase Edge Functions remain external services.

## Deployment

The repository workflow publishes `webapp/` to GitHub Pages. Configure the repository's Pages source as **GitHub Actions**, then optionally add the commercial custom domain in Pages settings.

## Required backend configuration

The Supabase Edge Functions used by the existing extension must allow the final web origin in CORS and handle `OPTIONS` requests:

- `check-entitlement`
- `create-billing-portal-session`

This first port preserves the existing email-based entitlement restore. It does not claim server-enforced entitlement or add a Stripe webhook.
