// Ties the egg sounds to what happens on the board, plus the Sound controls in Setup.
// Listens only (clicks and board messages); never changes cards.
(function ()
    {
        const sounds = window.eggSounds;

        if (!sounds)
            {
                return;
            }

        const ACTION_SOUNDS = {
            activate: "boing",
            takeover: "boing",
            complete: "chime",
            done: "chime",
            queue: "pop",
            inbox: "pop",
            "remove-queue": "pop",
            "move-up": "pop",
            "move-down": "pop",
            handoff: "whoosh",
            copy: "pop",
            discuss: "whoosh",
            walkthrough: "whoosh",
            "toggle-my-assignment": "pop",
            "toggle-category-lock": "pop"
        };
        const ID_SOUNDS = {
            undo: "pop",
            "copy-board": "pop",
            "reroll-spotlight": "cluck",
            refresh: "pop"
        };

        document.addEventListener("click", event =>
            {
                const button = event.target.closest?.("button");

                if (!button || button.disabled)
                    {
                        return;
                    }

                const name = ACTION_SOUNDS[button.dataset.action] || ID_SOUNDS[button.id];

                if (name)
                    {
                        sounds.play(name);
                    }
            }, true);

        document.addEventListener("submit", event =>
            {
                if (event.target?.id === "capture-form" && document.getElementById("capture-title")?.value.trim())
                    {
                        sounds.play("crack");
                    }
            }, true);

        // A refused action or a problem gets a soft wobble so it is noticed.
        window.addEventListener("message", event =>
            {
                const type = event.data?.type;

                if (type === "error")
                    {
                        sounds.play("wobble");
                    }
            });

        // ---------- Sound controls in Setup ----------
        const muteBox = document.getElementById("setup-sound-on");
        const slider = document.getElementById("setup-sound-volume");
        const label = document.getElementById("setup-sound-volume-label");
        const test = document.getElementById("setup-sound-test");

        function render()
            {
                if (!muteBox || !slider)
                    {
                        return;
                    }

                muteBox.checked = !sounds.muted();
                slider.value = String(Math.round(sounds.volume() * 100));
                slider.disabled = sounds.muted();
                label.textContent = sounds.muted() ? "Off" : `${slider.value}%`;
            }

        muteBox?.addEventListener("change", () =>
            {
                sounds.setMuted(!muteBox.checked);
                render();
                sounds.play("pop");
            });
        slider?.addEventListener("input", () =>
            {
                sounds.setVolume(Number(slider.value) / 100);
                render();
            });
        slider?.addEventListener("change", () => sounds.play("cluck"));
        test?.addEventListener("click", () =>
            {
                const names = ["crack", "boing", "chime", "cluck"];
                names.forEach((name, index) => setTimeout(() => sounds.play(name), index * 380));
            });
        render();
    })();
