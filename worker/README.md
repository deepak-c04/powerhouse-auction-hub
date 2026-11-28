# Power House Auction room service

This Worker replaces the deleted Supabase project used by all four auction pages.

1. Install Wrangler: `npm install --global wrangler`
2. Authenticate to the site owner's Cloudflare account: `wrangler login`
3. From this directory, deploy: `npx wrangler deploy`
4. Copy the HTTPS Worker URL into `../assets/room-backend.js`.
5. Publish the GitHub Pages changes, then test room creation from two browsers.

The Worker accepts requests only from the live GitHub Pages origin (plus local development). It stores room documents in a Durable Object and expires locks automatically. It is a functional replacement for the old client-side room protocol; auction rule enforcement remains in the existing game engine and should be hardened in a future server-authoritative upgrade.
