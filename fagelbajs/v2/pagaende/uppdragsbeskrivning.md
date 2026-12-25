# v2, the graphics round: shared brief (read lab/BRIEF.md first for the game, the controls and what the owner has said)

The owner's latest words: "Work on the graphics and keep making the game better." Earlier: it must run well on iPhones and weak school
computers, "yet look damn good on good computers". Players are mostly kids. Folder for all paths below: S=<lab>

## What is new since the other briefs
- A NEW LIGHT is in (commit 01feec2, files js/shaders.js and js/gl.js). Read both files before you start. The air is clear so the whole city shows,
  the picture is developed like film (tone()), the sun throws real shadows on every level, and a table of how much sky each place sees
  (openSky() in city.js) darkens narrow streets. Houses, ground, roofs, water and sky have new shaders.
- Each graphics level (gfx 0 Snygg, 1 Snabb, 2 Snabbast; also `fast`, `fastest`) builds its own shaders: `#if LEVEL==0` in shaders.js. The table
  `sights` in gl.js says how far each level sees.
- Soft random numbers come from a small picture (vnoise, noiseAt), hard ones from h21, stripes and edges without flicker from band() and cover().
- The flight, the camera, the end screen and the phone controls are finished for now. DO NOT change flight, camera, rules, points, hit tests, sounds,
  on-screen texts or the LIGHT block (skies, haze, tone, shadow). If you find something wrong there, report it.

## Your copy
Each builder has a git worktree and branch in S/w/<name>, already served on its own port, and a scratch folder S/w/<name>-lab for pictures and scripts:
  bajs 8161 · duva 8162 · stad 8163 · folk 8164.   Port 8160 serves the starting point (use it as "before", never edit S/w/ljus).
Edit and commit ONLY in your own worktree, on its branch. Never push. Never touch /home/user/spel or another worktree.
Four builders work at the same time on the same files and I merge by hand: keep to the parts you own, make local edits, do not reformat or move code
that you do not need to change, leave ?v= in index.html alone.

## Tools (S/gfx, read the first lines of each; run them from your -lab folder, they write there)
- `node S/gfx/shots.js <port> <prefix> skies levels`  the same six places in four skies and at three levels, two sheets (V=game,street,wall,roofs,square,park,far chooses places, W= width). About 15 s.
- `node S/gfx/places.js <port> <out.jpg> high|fast|fastest`  menu, wardrobe, both other views, the crash.
- `node S/gfx/cost.js 8160 <port>`  draw calls, triangles and kB sent to the card per picture, before and after. Trust these three.
- `node S/gfx/work.js cost 8160 <port>`  how much work the shaders and triangles are, before and after (processor time of the software renderer; +-10 % noise).
- `S/lab/page.js` (`open({port,host,w,h,...})`, `fly(page,frames,keys)`) for your own pictures. host 'spel.live' = what players get, 'localhost' = the test site.
  It blocks the shared high score service: keep that route in anything you write yourself. Never open the real live site.
- `node fagelbajs/test/run.js` must stay all green. Add a test there if your part has a rule that can be checked without a browser.
- Earlier prototypes that worked, written against the old shaders: S/lab/visual/patch2.py (poop, trees, roofs), patch3.py (the bird's wing), pictures in S/lab/visual/shots/ba_*.png.

## The style we are going for
A sunny Scandinavian city built as a lovingly made model: clean shapes, believable proportions and colours, crisp light, small details that reward a second look.
Not photorealistic, not cartoon neon, no outlines. Humour comes from the poop and the reactions. It has to read at a glance from 10-40 m up behind the
bird, because that is where the player is nearly all the time; then it has to hold up close in the replay, the wardrobe and the bird's-eye view.
Everything is drawn by code: no textures from files, no packages, no assets, no build step.

## Budgets, per picture (hard)
- Snabb and Snabbast: not one bit more work than the starting point. Draw calls +2 at most; triangles, kB sent and shader work no higher than 8160.
  If you add something there, pay for it by making something else of yours cheaper. Weak phones and school computers are the ones that struggle.
- Snygg: draw calls +5 at most, kB sent +10 % at most, triangles: bajs fewer than today, duva +3 000, stad +50 000, folk +30 000 in the 'game' and 'high' views.
- JavaScript per picture: no measurable rise. No allocation in per-frame loops where the code around you avoids it.
- Load time: meshes are built at start; keep the added time under 30 ms in total (measure it).
- Fine detail must fade by pixel size (fwidth, band, cover), never flicker or crawl in motion. Take a short series of pictures while flying and look for it.
- No `discard` in the main mesh shader (it switches off early depth rejection on phones). Cut-outs and see-through things get a small program of their own, like `patches` in gl.js.
- Material codes (instance colour alpha, `m` in FS main): 0 matt, 1 house, 2 glowing, 3 cloth, -1 glossy, -2 metal. New: 4 leaves (stad), 5 plumage (duva), 6 car paint and glass (folk).
  Put your line right after the house block in FS main() so that it is tested before `m>2.5`.
- Nothing may depend on Math.random in what is drawn or in block(): use hash(). The replay draws old moments again from what record() in game.js copies;
  if you store something new on a car, a person or a stain, make sure the replay shows it right.
- Fairness: anything big enough to hit must be what the hit tests say it is. Small decoration without hit tests must stay low (roofs under 1.2 m, street under 1.2 m or thin as a pole).

## House style
Plain scripts, one shared global scope. Dense one-line-ish code like the code around it. Comments in plain English saying why, only where needed.
No model or AI names anywhere. Commit on your branch; end commit messages (Swedish, one line of summary) with these two lines:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01KCKmFxyBd4wsmDiptjKYwL

## Working rules
- Kill only processes you started. The machine has 4 cores shared by four agents and WebGL runs in software: one browser at a time, close it, keep pictures small
  (960x540), let every script finish in about a minute. Never judge frame rate here. Nothing has been tried on a real phone: say so.
- LOOK at your own pictures (Read the file) before you claim that something looks right, at all three levels, in all four skies, and in at least two of the
  game's own situations. Compare with "before" side by side. Iterate: the first version is never the good one. Aim for a picture that makes a child say wow.
- Commit when a step works, so that nothing is lost. Say what you measured and what you only believe.
