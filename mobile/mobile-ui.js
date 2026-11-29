// Phone-only touches to the shared board screen: Setup words for a phone, the install card,
// the backup download, hiding PC-only buttons, and a tab bar that scrolls sideways under your thumb.
(function ()
    {
        const $ = id => document.getElementById(id);
        const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
        document.documentElement.classList.add("ib-phone", isIos ? "ib-ios" : "ib-android");
        if (isStandalone)
            {
                document.documentElement.classList.add("ib-installed");
            }

        function setHtml(selector, html)
            {
                const node = typeof selector === "string" ? document.querySelector(selector) : selector;
                if (node)
                    {
                        node.innerHTML = html;
                    }
            }

        // ---------- Setup Center, phone words ----------
        setHtml("#recovery-panel .recovery-heading p:last-child", "Do step 1 once on this phone. Everything else is optional.");
        setHtml("#recovery-panel .recovery-heading h2", "Everything the Idea Board needs on your phone");

        const githubCard = $("setup-github-title")?.closest(".setup-card");
        if (githubCard)
            {
                const explains = githubCard.querySelectorAll(".setup-explain");
                explains[0] && (explains[0].innerHTML = "The board is shared through the <b>DopeyThaDwarf/Idea-Board</b> GitHub repository, the same one your PC app uses. The phone needs a GitHub key (a \"token\", like a password just for apps) to read and save that one file.");
                explains[1] && (explains[1].innerHTML = "You do this once on this phone. It takes about a minute:");
                explains[2] && explains[2].setAttribute("hidden", "");
                $("setup-git-sign-in")?.closest(".setup-row")?.setAttribute("data-phone-hidden", "");
                setHtml(githubCard.querySelector("ol.setup-steps"), `
                    <li>Tap <b>Open GitHub key page</b> below. GitHub opens (sign in if it asks).</li>
                    <li>In <b>Note</b>, leave the name. In <b>Expiration</b>, pick how long it lasts (<b>No expiration</b> means you never redo this).</li>
                    <li>Leave the <b>repo</b> box ticked. Scroll to the bottom and tap the green <b>Generate token</b> button.</li>
                    <li>Copy the new key (it starts with <code>ghp_</code>). Press and hold it, then tap Copy.</li>
                    <li>Come back to the Idea Board, paste it in the box below and tap <b>Save &amp; test</b>. Green means it works.</li>`);
                const note = githubCard.querySelector(".setup-note");
                note && (note.textContent = "The key is kept only in this phone's app storage. It is only ever sent to GitHub, and it never goes into the app's code or the shared board.");
            }

        const whoCard = $("setup-who-title")?.closest(".setup-card");
        setHtml("#setup-who-title", '<span class="setup-step">2</span> Who is using this phone');
        $("setup-who")?.setAttribute("aria-label", "Who is using this phone");

        // The folder card is for the PC (Review tab, ROADMAP.md): hidden on the phone.
        $("setup-folder-title")?.closest(".setup-card")?.setAttribute("data-phone-hidden", "");
        ["setup-startup", "setup-tray", "setup-autoupdate", "setup-githubupdates"].forEach(id => $(id)?.closest("label")?.setAttribute("data-phone-hidden", ""));
        setHtml("#setup-app-title", '<span class="setup-step">3</span> App options');
        setHtml("#setup-ai-title", '<span class="setup-step">4</span> Where prompts go');
        setHtml("#setup-safety-title", '<span class="setup-step">5</span> Your ideas are safe');
        const checkResult = $("setup-check-updates-result");
        checkResult && (checkResult.textContent = "The phone app updates itself whenever you open it.");

        // Safety card: phone wording and a backup download instead of the PC folders.
        const openBackups = $("setup-open-backups");
        const openSettings = $("setup-open-settings");
        if (openBackups && openSettings)
            {
                openSettings.hidden = true;
                openBackups.textContent = "Download a backup file";
                openBackups.title = "Save every board copy on this phone as one file";
                openBackups.replaceWith(openBackups.cloneNode(true));
                $("setup-open-backups").addEventListener("click", () => window.ideaDesktop.exportBackup());
            }
        const safetyCard = $("setup-safety-title")?.closest(".setup-card");
        const safetyText = safetyCard?.querySelectorAll(".setup-explain")[1];
        safetyText && (safetyText.innerHTML = "Every save keeps a backup and a timestamped copy on this phone, the same as on the PC. Nothing is ever deleted; old copies move to an archive. Use the <b>&#8634;</b> button on the board to roll back to any copy. Your PC keeps its own copies too.");

        // ---------- Install card ----------
        const install = document.createElement("section");
        install.className = "setup-card phone-install-card";
        install.setAttribute("aria-labelledby", "phone-install-title");
        install.innerHTML = `
            <div class="setup-card-head">
                <h3 id="phone-install-title"><span class="setup-step">&#129370;</span> Put the Idea Board on your home screen</h3>
                <span class="setup-pill" data-state="${isStandalone ? "ok" : "off"}">${isStandalone ? "Installed" : "Not yet"}</span>
            </div>
            ${isStandalone
                ? `<p class="setup-explain">You're running the installed app. It opens full screen from your home screen and updates itself.</p>`
                : isIos
                    ? `<ol class="phone-steps">
                           <li>This page must be open in <b>Safari</b>.</li>
                           <li>Tap the <b>Share</b> button (the square with an arrow pointing up).</li>
                           <li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>
                           <li>Open <b>Idea Board</b> from your home screen and do step 1 there. (The home screen app keeps its own sign-in.)</li>
                       </ol>`
                    : `<ol class="phone-steps">
                           <li>Tap <b>Install</b> below, or open Chrome's <b>&#8942;</b> menu and tap <b>Install app</b> (or <b>Add to Home screen</b>).</li>
                           <li>Open <b>Idea Board</b> from your home screen or app drawer and do step 1 there.</li>
                       </ol>
                       <div class="setup-actions"><button type="button" id="phone-install-button" hidden>Install</button></div>`}
            <p class="setup-note">Free, no app store, no account besides GitHub. It works offline too: changes wait on the phone and sync when you're back online.</p>`;
        const heading = document.querySelector("#recovery-panel .recovery-heading");
        heading?.after(install);

        let installPrompt = null;
        window.addEventListener("beforeinstallprompt", event =>
            {
                event.preventDefault();
                installPrompt = event;
                const button = $("phone-install-button");
                button && (button.hidden = false);
            });
        document.addEventListener("click", async event =>
            {
                if (event.target?.id === "phone-install-button" && installPrompt)
                    {
                        installPrompt.prompt();
                        await installPrompt.userChoice.catch(() => null);
                        installPrompt = null;
                        event.target.hidden = true;
                    }
            });

        // ---------- PC-only header buttons ----------
        ["open-roadmap"].forEach(id => $(id)?.setAttribute("data-phone-hidden", ""));
        document.querySelector('.tab[data-tab="review"]')?.setAttribute("data-phone-hidden", "");

        // ---------- the selected tab scrolls into view in the sideways tab bar ----------
        const tabs = document.querySelector("nav.tabs");
        new MutationObserver(() =>
            {
                tabs?.querySelector(".tab.is-selected")?.scrollIntoView({block: "nearest", inline: "center", behavior: "smooth"});
            }).observe(tabs, {subtree: true, attributes: true, attributeFilter: ["class"]});
        setTimeout(() => tabs?.querySelector(".tab.is-selected")?.scrollIntoView({block: "nearest", inline: "center"}), 300);


        // ---------- service worker: works offline and updates itself ----------
        if ("serviceWorker" in navigator)
            {
                navigator.serviceWorker.register("sw.js").catch(error => console.warn("Idea Board offline mode is off:", error));
                let reloaded = false;
                navigator.serviceWorker.addEventListener("controllerchange", () =>
                    {
                        // A new version took over: reload once so the screen matches it, unless you're typing.
                        const typing = document.activeElement && /input|textarea|select/i.test(document.activeElement.tagName) && document.activeElement.value;
                        if (!reloaded && !typing)
                            {
                                reloaded = true;
                                window.location.reload();
                            }
                    });
            }
    })();
