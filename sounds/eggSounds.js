// Egg sounds for OVREasy Idea Board. Every sound is synthesized here with the Web Audio API (no audio files,
// nothing borrowed from other games), short and quiet by default.
// One volume and one mute for the whole app, Eggward included: localStorage ib.sound.volume / ib.sound.muted.
// Use: window.eggSounds.play("crack"). Unknown names are ignored, so callers never break.
(function ()
    {
        const VOLUME_KEY = "ib.sound.volume";
        const MUTE_KEY = "ib.sound.muted";
        const DEFAULT_VOLUME = 0.35;
        let context = null;
        let lastPlayed = {};

        function read(key, fallback)
            {
                try
                    {
                        const value = localStorage.getItem(key);
                        return value === null ? fallback : value;
                    }
                catch
                    {
                        return fallback;
                    }
            }

        function write(key, value)
            {
                try
                    {
                        localStorage.setItem(key, String(value));
                    }
                catch
                    {
                    }
            }

        function volume()
            {
                const value = Number(read(VOLUME_KEY, DEFAULT_VOLUME));
                return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : DEFAULT_VOLUME;
            }

        function muted()
            {
                return read(MUTE_KEY, "false") === "true";
            }

        function audio()
            {
                if (!context)
                    {
                        const Context = window.AudioContext || window.webkitAudioContext;

                        if (!Context)
                            {
                                return null;
                            }

                        context = new Context();
                    }

                if (context.state === "suspended")
                    {
                        context.resume().catch(() => {});
                    }

                return context;
            }

        // A pitched blip with a quick attack and a soft tail.
        function tone(ctx, out, {type = "sine", from, to = from, start = 0, length = 0.12, level = 1})
            {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                const t = ctx.currentTime + start;
                osc.type = type;
                osc.frequency.setValueAtTime(from, t);
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
                gain.gain.setValueAtTime(0.0001, t);
                gain.gain.exponentialRampToValueAtTime(level, t + 0.008);
                gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
                osc.connect(gain).connect(out);
                osc.start(t);
                osc.stop(t + length + 0.02);
            }

        // A tiny burst of filtered noise: shell crackle, whooshes.
        function noise(ctx, out, {start = 0, length = 0.05, freq = 3000, q = 1.2, level = 1, sweepTo = freq})
            {
                const frames = Math.max(1, Math.floor(ctx.sampleRate * length));
                const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
                const data = buffer.getChannelData(0);

                for (let index = 0; index < frames; index += 1)
                    {
                        data[index] = (Math.random() * 2 - 1) * (1 - index / frames);
                    }

                const source = ctx.createBufferSource();
                const filter = ctx.createBiquadFilter();
                const gain = ctx.createGain();
                const t = ctx.currentTime + start;
                source.buffer = buffer;
                filter.type = "bandpass";
                filter.Q.value = q;
                filter.frequency.setValueAtTime(freq, t);
                filter.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t + length);
                gain.gain.setValueAtTime(level, t);
                source.connect(filter).connect(gain).connect(out);
                source.start(t);
            }

        const SOUNDS = {
            // New idea: a little shell crack and a bright chirp as it hatches.
            crack: (ctx, out) =>
                {
                    noise(ctx, out, {length: 0.035, freq: 4200, level: 0.9});
                    noise(ctx, out, {start: 0.05, length: 0.03, freq: 3200, level: 0.7});
                    tone(ctx, out, {type: "triangle", from: 900, to: 1500, start: 0.09, length: 0.12, level: 0.5});
                },
            // Something soft went wrong or was refused: a wobbly egg.
            wobble: (ctx, out) =>
                {
                    tone(ctx, out, {type: "sine", from: 420, to: 360, length: 0.1, level: 0.6});
                    tone(ctx, out, {type: "sine", from: 380, to: 300, start: 0.1, length: 0.14, level: 0.5});
                },
            // Making a card Active: a springy egg bounce.
            boing: (ctx, out) =>
                {
                    tone(ctx, out, {type: "triangle", from: 180, to: 620, length: 0.16, level: 0.7});
                    tone(ctx, out, {type: "sine", from: 620, to: 380, start: 0.16, length: 0.12, level: 0.35});
                },
            // Small confirmations: copy, save, move.
            pop: (ctx, out) =>
                {
                    tone(ctx, out, {type: "sine", from: 700, to: 1100, length: 0.06, level: 0.55});
                },
            // Eggward's chatter.
            cluck: (ctx, out) =>
                {
                    tone(ctx, out, {type: "square", from: 520, to: 430, length: 0.05, level: 0.18});
                    tone(ctx, out, {type: "square", from: 600, to: 480, start: 0.08, length: 0.06, level: 0.16});
                },
            // A card is done, or an update is ready: three happy notes.
            chime: (ctx, out) =>
                {
                    [784, 988, 1319].forEach((freq, index) => tone(ctx, out, {type: "triangle", from: freq, start: index * 0.08, length: 0.22, level: 0.45}));
                },
            // Sending something away (to Trash, to Claude, to the whiteboard).
            whoosh: (ctx, out) =>
                {
                    noise(ctx, out, {length: 0.22, freq: 600, sweepTo: 2600, q: 0.8, level: 0.6});
                },
            // A partner's change arrived.
            peep: (ctx, out) =>
                {
                    tone(ctx, out, {type: "sine", from: 1200, to: 1600, length: 0.07, level: 0.4});
                    tone(ctx, out, {type: "sine", from: 1300, to: 1750, start: 0.1, length: 0.07, level: 0.35});
                }
        };

        function play(name)
            {
                const sound = SOUNDS[name];

                if (!sound || muted() || volume() <= 0)
                    {
                        return false;
                    }

                // The same sound twice within 60 ms (a double event) plays once.
                const now = Date.now();

                if (now - (lastPlayed[name] || 0) < 60)
                    {
                        return false;
                    }

                lastPlayed[name] = now;

                try
                    {
                        const ctx = audio();

                        if (!ctx)
                            {
                                return false;
                            }

                        const out = ctx.createGain();
                        out.gain.value = volume() * 0.5;
                        out.connect(ctx.destination);
                        sound(ctx, out);
                        window.dispatchEvent(new CustomEvent("egg-sound", {detail: {name}}));
                        return true;
                    }
                catch
                    {
                        return false;
                    }
            }

        window.eggSounds = {
            play,
            names: () => Object.keys(SOUNDS),
            volume,
            muted,
            setVolume: value => write(VOLUME_KEY, Math.min(1, Math.max(0, Number(value) || 0))),
            setMuted: value => write(MUTE_KEY, Boolean(value))
        };
    })();
