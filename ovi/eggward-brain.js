// Eggward's brain for OVREasy questions: finds the right section of the Claude Helper Package notes and quotes it.
// No AI and no internet. It works in three steps:
//   1. split every note into sections (one per heading), keeping numbered steps, list items and table rows apart
//   2. score each section against the question: known question types ("how do I run it", "controls", "weapons"...)
//      point straight at their section, and every other word is weighed by how rare it is in the notes (BM25),
//      so a common word like "game" can't outvote the word that matters
//   3. quote the best section in a short, readable form, name the note and heading, and offer the next-best sections
// Used by ovi.js in the app, and by tools/build-eggward-knowledge.cjs and the tests in Node.
(function (root)
    {
        // words that mean the same thing to Eggward (left side is what people type, right side is what he looks for)
        const SAME = {
            run: "run", running: "run", start: "run", starting: "run", launch: "run", boot: "run", play: "run", playing: "run", host: "run", hosting: "run",
            weapon: "weapon", gun: "weapon", arsenal: "weapon",
            control: "control", key: "control", keyboard: "control", keybind: "control", wasd: "control", button: "control",
            vr: "vr", headset: "vr", index: "vr", quest: "vr",
            map: "map", arena: "map", level: "map",
            model: "model", mesh: "model", glb: "model",
            sound: "sound", audio: "sound", music: "sound", sfx: "sound",
            physic: "physics", physics: "physics", rapier: "physics", collision: "physics",
            decision: "decided", decide: "decided", decided: "decided",
            question: "question",
            roadmap: "roadmap", plan: "roadmap", phase: "roadmap", milestone: "roadmap",
            remaining: "left", left: "left", todo: "left",
            shrink: "shrink", compress: "shrink", smaller: "shrink", decimate: "shrink",
            stage: "stage", prealpha: "stage", alpha: "stage", beta: "stage",
            file: "file", script: "file",
            texture: "texture", image: "texture",
            turn: "turn", timer: "turn"
        };
        const STOP = new Set(("a an the is are was were be been am do does did doing done what whats how why who whom when where which can could should would will shall may might must " +
            "we our ours us i me my mine you your yours it its of to in on at by for from and or but with about there their them they this that these those any some have has had " +
            "tell know show give get got please just thing things one ones like right now currently today also so if then than too very much many more most all each every eggward hey hi").split(" "));
        function stem(w)
            {
                if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
                if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
                if (w.length > 4 && w.endsWith("ed") && !w.endsWith("eed")) return w.slice(0, -2);
                if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("ics")) return w.slice(0, -1);
                return w;
            }
        function tokens(text)
            {
                const raw = String(text || "").toLowerCase().replace(/pre-?alpha/g, "prealpha").replace(/a-frame/g, "aframe").replace(/three\.js/g, "threejs").match(/[a-z0-9]+/g) || [];
                const out = [];
                for (const w of raw)
                    {
                        if (STOP.has(w) || w.length < 2) continue;
                        const s = SAME[w] || SAME[stem(w)] || stem(w);
                        if (!STOP.has(s)) out.push(s);
                    }
                return out;
            }

        // ---------- 1. sections ----------
        const clean = t => String(t).replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\s+/g, " ").trim();
        const noteName = file => String(file).replace(/^\d+\s*/, "").replace(/\.md$/i, "");
        function chunk(file, markdown)
            {
                const f = noteName(file);
                const out = [];
                let heading = f, parent = "", items = [], header = null, fence = false, code = 0;
                const flush = () =>
                    {
                        const text = items.map(i => i.text).join(" ");
                        if (text.length > 20 || code) out.push({f, h: clean(heading).replace(/^\d+\.\s*/, ""), parent, items, t: text, code});
                        items = []; code = 0;
                    };
                for (const rawLine of String(markdown).split(/\r?\n/))
                    {
                        const line = rawLine.trim();
                        if (/^(```|~~~)/.test(line)) { fence = !fence; if (fence) code++; continue; }
                        if (fence) continue;                                                    // code is for the note, not for a speech bubble
                        const h = line.match(/^(#{1,4})\s+(.*)$/);
                        if (h)
                            {
                                flush();
                                if (h[1].length <= 2) parent = clean(h[2]).replace(/^\d+\.\s*/, "");
                                heading = h[2]; header = null;
                                continue;
                            }
                        if (/^\|?\s*:?-{3,}/.test(line)) continue;
                        if (line.startsWith("|"))
                            {
                                const cells = line.replace(/^\||\|$/g, "").split("|").map(clean);
                                if (!header) { header = cells; continue; }
                                // two columns read as "Key: does". Wider tables name each value by its column ("damage 15; ammo 5")
                                const bare = t => t.replace(/[.,;]+$/, "");
                                const parts = cells.slice(1).map((cell, i) =>
                                    {
                                        if (!cell) return "";
                                        const label = (header[i + 1] || "").toLowerCase();
                                        return cells.length > 2 && label && !/notes?|what|does|state|plain|why|when|where|meaning/.test(label) ? (/\s/.test(label) || /^[A-Z]/.test(cell) ? `${label}: ${bare(cell)}` : `${label} ${bare(cell)}`) : bare(cell);
                                    }).filter(Boolean);
                                items.push({kind: "row", text: parts.length ? `${bare(cells[0])}: ${parts.join("; ")}.` : `${bare(cells[0])}.`});
                                continue;
                            }
                        header = null;
                        if (!line || /^>\s*$/.test(line)) continue;
                        const num = line.match(/^(\d+)[.)]\s+(.*)$/);
                        const bullet = line.match(/^[-*+]\s+(.*)$/);
                        const text = clean((num ? num[2] : bullet ? bullet[1] : line).replace(/^>\s*/, ""));
                        if (!text) continue;
                        const ended = /[.!?:)]$/.test(text) ? text : `${text}.`;
                        if (num) items.push({kind: "step", n: Number(num[1]), text: ended});
                        else if (bullet) items.push({kind: "item", text: ended});
                        else items.push({kind: "p", text: ended});
                    }
                flush();
                return out;
            }

        // ---------- 2. scoring ----------
        function build(files, options = {})
            {
                const chunks = [];
                for (const file of files || [])
                    {
                        if (options.skip && options.skip.test(file.name)) continue;
                        if (/\(before /i.test(file.name)) continue;
                        for (const c of chunk(file.name, file.text)) chunks.push(c);
                    }
                return index(chunks);
            }
        function index(chunks)
            {
                const df = new Map();
                let total = 0;
                chunks.forEach((c, i) =>
                    {
                        c.id = i;
                        c.hw = tokens(`${c.h} ${c.h === c.parent ? "" : c.parent}`);
                        c.fw = tokens(c.f);
                        c.bw = tokens(c.t);
                        c.tf = new Map();
                        for (const w of c.bw) c.tf.set(w, (c.tf.get(w) || 0) + 1);
                        total += c.bw.length;
                        for (const w of new Set([...c.hw, ...c.bw])) df.set(w, (df.get(w) || 0) + 1);
                    });
                return {chunks, df, n: chunks.length, avg: chunks.length ? total / chunks.length : 1};
            }
        const idf = (ix, w) => Math.log(1 + (ix.n - (ix.df.get(w) || 0) + 0.5) / ((ix.df.get(w) || 0) + 0.5));

        // Question types Eggward knows by heart: each points at the heading (and note) that answers it.
        const INTENTS = [
            {id: "run", q: /\b(run|start|launch|boot|play|open|host|join|test)\b[^?]*\b(game|server|it|ovreasy|match|locally)\b|\bhow (do|can|should) (i|we|you) (run|start|play|host|test|launch)\b|\bnpm start\b|\blocalhost\b|\bport 3000\b/, h: /^how to run/i},
            {id: "controls", q: /\bcontrols?\b|\bkeys?\b|\bkeyboard\b|\bwasd\b|\bkeybind|\bhow (do|can) (i|we|you) (move|aim|shoot|fire|switch|chat)\b|\bwhich button/, h: /^controls/i},
            {id: "weapons", q: /\bweapons?\b|\bguns?\b|\barsenal\b|\bdamage\b|\bammo\b|\bbazooka|\bshotgun|\bgrenade|\bbubble gun|\bshocker|\bboot\b|\bbat\b|\bpan\b/, h: /^weapons \(/i, not: /\bideas?\b|\bnew weapons?\b|\bidea lab\b/},
            {id: "weaponIdeas", q: /\b(weapon|gun)s? ideas?\b|\bnew weapons?\b|\bweapons? (to add|we could add|planned)/, h: /^weapon ideas$/i},
            {id: "maps", q: /\bmaps?\b|\barenas?\b|\blevels?\b|\bforest path\b|\bgoop cave\b/, h: /^maps$/i, f: /game facts/i},
            {id: "health", q: /\bhealth\b|\bhp\b|\bhit points\b|\bhow (much|many) (lives|health)\b/, h: /^turn flow/i},
            {id: "turns", q: /\bturns?\b|\bturn flow\b|\btimer\b|\bhow (does|do) (a )?match(es)? work\b|\bgame ?over\b/, h: /^turn flow/i},
            {id: "files", q: /\b(files?|scripts?)\b[^?]*\b(game|make up|does|do|what|which|where)\b|\bwhat does \w+\.js do\b|\.js\b/, h: /^files that make up/i},
            {id: "stack", q: /\btech( stack)?\b|\bstack\b|\bbuilt with\b|\bmade with\b|\bwhat (engine|framework|language)\b|\bnode\b|\bsocket\.?io\b|\bexpress\b/, h: /^tech stack/i},
            {id: "who", q: /\bwho\b[^?]*\b(is|are|does|makes|made)\b|\bwho'?s who\b|\bteam\b|\bgourds\b|\bdopey\b|\bryan\b/, h: /^who is who/i},
            {id: "stage", q: /\bpre-?alpha\b|\balpha\b|\bbeta\b|\bwhat (should|do) we call\b|\bwhat stage\b|\bstage\b/, h: /^what to call the game/i},
            {id: "status", q: /\bwhere (are we|do we stand|is the (project|game))\b|\bhow far\b|\bprogress\b|\bstatus\b|\bhow'?s the (game|project) (going|doing)\b/, h: /^(where the project stands|progress at a glance)/i},
            {id: "vrLeft", q: /\b(before|until|left|remaining|need|todo|to do)\b[^?]*\b(vr|headset|index|quest)\b|\b(vr|headset)\b[^?]*\b(left|remaining|when|next|plan)\b/, h: /^phase 5: vr|^vr \(/i},
            {id: "vr", q: /\bvr\b|\bheadsets?\b|\bvalve index\b|\bmeta quest\b|\bsteam frame\b/, h: /^vr \(/i},
            {id: "next", q: /\bwhat'?s next\b|\bnext steps?\b|\bwhat (is|are) left\b|\bleft to do\b|\bremaining\b|\broadmap\b|\bphases?\b|\bmilestones?\b/, h: /^(roadmap progress|progress at a glance|validation milestones)/i},
            {id: "active", q: /\bactive task\b|\bworking on (now|right now)\b|\bcurrent (task|job)\b/, h: /^active task/i},
            {id: "open", q: /\bopen questions?\b|\bunanswered\b|\bquestions? (for|left)\b|\bstill (need|to) (decide|answer)/, f: /open questions/i},
            {id: "decided", q: /\bdecided\b|\bdecisions?\b|\balready (agreed|chose|chosen|settled)\b/, f: /decisions already made/i},
            {id: "physics", q: /\bphysics\b|\brapier\b|\bcollisions?\b|\bhand-?made\b|\bown engine\b/, h: /^(what rapier is|what your game really uses|where the hand-made line is|physics and terrain)/i},
            {id: "shrinkTextures", q: /\b(shrink|compress|smaller|reduce|resize)\b[^?]*\b(textures?|images?|pictures?|pngs?|jpe?gs?)\b|\btextures?\b[^?]*\b(too big|smaller|size)\b/, h: /^shrink the textures/i},
            {id: "shrinkModels", q: /\b(shrink|compress|smaller|reduce)\b[^?]*\b(models?|meshes|triangles|polys?|glbs?)\b|\bdecimate\b|\b(models?|glbs?)\b[^?]*\b(too big|smaller|size)\b/, h: /^shrink the triangles/i},
            {id: "shrink", q: /\bshrink\b|\bcompress|\bsmaller\b|\bfile sizes?\b|\btoo big\b|\bwhy (are|is) (our|the|my) (files?|models?|game) (so )?(big|large|slow)/, h: /^why your files are big/i},
            {id: "assetsLoad", q: /\bgithub\b[^?]*\b(load|assets?|models?)\b|\b(load|loading|loads)\b[^?]*\b(models?|assets?|textures?)\b|\bwhere do (models|assets) (come|load) from\b/, h: /^(github or local loading|how the game loads assets)/i},
            {id: "pipeline", q: /\bpipeline\b|\bblender\b|\bmeshy\b|\bglb\b|\bexport\b|\bgame-?ready\b/, h: /^(your pipeline|game-ready checklist)/i},
            {id: "sound", q: /\bsounds?\b|\bmusic\b|\baudio\b|\bsfx\b|\binstruments?\b/, h: /^sound/i},
            {id: "rules", q: /\bauthoritative\b|\brules (the|of the) code\b|\bcode rules\b|\barchitecture\b/, h: /^(rules the code is built around|architecture rules)/i},
            {id: "draw", q: /\bwebgl\b|\bthree\.?js\b|\ba-?frame\b|\bhow (does )?the game draw|\brender(ing|s)?\b|\bshaders?\b/, h: /^(the four layers|why the helper says keep a-frame)/i},
            {id: "aboutGame", q: /\bwhat is (ovreasy|the game|this game)\b|\bwhat'?s (ovreasy|the game) about\b|\bdescribe (the game|ovreasy)\b|\bgame in one\b/, h: /^the game in one paragraph/i},
            {id: "workStyle", q: /\bwalkthroughs?\b|\bhow (does|should) (the )?(helper|claude) (help|work)\b|\bhand-?written\b|\bno ai code\b/, h: /^(how code gets into the game|how walkthroughs and answers look)/i},
            {id: "ideaLab", q: /\bidea lab\b|\bidea generator\b|\brandom idea/, f: /idea lab catalog/i}
        ];
        const intentsOf = q => INTENTS.filter(it => it.q.test(q) && !(it.not && it.not.test(q)));

        function search(ix, question, options = {})
            {
                const q = String(question || "").toLowerCase();
                const asked = [...new Set(tokens(q))];
                const intents = intentsOf(q);
                if (!asked.length && !intents.length) return {hits: [], asked, intents};
                const k1 = 1.2, b = 0.6;
                const hits = [];
                for (const c of ix.chunks)
                    {
                        if (options.hide && options.hide.test(c.f)) continue;
                        let score = 0, matched = 0, headHit = false;
                        for (const w of asked)
                            {
                                const weight = idf(ix, w);
                                const tf = c.tf.get(w) || 0;
                                let s = 0;
                                if (tf) s += weight * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * c.bw.length / ix.avg));
                                if (c.hw.includes(w)) { s += weight * 2.2; headHit = true; }
                                if (c.fw.includes(w)) s += weight * 0.4;
                                if (s) matched++;
                                score += s;
                            }
                        if (asked.length > 1) score *= 0.55 + 0.45 * (matched / asked.length);   // sections that cover more of the question win
                        let boost = 0;
                        for (const it of intents)
                            {
                                const headOk = it.h ? it.h.test(c.h) : true;
                                const fileOk = it.f ? it.f.test(c.f) : true;
                                if (headOk && fileOk) boost = Math.max(boost, it.h ? 14 : 6);
                            }
                        score += boost;
                        if (/^(standing rules|helper log)/i.test(c.f) && !boost) score *= 0.55;   // notes about how Claude helps, not about the game
                        if (/^idea lab catalog/i.test(c.f) && !intents.some(it => it.id === "ideaLab")) score *= 0.7;
                        if (c.items.length === 0 && c.code) score *= 0.4;
                        if (score > 0) hits.push({c, score, boost, matched, headHit});
                    }
                hits.sort((x, y) => y.score - x.score);
                return {hits, asked, intents};
            }

        // ---------- 3. answer ----------
        const clip = (t, n) => t.length > n ? `${t.slice(0, n - 1).replace(/[\s,;:]+\S*$/, "")}…` : t;
        function quote(c, asked, limit = 760)
            {
                const items = c.items;
                const plain = items.find(i => /^plain version:/i.test(i.text));
                const steps = items.filter(i => i.kind === "step");
                const rows = items.filter(i => i.kind === "row");
                const bullets = items.filter(i => i.kind === "item");
                const lines = [];
                let used = 0;
                const add = line => { if (used + line.length > limit) return false; lines.push(line); used += line.length + 1; return true; };
                if (plain) { const t = plain.text.replace(/^plain version:\s*/i, ""); add(t.charAt(0).toUpperCase() + t.slice(1)); }
                let list = steps.length >= 2 ? steps : rows.length >= 2 ? rows : bullets.length >= 2 ? bullets : null;
                if (list)
                    {
                        const lead = items.find(i => i.kind === "p" && i !== plain && items.indexOf(i) < items.indexOf(list[0]));
                        if (lead && !plain) add(clip(lead.text, 220));
                        let shown = 0;
                        for (const item of list)
                            {
                                const text = clip(item.text, 200);
                                if (!add(item.kind === "step" ? `${item.n}. ${text}` : `• ${text}`)) break;
                                shown++;
                            }
                        if (shown < list.length) lines.push(`…and ${list.length - shown} more in the note.`);
                        const after = items.filter(i => i.kind === "p" && i !== plain && items.indexOf(i) > items.indexOf(list[list.length - 1]));
                        for (const p of after.slice(0, 1)) add(clip(p.text, 220));
                    }
                else
                    {
                        // prose: the sentences that match the question best, in the note's order, starting from the top
                        const sentences = items.filter(i => i !== plain).flatMap(i => i.text.split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/));
                        const ranked = sentences.map((text, i) => ({text, i, hits: asked.filter(w => tokens(text).includes(w)).length}));
                        const pickFrom = ranked.some(r => r.hits) && sentences.length > 4 ? ranked.filter(r => r.hits).sort((x, y) => y.hits - x.hits || x.i - y.i).slice(0, 3).sort((x, y) => x.i - y.i) : ranked;
                        for (const r of pickFrom) if (!add(clip(r.text, 300))) break;
                    }
                if (c.code) lines.push(c.code > 1 ? "(The note has the code for this; open it to copy it.)" : "(The note has a code example for this.)");
                return lines.join("\n");
            }
        function answer(ix, question, options = {})
            {
                const {hits, asked, intents} = search(ix, question, options);
                if (!hits.length) return null;
                const best = hits[0];
                // how sure is he? an intent hit is sure. Otherwise the best section needs a real score and a clear lead.
                const second = hits[1]?.score || 0;
                const solid = best.headHit || best.matched >= 2;                  // one stray word deep in a list is not an answer
                const sure = best.boost > 0 || (solid && best.score >= 4.5 && best.score >= second * 1.12);
                const maybe = !sure && solid && best.score >= 3;
                if (!sure && !maybe) return null;
                const body = quote(best.c, asked, options.limit || 760);
                const related = hits.slice(1).filter(h => h.score >= best.score * 0.45 && h.c.h !== best.c.h).slice(0, 3).map(h => ({id: h.c.id, label: h.c.h, note: h.c.f}));
                return {
                    text: `${sure ? "" : "My best match in your notes:\n"}${body}`,
                    source: `${best.c.f}, “${best.c.h}”`,
                    id: best.c.id, sure, related, intents: intents.map(i => i.id)
                };
            }
        function section(ix, id, options = {})
            {
                const c = ix.chunks[id];
                if (!c) return null;
                return {text: quote(c, tokens(c.h), options.limit || 760), source: `${c.f}, “${c.h}”`, id, sure: true, related: []};
            }

        const api = {tokens, chunk, build, index, search, answer, section, INTENTS};
        root.EggwardBrain = api;
        if (typeof module === "object" && module.exports) module.exports = api;
    })(typeof window !== "undefined" ? window : globalThis);
