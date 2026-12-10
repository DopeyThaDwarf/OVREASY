// Eggward's easter eggs: little YoungBoy, ELO and Halo treats for James, in Eggward's own posh voice.
// Each family has its own switch in Eggward's settings (Setup, card 7). With a switch off, none of that family shows.
// Every fact in a line comes from Glyph's checked fact packs (copied into eggward-facts.js by
// tools/build-eggward-facts.cjs), so Eggward and Glyph always agree. Fact numbers are noted next to each egg.
// House rules: songs, albums, tours and facts by name only, never a lyric (not even paraphrased), no real person
// drawn, no logos or game art, no jokes about anyone's legal trouble, family or health. Props are Eggward's own:
// his little light-up saucer, his cello, his green bandana, his toy jeep, his drop pod. "fact: null" marks a nod
// (a drop pod, a respawn, a jeep) rather than a fact.
// Pure data and picking rules, no page code, so the Node tests can load it too.
(function (root)
    {
        "use strict";

        const TOPICS = ["yb", "elo", "halo"];
        const SWITCH = {yb: "eggYB", elo: "eggELO", halo: "eggHalo"};
        const NAMES = {yb: "YoungBoy", elo: "ELO", halo: "Halo"};

        // one step = a pose, an optional line and how long to hold it. Rare eggs may not turn up for weeks.
        const s = (pose, say = "", ms = 4200) => ({pose, say, ms});
        const EGGS = [
            // ---------- YoungBoy Never Broke Again (yb.json) ----------
            {id: "yb-4kt", topic: "yb", fact: 7, steps: [s("egYbShout", "4KT! Oh, do excuse me. It slipped out.")]},
            {id: "yb-bandana", topic: "yb", fact: null, steps: [s("egYbBandana", "The green bandana. Strictly for YoungBoy days, you understand.")]},
            {id: "yb-mic", topic: "yb", fact: 3, steps: [s("egYbMic", "He started recording at about 14 on a Walmart microphone. Everyone starts somewhere. I started in a carton.", 5200)]},
            {id: "yb-catalog", topic: "yb", fact: 40, steps: [s("egYbBandana", "Nine studio albums and 26 mixtapes. My idea backlog suddenly looks rather lazy.")]},
            {id: "yb-riaa", topic: "yb", fact: 33, steps: [s("egYbGold", "The RIAA's most certified rapper. 126 titles. I've written it on a card and pinned it.")]},
            {id: "yb-youtube", topic: "yb", fact: 76, steps: [s("egYbBandana", "YouTube's most-watched musician in the US for 101 weeks running. I've watched this kettle for four minutes.", 5200)]},
            {id: "yb-38baby2", topic: "yb", fact: 54, steps: [s("egYbMic", "38 Baby 2 knocked DaBaby off the top of the album chart in 2020. Terribly sporting chart, that.")]},
            {id: "yb-tenmix", topic: "yb", fact: 72, steps: [s("egYbBandana", "Ten mixtapes in one year, he once mused. I shall aim for ten ideas. By Thursday. Possibly.")]},
            {id: "yb-mountain", topic: "yb", fact: 26, steps: [s("egYbBandana", "He named his mountain Grave Digger Mountain. I named my teacup Gerald.")]},
            {id: "yb-names", topic: "yb", fact: 8, steps: [s("egYbMic", "Top, Lil Top, YB, Slimeto. So many names. I have just the one, and it's Eggward.")]},
            {id: "yb-bandit", topic: "yb", fact: 14, steps: [s("egYbGold", "Bandit, with Juice WRLD: number 10, six times platinum. I'd frame it if I had a wall.")]},
            {id: "yb-sincerely", topic: "yb", fact: 18, steps: [s("egYbMic", "Sincerely, Kentrell went to number 1. I sign every note Sincerely, Eggward. No chart yet.")]},
            {id: "yb-masa", topic: "yb", fact: 30, steps: [s("egYbHype", "The MASA Tour: 45 stops, more than half a million tickets. I've done 45 laps of this board. Nobody bought one.", 5200)]},
            {id: "yb-champ", topic: "yb", fact: 88, steps: [s("egYbBandana", "People's Champ at the 2023 XXL Awards. If eggs could vote, I'd have voted twice. Politely.")]},
            {id: "yb-baton", topic: "yb", fact: 0, steps: [s("egYbBandana", "Baton Rouge, October 20, 1999. A splendid day for Louisiana.")]},
            {id: "yb-albums", topic: "yb", fact: 83, steps: [s("egYbGold", "34 albums on the Billboard 200, the most of any rapper. I've a few cards on this board. Not quite the same.")]},
            {id: "yb-dance", topic: "yb", fact: 7, rare: true, steps: [s("egYbDance", "4KT! 4KT! Ahem. Carry on, nothing to see.", 6200)]},
            {id: "yb-count", topic: "yb", fact: 33, rare: true, steps: [s("egYbGold", "One hundred and twenty-six. I counted them twice. For fun.", 3600), s("egYbShout", "4KT!", 2600)]},

            // ---------- Electric Light Orchestra (elo.json) ----------
            {id: "elo-saucer", topic: "elo", fact: 19, steps: [s("egEloSaucer", "My own little saucer. It lights up. ELO toured inside a giant glowing one, you know.", 5000)]},
            {id: "elo-cello", topic: "elo", fact: 1, steps: [s("egEloCello", "A rock band with real strings in it. Roy Wood's idea. A jolly good one.")]},
            {id: "elo-tink", topic: "elo", fact: 14, steps: [s("egEloTink", "The cowbell on Mr. Blue Sky is a fire extinguisher being hit. Tink. Tink. Marvellous.", 4800)]},
            {id: "elo-vocoder", topic: "elo", fact: 15, steps: [s("egEloRecord", "The robot voice at the end of Mr. Blue Sky is a vocoder. I want one for meetings.")]},
            {id: "elo-sun", topic: "elo", fact: 13, steps: [s("rainy", "Mr. Blue Sky was written the day the Swiss rain finally stopped...", 3600), s("egEloSun", "Ah. There's the sun.", 3000)]},
            {id: "elo-only1", topic: "elo", fact: 86, steps: [s("egEloRecord", "Shine a Little Love: their only US number 1, on one chart. One is quite enough, old bean.")]},
            {id: "elo-wembley", topic: "elo", fact: 20, steps: [s("egEloSaucer", "Eight sold-out nights at Wembley Arena. I've had eight sold-out naps.")]},
            {id: "elo-beethoven", topic: "elo", fact: 45, steps: [s("conduct", "Their Roll Over Beethoven slips in his Fifth Symphony. Cheeky. I approve.")]},
            {id: "elo-discovery", topic: "elo", fact: 81, steps: [s("disco", "Richard Tandy nicknamed Discovery Disco Very. Hard to argue, really.")]},
            {id: "elo-brum", topic: "elo", fact: 0, steps: [s("egEloCello", "Birmingham, 1970: Jeff Lynne, Roy Wood and Bev Bevan. A fine vintage.")]},
            {id: "elo-hall", topic: "elo", fact: 39, steps: [s("egEloRecord", "Rock and Roll Hall of Fame, 2017. I'm in the Idea Board Hall of Fame. I'm also the committee.")]},
            {id: "elo-wilburys", topic: "elo", fact: 31, steps: [s("egEloCello", "Jeff Lynne helped start the Traveling Wilburys with Harrison, Dylan, Orbison and Petty. Some lineup.")]},
            {id: "elo-station", topic: "elo", fact: 18, steps: [s("egEloSaucer", "Out of the Blue came with a cardboard space station to punch out and build. Best free gift ever. Sorry, biscuit tin.", 5200)]},
            {id: "elo-midnight", topic: "elo", fact: 61, steps: [s("egEloRecord", "ELO played The Midnight Special four times, more than any other band. I'd have gone for five.")]},
            {id: "elo-telephone", topic: "elo", fact: 64, steps: [s("egEloRecord", "Telephone Line was their first US gold single. I've only a tin can and some string.")]},
            {id: "elo-pun", topic: "elo", fact: 3, steps: [s("egEloSaucer", "The name's a pun: electric light, and a light orchestra. I adore a pun. Egg-cellent.")]},
            {id: "elo-show", topic: "elo", fact: 19, rare: true, steps: [s("egEloShow", "Lasers! Fog! A glowing saucer! Well. I have the saucer. Working on the fog.", 6400)]},
            {id: "elo-solo", topic: "elo", fact: 2, rare: true, steps: [s("egEloCello", "Ahem. A cello solo, for the Birmingham lads.", 3600), s("egEloSun", "Thank you, thank you. No flowers, please.", 2800)]},

            // ---------- Halo (halo.json) ----------
            {id: "halo-respawn", topic: "halo", fact: null, steps: [s("egDown", "", 3300), s("egRespawn", "Respawned. Shell intact. Dignity... pending.", 3200)]},
            {id: "halo-jeep", topic: "halo", fact: null, steps: [s("egJeep", "My own little jeep. Four wheels, one egg, no seat belts. Steady on.", 5000)]},
            {id: "halo-choir", topic: "halo", fact: 19, steps: [s("egChoir", "Hmm hmm hmmm. Monk choir warm-up. Do excuse me.", 5000)]},
            {id: "halo-monkey", topic: "halo", fact: 17, steps: [s("ponder", "Halo's working titles included Monkey Nuts. Thank goodness they kept thinking.")]},
            {id: "halo-2001", topic: "halo", fact: 12, steps: [s("egRespawn", "November 15, 2001: Halo lands on the Xbox. I landed on this board a fair bit later.")]},
            {id: "halo-lan", topic: "halo", fact: 23, steps: [s("lunch", "Four Xboxes linked up for a LAN party. I'd bring the sandwiches. Crusts off.")]},
            {id: "halo-forge", topic: "halo", fact: 51, steps: [s("tidy", "Forge lets you move things about a map on a budget. Rather like tidying this board.")]},
            {id: "halo-theater", topic: "halo", fact: 52, steps: [s("popcorn", "Halo 3's Theater keeps a hundred films. I'd rewatch every one of my hops.")]},
            {id: "halo-couch", topic: "halo", fact: 124, steps: [s("gamer", "Campaign Evolved brings back two-player couch co-op. Do pull up a cushion.")]},
            {id: "halo-jingle", topic: "halo", fact: 117, steps: [s("egChoir", "The man behind the Halo music also wrote a vitamin jingle. Range, old chap. Range.")]},
            {id: "halo-dj", topic: "halo", fact: 110, steps: [s("headphones", "The voice of Master Chief started out as a disc jockey in Chicago. Smooth career move.")]},
            {id: "halo-craig", topic: "halo", fact: 86, steps: [s("laugh", "Craig the Brute became a meme, then got his own easter egg. An easter egg about an easter egg. I'm moved.", 5000)]},
            {id: "halo-beta", topic: "halo", fact: 66, steps: [s("cookie", "2.7 million people played the Reach beta. I tested 2.7 biscuits. Same rigour.")]},
            {id: "halo-2600", topic: "halo", fact: 98, steps: [s("gamer", "Someone made a Halo for the Atari 2600. Sixty-four screens. Proper craftsmanship.")]},
            {id: "halo-rvb", topic: "halo", fact: 121, steps: [s("tea", "Red vs. Blue ran twenty seasons. I'd want a tea break in every one.")]},
            {id: "halo-pod", topic: "halo", fact: null, rare: true, steps: [s("egPodIn", "", 1500), s("egPodOut", "Drop pod delivery! One egg, very lightly scrambled.", 3800)]},
            {id: "halo-skull", topic: "halo", fact: 86, rare: true, steps: [s("egSkull", "A hidden skull, tucked behind a card! Shh. Our little secret.", 5000)]}
        ];

        // When a song plays that he knows (only if this PC tells the app what's playing).
        const MUSIC = {
            yb: [s("egYbDance", "YoungBoy on the speakers! 4KT, if I may.", 6500), s("egYbShout", "A YoungBoy track! Bandana on. 4KT!", 6500)],
            elo: [s("egEloCello", "ELO! Fetch my cello.", 6500), s("egEloSaucer", "ELO! The saucer lights up for this one.", 6500)],
            halo: [s("egChoir", "The monks! Lights down, please. This is serious music.", 6500)],
            blow: [s("egRespawn", "Blow Me Away. Track two on the Halo 2 soundtrack. Monocle: secured.", 6500)]
        };

        // Glyph sooner or later tells every pet that Fred is his favorite. Eggward is wounded, but terribly polite about it.
        const FRED_ASK = /^(top five\? out of five\?|who is number one\?|why did you say it like that\.?)$/i;
        const FRED_HURT = /^(some offence\.?|who is fred\?|i have never even met him\.?)$/i;
        const FRED_ANY = /\bfred\b[^.?!]*\b(favou?rite|number one|the best|best pet)\b|\b(favou?rite|number one)\b[^.?!]*\bfred\b|\balways fred\b/i;
        function fredReply(text)
            {
                const t = String(text || "").trim();
                if (FRED_ASK.test(t)) return {ask: true, steps: [s("nervous", "Top five. How... generous. Thank you, Glyph.", 2600)]};
                if (FRED_HURT.test(t) || FRED_ANY.test(t))
                    return {hurt: true, steps: [
                        s("sad", pickOf(["Fred. Of course. I'm sure he's a splendid chap.", "No, no, quite all right. Fred. Lovely name.", "Fred. Right. Do give him my very best regards."]), 3000),
                        s("polish", pickOf(["Stiff upper shell, Eggward.", "I'll just polish my monocle over here.", "Perfectly fine. Never better."]), 2800)
                    ]};
                return null;
            }

        let rnd = Math.random;
        function pickOf(list) { return list[Math.floor(rnd() * list.length)]; }

        // Which family a playing song belongs to, or "" (title and artist only, as Windows reports them).
        const COMPOSERS = /o'?donnell|salvatori|neil davidge|kazuma jinnouchi|gareth coker|curtis schweitzer|joel corelitz/i;
        function musicTopic(song)
            {
                if (!song || !song.playing) return "";
                const title = String(song.title || ""), artist = String(song.artist || "");
                if (/youngboy|young boy never broke again/i.test(artist)) return "yb";
                if (/electric light orchestra|^elo\b|\belo$|jeff lynne/i.test(artist.trim())) return "elo";
                if (/blow me away/i.test(title) && /breaking benjamin/i.test(artist)) return "blow";
                if (COMPOSERS.test(artist) || /\bhalo\b/i.test(artist)) return "halo";
                if (/\bhalo\b/i.test(title) && /theme|soundtrack|\bost\b|suite|mjolnir|score|combat evolved|infinite|reach|odst|halo \d|halo wars|original/i.test(title)) return "halo";
                return "";
            }
        const familyOf = topic => topic === "blow" ? "halo" : topic;

        // What to say when James asks about one of his favorites in the Ask box (only with that switch on).
        const ASK = {yb: /youngboy|young boy|\bnba ?yb\b|\byb\b|4kt|never broke again|kentrell|slimeto/i, elo: /\belo\b|electric light orchestra|jeff lynne|mr\.? blue sky|out of the blue/i, halo: /\bhalo\b|bungie|master chief|warthog|spartan|blow me away/i};
        function askTopic(question)
            {
                const q = String(question || "");
                return TOPICS.find(t => ASK[t].test(q)) || "";
            }

        function enabled(prefs) { return TOPICS.filter(t => prefs && prefs[SWITCH[t]] !== false); }

        // Pick an egg for an idle moment. Rare eggs are a small slice of a small slice. Nothing repeats until most have shown.
        function pick(prefs, recent = [], opts = {})
            {
                const on = opts.topic ? [opts.topic].filter(t => enabled(prefs).includes(t)) : enabled(prefs);
                if (!on.length) return null;
                const topic = pickOf(on);
                const all = EGGS.filter(e => e.topic === topic && (opts.noRare ? !e.rare : true));
                const wantRare = !opts.noRare && rnd() < (opts.rareChance ?? 0.04);
                let pool = all.filter(e => Boolean(e.rare) === wantRare && !recent.includes(e.id));
                if (!pool.length) pool = all.filter(e => !e.rare && !recent.includes(e.id));
                if (!pool.length) pool = all.filter(e => !e.rare);
                return pool.length ? pickOf(pool) : null;
            }
        function byId(id) { return EGGS.find(e => e.id === id) || null; }
        function musicEgg(prefs, song)
            {
                const t = musicTopic(song);
                if (!t || !enabled(prefs).includes(familyOf(t))) return null;
                return {id: `music-${t}`, topic: familyOf(t), steps: [pickOf(MUSIC[t])]};
            }
        function counts() { const out = {}; TOPICS.forEach(t => { out[t] = EGGS.filter(e => e.topic === t).length; }); return out; }

        root.EggwardEggs = {TOPICS, SWITCH, NAMES, EGGS, MUSIC, pick, byId, musicTopic, musicEgg, askTopic, enabled, fredReply, counts, _setRandom: f => { rnd = f || Math.random; }};
    })(typeof window !== "undefined" ? window : globalThis);
