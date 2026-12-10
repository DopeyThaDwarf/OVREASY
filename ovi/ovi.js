// Eggward (formerly Ovi), the Idea Board's posh little egg (desktop app only).
// He walks and hops on the board's cards, reacts to what happens to ideas, answers questions about the board and
// about OVREasy (from the Claude Helper Package), shows what Claude is working on, dances to music, plays games
// and meets Glyph. Internal names (ovi.*, ib.ovi.*) stay as they were so his saved level and settings carry over.
// He only READS the board (the same messages the board screen gets). He never changes it and never sends anything
// anywhere except his position to Glyph on this PC (pet-link.js, 127.0.0.1 only).
// His own things (level, mood, settings) live in this PC's localStorage.
(function (root)
    {
        "use strict";

        const doc = document;
        if (!root.ideaDesktop || !root.OviSprite || root.__ovi) return;
        root.__ovi = true;

        // ---------- sizes and rules ----------
        const SIZE = 72;                                   // rendered height
        const W = Math.round(SIZE * 0.8);                  // rendered width
        const FEET = Math.round(SIZE * (137.4 + 14) / 158); // from the top of the sprite to the soles of his feet
        const G = 1900;
        const LEVELS = [0, 40, 120, 250, 450];
        const LEVEL_NAMES = ["Fresh egg", "Warm egg", "Bright egg", "Distinguished egg", "Golden gentleman"];
        const GEAR_AT = [["pencil", 1, "a teal feather in his hat band"], ["goggles", 2, "inventor goggles on his brim"], ["bowtie", 3, "a gold-dotted bow tie"], ["crown", 4, "a golden bowler"]];
        const NAME = "Eggward";
        const PLAT_SEL = ".idea-card, .pulse-section, .setup-card, .board-tool, .debate-list-item, .review-card, .generator-card, .spotlight-card, .help-section";
        const INTERACTIVE = "button, a, input, select, textarea, summary, label, option, [role=button], [contenteditable], .tab, kbd, code, img, .ovMenu, .ovAsk, .ovMeet, dialog, .badge, [class*='badge'], [class*='pill'], .chip, [class*='status-tag']";
        const reduceMotion = root.matchMedia ? root.matchMedia("(prefers-reduced-motion: reduce)").matches : false;

        const pick = list => list[Math.floor(Math.random() * list.length)];
        const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        const now = () => performance.now();
        const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
        const quote = text => `“${String(text || "that idea").slice(0, 60)}${String(text || "").length > 60 ? "…" : ""}”`;

        function load(key, fallback)
            {
                try { return Object.assign({}, fallback, JSON.parse(localStorage.getItem(key) || "{}")); }
                catch { return Object.assign({}, fallback); }
            }
        function save(key, value)
            {
                try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private storage off: he just forgets */ }
            }

        const prefs = load("ib.ovi.prefs", {on: true, walk: true, glyph: true, sounds: false, helper: true, claude: true, music: true, eggYB: true, eggELO: true, eggHalo: true});
        const stats = load("ib.ovi.stats", {xp: 0, mood: 70, energy: 80, pets: 0, cheers: 0, found: 0, glyph: 0, gifts: 0, born: today(), met: false, patchDay: "", routine: {}, log: {}, eggs: {last: 0, recent: [], count: 0}});
        const savePrefs = () => save("ib.ovi.prefs", prefs);
        const saveStats = () => save("ib.ovi.stats", stats);

        function level()
            {
                let at = 0;
                LEVELS.forEach((need, index) => { if (stats.xp >= need) at = index; });
                return at;
            }
        function dayLog()
            {
                if (stats.log.date !== today()) stats.log = {date: today(), added: 0, active: 0, done: 0, trashed: 0, restored: 0, debates: 0};
                return stats.log;
            }

        // ---------- holidays ----------
        function isThanksgiving(d = new Date())
            {
                if (d.getMonth() !== 10 || d.getDay() !== 4) return false;
                return d.getDate() >= 22 && d.getDate() <= 28;
            }
        function holidayHat(d = new Date())
            {
                const md = `${d.getMonth() + 1}-${d.getDate()}`;
                if (d.getMonth() === 11 && d.getDate() <= 26) return "santa";
                const hatchDay = stats.born.slice(5).replace(/^0/, "").replace("-0", "-");
                if (md === "12-31" || md === "1-1" || (md === hatchDay && String(d.getFullYear()) !== stats.born.slice(0, 4))) return "party";   // his hatch-day, from the second year on
                return "";
            }
        function wear()
            {
                const lvl = level();
                const hat = holidayHat();
                return {
                    hat,
                    pencil: lvl >= 1,
                    goggles: lvl >= 2 && lvl < 4 && !hat,
                    bowtie: lvl >= 3,
                    crown: lvl >= 4 && !hat,
                    sticker: stats.patchDay === today()
                };
            }

        // The page's security rule (CSP) ignores style="..." written into HTML, so copy those onto the elements by script.
        function paint(container, html)
            {
                container.innerHTML = html.replace(/ style="/g, ' data-ovs="');
                container.querySelectorAll("[data-ovs]").forEach(node => { node.style.cssText = node.dataset.ovs; node.removeAttribute("data-ovs"); });
                return container;
            }

        // ---------- his element ----------
        const el = doc.createElement("div");
        el.className = "ovi";
        el.setAttribute("aria-hidden", "true");
        el.style.width = `${W}px`;
        el.style.height = `${SIZE}px`;
        el.innerHTML = `<div class="ovBody"></div><div class="ovBubble"></div>`;
        const body = el.firstChild;
        const bubble = el.lastChild;

        // ---------- state ----------
        let x = innerWidth - 90, y = innerHeight - 2;      // x = middle of his feet, y = where his feet are
        let vx = 0, vy = 0, g = G, dir = -1;
        let mode = "stand";                                // stand | walk | air | held
        let on = {floor: true};                            // the platform under him
        let offX = x;                                      // where he is along that platform
        let walkTx = 0, walkSpeed = 60;
        let air = {target: null, thrown: false, boost: false, roll: false, fromY: 0};
        let pending = null;                                // resolves the current move
        let job = 0;                                       // bumps when a move is interrupted
        let busyUntil = 0;                                 // scripted reaction playing
        let sleeping = false;
        let hiding = null;                                 // hide and seek
        let parked = false;                                // nowhere clear on screen: tucked low in the corner, only his top showing
        let lastPoke = now();                              // last time someone did anything with him or the board
        let nextThink = now() + 4000;
        let basePose = "idle";
        let poseKey = "";
        let poseUntil = 0;
        let airPose = "";                   // a reaction that came while he was falling: he strikes it when he lands
        let shown = false;
        let scriptedUntil = 0;                             // a short scripted bit is playing (dizzy, then the sticker)

        let tweenState = null, signText = "";
        function setPose(pose)
            {
                const w = wear();
                const key = `${pose}|${JSON.stringify(w)}|${pose === "sign" ? signText : ""}`;
                if (key === poseKey) return;
                poseKey = key;
                paint(body, root.OviSprite.sprite(pose, SIZE, 1, w, {sign: signText}));
                body.dataset.pose = pose;
                if (!reduceMotion && root.OviSprite.tween) tweenState = root.OviSprite.tween(body, tweenState);
            }
        function currentPose() { return body.dataset.pose || "idle"; }

        let bubbleTimer = 0;
        function say(text, ms = 3400)
            {
                if (!text) return;
                if (!say.keepTone) bubble.classList.remove("tone-work", "tone-done", "tone-stop");
                bubble.textContent = text;
                bubbleChoice = null;
                bubble.classList.add("on");
                placeBubble();
                clearTimeout(bubbleTimer);
                bubbleTimer = setTimeout(() => bubble.classList.remove("on"), ms);
            }

        // A short reaction: hold a pose (and say something) for a while, then go back to normal.
        // bubble colors by mood, Glyph's way: busy work yellow, good news green, trouble red. Everything else plain cream.
        const TONES = {sign: "work", waiting: "work", syncing: "work", point: "work", celebrate: "done", trophy: "done", golfclap: "done", applause: "done", victory: "done", syncerror: "stop", offline: "stop", sad: "stop", cry: "stop"};
        // A reaction never happens on top of a button or text: if the board moved under him, he steps
        // off first (or tucks away) and reacts once he's standing somewhere clear.
        function react(pose, text, ms = 2600, tries = 0)
            {
                let covering = false;
                try { covering = shown && !sleeping && mode === "stand" && !hiding && !chatting && !parked && now() >= scriptedUntil && tries < 4 && !clearAt(x, y); } catch { covering = false; }      // still starting up
                if (covering)
                    {
                        busyUntil = 0;
                        tidy();
                        if (mode === "walk" || mode === "air") { setTimeout(() => react(pose, text, ms, tries + 1), 900); return; }
                    }
                reactHere(pose, text, ms);
            }
        function reactHere(pose, text, ms = 2600)
            {
                if (!shown) return;
                if (sleeping) wake(true);
                if (mode === "walk") stopMove();
                if (mode !== "air" && mode !== "held") { setPose(pose); airPose = ""; } else airPose = pose;
                busyUntil = now() + ms;
                poseUntil = busyUntil;
                basePose = mode === "air" ? basePose : pose;
                if (text) { bubble.classList.remove("tone-work", "tone-done", "tone-stop"); const tone = TONES[pose]; if (tone) bubble.classList.add(`tone-${tone}`); say.keepTone = true; say(text, Math.max(2400, ms)); say.keepTone = false; }
                nextThink = Math.max(nextThink, busyUntil + 1500);
            }

        // ---------- little sounds (off unless turned on in Setup) ----------
        let audio = null;
        const EGG_SOUND = {tap: "pop", idea: "chime", cheer: "chime", zap: "crack", land: "wobble", sad: "peep", pet: "cluck", pop: "pop", boing: "boing", whoosh: "whoosh"};
        function beep(kind)
            {
                if (!prefs.sounds) return;
                if (root.eggSounds && typeof root.eggSounds.play === "function")
                    {
                        try { root.eggSounds.play(EGG_SOUND[kind] || "pop"); } catch { /* sound engine busy */ }
                        return;
                    }
                try
                    {
                        audio = audio || new AudioContext();
                        const t = audio.currentTime;
                        const freq = {tap: 660, idea: 880, cheer: 990, zap: 1320, land: 240, sad: 330, pet: 740, pop: 520}[kind] || 600;
                        const down = kind === "sad" || kind === "land";
                        const osc = audio.createOscillator();
                        const gain = audio.createGain();
                        osc.type = "sine";
                        osc.frequency.setValueAtTime(freq, t);
                        osc.frequency.exponentialRampToValueAtTime(freq * (down ? 0.7 : 1.5), t + 0.12);
                        gain.gain.setValueAtTime(0.0001, t);
                        gain.gain.exponentialRampToValueAtTime(0.07, t + 0.01);
                        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
                        osc.connect(gain).connect(audio.destination);
                        osc.start(t);
                        osc.stop(t + 0.2);
                    }
                catch { /* no sound device */ }
            }

        // ---------- XP, mood, energy ----------
        let xpThisMinute = 0, xpMinute = 0;
        function addXp(amount)
            {
                const minute = Math.floor(Date.now() / 60000);
                if (minute !== xpMinute) { xpMinute = minute; xpThisMinute = 0; }
                if (xpThisMinute >= 12) return;               // no farming: at most 12 XP a minute
                const before = level();
                xpThisMinute += amount;
                stats.xp += amount;
                saveStats();
                const after = level();
                if (after > before)
                    {
                        const gear = GEAR_AT.find(item => item[1] === after);
                        setTimeout(() => react("celebrate", `Level up! I'm a ${LEVEL_NAMES[after]} now.${gear ? ` I got ${gear[2]}!` : ""}`, 3600), 2800);
                    }
                refreshCard();
            }
        function mood(delta) { stats.mood = clamp(stats.mood + delta, 0, 100); saveStats(); }

        // ---------- where he can stand ----------
        function plats()
            {
                const out = [];
                const vh = innerHeight, vw = innerWidth;
                for (const e of doc.querySelectorAll(PLAT_SEL))
                    {
                        if (e.closest("dialog, .ovMenu, .ovAsk, .ovMeet")) continue;
                        const r = e.getBoundingClientRect();
                        if (r.width < 110 || r.height < 12) continue;
                        if (r.top < SIZE * 0.9 + 40 || r.top > vh - 10 || r.right < 0 || r.left > vw) continue;
                        out.push({el: e, x1: Math.max(0, r.left), x2: Math.min(vw, r.right), y: r.top});
                    }
                out.push({floor: true, el: null, x1: 0, x2: vw, y: vh - 2});
                return out;
            }
        function live(p)
            {
                if (!p || p.floor) return {x1: 0, x2: innerWidth, y: innerHeight - 2};
                if (!p.el || !p.el.isConnected) return null;
                const r = p.el.getBoundingClientRect();
                if (r.width < 60 || r.top < SIZE * 0.6 || r.top > innerHeight - 4) return null;
                return {x1: r.left, x2: r.right, y: r.top};
            }
        const samePlat = (a, b) => (a?.floor && b?.floor) || (a?.el && a.el === b?.el);

        // Is there text or a button where his body would be? He never stands in front of either.
        function textAt(px, py)
            {
                const range = doc.caretRangeFromPoint ? doc.caretRangeFromPoint(px, py) : null;
                const node = range?.startContainer;
                if (!node || node.nodeType !== 3 || !/\S/.test(node.data)) return false;
                const whole = doc.createRange();
                whole.selectNodeContents(node);
                for (const box of whole.getClientRects())
                    {
                        if (px >= box.left - 3 && px <= box.right + 3 && py >= box.top - 3 && py <= box.bottom + 3) return true;
                    }
                return false;
            }
        function clearAt(cx, feetY, tall = SIZE * 0.95, platEl = null, edgeOk = false)
            {
                // the version badge ignores the mouse, so the hit test below can't see it: keep off it by its box
                const badge = doc.getElementById("desktop-version-badge")?.getBoundingClientRect();
                if (badge && badge.width && cx + W * 0.4 > badge.left - 4 && cx - W * 0.4 < badge.right + 4 && feetY > badge.top - 2 && feetY - tall < badge.bottom + 2) return false;
                for (const fy of [0.08, 0.3, 0.55, 0.8, 0.97])
                    {
                        for (const fx of [-0.36, 0, 0.36])
                            {
                                const px = cx + fx * W, py = feetY - 3 - fy * (tall - 3);
                                if (edgeOk && (px < 2 || px > innerWidth - 2)) continue;          // tucked at the screen edge: the part past the edge covers nothing
                                if (px < 2 || py < 2 || px > innerWidth - 2 || py > innerHeight - 1) return false;
                                const hit = doc.elementFromPoint(px, py);
                                if (!hit) continue;
                                if (hit.closest(INTERACTIVE)) return false;
                                if (platEl && !hit.contains(platEl)) return false;      // only open space above his card, never in front of another box
                                if (textAt(px, py)) return false;
                            }
                    }
                return true;
            }
        // The platform's top must be the thing you see there (not under the header or a dialog).
        function topVisible(p, cx)
            {
                if (p.floor) return true;
                const hit = doc.elementFromPoint(clamp(cx, 1, innerWidth - 1), p.y + 3);
                return Boolean(hit && (hit === p.el || p.el.contains(hit)));
            }
        function clearSpots(p, tall)
            {
                // best: open space above the card. Otherwise: in front of a plain part of a panel, still never over text or buttons.
                const open = [], plain = [];
                const lo = p.x1 + W / 2 + 6, hi = p.x2 - W / 2 - 6;
                for (let cx = lo; cx <= hi; cx += 22)
                    {
                        if (!topVisible(p, cx) || !clearAt(cx, p.y, tall)) continue;
                        (clearAt(cx, p.y, tall, p.el) ? open : plain).push(cx);
                    }
                return open.length ? open : plain;
            }
        function nearestSpot(p, want, tall)
            {
                const spots = clearSpots(p, tall);
                if (!spots.length) return null;
                return spots.reduce((best, s) => Math.abs(s - want) < Math.abs(best - want) ? s : best, spots[0]);
            }

        // ---------- moving ----------
        function settle(value) { const p = pending; pending = null; if (p) p(value); }
        function stopMove()
            {
                job++;
                settle(false);
                if (mode === "walk") { mode = "stand"; setPose(basePose = "idle"); }
            }
        function standOn(p, cx)
            {
                unpark();
                mode = "stand";
                on = p;
                const r = live(p) || {x1: 0, x2: innerWidth, y: innerHeight - 2};
                x = clamp(cx, r.x1 + W * 0.3, r.x2 - W * 0.3);
                y = r.y;
                offX = x - r.x1;
            }
        function walkTo(tx, run = false)
            {
                unpark();
                settle(false);
                const r = live(on);
                if (!r) return Promise.resolve(false);
                walkTx = clamp(tx, r.x1 + W * 0.3, r.x2 - W * 0.3);
                if (Math.abs(walkTx - x) < 3) return Promise.resolve(true);
                walkSpeed = reduceMotion ? 40 : run ? 175 : 62;
                dir = walkTx > x ? 1 : -1;
                mode = "walk";
                setPose(basePose = run ? "run" : "walk");
                body.classList.toggle("flip", dir < 0);
                return new Promise(resolve => { pending = resolve; });
            }
        function launch(target, tx, opts = {})
            {
                settle(false);
                const r = target ? live(target) : null;
                const ty = r ? r.y : y;
                const dy = ty - y;                                   // negative = going up
                const climb = -dy;
                air = {target, thrown: false, boost: climb > SIZE * 1.4, roll: dy > SIZE * 2.5, fromY: y};
                g = air.boost ? G * 0.45 : G;
                const apex = climb > 0 ? climb + 34 : 26;
                vy = -Math.sqrt(2 * g * apex);
                const up = -vy / g;
                const down = Math.sqrt(2 * Math.max(4, apex + dy) / g);
                vx = clamp((tx - x) / (up + down), -900, 900);
                dir = vx >= 0 ? 1 : -1;
                body.classList.toggle("flip", dir < 0);
                mode = "air";
                on = null;
                setPose(air.boost ? "boost" : "jump");
                if (air.boost) beep("idea");
                return new Promise(resolve => { pending = resolve; });
            }
        async function goTo(target, tx, run = false)
            {
                const mine = ++job;
                if (!shown || mode === "held") return false;
                if (sleeping) wake(true);
                if (samePlat(on, target)) return walkTo(tx, run);
                const here = live(on);
                if (here && Math.abs(tx - x) > 300)
                    {
                        const edge = clamp(tx, here.x1 + W * 0.4, here.x2 - W * 0.4);
                        if (Math.abs(edge - x) > 24 && !(await walkTo(edge, run))) return false;
                        if (mine !== job) return false;
                    }
                if (mine !== job) return false;
                return launch(target, tx);
            }
        function fall()
            {
                settle(false);
                air = {target: null, thrown: false, boost: false, roll: false, fromY: y};
                g = G;
                vx = 0;
                vy = 0;
                mode = "air";
                on = null;
                setPose("fall");
            }
        function land(p, py, impact)
            {
                const wasThrown = air.thrown, rolled = air.roll;
                vx = 0;
                vy = 0;
                g = G;
                standOn(p, x);
                y = py;
                if (wasThrown && impact > 1150)
                    {
                        settle(true);
                        beep("land");
                        stats.patchDay = today();
                        saveStats();
                        mood(-4);
                        react("dizzy", pick(["Whoa... the room is spinning.", "Ow. I think I cracked a little.", "Eggs aren't made for flying! Most undignified."]), 2600);
                        scriptedUntil = now() + 5400;               // nothing (tidying, the brain) interrupts the dizzy-then-patch bit
                        setTimeout(() => { if (shown && mode !== "air" && mode !== "held") react("patched", pick(["There. A sticker fixes everything.", "Patched up. Good as new.", "Sticker on. Still a fine egg, old chap."]), 2600); }, 2700);
                        return;
                    }
                const owed = airPose && now() < poseUntil - 400 ? airPose : "";     // the board moved under him mid-reaction (a card went Done or to Trash)
                airPose = "";
                if (impact > 650 || rolled)
                    {
                        setPose("land"); beep("land"); busyUntil = Math.max(busyUntil, now() + 500);
                        if (owed) setTimeout(() => { if (mode === "stand" && now() < poseUntil) setPose(basePose = owed); }, 450);
                    }
                else setPose(basePose = owed || "idle");
                if (wasThrown) say(pick(["Wheee!", "Again! No wait.", "Stuck the landing."]), 2200);
                settle(true);
            }

        // ---------- the frame loop ----------
        let last = now();
        function frame(t)
            {
                const dt = Math.min(0.05, (t - last) / 1000);
                last = t;
                if (shown) { physics(dt); place(); look(); if (menu || askBox) followBoxes(); }
                requestAnimationFrame(frame);
            }
        function physics(dt)
            {
                if (mode === "stand" || mode === "walk")
                    {
                        let r = live(on);
                        if (!r)
                            {
                                // the card under him re-drew or scrolled away: find what is under his feet now, else fall
                                const again = plats().find(p => !p.floor && x >= p.x1 && x <= p.x2 && Math.abs(p.y - y) < 12);
                                if (again) { on = again; r = live(on); offX = x - r.x1; }
                                else { if (mode === "walk") stopMove(); fall(); return; }
                            }
                        if (mode === "walk")
                            {
                                const step = walkSpeed * dt * dir;
                                offX += step;
                                if ((dir > 0 && r.x1 + offX >= walkTx) || (dir < 0 && r.x1 + offX <= walkTx))
                                    {
                                        offX = walkTx - r.x1;
                                        mode = "stand";
                                        setPose(basePose = "idle");
                                        settle(true);
                                    }
                            }
                        x = clamp(r.x1 + offX, r.x1 + W * 0.3, r.x2 - W * 0.3);
                        offX = x - r.x1;
                        y = r.y;
                        return;
                    }
                if (mode !== "air") return;
                const prevY = y;
                vy += g * dt;
                x += vx * dt;
                y += vy * dt;
                if (x < W / 2) { x = W / 2; vx = -vx * 0.4; }
                if (x > innerWidth - W / 2) { x = innerWidth - W / 2; vx = -vx * 0.4; }
                if (y - FEET < 0 && vy < 0) { y = FEET; vy = 0; }
                if (vy > 0 && g !== G && y > air.fromY - 10) g = G;         // spark boost ends at the top
                if (vy > 0)
                    {
                        const pose = air.roll && y - air.fromY > SIZE ? "roll" : "fall";
                        if (currentPose() !== pose && !air.thrown) setPose(pose);
                        if (air.thrown && currentPose() !== "fall") setPose("fall");
                        const options = air.target ? [air.target] : plats();
                        let best = null, bestY = Infinity;
                        for (const p of options)
                            {
                                const r = live(p);
                                if (!r) continue;
                                if (x < r.x1 + 6 || x > r.x2 - 6) continue;
                                if (prevY <= r.y + 2 && y >= r.y && r.y < bestY) { best = p; bestY = r.y; }
                            }
                        if (!best && y >= innerHeight - 2) { best = {floor: true}; bestY = innerHeight - 2; }
                        if (!best && air.target) { const tr = live(air.target); if (!tr || y > tr.y + 4) air.target = null; }   // missed or gone: land anywhere below
                        if (best) land(best, bestY, vy);
                    }
            }
        // keeps his speech bubble fully on screen wherever he is
        let bubbleChoice = null, bubbleCheck = 0;
        function bubbleCover(bx, by, bw, bh)
            {
                // how much board text or how many buttons a bubble at this spot would hide (the bubble itself ignores the mouse)
                let hits = 0;
                for (const fy of [0.2, 0.5, 0.8]) for (const fx of [0.1, 0.35, 0.65, 0.9])
                    {
                        const px = bx + fx * bw, py = by + fy * bh;
                        if (px < 1 || py < 1 || px > innerWidth - 1 || py > innerHeight - 1) { hits += 2; continue; }
                        const hit = doc.elementFromPoint(px, py);
                        if (!hit || hit === el || el.contains(hit)) continue;
                        if (hit.closest(INTERACTIVE) || textAt(px, py)) hits++;
                    }
                return hits;
            }
        function placeBubble()
            {
                if (!bubble.classList.contains("on")) { bubbleChoice = null; return; }
                const left = x - W / 2, top = y - FEET;
                const width = bubble.offsetWidth, height = bubble.offsetHeight;
                const shiftFor = side => side === "right" ? clamp(W - 4, 8 - left, innerWidth - 8 - left - width) : side === "left" ? clamp(4 - width, 8 - left, innerWidth - 8 - left - width) : clamp(-8, 8 - left, innerWidth - 22 - left - width);
                if (!bubbleChoice || now() > bubbleCheck)
                    {
                        bubbleCheck = now() + 400;
                        const options = [];
                        for (const vert of ["above", "below"]) for (const side of ["mid", "right", "left"])
                            {
                                const dx = shiftFor(side);
                                const by = vert === "above" ? top - height - 4 : top + SIZE + 4;
                                if (by < 2 || by + height > innerHeight - 2) continue;
                                options.push({vert, dx, cost: bubbleCover(left + dx, by, width, height) + (vert === "below" ? 0.5 : 0) + (side === "mid" ? 0 : 0.3)});
                            }
                        options.sort((a, b) => a.cost - b.cost);
                        bubbleChoice = options[0] || {vert: top < 90 ? "below" : "above", dx: shiftFor("mid"), cost: 0};
                        bubble.classList.toggle("thin", bubbleChoice.cost >= 2);       // still over text: go see-through so it can be read past
                    }
                bubble.style.left = `${Math.round(bubbleChoice.dx)}px`;
                const tail = clamp(W / 2 - bubbleChoice.dx, 14, width - 14);
                bubble.style.setProperty("--tail", `${Math.round(tail)}px`);      // it grows out of him
                bubble.classList.toggle("tailR", tail > width / 2);              // the sharp corner sits on his side, like Glyph's
                bubble.classList.toggle("below", bubbleChoice.vert === "below");
            }
        // While he passes over a button or text on the way somewhere, he goes see-through so he never hides it.
        let ghostCheck = 0;
        function ghost()
            {
                if (now() < ghostCheck) return;
                ghostCheck = now() + 140;
                const moving = mode === "walk" || mode === "air";
                el.classList.toggle("ghost", moving && !hiding && !clearAt(x, Math.min(y, innerHeight - 2)));
                if (!moving) el.classList.remove("ghost");
            }
        function place()
            {
                ghost();
                placeBubble();
                const shift = hiding?.tucked ? FEET - SIZE * 0.42 : parked ? FEET - SIZE * 0.74 : 0;      // parked: eyes and monocle stay in view, sitting in his egg cup
                el.style.transform = `translate(${Math.round(x - W / 2)}px, ${Math.round(y - FEET + shift)}px)`;
            }

        // ---------- the brain: what to do next when nothing is going on ----------
        function wake(quiet)
            {
                if (!sleeping) return;
                sleeping = false;
                busyUntil = 0;
                setPose(basePose = "idle");
                if (!quiet) say(pick(["Mm? Oh, hi!", "I was just resting my crack.", "Awake! Mostly."]), 2400);
            }
        function nap(ms = 30000)
            {
                if (mode !== "stand") return;
                sleeping = true;
                setPose(basePose = "sleep");
                busyUntil = now() + ms;
                nextThink = busyUntil + 1000;
            }
        async function explore(run)
            {
                const options = plats().filter(p => !samePlat(p, on));
                for (let tries = 0; tries < 6 && options.length; tries++)
                    {
                        const p = options.splice(Math.floor(Math.random() * options.length), 1)[0];
                        const r = live(p);
                        if (!r || r.y - y < -440) continue;                              // too high to reach
                        const spot = nearestSpot(p, clamp(x, r.x1, r.x2));
                        if (spot == null) continue;
                        return goTo(p, spot, run);
                    }
                return false;
            }
        async function stroll()
            {
                const r = live(on);
                if (!r) return false;
                const spots = clearSpots({...on, ...r}).filter(s => Math.abs(s - x) > 40 && Math.abs(s - x) < 320);
                if (!spots.length) return explore();
                return walkTo(pick(spots));
            }
        function routine(name, hourFrom, hourTo)
            {
                const d = new Date();
                const h = d.getHours() + d.getMinutes() / 60;
                if (h < hourFrom || h >= hourTo || stats.routine[name] === today()) return false;
                stats.routine[name] = today();
                saveStats();
                return true;
            }
        function recapText()
            {
                const log = dayLog();
                const bits = [];
                if (log.added) bits.push(`${log.added} new idea${log.added === 1 ? "" : "s"}`);
                if (log.active) bits.push(`${log.active} made Active`);
                if (log.done) bits.push(`${log.done} finished`);
                if (log.debates) bits.push(`${log.debates} debate post${log.debates === 1 ? "" : "s"}`);
                if (log.trashed) bits.push(`${log.trashed} sent to Trash`);
                return bits.length ? `Today's recap: ${bits.join(", ")}. Nice work.` : "Today's recap: a quiet day on the board. Ideas are resting too.";
            }
        function decide()
            {
                if (!shown || mode !== "stand" || sleeping || hiding || chatting || parked || now() < busyUntil) return;
                const quietFor = now() - lastPoke;
                stats.energy = clamp(stats.energy - 0.4, 0, 100);
                if (stats.energy < 15 || quietFor > 70000 && Math.random() < 0.5) { nap(25000 + Math.random() * 20000); return; }
                const ready = now() - started > 20000;
                if (ready && routine("paper", 7, 10.5)) { react("readpaper", pick(["The morning paper. Nothing in here beats our board.", "Good morning. Let's see what's new today."]), 8000); return; }
                if (ready && routine("coffee", 7, 11)) { react("tea", pick(["A spot of tea before the ideas.", "Tea first, then ideas. Quite civilised."]), 8000); return; }
                if (ready && routine("teatime", 15, 17)) { react(pick(["tea", "cookie"]), pick(["Four o'clock. Tea time, old chap.", "A biscuit and a cuppa. The ideas can steep."]), 8000); return; }
                if (ready && routine("lunch", 11.5, 13.75)) { const feast = isThanksgiving(); react(feast ? "feast" : "lunch", feast ? "Happy Thanksgiving! Pie break." : pick(["Lunch break. Ideas taste better after a sandwich.", "Quick lunch, then back to the board."]), 10000); return; }
                if (ready && routine("recap", 18, 23.5)) { react("showcard", recapText(), 6500); return; }
                if (wantPat === 0 && quietFor > 240000 && stats.mood < 65 && Math.random() < 0.4) { askForPat(); return; }
                const roam = prefs.walk && !reduceMotion;
                const roll = Math.random();
                if (roam && roll < 0.22) { explore(); }
                else if (roam && roll < 0.42) { stroll(); }
                else if (roll < 0.54) { react("sit", "", 6000 + Math.random() * 5000); }
                else if (roll < 0.74) { idleBit(); }
                else if (roll < 0.78) { react("stretch", "", 1900); }
                else { setPose(basePose = "idle"); }
                nextThink = now() + 3500 + Math.random() * 5000;
            }
        // Something to do while standing about. Like Glyph, he keeps a short memory so he rarely repeats himself.
        const IDLE = {
            calm: ["tea", "readpaper", "checkwatch", "polish", "ponder", "think", "quill", "storytime", "telescope", "hum", "smug", "proud", "scroll", "inspect", "write", "bulb", "showcard", "peek", "curious", "quiteso"],
            lively: ["twirl", "juggle", "canetwirl", "giggle", "wink", "cheeky", "waltz", "headphones", "applause", "bow", "tiphat", "highfive"],
            game: ["aim", "model", "sapling", "gamer", "bughunt", "coding", "paint", "snap", "arena", "helmet", "vr", "bazooka"],
            tired: ["yawn", "bored", "sit", "relieved", "cozy"]
        };
        const IDLE_LINES = {
            tea: ["A spot of tea while the ideas steep.", "Pinky out. Always."], readpaper: ["Says here the eggs are winning.", "Fascinating read."], checkwatch: ["Right on schedule.", "Time for another idea, I'd say."],
            polish: ["One must keep one's monocle spotless."], ponder: ["Hmm. Most intriguing.", "What if the zombies could..."], quill: ["Jotting that down for later."], telescope: ["I can see the roadmap from here."],
            smug: ["Quite so."], proud: ["Finest shell on the board, if I may say."], aim: ["A touch more power and a little higher..."], model: ["Gourds made this one. Lovely topology."],
            sapling: ["Every arena needs a tree."], gamer: ["Just testing. For science."], bughunt: ["Bugs, begone!"], coding: ["Clack clack clack."], arena: ["The high ground is over here."],
            vr: ["One day, VR. One glorious day."], bazooka: ["Egg bazooka at the ready."], tiphat: ["Good day to you."], bow: ["At your service."], juggle: ["Juggling ideas is a gentleman's sport."],
            yawn: ["Pardon me."], bored: ["Anyone? No new ideas?"], cozy: ["Warm and cozy."], quiteso: ["Quite so, quite so."]
        };
        const recentIdle = [];
        function seasonal()
            {
                const m = new Date().getMonth();
                if (m === 11 || m === 0) return pick(["snowball", "cozy"]);
                if (m === 9) return "pumpkin";
                if (m >= 5 && m <= 7) return "summer";
                return Math.random() < 0.3 ? "rainy" : "";
            }
        // ---------- easter eggs (YoungBoy, ELO, Halo: eggward-eggs.js) ----------
        // Rare treats: at most one every half hour, and only in place of an ordinary idle bit, so he is never busier.
        const EGG_GAP = 30 * 60 * 1000, EGG_CHANCE = 0.15;
        const EGG_POSE = {yb: /^egYb/, elo: /^egElo/, halo: /^eg(Down|Respawn|Jeep|Choir|Pod|Skull)/};
        let eggTimer = 0, fredUntil = 0;
        function playEgg(egg, force = false)
            {
                if (!egg || !shown) return false;
                clearTimeout(eggTimer);
                const steps = egg.steps.slice();
                const next = (first) =>
                    {
                        const step = steps.shift();
                        if (!step || !shown || (!force && (hiding || sleeping || mode !== "stand" || (chatting && !first)))) return;
                        react(step.pose, step.say, step.ms);
                        if (steps.length) eggTimer = setTimeout(() => next(false), step.ms);
                    };
                next(true);
                return true;
            }
        function eggTry(force = false)
            {
                const E = root.EggwardEggs;
                if (!E || !E.enabled(prefs).length) return false;
                const memo = stats.eggs = Object.assign({last: 0, recent: [], count: 0}, stats.eggs);
                if (!force && (Date.now() - memo.last < EGG_GAP || Math.random() > EGG_CHANCE)) return false;
                const egg = E.pick(prefs, memo.recent);
                if (!egg) return false;
                memo.last = Date.now();
                memo.count++;
                memo.recent.push(egg.id);
                if (memo.recent.length > 30) memo.recent.shift();
                saveStats();
                return playEgg(egg) && egg.id;
            }
        function stopEggs(topic)
            {
                clearTimeout(eggTimer);
                if (EGG_POSE[topic]?.test(currentPose())) { busyUntil = 0; setPose(basePose = "idle"); bubble.classList.remove("on"); }
            }
        function eggFactLine(topic)
            {
                const pack = root.EggwardFacts?.[topic];
                if (!pack?.facts?.length) return "";
                return `One more, from Glyph's checked facts (as of ${pack.asOf}): ${pick(pack.facts).t}`;
            }

        function idleBit()
            {
                if (eggTry()) return;
                const tired = stats.energy < 35 || stats.mood < 40;
                const pool = tired ? IDLE.tired : Math.random() < 0.18 ? IDLE.game : Math.random() < 0.35 ? IDLE.lively : IDLE.calm;
                let choice = pick(pool.filter(name => !recentIdle.includes(name) && root.OviSprite.POSES[name])) || "think";
                if (Math.random() < 0.06) { const season = seasonal(); if (season && !recentIdle.includes(season)) choice = season; }      // never the same bit twice in a row
                recentIdle.push(choice);
                if (recentIdle.length > 14) recentIdle.shift();
                const lines = IDLE_LINES[choice];
                react(choice, lines && Math.random() < 0.35 ? pick(lines) : "", 3600 + Math.random() * 2400);
            }
        // Moves him off text or buttons if the board changed under him.
        function tidy()
            {
                if (!shown || mode !== "stand" || hiding || chatting || (now() < busyUntil - 1000 && !parked) || now() < scriptedUntil) return;      // tucked away, he keeps looking for a spot even mid-bit
                if (clearAt(x, y)) { if (parked) { unpark(); setPose("idle"); place(); } return; }
                const r = live(on);
                const spot = r ? nearestSpot({...on, ...r}, x) : null;
                if (spot != null && prefs.walk) { walkTo(spot); return; }
                if (!prefs.walk) { const p = plats().find(q => q.floor); const s = nearestSpot(p, innerWidth - 60); if (s != null) standOn(p, s); return; }
                // look everywhere on screen for the nearest clear spot (not just a few random cards), then walk or hop there
                const near = plats().filter(p => !samePlat(p, on)).map(p => { const lr = live(p); const sp = lr ? nearestSpot(p, clamp(x, lr.x1, lr.x2)) : null; return sp == null ? null : {p, sp, d: Math.hypot(sp - x, lr.y - y)}; }).filter(Boolean).sort((a, b) => a.d - b.d)[0];
                if (near) { goTo(near.p, near.sp, true).then(ok => { if (!ok) corner(); }); return; }
                if (!parked) corner();
            }
        // Nowhere free: tuck down at the screen's edge, only his top showing, until a clear spot turns up.
        function corner()
            {
                if (hiding) return;
                const floor = plats().find(q => q.floor);
                const spot = nearestSpot(floor, innerWidth - 160) ?? nearestSpot(floor, 80);
                if (spot != null) { standOn(floor, spot); return; }
                // peek up from a side gutter (half off the edge is fine), left first since the version badge sits bottom-right
                const fy = live(floor)?.y ?? innerHeight - 2;
                const edges = [12, 18, innerWidth - 34, innerWidth - 40];
                standOn(floor, edges.find(cx => clearAt(cx, fy, SIZE * 0.65, null, true)) ?? edges.find(cx => clearAt(cx, fy, SIZE * 0.45, null, true)) ?? 8);
                parked = true;
                el.classList.add("parked");
                el.title = "Eggward is resting in his egg cup until there's a clear spot. Tap him for his menu.";
                setPose("peek");
                place();
            }
        function unpark() { if (!parked) return; parked = false; el.classList.remove("parked"); el.removeAttribute("title"); }

        // ---------- touching him ----------
        // He never takes a click meant for the board: Ovi lets clicks through, and only a press on an empty spot over him is his.
        function overOvi(cx, cy)
            {
                if (!shown) return false;
                const r = body.getBoundingClientRect();
                const bottom = hiding?.tucked ? r.top + SIZE * 0.42 : r.bottom - 2;
                return cx > r.left + W * 0.14 && cx < r.right - W * 0.14 && cy > r.top + SIZE * 0.06 && cy < bottom;
            }
        function boardWantsIt(cx, cy)
            {
                const hit = doc.elementFromPoint(cx, cy);
                return Boolean(hit && hit.closest(INTERACTIVE));
            }
        let press = null, longTimer = 0, lastTap = 0, tipIndex = Math.floor(Math.random() * 20);
        doc.addEventListener("pointerdown", event =>
            {
                closeMenusOnOutside(event);
                if (event.button !== 0 || event.target.closest?.(".ovAsk, .ovMenu, .ovMeet") || !overOvi(event.clientX, event.clientY) || boardWantsIt(event.clientX, event.clientY)) return;
                event.preventDefault();
                event.stopPropagation();
                const r = body.getBoundingClientRect();
                press = {x: event.clientX, y: event.clientY, t: now(), dx: x - event.clientX, dy: y - event.clientY, rel: (event.clientY - r.top) / r.height, drag: false, samples: []};
                clearTimeout(longTimer);
                longTimer = setTimeout(() => { if (press && !press.drag) { press = null; openMenu(); } }, 520);
            }, true);
        // His eyes follow your pointer (Glyph's look-at), and drift back to the middle when you stop moving it.
        let lookAt = {x: 0, y: 0, until: 0};
        function look()
            {
                const g = body.querySelector(".oLookAt");
                if (!g) return;
                let lx = 0, ly = 0;
                if (now() < lookAt.until && !sleeping && mode !== "held")
                    {
                        const r = body.getBoundingClientRect();
                        const flip = body.classList.contains("flip") ? -1 : 1;
                        const dx = lookAt.x - (r.left + r.width / 2), dy = lookAt.y - (r.top + r.height * 0.42);
                        const d = Math.hypot(dx, dy) || 1;
                        const reach = Math.min(1, d / 160);
                        lx = flip * dx / d * 2.6 * reach;
                        ly = dy / d * 1.8 * reach;
                    }
                const t = `translate(${lx.toFixed(2)}px, ${ly.toFixed(2)}px)`;
                if (g.style.transform !== t) g.style.transform = t;
            }
        root.addEventListener("pointermove", event =>
            {
                lookAt = {x: event.clientX, y: event.clientY, until: now() + 3500};
                if (press)
                    {
                        if (!press.drag && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 7) startDrag();
                        if (press?.drag)
                            {
                                x = clamp(event.clientX + press.dx, W / 2, innerWidth - W / 2);
                                y = clamp(event.clientY + press.dy, FEET, innerHeight + FEET * 0.2);
                                press.samples.push({x: event.clientX, y: event.clientY, t: now()});
                                press.samples = press.samples.filter(s => now() - s.t < 110);
                            }
                        return;
                    }
                if (!event.buttons) rubCheck(event);
            }, true);
        root.addEventListener("pointerup", event =>
            {
                if (!press) return;
                clearTimeout(longTimer);
                const p = press;
                press = null;
                event.preventDefault();
                if (p.drag) throwIt(p);
                else tap(p);
            }, true);
        root.addEventListener("pointercancel", () => { if (press?.drag) throwIt(press); press = null; clearTimeout(longTimer); }, true);

        function poked() { lastPoke = now(); if (sleeping) wake(); }
        function startDrag()
            {
                clearTimeout(longTimer);
                press.drag = true;
                poked();
                stopMove();
                if (hiding) foundHim();
                mode = "held";
                on = null;
                busyUntil = 0;
                setPose("dangle");
                say(pick(["Whoa! Careful, I'm an egg!", "Up we go!", "Gentle, gentle!"]), 1800);
                el.classList.add("held");
            }
        function throwIt(p)
            {
                el.classList.remove("held");
                const s = p.samples;
                let tvx = 0, tvy = 0;
                if (s.length >= 2) { const a = s[0], b = s[s.length - 1]; const dt = Math.max(0.016, (b.t - a.t) / 1000); tvx = (b.x - a.x) / dt; tvy = (b.y - a.y) / dt; }
                air = {target: null, thrown: true, boost: false, roll: false, fromY: y};
                g = G;
                vx = clamp(tvx, -2400, 2400);
                vy = clamp(tvy, -2400, 2400);
                mode = "air";
                setPose("fall");
                addXp(1);
            }
        function tap(p)
            {
                poked();
                if (hiding) { foundHim(); return; }
                beep("tap");
                if (p.rel > 0.25 && p.rel < 0.43)
                    {
                        react("zap", pick(["Bzzt! That's where the ideas come out.", "Zap! Careful, that's the idea crack.", "Ooh, tingly. Do it again."]), 1800);
                        body.classList.add("zap");
                        setTimeout(() => body.classList.remove("zap"), 900);
                        beep("zap");
                        addXp(1);
                        return;
                    }
                if (now() - lastTap < 380) { lastTap = 0; hop(); return; }
                lastTap = now();
                const list = tips();
                tipIndex = (tipIndex + 1) % list.length;
                react("talk", list[tipIndex], 4200);
                addXp(1);
            }
        function hop()
            {
                if (mode !== "stand") return;
                const p = on;
                launch(p, x).then(() => {});
                say("Boing!", 1200);
            }
        function tips()
            {
                const list = [
                    "Tip: Alt+2 opens Ideas and Alt+3 opens the Overview.",
                    "Tip: press / to jump to the board search.",
                    "Tip: Ctrl+Enter saves a new idea. Ctrl+Z undoes the last change.",
                    "Tip: Make Active copies a prompt about the idea, ready for Claude.",
                    "Tip: ideas in Trash stay there for 30 days, so nothing is lost by accident.",
                    "Tip: the roll back button can bring the whole board back to any saved copy.",
                    "Tip: when you two disagree, Start Debate on the card and settle it there.",
                    "Tip: Complete & Start Next finishes the Active idea and starts the next one in your queue.",
                    "Tip: hold me down for games, or ask me what's next.",
                    "Tip: rub me back and forth to pet me. Tap my crack if you dare.",
                    "Tip: the Overview shows what's Active and what's next at a glance."
                ];
                if (labAllowed) list.push("Tip: in the Idea Lab, press R for another idea.");
                return list;
            }
        let rub = {dir: 0, flips: 0, t: 0, lastX: 0};
        let wantPat = 0;
        function rubCheck(event)
            {
                if (!overOvi(event.clientX, event.clientY) || mode === "air" || mode === "held") { if (now() - rub.t > 1200) rub.flips = 0; return; }
                const d = Math.sign(event.clientX - rub.lastX);
                rub.lastX = event.clientX;
                if (!d) return;
                if (now() - rub.t > 1400) { rub.flips = 0; rub.dir = d; }
                if (d !== rub.dir) { rub.flips++; rub.dir = d; }
                rub.t = now();
                if (rub.flips >= 4) { rub.flips = 0; petted(false); }
            }
        function petted(byGlyph)
            {
                poked();
                stats.pets++;
                mood(byGlyph ? 6 : 9);
                stats.energy = clamp(stats.energy + 3, 0, 100);
                const asked = wantPat && now() < wantPat;
                wantPat = 0;
                beep("pet");
                react("happy", byGlyph ? pick(["Aww, thanks Glyph.", "Glyph pats are the best pats."]) : asked ? "Yes! That's the spot. Thank you." : pick(["Hehe, that tickles.", "Mmm, warm hands.", "Best. Owner. Ever.", "I'm a happy egg."]), 2600);
                addXp(asked ? 4 : 2);
                refreshCard();
            }
        function askForPat()
            {
                if (mode !== "stand") return;
                wantPat = now() + 12000;
                react("wave", "Pat me? (rub me back and forth)", 5000);
                link?.want("pat");
                setTimeout(() => { if (wantPat && now() > wantPat) wantPat = 0; }, 12500);
            }

        // ---------- the long-press menu ----------
        let menu = null, askBox = null, meetBox = null;
        let chatting = false;                              // a menu or the Ask box is open: he stays put, awake and attentive
        function closeMenus()
            {
                const was = Boolean(menu || askBox);
                menu?.remove(); menu = null;
                askBox?.remove(); askBox = null;
                if (was) endChat();
            }
        function startChat(pose)
            {
                if (sleeping) wake(true);
                if (mode === "walk") stopMove();
                chatting = true;
                bubble.classList.remove("on");
                if (mode === "stand") setPose(pose);
                busyUntil = poseUntil = now() + 3600000;
                nextThink = Infinity;
            }
        function endChat()
            {
                if (!chatting) return;
                chatting = false;
                busyUntil = poseUntil = now() + 600;
                nextThink = now() + 4000;
            }
        function closeMenusOnOutside(event)
            {
                const t = event.target;
                if (menu && !menu.contains(t)) { menu.remove(); menu = null; }
                if (askBox && !askBox.contains(t)) { askBox.remove(); askBox = null; }
                if (chatting && !menu && !askBox) endChat();
                if (meetBox && !meetBox.contains(t)) { meetBox.remove(); meetBox = null; }
            }
        doc.addEventListener("keydown", event => { if (event.key === "Escape" && (menu || askBox || meetBox)) { closeMenus(); meetBox?.remove(); meetBox = null; } });
        // Boxes sit beside him and follow him, always fit on screen (scrolling inside when tall), and can be dragged by their top bar.
        function placeBox(box)
            {
                if (!box || !box.isConnected || box.dataset.pinned) return;
                const r = body.getBoundingClientRect();
                const maxH = innerHeight - 16;
                if (box.style.maxHeight !== `${maxH}px`) box.style.maxHeight = `${maxH}px`;
                const w = box.offsetWidth, h = Math.min(box.offsetHeight, maxH);
                let left = r.right + 10;
                if (left + w > innerWidth - 8) left = r.left - w - 10;
                const top = r.top + r.height / 2 - h / 2;
                const L = `${Math.round(clamp(left, 8, innerWidth - w - 8))}px`, T = `${Math.round(clamp(top, 8, innerHeight - h - 8))}px`;
                if (box.style.left !== L) box.style.left = L;
                if (box.style.top !== T) box.style.top = T;
            }
        function followBoxes() { if (menu) placeBox(menu); if (askBox) placeBox(askBox); }
        function draggable(box, handle)
            {
                handle.addEventListener("pointerdown", event =>
                    {
                        if (event.button !== 0 || event.target.closest("button, input")) return;
                        event.preventDefault();
                        const r = box.getBoundingClientRect();
                        const dx = event.clientX - r.left, dy = event.clientY - r.top;
                        handle.setPointerCapture?.(event.pointerId);
                        box.classList.add("dragging");
                        const move = e =>
                            {
                                box.dataset.pinned = "1";              // once moved, it stays where you put it
                                box.style.left = `${Math.round(clamp(e.clientX - dx, 4, innerWidth - box.offsetWidth - 4))}px`;
                                box.style.top = `${Math.round(clamp(e.clientY - dy, 4, innerHeight - 40))}px`;
                            };
                        const up = () => { handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); handle.removeEventListener("pointercancel", up); box.classList.remove("dragging"); };
                        handle.addEventListener("pointermove", move);
                        handle.addEventListener("pointerup", up);
                        handle.addEventListener("pointercancel", up);
                    });
                handle.addEventListener("dblclick", () => { delete box.dataset.pinned; placeBox(box); });      // double-click the bar: back beside him
            }
        // One look for all his panels: a little Eggward, the title, a grip to drag, and a close button.
        function boxHead(title, pose = "talk")
            {
                return `<div class="ovBoxHead" title="Drag to move. Double-click to put it back beside ${NAME}."><span class="ovHeadPic" aria-hidden="true">${root.OviSprite.sprite(pose, 26, 1, wear())}</span><b>${title}</b><span class="ovGrip" aria-hidden="true">⠿</span><button type="button" class="ovX" data-close aria-label="Close">×</button></div>`;
            }
        function popIn(box)
            {
                const r = body.getBoundingClientRect(), b = box.getBoundingClientRect();
                box.style.transformOrigin = `${b.left > r.left ? "left" : "right"} center`;
                box.classList.add("ovPop");
                setTimeout(() => box.classList.remove("ovPop"), 260);
            }
        function openMenu()
            {
                closeMenus();
                poked();
                beep("pop");
                startChat("wave");
                menu = doc.createElement("div");
                menu.className = "ovMenu";
                menu.setAttribute("role", "menu");
                // grouped like a proper app menu: helping first, then play, then Eggward himself
                const groups = [
                    ["Help", [["ask", "💬", "Ask me about the board"], ...(prefs.helper ? [["game", "🥚", "Ask me about OVREasy"]] : []), ...(root.eggwardHost ? [["server", "▶", "Start the game server"], ["play", "🎮", "Open the game"]] : [])]],
                    ["Play", [["hide", "🙈", "Hide and seek"], ["toy", "🎈", "Toy chase"], ["dance", "♪", "Dance"], ["tea", "☕", "Tea time"], ["nap", "💤", "Take a nap"]]],
                    [NAME, [["meet", "🎩", `Meet ${NAME}`], ["settings", "⚙", `${NAME}'s settings`], ["off", "👋", `Hide ${NAME} for now`]]]
                ];
                paint(menu, `${boxHead(NAME, "wave")}<div class="ovMenuList">${groups.map(([label, list]) => `<div class="ovMenuGroup" role="group" aria-label="${label}"><span class="ovMenuLabel">${label}</span>${list.map(([id, icon, text]) => `<button type="button" class="secondary" role="menuitem" data-ovi="${id}"><span class="ovMi" aria-hidden="true">${icon}</span>${text}</button>`).join("")}</div>`).join("")}</div>`);
                doc.body.appendChild(menu);
                draggable(menu, menu.querySelector(".ovBoxHead"));
                placeBox(menu);
                popIn(menu);
                // arrow keys move through the items, Home and End jump, Enter picks (buttons do that already)
                menu.addEventListener("keydown", event =>
                    {
                        const list = [...menu.querySelectorAll("[data-ovi]")];
                        const at = list.indexOf(doc.activeElement);
                        const go = i => { event.preventDefault(); list[(i + list.length) % list.length]?.focus(); };
                        if (event.key === "ArrowDown") go(at + 1);
                        else if (event.key === "ArrowUp") go(at - 1);
                        else if (event.key === "Home") go(0);
                        else if (event.key === "End") go(list.length - 1);
                    });
                menu.addEventListener("click", event =>
                    {
                        if (event.target.closest("[data-close]")) { closeMenus(); return; }
                        const b = event.target.closest("[data-ovi]");
                        if (!b) return;
                        const what = b.dataset.ovi;
                        closeMenus();
                        if (what === "ask") openAsk("board");
                        else if (what === "game") openAsk("game");
                        else if (what === "server") startServer();
                        else if (what === "play") openGame();
                        else if (what === "tea") { react("tea", pick(["Splendid idea. Tea time.", "Don't mind if I do."]), 6000); addXp(1); }
                        else if (what === "hide") hideAndSeek();
                        else if (what === "toy") toyChase();
                        else if (what === "dance") { react(pick(["dance", "waltz", "disco", "twirl"]), pick(["♪ Idea dance ♪", "♪ Shake that shell ♪", "May I have this dance?"]), 5200); addXp(2); }
                        else if (what === "nap") { say("Just five minutes...", 2000); setTimeout(() => nap(30000), 600); }
                        else if (what === "meet") openMeet();
                        else if (what === "settings") { if (typeof root.switchTab === "function") root.switchTab("recovery"); setTimeout(() => doc.getElementById("setup-ovi-title")?.scrollIntoView({block: "center", behavior: "smooth"}), 120); }
                        else if (what === "off") setOn(false);
                    });
                menu.querySelector("[data-ovi]")?.focus();
            }

        // ---------- Ask me (answers come from the board only, no AI) ----------
        let board = null, me = "", labAllowed = false;
        const myLane = () => me === "Gourds" ? "Gourds" : "Dopey";
        const ideasIn = status => (board?.ideas || []).filter(i => i.status === status);
        function laneIdeas(lane)
            {
                return (board?.ideas || []).map((idea, index) => ({idea, index}))
                    .filter(item => item.idea.status === "queue" && item.idea.queueLane === lane)
                    .sort((a, b) => (a.idea.queueOrder ?? 0) - (b.idea.queueOrder ?? 0) || a.index - b.index)
                    .map(item => item.idea);
            }
        function answer(question)
            {
                const q = String(question || "").toLowerCase().trim();
                answer.eggPose = "";
                if (!q) return "Ask me anything about the board or OVREasy.";
                const fanTopic = root.EggwardEggs?.askTopic?.(q);
                if (fanTopic && root.EggwardEggs.enabled(prefs).includes(fanTopic))
                    {
                        const egg = root.EggwardEggs.pick(prefs, stats.eggs?.recent || [], {topic: fanTopic, noRare: true});
                        if (egg)
                            {
                                answer.eggPose = egg.steps[egg.steps.length - 1].pose;
                                return [egg.steps.map(step => step.say).filter(Boolean).join(" "), eggFactLine(fanTopic)].filter(Boolean).join("\n");
                            }
                    }
                if (/\b(who|what) are you\b|\byour name\b|\babout you(rself)?\b|\bwho is (eggward|ovi)\b|\bwhat happened to ovi\b|^\s*(eggward|ovi)\s*\??$/.test(q)) return "I'm Eggward (I used to be Ovi), the Idea Board's egg. I keep an eye on your ideas and know my way around OVREasy's helper notes. I only read the board, I never change it.";
                if (/\bglyph\b/.test(q)) return "Glyph is my good friend. When Glyph is running on this PC, he comes over to say hi, and he tells me what Claude is working on so I can hold up a sign.";
                if (/^\s*(help|\?|what can you do|what do you know|what can i ask( you)?|how do i use you)\b/.test(q)) return "Ask me what's Active, what's next for you, how the Inbox looks, what changed today, or about debates and Trash. I also know OVREasy from your helper notes: how to run it, controls, weapons, maps, turns, the roadmap, VR, physics, models, sound and open questions.";
                if (/^\s*(hi|hello|hey|yo|howdy|good (morning|afternoon|evening))\b/.test(q)) return pick(["Good day to you! Ask me about the board or OVREasy.", "Hello there! What shall we look up?"]);
                if (/\b(thanks|thank you|cheers|ty)\b/.test(q)) return pick(["My pleasure.", "Always happy to help, old chap."]);
                const game = gameAnswer(q);
                const gameSure = game && gameAnswer.sure && gameAnswer.intents.length > 0;
                if (game && (scope === "game" || (gameSure && !BOARD_WORDS.test(q)))) return game;
                if (!board) return game || "I haven't seen the board yet. Once Setup connects to GitHub, I'll know everything on it.";
                const active = ideasIn("active");
                if (/next|my queue|queue|up next|should i/.test(q))
                    {
                        const mine = laneIdeas(myLane()), shared = laneIdeas("Shared");
                        if (mine.length) return `Next in your queue: ${quote(mine[0].title)}.${mine.length > 1 ? ` Then ${quote(mine[1].title)}.` : ""} You have ${mine.length} queued${shared.length ? ` and the Shared queue has ${shared.length}` : ""}.`;
                        if (shared.length) return `Your queue is empty. The Shared queue starts with ${quote(shared[0].title)}.`;
                        return "Your queue and the Shared queue are both empty. Pick something from the Inbox and press My Queue.";
                    }
                if (/active|working on|current|right now/.test(q))
                    {
                        if (!active.length) return "Nothing is Active right now. Pick one from a queue and press Make Active.";
                        const whose = i => i.activeBy || (i.assignedTo && i.assignedTo !== "Unassigned" ? i.assignedTo : "");
                        const mine = active.filter(i => whose(i) === myLane());
                        const others = active.filter(i => whose(i) !== myLane());
                        if (active.length === 1) return `The Active idea is ${quote(active[0].title)}${whose(active[0]) ? `, started by ${whose(active[0])}` : ""}.`;
                        const parts = [];
                        if (mine.length) parts.push(`Your Active idea${mine.length === 1 ? " is" : "s are"} ${mine.map(i => quote(i.title)).join(", ")}.`);
                        else parts.push("You don't have an Active idea right now.");
                        if (others.length) parts.push(`${others.map(i => `${quote(i.title)}${whose(i) ? ` (${whose(i)})` : ""}`).join(", ")} ${others.length === 1 ? "is" : "are"} Active too.`);
                        return parts.join(" ");
                    }
                if (/inbox|new idea|unsorted/.test(q))
                    {
                        const inbox = ideasIn("inbox");
                        if (!inbox.length) return "The Inbox is empty. Every idea has a place.";
                        return `The Inbox has ${inbox.length} idea${inbox.length === 1 ? "" : "s"}. The newest is ${quote(inbox[inbox.length - 1].title)}.`;
                    }
                if (/today|changed|happen|recap|lately/.test(q))
                    {
                        const day = today();
                        const touched = (board.ideas || []).filter(i => String(i.updatedAt || "").slice(0, 10) === day || (i.updatedAt && new Date(i.updatedAt).toDateString() === new Date().toDateString()));
                        const seen = recapText().replace("Today's recap: ", "");
                        return `${touched.length ? `${touched.length} idea${touched.length === 1 ? " was" : "s were"} changed today. ` : "No ideas show a change today. "}What I saw myself: ${seen}`;
                    }
                if (/debate|argu|disagree/.test(q))
                    {
                        const open = (board.discussions || []).filter(d => d.status === "open");
                        if (!open.length) return "No open debates. Peace on the board.";
                        const titles = open.slice(0, 3).map(d => quote((board.ideas || []).find(i => i.id === d.ideaId)?.title || "an idea"));
                        return `${open.length} open debate${open.length === 1 ? "" : "s"}: ${titles.join(", ")}.`;
                    }
                if (/trash|deleted|lost|missing/.test(q))
                    {
                        const n = (board.deletedIdeas || []).length;
                        return n ? `${n} idea${n === 1 ? " is" : "s are"} in Trash. They stay for 30 days and you can restore them from the Trash tab.` : "Trash is empty. Nothing has been thrown out.";
                    }
                if (/done|finished|complete/.test(q))
                    {
                        const done = ideasIn("done");
                        return done.length ? `${done.length} idea${done.length === 1 ? " is" : "s are"} done. The latest one on the list is ${quote(done[done.length - 1].title)}.` : "Nothing is marked done yet. The first one is always the best feeling.";
                    }
                if (/how many|count|total|how big|stats/.test(q))
                    {
                        return `The board has ${(board.ideas || []).length} ideas: ${ideasIn("inbox").length} in the Inbox, ${ideasIn("queue").length} queued, ${active.length} Active and ${ideasIn("done").length} done.`;
                    }
                if (game) return game;
                return "I don't have that one in the board or in your helper notes. Press Ask Claude and I'll hand Claude the question with the details.";
            }
        // ---------- OVREasy helper: answers from the Claude Helper Package notes (ui/ovi/eggward-brain.js), with where they came from ----------
        const Brain = root.EggwardBrain;
        const BOARD_WORDS = /\b(board|inbox|queue|queued|active|debates?|trash|deleted|done|finished|ideas?|today|changed|recap|next for me|my queue|up next|lately)\b/;
        let notesIx = null, notesFrom = "", notesAt = 0, lastRelated = [];
        function shippedNotes() { const k = root.EggwardKnowledge; return Array.isArray(k?.files) && typeof k.files[0] === "object" ? k.files : []; }
        function notes()
            {
                if (!notesIx && Brain) { const files = shippedNotes(); if (files.length) { notesIx = Brain.build(files); notesFrom = "shipped"; } }
                return notesIx;
            }
        async function refreshKnowledge()
            {
                if (!root.eggwardHost?.knowledge || !Brain || now() - notesAt < 60000) return;      // re-read the notes at most once a minute, so edits show up
                notesAt = now();
                try
                    {
                        const got = await root.eggwardHost.knowledge();
                        if (got?.ok && got.files?.length) { notesIx = Brain.build(got.files); notesFrom = "live"; }
                    }
                catch { /* keep the copy that shipped with the app */ }
            }
        // Returns the answer as text (with its source on the last line), or "" when the notes have nothing on it.
        function gameAnswer(question, sectionId = null)
            {
                lastRelated = [];
                const ix = notes();
                if (!prefs.helper || !ix) return "";
                const hide = labAllowed ? null : /idea lab/i;                    // the Idea Lab stays Dopey's secret
                const found = sectionId != null ? Brain.section(ix, sectionId) : Brain.answer(ix, question, {hide});
                if (!found) return "";
                lastRelated = found.related || [];
                gameAnswer.sure = found.sure;
                gameAnswer.intents = found.intents || [];
                return `${found.text}\n(From your helper notes: ${found.source}.)`;
            }
        function claudeUrl(question, found)
            {
                const active = ideasIn("active").map(i => `- ${i.title}${i.activeBy ? ` (${i.activeBy})` : ""}`).join("\n") || "- none";
                const prompt = `I'm ${me || "Dopey"}, working on OVREasy (Dopey and Gourds' turn-based 2-player egg artillery game: A-Frame web page, Node/Express/Socket.io server, Rapier physics). My Idea Board egg, Eggward, couldn't fully answer this:\n\n${question}\n\nWhat Eggward found:\n${found || "nothing"}\n\nActive ideas on our board right now:\n${active}\n\nPlease answer in plain words, plain line first, and end with a one-sentence layman's version.`;
                return `https://claude.ai/new?q=${encodeURIComponent(prompt.slice(0, 6000))}`;
            }
        function askClaude(question, found)
            {
                const url = claudeUrl(question, found);
                react("mail", "Sending that to Claude. One moment.", 2200);
                if (root.eggwardHost?.askClaude) root.eggwardHost.askClaude(url);
                else if (root.ideaDesktop?.openUrl) root.ideaDesktop.openUrl(url);
                addXp(1);
            }
        async function startServer()
            {
                if (!root.eggwardHost?.startServer) return;
                react("launch", "Starting the OVREasy server. A console window will open.", 3600);
                const r = await root.eggwardHost.startServer().catch(() => null);
                if (!r?.ok) setTimeout(() => react("shrug", "I couldn't find the OVREasy folder. Pick it in Setup under the project folder.", 4200), 1800);
                else { addXp(2); setTimeout(() => say("When it says the server is running, choose Open the game.", 3600), 3800); }
            }
        function openGame()
            {
                if (!root.eggwardHost?.openGame) return;
                react("gamer", "Opening the game. Two windows make two players.", 3200);
                root.eggwardHost.openGame();
                addXp(1);
            }
        let scope = "board";
        function openAsk(which = "board")
            {
                scope = which;
                refreshKnowledge();
                closeMenus();
                startChat("curious");
                askBox = doc.createElement("div");
                askBox.className = "ovAsk";
                askBox.setAttribute("role", "dialog");
                askBox.setAttribute("aria-label", `Ask ${NAME}`);
                const chips = which === "game"
                    ? ["How do I run the game?", "What are the controls?", "What weapons do we have?", "What maps are there?", "How does a turn work?", "What's left before VR?", "Where does the project stand?", "Any open questions?"]
                    : ["What's Active?", "What's next for me?", "How's the Inbox?", "What changed today?", "Any debates?", "What's in Trash?"];
                const esc = t => String(t).replace(/[&<>"]/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[ch]));
                paint(askBox, `${boxHead(`Ask ${NAME}${which === "game" ? " about OVREasy" : ""}`, "curious")}
                    <form class="ovAskForm"><input type="text" maxlength="200" placeholder="${which === "game" ? "Ask about the game, then press Enter" : "Ask about the board or the game"}" aria-label="Question for ${NAME}"><button type="submit" class="secondary ovAskGo" aria-label="Ask">Ask</button></form>
                    <div class="ovChips">${chips.map(q => `<button type="button" class="secondary" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
                    <div class="ovAnswer" aria-live="polite" tabindex="0"></div>
                    <div class="ovMore" hidden></div>
                    <div class="ovAskEnd"><button type="button" class="secondary ovAskClaude" data-claude hidden>Ask Claude about this</button><button type="button" class="secondary" data-close>Close</button></div>`);
                doc.body.appendChild(askBox);
                draggable(askBox, askBox.querySelector(".ovBoxHead"));
                placeBox(askBox);
                popIn(askBox);
                const input = askBox.querySelector("input");
                const out = askBox.querySelector(".ovAnswer");
                const more = askBox.querySelector(".ovMore");
                const claudeButton = askBox.querySelector("[data-claude]");
                let lastQ = "", lastA = "";
                const show = (q, a) =>
                    {
                        lastQ = q; lastA = a;
                        // the source line is shown smaller, under the answer
                        const parts = a.split("\n");
                        const src = /^\(From your helper notes: /.test(parts[parts.length - 1]) ? parts.pop() : "";
                        out.innerHTML = `${parts.map(line => `<p${/^(\d+\.|•)\s/.test(line) ? ' class="ovLi"' : ""}>${esc(line)}</p>`).join("")}${src ? `<p class="ovSrc">${esc(src.replace(/^\(|\)$/g, ""))}</p>` : ""}`;
                        out.scrollTop = 0;
                        more.hidden = !lastRelated.length;
                        more.innerHTML = lastRelated.length ? `<span>More from your notes:</span>${lastRelated.map(r => `<button type="button" class="secondary" data-sec="${r.id}" title="${esc(r.note)}">${esc(r.label.replace(/\s*\(.*\)$/, ""))}</button>`).join("")}` : "";
                        claudeButton.hidden = false;
                        const fromNotes = Boolean(src);
                        const unsure = /^My best match/.test(a);
                        const eggPose = answer.eggPose;
                        answer.eggPose = "";
                        react(eggPose || (unsure ? "ponder" : fromNotes ? pick(["scroll", "present", "quiteso"]) : /don't have that one/.test(a) ? "shrug" : "talk"), "", 2600);
                        busyUntil = poseUntil = now() + 3600000;                     // still chatting
                                // the answer is in the box already, so no speech bubble hiding behind it
                        addXp(1);
                        requestAnimationFrame(() => placeBox(askBox));
                    };
                const run = q => show(q, answer(q));
                askBox.querySelector("form").addEventListener("submit", event => { event.preventDefault(); if (input.value.trim()) run(input.value.trim()); });
                askBox.addEventListener("click", event =>
                    {
                        const chip = event.target.closest("[data-q]");
                        if (chip) { input.value = chip.dataset.q; run(chip.dataset.q); return; }
                        const sec = event.target.closest("[data-sec]");
                        if (sec) { const a = gameAnswer("", Number(sec.dataset.sec)); if (a) { input.value = sec.textContent; show(sec.textContent, a); } return; }
                        if (event.target.closest("[data-claude]") && lastQ) askClaude(lastQ, lastA);
                        if (event.target.closest("[data-close]")) closeMenus();
                    });
                input.focus();
            }

        // ---------- games ----------
        function hideAndSeek()
            {
                if (hiding) return;
                const options = plats().filter(p => !p.floor);
                let spot = null, plat = null;
                for (let tries = 0; tries < 10 && options.length && spot == null; tries++)
                    {
                        plat = options.splice(Math.floor(Math.random() * options.length), 1)[0];
                        const s = clearSpots(plat, SIZE * 0.45);
                        if (s.length && Math.abs(plat.y - y) + Math.abs(s[0] - x) > 120) spot = pick(s);
                    }
                if (spot == null) { say("Hmm, nowhere good to hide on this screen. Try another tab!", 3000); return; }
                stopMove();
                say("Close your eyes and count to five!", 2200);
                setTimeout(() =>
                    {
                        el.classList.add("gone");
                        setTimeout(() =>
                            {
                                standOn(plat, spot);
                                hiding = {tucked: true, since: now(), plat};
                                el.classList.add("hiding");
                                setPose("peek");
                                el.classList.remove("gone");
                                busyUntil = now() + 120000;
                                hiding.hint = setTimeout(() => { if (hiding) say("Hee hee...", 1500); }, 15000);
                                hiding.give = setTimeout(() => { if (hiding) { endHide(); react("wave", "Here I am! You'll get me next time.", 2600); } }, 45000);
                            }, 500);
                    }, 2200);
            }
        function endHide()
            {
                if (!hiding) return;
                clearTimeout(hiding.hint);
                clearTimeout(hiding.give);
                hiding = null;
                el.classList.remove("hiding");
                busyUntil = 0;
            }
        function foundHim()
            {
                if (!hiding) return;
                const secs = Math.round((now() - hiding.since) / 1000);
                endHide();
                stats.found++;
                beep("cheer");
                react("celebrate", secs < 6 ? "Already?! You're too good at this." : `You found me in ${secs} seconds!`, 2600);
                addXp(6);
            }
        let toy = null;
        async function toyChase(round = 0)
            {
                if (round === 0) { say("Toy chase! Watch me get it.", 2000); addXp(2); }
                if (round >= 4) { toy?.remove(); toy = null; react("celebrate", "That was fun! Again sometime?", 2400); return; }
                const options = plats();
                let p = null, spot = null;
                for (let tries = 0; tries < 8 && spot == null; tries++)
                    {
                        p = pick(options);
                        const r = live(p);
                        if (!r || r.y - y < -420) continue;
                        const s = clearSpots(p).filter(cx => Math.abs(cx - x) > 80);
                        if (s.length) spot = pick(s);
                    }
                if (spot == null) { toy?.remove(); toy = null; say("Too crowded to play here. Try the Overview tab!", 2600); return; }
                if (!toy) { toy = doc.createElement("div"); toy.className = "ovToy"; doc.body.appendChild(toy); }
                const placeToy = () => { const r = live(p); if (toy && r) toy.style.transform = `translate(${Math.round(spot - 11)}px, ${Math.round(r.y - 26)}px)`; };
                placeToy();
                const follow = setInterval(placeToy, 100);
                await new Promise(resolve => setTimeout(resolve, 500));
                const ok = await goTo(p, spot, true);
                clearInterval(follow);
                if (!ok || !toy) { toy?.remove(); toy = null; return; }
                react(round % 2 ? "thumbs" : "celebrate", pick(["Got it!", "Mine!", "Ha!"]), 900);
                setTimeout(() => toyChase(round + 1), 1000);
            }

        // ---------- Meet Ovi ----------
        function openMeet()
            {
                closeMenus();
                meetBox?.remove();
                const lvl = level();
                const nextNeed = LEVELS[lvl + 1];
                const POSES = root.OviSprite.POSES;
                meetBox = doc.createElement("div");
                meetBox.className = "ovMeet";
                meetBox.setAttribute("role", "dialog");
                meetBox.setAttribute("aria-label", `Meet ${NAME}`);
                const cats = root.OviSprite.CATS || [""];
                paint(meetBox, `<div class="ovMeetHead"><div class="ovMeetPic">${root.OviSprite.sprite("tiphat", 96, 1, wear())}</div>
                        <div><h3>Meet ${NAME}</h3><p>A posh little golden egg with a lightbulb crack, a bowler hat, a monocle on a gold chain and a burgundy bow tie. When he gets an idea, his lid pops, his hat flies up and a spark jumps out. He walks on your cards, cheers when ideas move, sips tea during debates, answers questions about the board and about OVREasy, holds up a sign while Claude works, and dances when music plays. He only reads the board, he never changes it.</p>
                        <p class="ovMeetStats"><b>${LEVEL_NAMES[lvl]}</b> · ${stats.xp} XP${nextNeed ? ` (${nextNeed - stats.xp} to ${LEVEL_NAMES[lvl + 1]})` : " (top level)"} · mood ${Math.round(stats.mood)} · energy ${Math.round(stats.energy)} · petted ${stats.pets} times · found ${stats.found} times in hide and seek · met Glyph ${stats.glyph} times</p>
                        <p class="ovMeetStats">Gear: ${GEAR_AT.map(([, at, label]) => `${lvl >= at ? "✓" : "🔒"} ${label} (${LEVEL_NAMES[at]})`).join(" · ")}</p></div>
                        <button type="button" class="secondary ovMeetClose" data-close aria-label="Close">Close</button></div>
                    ${cats.map(c => { const list = Object.entries(POSES).filter(([, p]) => !c || p.cat === c); return `<h4 class="ovGalleryHead">${c || "Poses"} <span>${list.length}</span></h4><div class="ovGallery">${list.map(([name, p]) => `<figure>${root.OviSprite.sprite(name, 62, 1, wear(), {sign: "Claude: step 2"})}<figcaption>${p.label}</figcaption></figure>`).join("")}</div>`; }).join("")}`);
                doc.body.appendChild(meetBox);
                meetBox.addEventListener("click", event => { if (event.target.closest("[data-close]")) { meetBox.remove(); meetBox = null; } });
                meetBox.querySelector("[data-close]").focus();
            }

        // ---------- board events ----------
        let prevBoard = null, lastSync = "";
        function cardFor(id)
            {
                const button = doc.querySelector(`.idea-card [data-id="${CSS.escape(id)}"]`);
                return button ? button.closest(".idea-card") : null;
            }
        function runToCard(id)
            {
                const card = cardFor(id);
                if (!card || !prefs.walk || reduceMotion) return false;
                const p = plats().find(q => q.el === card);
                if (!p) return false;
                const spot = nearestSpot(p, (p.x1 + p.x2) / 2);
                if (spot == null) return false;
                goTo(p, spot, true);
                return true;
            }
        function onBoard(message)
            {
                me = message.collaboratorName || me;
                labAllowed = message.ideaLabAllowed === true;
                const next = message.board;
                if (!next || !Array.isArray(next.ideas)) return;
                const before = prevBoard;
                prevBoard = JSON.parse(JSON.stringify({ideas: next.ideas, deletedIdeas: next.deletedIdeas || [], discussions: next.discussions || []}));
                board = next;
                if (!before) return;
                const log = dayLog();
                const old = new Map(before.ideas.map(i => [i.id, i]));
                const oldTrash = new Set((before.deletedIdeas || []).map(i => i.id));
                const events = [];
                for (const idea of next.ideas)
                    {
                        const was = old.get(idea.id);
                        if (!was) { events.push({kind: oldTrash.has(idea.id) ? "restored" : "added", idea}); continue; }
                        if (was.status !== idea.status && idea.status === "active") events.push({kind: "active", idea});
                        if (was.status !== idea.status && idea.status === "done") events.push({kind: "done", idea});
                    }
                // an idea that leaves the board went to Trash. Check both ways: the board can send the shorter idea list and the
                // longer Trash list in two separate updates, and the second one alone would no longer show the move.
                const nowIds = new Set(next.ideas.map(i => i.id));
                for (const [id, idea] of old) if (!nowIds.has(id) && !oldTrash.has(id)) events.push({kind: "trashed", idea});
                const posts = list => list.reduce((n, d) => n + (d.messages || []).length + (d.status === "resolved" ? 1 : 0), 0);
                if (posts(next.discussions || []) > posts(before.discussions || [])) events.push({kind: "debate"});
                if (!events.length) return;
                events.forEach(e => { const k = {added: "added", active: "active", done: "done", trashed: "trashed", restored: "restored", debate: "debates"}[e.kind]; log[k]++; });
                saveStats();
                const order = ["done", "active", "added", "restored", "debate", "trashed"];
                events.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
                const e = events[0];
                const byPartner = e.idea && me && (e.kind === "added" ? e.idea.createdBy : e.idea.updatedBy || e.idea.deletedBy) && (e.kind === "added" ? e.idea.createdBy : e.idea.updatedBy || e.idea.deletedBy) !== me && (e.kind === "added" ? e.idea.createdBy : e.idea.updatedBy || e.idea.deletedBy) !== "Unknown";
                const who = byPartner ? (e.kind === "added" ? e.idea.createdBy : e.idea.updatedBy || e.idea.deletedBy) : "";
                poked();
                if (e.kind === "added")
                    {
                        beep("idea");
                        react(who ? "mail" : "idea", who ? `${who} dropped in a new idea: ${quote(e.idea.title)}.` : pick([`Ooh, ${quote(e.idea.title)}. Jotting it down.`, `New idea! ${quote(e.idea.title)}.`, "Another egg in the nest!"]), 1800);
                        setTimeout(() => { if (mode === "stand" && !hiding) react(pick(["write", "quill"]), "", 2200); }, 1900);
                        addXp(3);
                    }
                else if (e.kind === "active")
                    {
                        const ran = runToCard(e.idea.id);
                        const line = who ? `${who} started ${quote(e.idea.title)}.` : `${quote(e.idea.title)} is Active. Let's go!`;
                        const cheer = pick(["thumbs", "stamp", "determined"]);
                        if (ran) { say(line, 3000); setTimeout(() => { if (mode === "stand") react(cheer, "", 2200); }, 1500); }
                        else react(cheer, line, 3000);
                        stats.cheers++;
                        addXp(3);
                    }
                else if (e.kind === "done")
                    {
                        beep("cheer");
                        react("celebrate", who ? `${who} finished ${quote(e.idea.title)}!` : pick([`Done! ${quote(e.idea.title)} is finished.`, `Another one hatched: ${quote(e.idea.title)}!`]), 3200);
                        setTimeout(() => { if (mode === "stand" && !hiding && now() > busyUntil - 200) react(pick(["golfclap", "applause", "trophy"]), pick(["Bravo. Bravo indeed.", "Splendid work.", ""]), 2600); }, 3300);
                        stats.cheers++;
                        try { root.eggFx?.burst?.(x, y - SIZE * 0.6); } catch { /* effects not loaded */ }
                        mood(5);
                        addXp(5);
                    }
                else if (e.kind === "trashed")
                    {
                        beep("sad");
                        react(Math.random() < 0.3 ? "cry" : "sad", `Bye for now, ${quote(e.idea.title)}. Trash keeps it for 30 days.`, 3000);
                        mood(-2);
                    }
                else if (e.kind === "restored")
                    {
                        react("restore", `${quote(e.idea.title)} is back on the board, out of Trash.`, 2600);
                        addXp(2);
                    }
                else if (e.kind === "debate")
                    {
                        react(pick(["popcorn", "tea", "weigh"]), pick(["Ooh, a debate. I brought tea.", "Debate time! I'm just here for the biscuits.", "Somebody replied. Do go on.", "Weighing both sides, as one does."]), 4200);
                        addXp(1);
                    }
            }
        function onSync(message)
            {
                const status = message.status || "";
                const before = lastSync;
                lastSync = status;
                if (status === "offline" && before !== "offline") react("offline", pick(["GitHub isn't answering. Your changes are safe on this PC.", "No GitHub at the moment. I'm keeping everything here until it's back."]), 3600);
                else if (/error|fail|conflict/i.test(status) && !/error|fail|conflict/i.test(before)) react("syncerror", "Sync hit a snag. Your changes are still safe here; the Setup tab says what happened.", 3600);
                else if (status === "synced" && (before === "offline" || /error|fail/i.test(before))) react("syncing", "Back online. Everything's shared again.", 2400);
            }
        // Lessons & Logs tab (1.5.3+): the board fires "lessons-opened" with {title} when a lesson opens.
        // Pop-out guides (1.5.7+): "guide-opened" and "guide-done" with {id, kind, title}, kind "lesson", "log" or "walkthrough".
        // The board plays its own whoosh and chime for guides, so he only strikes a pose and says a line. One shared timer: if the
        // board sends two of these at once, only the last one gets a reaction.
        let lessonRetry = 0;
        const short = value => String(value || "").replace(/\.md$/i, "").replace(/^\d+\s*(Lesson|Log)\s*-\s*/i, "").slice(0, 50);
        function guideLine(kind, title, done)
            {
                if (done) return kind === "walkthrough"
                    ? {pose: pick(["celebrate", "trophy", "applause"]), line: title ? pick([`“${title}” is done! Splendid work.`, `Walkthrough finished: “${title}”. Bravo!`]) : "Walkthrough finished. Bravo!"}
                    : {pose: pick(["golfclap", "applause"]), line: title ? pick([`Finished “${title}”. Top marks.`, `“${title}”, all read. Jolly good.`]) : "All read. Top marks."};
                if (kind === "walkthrough") return {pose: pick(["point", "inspect"]), line: title ? pick([`“${title}”, step by step. I'll cheer when you finish.`, `Walkthrough time: “${title}”. One step at a time.`]) : "Walkthrough time. One step at a time."};
                if (kind === "log") return {pose: "inspect", line: title ? pick([`Reading the log “${title}”? A fine record.`, `Ah, “${title}”. History is useful.`]) : "Reading the logs. A fine record."};
                return {pose: pick(["inspect", "bulb"]), line: title ? pick([`Ooh, “${title}”. Class is in session.`, `Reading “${title}”? Splendid. Learning is the best kind of idea.`]) : "Study time. Splendid."};
            }
        function queueReaction(kind, title, done) { clearTimeout(lessonRetry); lessonRetry = setTimeout(() => lessonOpened(kind, title, done, 0), 300); }      // let the panel lay out first
        root.addEventListener("lessons-opened", event => queueReaction("lesson", short(event.detail?.title), false));
        root.addEventListener("guide-opened", event => queueReaction(String(event.detail?.kind || "lesson"), short(event.detail?.title), false));
        root.addEventListener("guide-done", event => queueReaction(String(event.detail?.kind || "lesson"), short(event.detail?.title), true));
        function lessonOpened(kind, title, done, tries)
            {
                clearTimeout(lessonRetry);
                if (!shown || hiding || sleeping) return;
                const free = mode === "stand" && now() >= scriptedUntil;           // a lesson is worth interrupting an idle bit for, but not dizzy/patched or a walk
                if (free && !clearAt(x, y)) { busyUntil = 0; tidy(); }          // the panel moved under him: step off the text first, then react
                if (!free || mode !== "stand" || !clearAt(x, y)) { if (tries < 10) lessonRetry = setTimeout(() => lessonOpened(kind, title, done, tries + 1), Math.max(800, busyUntil - now() + 300)); return; }
                const {pose, line} = guideLine(kind, title, done);
                react(pose, line, 3200);
                setTimeout(tidy, 3300);
            }
        root.addEventListener("message", event =>
            {
                const m = event.data;
                if (m?.type === "board") onBoard(m);
                else if (m?.type === "syncState") onSync(m);
            });
        // the Idea Lab (only Dopey has it)
        doc.addEventListener("click", event =>
            {
                if (event.target.closest?.("#reroll-idea") && labAllowed)
                    {
                        react("dice", "", 1200);
                        setTimeout(() => react(pick(["lab", "bulb", "inspect"]), pick(["That one has potential.", "Ooh. Write that one down.", "A bold idea. I approve."]), 2200), 1250);
                    }
            });
        // other parts of the app can ask him for a reaction: dispatchEvent(new CustomEvent("ovi", {detail: {pose, text}}))
        root.addEventListener("ovi", event => { const d = event.detail || {}; if (d.pose) react(d.pose, d.text || "", d.ms || 2600); });

        // ---------- Glyph ----------
        let link = null;
        let metGlyphThisVisit = false;
        const NONE = {left: 0, top: 0, width: 0, height: 0};
        function glyphAct(what)
            {
                if (!shown) return;
                if (!metGlyphThisVisit) { metGlyphThisVisit = true; stats.glyph++; addXp(2); }
                poked();
                if (now() < fredUntil && (what === "jump" || what === "annoyed")) return;      // he's already answering the Fred remark
                const acts = {
                    wave: () => react("tiphat", pick(["Good day, Glyph!", "Glyph! Come see the board.", "Ah, my dear friend Glyph."])),
                    boop: () => { react("zap", pick(["Bzzt! Hi Glyph.", "Boop! Careful, that's my idea crack.", "Hehe. Boop back!"]), 1800); body.classList.add("zap"); setTimeout(() => body.classList.remove("zap"), 900); },
                    dance: () => react("dance", pick(["♪ Dance-off! ♪", "♪ Egg wobble! ♪", "Shall we waltz, Glyph?"]), 4200),
                    gift: () => { stats.gifts++; saveStats(); react("gift", pick(["A dot! I'll keep it with my ideas.", "For me? Thanks, Glyph!", "Ooh, shiny. Best gift ever."]), 3200); },
                    jump: () => react("dangle", pick(["Whoa! You startled me.", "Glyph! Don't sneak up on an egg!"])),
                    pat: () => petted(true),
                    annoyed: () => react("oops", pick(["Easy, I'm an egg!", "I say, gently!"])),
                    hit: () => react("oops", "Ow! Shells are fragile, you know."),
                    attack: () => react("oops", "Hey! I'm on your side, Glyph!")
                };
                (acts[what] || (() => {}))();
            }
        // A line Glyph hands him. When it's the "Fred is my favorite" bit, he answers in his own words instead.
        function fromGlyph(text)
            {
                if (!shown) return;
                const fred = root.EggwardEggs?.fredReply?.(text);
                if (fred) { fredUntil = now() + 1500; playEgg(fred, true); return; }
                react("talk", text, 3200);
            }
        function startLink()
            {
                if (link || !prefs.glyph || typeof root.PetLink !== "function") return;
                link = root.PetLink({
                    id: "eggward",
                    name: NAME,
                    kind: "idea egg",
                    getRect: () => shown ? body.getBoundingClientRect() : NONE,
                    getPlats: () => shown ? plats().filter(p => !p.floor).map(p => ({x1: p.x1, x2: p.x2, y: p.y})) : [],
                    say: fromGlyph,
                    act: glyphAct
                });
            }
        function stopLink() { link?.stop(); link = null; }

        // ---------- Claude's progress on a sign (read from Glyph through the desktop bridge) ----------
        // Shows the newest Claude session that is about OVREasy or the Idea Board: "working" holds up a sign with the step,
        // "needs-you" points and asks for Dopey, and "done" gets a small celebration once.
        const OURS = /ovreasy|idea.?board|eggward|\bovi\b|gourds|egg (pet|game)|whiteboard/i;
        let claudeNow = null, claudeSeen = {}, signUntil = 0, claudeRetry = 0;
        function shortStep(detail)
            {
                const text = String(detail || "").replace(/^(Running|Working on)\s*:?\s*/i, "").replace(/\s+/g, " ").trim();
                return text.length > 22 ? `${text.slice(0, 21)}…` : text || "Working…";
            }
        function clearSign() { claudeNow = null; signText = ""; if (currentPose() === "sign") { busyUntil = 0; setPose(basePose = "idle"); } }
        async function claudeTick()
            {
                if (!shown || !prefs.claude || !root.eggwardHost?.claudeStatus || document.hidden) return;
                let got = null;
                try { got = await root.eggwardHost.claudeStatus(); } catch { return; }
                const ours = (got?.sessions || []).filter(x => OURS.test(`${x.project} ${x.cwd} ${x.id}`)).sort((a, b) => (b.since || 0) - (a.since || 0));
                const top = ours.find(x => x.state === "needs-you") || ours.find(x => x.state === "working") || null;
                for (const x of ours)
                    {
                        const was = claudeSeen[x.id];
                        claudeSeen[x.id] = x.state;
                        if (was && was !== "done" && x.state === "done" && mode === "stand" && !hiding) react("celebrate", `Claude finished: ${shortStep(x.detail)}`, 3200);
                    }
                if (!top) { if (claudeNow) clearSign(); return; }
                claudeNow = top;
                if (hiding || sleeping || mode !== "stand") return;
                if (now() < busyUntil && currentPose() !== "sign") { clearTimeout(claudeRetry); claudeRetry = setTimeout(claudeTick, busyUntil - now() + 300); return; }      // finish the current bit first
                if (top.state === "needs-you")
                    {
                        if (now() > signUntil) { react("point", `Claude needs you: ${String(top.detail || "").slice(0, 80)}`, 4200); signUntil = now() + 20000; }
                        return;
                    }
                signText = shortStep(top.detail);
                react("sign", now() > signUntil ? `Claude is working on ${top.project || "OVREasy"}: ${signText}` : "", 9000);
                signUntil = now() + 60000;
            }
        // ---------- dancing to music (what Windows says is playing) ----------
        const DANCES = {heavy: ["headbang", "drum"], electronic: ["disco", "dance"], hiphop: ["dance", "headphones"], chill: ["hum", "headphones", "waltz"], classical: ["conduct", "violin", "waltz"], jazz: ["canetwirl", "waltz", "hum"], country: ["stroll", "dance"], rock: ["headbang", "drum", "disco"], pop: ["dance", "twirl", "disco"]};
        let song = {playing: false}, songKey = "", danceUntil = 0;
        function stopMusic() { song = {playing: false}; el.classList.remove("beat"); el.style.removeProperty("--beat"); root.eggwardHost?.nowPlaying?.(false); }
        async function musicTick()
            {
                if (!shown || !prefs.music || !root.eggwardHost?.nowPlaying || document.hidden) return;
                try { song = await root.eggwardHost.nowPlaying(true) || {playing: false}; } catch { return; }
                if (!song.playing || !song.style?.bpm) { el.classList.remove("beat"); return; }
                el.style.setProperty("--beat", `${(60 / song.style.bpm * 2).toFixed(3)}s`);
                const key = `${song.title}|${song.artist}`;
                const fresh = key !== songKey;
                if (mode !== "stand" || hiding || sleeping || now() < busyUntil || now() < danceUntil) return;      // the song is announced when he gets to dance to it
                songKey = key;
                if (!fresh && Math.random() < 0.55) return;                  // he dances on and off, not all the time
                const moves = DANCES[song.style.name] || DANCES.pop;
                el.classList.add("beat");
                const fan = fresh ? root.EggwardEggs?.musicEgg?.(prefs, song) : null;      // YoungBoy, ELO or a Halo song (only with that switch on)
                react(fan ? fan.steps[0].pose : pick(moves), fan ? fan.steps[0].say : fresh && song.title ? `♪ ${String(song.title).slice(0, 40)}${song.artist ? `, ${String(song.artist).slice(0, 30)}` : ""} ♪` : "", 7000);
                danceUntil = now() + 7000 + 9000 * Math.random();
                setTimeout(() => { if (now() >= busyUntil) el.classList.remove("beat"); }, 7100);
                if (fresh) addXp(1);
            }

        // ---------- Setup card ----------
        let card = null;
        function buildCard()
            {
                const anchor = doc.getElementById("setup-version");
                if (!anchor || doc.getElementById("setup-ovi-title")) return;
                card = doc.createElement("section");
                card.className = "setup-card ovi-settings";
                card.setAttribute("aria-labelledby", "setup-ovi-title");
                card.innerHTML = `<div class="setup-card-head">
                        <h3 id="setup-ovi-title"><span class="setup-step">7</span> Eggward, your idea egg</h3>
                        <span id="ovi-level-pill" class="setup-pill" data-state="ok">Fresh egg</span>
                    </div>
                    <div class="ovi-settings-body">
                        <div class="ovi-settings-pic" aria-hidden="true"></div>
                        <div>
                            <p class="setup-explain">Eggward (he used to be Ovi) walks on your cards and reacts when ideas move. He only reads the board and never changes it. Tap him for tips, rub him to pet him, drag to toss him, hold him down for games and OVREasy help.</p>
                            <label class="setup-check"><input id="ovi-on" type="checkbox"> Show Eggward</label>
                            <label class="setup-check"><input id="ovi-walk" type="checkbox"> Let him walk and hop around</label>
                            <label class="setup-check"><input id="ovi-glyph" type="checkbox"> Let him notice Glyph (talks to Glyph on this PC only)</label>
                            <label class="setup-check"><input id="ovi-helper" type="checkbox"> Answer OVREasy questions from the Claude Helper Package notes</label>
                            <label class="setup-check"><input id="ovi-claude" type="checkbox"> Hold up a sign while Claude works on OVREasy or the board (needs Glyph running)</label>
                            <label class="setup-check"><input id="ovi-music" type="checkbox"> Dance when music plays on this PC</label>
                            <label class="setup-check"><input id="ovi-sounds" type="checkbox"> Egg sounds from him (volume is in the Egg sounds card)</label>
                            <p class="setup-explain ovi-eggs-head">Easter eggs: rare little treats now and then. Ask him about one in his Ask box to see one on purpose.</p>
                            <label class="setup-check"><input id="ovi-egg-yb" type="checkbox"> YoungBoy easter eggs</label>
                            <label class="setup-check"><input id="ovi-egg-elo" type="checkbox"> ELO easter eggs</label>
                            <label class="setup-check"><input id="ovi-egg-halo" type="checkbox"> Halo easter eggs</label>
                        </div>
                    </div>
                    <div class="ovi-bars">
                        <span>Level</span><div class="ovi-bar"><i id="ovi-bar-xp"></i></div><b id="ovi-xp-text"></b>
                        <span>Mood</span><div class="ovi-bar"><i id="ovi-bar-mood"></i></div><b id="ovi-mood-text"></b>
                        <span>Energy</span><div class="ovi-bar"><i id="ovi-bar-energy"></i></div><b id="ovi-energy-text"></b>
                    </div>
                    <div class="setup-row">
                        <button id="ovi-meet" type="button" class="secondary">Meet Eggward</button>
                        <button id="ovi-call" type="button" class="secondary">Call Eggward over</button>
                    </div>`;
                anchor.parentNode.insertBefore(card, anchor);
                const bind = (id, key, after) =>
                    {
                        const box = doc.getElementById(id);
                        box.checked = Boolean(prefs[key]);
                        box.addEventListener("change", () => { prefs[key] = box.checked; savePrefs(); after?.(box.checked); });
                    };
                bind("ovi-on", "on", value => setOn(value));
                bind("ovi-walk", "walk", value => { if (!value) stopMove(); });
                bind("ovi-glyph", "glyph", value => value ? startLink() : stopLink());
                bind("ovi-sounds", "sounds", value => { if (value) beep("pop"); });
                bind("ovi-helper", "helper");
                bind("ovi-claude", "claude", value => { if (!value) clearSign(); });
                bind("ovi-music", "music", value => { if (!value) stopMusic(); });
                bind("ovi-egg-yb", "eggYB", value => { if (!value) stopEggs("yb"); });
                bind("ovi-egg-elo", "eggELO", value => { if (!value) stopEggs("elo"); });
                bind("ovi-egg-halo", "eggHalo", value => { if (!value) stopEggs("halo"); });
                doc.getElementById("ovi-meet").addEventListener("click", openMeet);
                doc.getElementById("ovi-call").addEventListener("click", callOver);
                refreshCard();
            }
        function refreshCard()
            {
                if (!card) return;
                const lvl = level();
                const from = LEVELS[lvl], to = LEVELS[lvl + 1];
                const pct = to ? (stats.xp - from) / (to - from) * 100 : 100;
                const set = (id, value) => { const e = doc.getElementById(id); if (e) e.style.width = `${clamp(value, 0, 100)}%`; };
                const text = (id, value) => { const e = doc.getElementById(id); if (e) e.textContent = value; };
                set("ovi-bar-xp", pct);
                set("ovi-bar-mood", stats.mood);
                set("ovi-bar-energy", stats.energy);
                text("ovi-level-pill", prefs.on ? LEVEL_NAMES[lvl] : "Hidden");
                doc.getElementById("ovi-level-pill").dataset.state = prefs.on ? "ok" : "off";
                text("ovi-xp-text", to ? `${stats.xp} / ${to} XP` : `${stats.xp} XP`);
                text("ovi-mood-text", stats.mood >= 75 ? "Happy" : stats.mood >= 45 ? "Fine" : "Lonely");
                text("ovi-energy-text", sleeping ? "Napping" : stats.energy >= 60 ? "Lively" : stats.energy >= 25 ? "OK" : "Sleepy");
                const pic = card.querySelector(".ovi-settings-pic");
                const want = prefs.on ? "tiphat" : "sleep";
                if (pic.dataset.pose !== want || pic.dataset.lvl !== String(lvl)) { paint(pic, root.OviSprite.sprite(want, 84, 1, wear())); pic.dataset.pose = want; pic.dataset.lvl = String(lvl); }
            }
        function callOver()
            {
                if (!prefs.on) { prefs.on = true; savePrefs(); doc.getElementById("ovi-on").checked = true; setOn(true); }
                const target = doc.getElementById("ovi-call").getBoundingClientRect();
                const p = plats().filter(q => !q.floor).sort((a, b) => Math.abs(a.y - target.top) - Math.abs(b.y - target.top))[0] || plats().find(q => q.floor);
                const spot = nearestSpot(p, target.right + 60) ?? nearestSpot(p, (p.x1 + p.x2) / 2);
                say("Coming!", 1500);
                if (spot != null) goTo(p, spot, true).then(ok => { if (ok) react("wave", "You called?", 2000); });
            }

        // ---------- on / off ----------
        function setOn(value)
            {
                prefs.on = Boolean(value);
                savePrefs();
                const box = doc.getElementById("ovi-on");
                if (box) box.checked = prefs.on;
                if (!prefs.on)
                    {
                        stopMove();
                        endHide();
                        closeMenus();
                        toy?.remove(); toy = null;
                        shown = false;
                        el.hidden = true;
                    }
                else if (!shown)
                    {
                        shown = true;
                        el.hidden = false;
                        // he drops in from above onto a free spot
                        const floor = plats().find(q => q.floor);
                        x = nearestSpot(floor, innerWidth - 160) ?? clamp(innerWidth - 160, W, innerWidth - W);
                        y = FEET + 4;
                        air = {target: null, thrown: false, boost: false, roll: false, fromY: y};
                        vx = 0; vy = 0; g = G; mode = "air"; on = null;
                        setPose("fall");
                        setTimeout(() => react("wave", pick(["I'm back!", "Hi again!"]), 2000), 900);
                    }
                refreshCard();
            }

        // ---------- start ----------
        const started = now();
        function start()
            {
                doc.body.appendChild(el);
                buildCard();
                setPose("idle");
                if (prefs.on)
                    {
                        shown = true;
                        const floor = plats().find(q => q.floor);
                        standOn(floor, nearestSpot(floor, innerWidth - 160) ?? innerWidth / 2);
                        const hello = !stats.met
                            ? "Good day! I'm Eggward, the Idea Board's egg. Tap me for tips, hold me down for games, ask me about OVREasy."
                            : stats.metAsEggward ? pick(["Good day! Ready for some ideas?", "Ah, splendid, you're here.", "Welcome back. The board awaits."]) : "I've had a makeover! Call me Eggward now. Same egg, finer hat.";
                        stats.met = true;
                        stats.metAsEggward = true;
                        saveStats();
                        setTimeout(() => react("tiphat", hello, 4600), 800);
                    }
                else el.hidden = true;
                startLink();
                requestAnimationFrame(frame);
                setInterval(() => { if (mode === "stand" && !sleeping && !hiding && now() > busyUntil && currentPose() !== "idle") setPose(basePose = "idle"); if (now() >= nextThink) decide(); if (sleeping && now() > busyUntil) wake(true); if (sleeping) stats.energy = clamp(stats.energy + 2, 0, 100); }, 500);
                setInterval(tidy, 2000);
                setInterval(claudeTick, 5000);
                setInterval(musicTick, 4000);
                setTimeout(refreshKnowledge, 4000);
                setInterval(() => { stats.mood = stats.mood + (60 - stats.mood) * 0.02; saveStats(); refreshCard(); }, 30000);
                root.addEventListener("resize", () => { if (on?.floor) { y = innerHeight - 2; offX = clamp(offX, W, innerWidth - W); } });
            }
        if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();

        // ---------- test and debug hooks ----------
        root.__oviDbg = {
            state: () => ({x, y, mode, pose: currentPose(), shown, sleeping, hiding: Boolean(hiding), busy: now() < busyUntil, onFloor: Boolean(on?.floor), onCard: Boolean(on?.el?.classList?.contains("idea-card")), bubble: bubble.classList.contains("on") ? bubble.textContent : "", level: level(), xp: stats.xp, linked: Boolean(link), chatting, parked, job}),
            plats, clearAt: (cx, cy) => clearAt(cx, cy), isClearNow: () => clearAt(x, y, hiding?.tucked ? SIZE * 0.45 : parked ? SIZE * 0.45 : SIZE * 0.95, null, parked), parked: () => parked, react, say, answer, glyphAct, petted, openMenu, openAsk, openMeet, hideAndSeek, foundHim, toyChase, explore, callOver, nap, wake: () => wake(false), setOn,
            goToCard: index => { const p = plats().filter(q => !q.floor)[index]; if (!p) return false; const s = nearestSpot(p, (p.x1 + p.x2) / 2); return s == null ? false : goTo(p, s); },
            throwAt: (tvx, tvy) => { stopMove(); air = {target: null, thrown: true, boost: false, roll: false, fromY: y}; vx = tvx; vy = tvy; g = G; mode = "air"; on = null; setPose("fall"); },
            stopThinking: () => { nextThink = Infinity; },
            gameAnswer: q => gameAnswer(q), claudeTick: () => claudeTick(), musicTick: (forget) => { if (forget) { songKey = ""; danceUntil = 0; busyUntil = 0; } return musicTick(); }, idleBit: () => idleBit(), signText: () => signText, scripted: () => now() < scriptedUntil,
            tips: () => tips(),
            eggTry: force => eggTry(force), playEgg: id => playEgg(root.EggwardEggs?.byId(id)), eggPose: () => answer.eggPose || "",
            eggPoses: () => EGG_POSE, fromGlyph: text => fromGlyph(text),
            stats: () => JSON.parse(JSON.stringify(stats)),
            prefs: () => ({...prefs})
        };
    })(window);
