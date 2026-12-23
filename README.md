# Leetcode wall

A cozy room with a wall where every LeetCode solve leaves a scratch.

**Live:** https://renilsonjr.github.io/leetcode-wall/

- Type a problem number and carve it into the wall.
- Tap under it each time you solve it again. The fifth scratch crosses the other four.
- The wall shows one day at a time, starting with today. A new day starts with a clean wall.
- Open the calendar to see the days you studied and your streak. Pick a day to see its wall, add to it, or mark it as studied.
- Tap a number to see its dates, open it on LeetCode, or remove scratches from that day.
- Works on phones and desktops. Tap the fire to pause the room or start it again.

## Saving

Progress saves by itself in the browser you use (`localStorage`).

To keep the same wall on every device, open the save icon and type your private code once on each one.
The wall then syncs through a small Cloudflare Worker with a D1 database. It keeps working offline and syncs when the connection returns.
Without a code, nothing leaves the browser.

You can also download a backup file and load it later.

## Run it locally

No build step and no dependencies.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

- `index.html`: the page
- `room.mp4`, `room.jpg`: the moving room, and the still shown while it loads
- `room-tall.mp4`, `room-tall.jpg`: the same for phones
- `style.css`: layout, colors, animation, phone and desktop sizes
- `app.js`: carving, tallies, undo, calendar, saving, sync and backups
- `sync/`: the Cloudflare Worker and database table behind sync

## Deploy the sync service

```bash
cd sync
npx wrangler d1 execute leetcode-wall --remote --file schema.sql
npx wrangler deploy
npx wrangler secret put WALL_CODE
```

`WALL_CODE` is the private code, at least 12 characters. It is stored only in Cloudflare and on your devices.
