# Leetcode wall

A cozy room with a wall where every LeetCode solve leaves a scratch.

**Live:** https://renilsonjr.github.io/leetcode-wall/

- Type a problem number and carve it into the wall.
- Tap under it each time you solve it again. The fifth scratch crosses the other four.
- Tap a number to see its dates, open it on LeetCode, or remove a scratch.
- Open **Calendar** to see the days you studied and your streak, add a problem to an earlier day, or mark a day as studied.
- Works on phones and desktops.

## Saving

Progress saves by itself in the browser you use (`localStorage`). Nothing is sent to a server.
To move it to another device, open **Save**, download a backup, and load it on the other device.
Clearing the browser's site data erases the wall, so keep a backup.

## Run it locally

No build step and no dependencies.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

- `index.html`: the page and the room drawing
- `style.css`: layout, colors, animation, phone and desktop sizes
- `app.js`: carving, tallies, undo, saving and backups
