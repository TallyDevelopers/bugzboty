# Bunny Snatcher 🐰

Personal Discord archiver. A bot captures every message + photo **you** post in
servers it shares with you, stores them in Supabase, and a private Next.js site
renders them as a timeline.

```
bot/   Python discord.py bot — runs on your Mac / a VPS (persistent connection)
web/   Next.js dashboard — deploys to Vercel, password-protected
```

Backend is already provisioned in Supabase:
- schema `discord`, table `snatched_messages`
- private Storage bucket `discord-snatched`

## 1. Create the Discord bot

1. https://discord.com/developers/applications → **New Application**
2. **Bot** tab → **Reset Token** → copy it → this is `DISCORD_TOKEN`
3. Same tab → enable **Message Content Intent** (required to read text)
4. **OAuth2 → URL Generator** → scopes `bot`, permissions `Read Messages/View Channels`,
   `Read Message History` → open the URL → invite the bot to your server
5. Get your own user id: Discord Settings → Advanced → enable **Developer Mode**,
   then right-click your name → **Copy User ID** → this is `TARGET_USER_ID`

## 2. Run the bot

```bash
cd bot
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # fill in DISCORD_TOKEN, TARGET_USER_ID, SUPABASE_SERVICE_ROLE_KEY
python bot.py
```

The `service_role` key is in Supabase → Project Settings → API → `service_role` (keep it secret).

## 3. Deploy the site

```bash
cd web
npm install
npm run dev                 # local preview at http://localhost:3000
```

Deploy to Vercel:

```bash
cd web
vercel            # first run links/creates the project
vercel --prod     # production deploy
```

Then set env vars in the Vercel project (Settings → Environment Variables), matching
`web/.env.example`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`,
`DASH_USER`, `DASH_PASS`. Redeploy after adding them.

## Notes

- The bot only sees messages in channels it can read, in servers it's been invited to —
  it cannot read DMs or servers it isn't in.
- The Storage bucket and table are private (RLS on, no public policies). Only the
  `service_role` key — used by the bot and the site's server side — can access them.
- The dashboard signs image URLs for 1 hour at a time; nothing is publicly hotlinkable.
