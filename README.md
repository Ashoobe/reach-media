# ActiveNet API Explorer Dashboard

A minimal local dashboard to test documented ActiveNet API endpoints and inspect returned data.

## What this includes

- Connection fields for base URL, API key, and secret code (entered at runtime only)
- Preloaded endpoint categories based on ActiveNet system API list
- Request builder for method, query params, and JSON body
- Response panel with status and formatted output
- One-click `cURL` command generation

## Run locally

1. Start the local server: `node server.js`
2. Open `http://127.0.0.1:8787` in your browser.
3. Keep "Use local proxy" checked in the dashboard.
4. Enter your API base URL from provider docs.
5. Enter credentials in the form (do not hardcode them in files).
6. Choose category + endpoint and click **Send Request**.

## Important security notes

- API providers typically log all requests.
- Use only documented endpoints and stay within rate limits.
- If credentials were shared over email/chat, ask the provider to rotate/reissue keys.

## Source docs

- System API list: https://help.aw.active.com/ActiveNet/standard/en_US/Api_list.htm
- Related docs are linked in the dashboard.
