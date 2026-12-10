// Egg animations for OVREasy Idea Board: new cards hatch in, finished cards burst a few shell pieces,
// and the Active badge glows softly. Looks only; never changes cards. Everything is skipped when
// Windows asks for reduced motion.
(function ()
    {
        const board = document.getElementById("board");
        const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)");

        if (!board)
            {
                return;
            }

        const reduced = () => Boolean(calm?.matches);
        let known = null;
        const hatched = [];

        // ---------- new cards hatch ----------
        function scan()
            {
                const cards = [...board.querySelectorAll("article.idea-card[data-idea-id]")];
                const ids = new Set(cards.map(card => card.dataset.ideaId));

                if (known && !reduced())
                    {
                        cards
                            .filter(card => !known.has(card.dataset.ideaId))
                            .forEach(card =>
                                {
                                    card.classList.add("egg-hatch");
                                    hatched.push(card.querySelector("h3")?.textContent || card.dataset.ideaId);
                                    hatched.splice(0, Math.max(0, hatched.length - 20));
                                    // Removed on a timer too: a hidden window may never report the animation's end.
                                    const done = () => card.classList.remove("egg-hatch");
                                    card.addEventListener("animationend", done, {once: true});
                                    setTimeout(done, 700);
                                });
                    }

                // The first full board just shows; only cards that appear later hatch.
                if (cards.length || known)
                    {
                        known = new Set([...(known || []), ...ids]);
                    }
            }

        new MutationObserver(scan).observe(board, {childList: true, subtree: true});
        scan();

        // ---------- shell burst when a card is finished ----------
        function burst(x, y)
            {
                if (reduced())
                    {
                        return;
                    }

                const layer = document.createElement("div");
                layer.className = "egg-burst";
                layer.style.left = `${x}px`;
                layer.style.top = `${y}px`;
                layer.setAttribute("aria-hidden", "true");

                for (let index = 0; index < 9; index += 1)
                    {
                        const shell = document.createElement("span");
                        const angle = (Math.PI * 2 * index) / 9 + Math.random() * 0.5;
                        const distance = 38 + Math.random() * 34;
                        shell.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
                        shell.style.setProperty("--dy", `${Math.sin(angle) * distance - 18}px`);
                        shell.style.setProperty("--spin", `${Math.round(Math.random() * 540 - 270)}deg`);
                        shell.style.animationDelay = `${Math.random() * 60}ms`;
                        layer.append(shell);
                    }

                document.body.append(layer);
                // Cleans up as soon as the last shell lands, with a timer as a backup, so no stray shell is ever left behind.
                let landed = 0;
                layer.addEventListener("animationend", () => { landed += 1; if (landed >= 9) layer.remove(); });
                setTimeout(() => layer.remove(), 1000);
            }

        document.addEventListener("click", event =>
            {
                const button = event.target.closest?.('button[data-action="complete"], button[data-action="done"]');

                if (button && !button.disabled)
                    {
                        const box = button.getBoundingClientRect();
                        burst(box.left + box.width / 2, box.top + box.height / 2);
                    }
            }, true);

        window.eggFx = {burst, hatched: () => [...hatched]};
    })();
