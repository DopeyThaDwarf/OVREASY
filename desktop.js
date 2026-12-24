// Desktop-only parts of the screen: Setup Center, snapshot picker, update prompt and version badge.
(function ()
    {
        const desktop = window.ideaDesktop;
        const $ = id => document.getElementById(id);
        let info = null;
        let firstContext = true;

        // ---------- Whiteboard button: asks Claude to refresh the OVREasy roadmap whiteboard both ways ----------
        // Gourds' and Dopey's board changes go onto the whiteboard, and ideas typed on the whiteboard come back here.
        const WHITEBOARD_URL = "https://claude.ai/artifact/HCuVtF7UEjTnVmaNLr3FnV";
        const WHITEBOARD_PROMPT = `Refresh my OVREasy Roadmap whiteboard (${WHITEBOARD_URL}). Ask Prompt Cowboy to run my OVREasy roadmap whiteboard prompt as a refresh: copy new Idea Board changes from GitHub DopeyThaDwarf/Idea-Board .ovreasy/ideas.json onto the board, and send any waiting items from the board's Add to Idea Board box into the Idea Board.`;
        const refreshButton = $("refresh");
        const boardLocation = $("board-location");

        if (boardLocation)
            {
                boardLocation.title = "Your board lives in the DopeyThaDwarf/Idea-Board repository on GitHub (.ovreasy/ideas.json), the same file the VS Code board and the phone app use.";
            }

        if (refreshButton && !$("refresh-whiteboard"))
            {
                const whiteboard = document.createElement("button");
                whiteboard.id = "refresh-whiteboard";
                whiteboard.type = "button";
                whiteboard.className = "icon-button";
                whiteboard.title = "Refresh the OVREasy roadmap whiteboard with Claude (board changes go to the whiteboard, whiteboard ideas come back here)";
                whiteboard.setAttribute("aria-label", "Refresh the roadmap whiteboard with Claude");
                whiteboard.textContent = "\u{1F5FA}";
                whiteboard.addEventListener("click", () =>
                    {
                        desktop.openUrl(`https://claude.ai/new?q=${encodeURIComponent(WHITEBOARD_PROMPT)}`);
                        window.eggSounds?.play("whoosh");
                        const notice = $("notice");

                        if (notice)
                            {
                                notice.textContent = "Opened Claude to refresh the whiteboard. Ideas you add there show up here after it runs.";
                            }
                    });
                refreshButton.before(whiteboard);
            }

        // ---------- toast: a message that is always seen (the board's own notice line can be hidden) ----------
        function toast(text, isError = false, detail = "")
            {
                let box = $("desktop-toast");

                if (!box)
                    {
                        box = document.createElement("div");
                        box.id = "desktop-toast";
                        box.className = "desktop-toast";
                        box.setAttribute("role", "status");
                        box.setAttribute("aria-live", "polite");
                        document.body.append(box);
                    }

                box.textContent = text;

                if (detail)
                    {
                        const more = document.createElement("pre");
                        more.className = "desktop-toast-detail";
                        more.textContent = detail;
                        const hint = document.createElement("div");
                        hint.className = "desktop-toast-hint";
                        hint.textContent = "Take a screenshot of this for Dopey. Click to close.";
                        box.append(more, hint);
                    }

                box.classList.toggle("is-error", isError);
                box.classList.add("is-shown");
                clearTimeout(toast.timer);

                // Problems stay on screen until clicked, so they can be screenshotted.
                if (!isError)
                    {
                        toast.timer = setTimeout(() => box.classList.remove("is-shown"), 7000);
                    }

                box.onclick = () => box.classList.remove("is-shown");
            }
        window.ideaBoardToast = toast;   // ui/drafts.js uses this message box

        // ---------- Update button: one click checks, downloads and installs the newest version ----------
        if (refreshButton && !$("update-app") && desktop.updateOneClick)
            {
                const update = document.createElement("button");
                update.id = "update-app";
                update.type = "button";
                update.className = "icon-button update-button";
                update.title = "Update OVREasy Idea Board: gets the newest version from GitHub and restarts. Your ideas are kept.";
                update.setAttribute("aria-label", "Update the app");
                update.textContent = "\u2B06";
                update.addEventListener("click", async () =>
                    {
                        const say = (text, isError = false) => toast(text, isError);
                        update.disabled = true;
                        update.classList.add("is-busy");
                        say("Looking for a newer Idea Board...");

                        try
                            {
                                const result = await desktop.updateOneClick();
                                const messages = {
                                    installing: `Updating to ${result.version}. The app closes and reopens in a few seconds. Your ideas are kept.`,
                                    current: `You're up to date on version ${result.current}.`,
                                    "no-key": "Sign in to GitHub in Setup first, then Update can fetch new versions.",
                                    off: `You're on version ${result.current}.`,
                                    busy: "Already checking. Try again in a few seconds.",
                                    error: `Couldn't reach GitHub right now. ${result.message || "Try again in a minute."}`
                                };
                                say(messages[result?.state] || messages.error, ["error", "no-key"].includes(result?.state));
                                window.eggSounds?.play(result?.state === "installing" ? "chime" : result?.state === "current" ? "pop" : "wobble");
                            }
                        catch (error)
                            {
                                say(`Couldn't update right now. ${error.message || ""}`.trim());
                            }
                        finally
                            {
                                update.disabled = false;
                                update.classList.remove("is-busy");
                            }
                    });
                refreshButton.parentElement.prepend(update);
                // Glows when a newer version is waiting.
                desktop.onUpdate(data =>
                    {
                        update.classList.add("has-update");
                        update.title = `Version ${data.version} is ready. Click to update now. Your ideas are kept.`;
                    });
            }

        // ---------- Play button: starts the OVREasy game server if needed and opens the game ----------
        if (refreshButton && !$("play-game") && desktop.playGame)
            {
                const play = document.createElement("button");
                play.id = "play-game";
                play.type = "button";
                play.className = "icon-button play-button";
                play.title = "Play OVREasy together: joins your partner if they are hosting, otherwise hosts the game here and lets them join over the internet";
                play.setAttribute("aria-label", "Play OVREasy");
                play.textContent = "\u25B6";
                const say = (text, isError = false) => toast(text, isError);
                const playOvreasy = async () =>
                    {
                        play.disabled = true;
                        play.classList.add("is-starting");
                        say("Cracking the game open... starting the OVREasy server.");
                        window.eggSounds?.play("crack");

                        try
                            {
                                const result = await desktop.playGame();
                                const partner = result?.partner || "your partner";
                                const gone = result?.partnerGone ? `${result.partnerGone}'s game wasn't answering, so you're hosting instead. ` : "";
                                // Where the game is: the browser normally jumps to the front; if Windows kept it behind, say where to look.
                                const opened = result?.browserOpened === false
                                    ? "I couldn't open your browser, so open localhost:3000/OVREasy.html in it yourself."
                                    : result?.browserFront === false
                                        ? "The game opened in your browser (click it in the taskbar if it's behind this window)."
                                        : "The game opened in your browser.";
                                const messages = {
                                    joined: `Joined ${result?.host}'s game. ${result?.browserOpened === false ? "I couldn't open your browser: see the Play report for the link." : opened} At the game's menu, pick Join and type ${result?.host}'s room code. Have fun!`,
                                    hosting: `${gone}${result?.fetched ? "Got Dopey's newest game. " : ""}You're hosting${result?.localState === "started" && result?.installed ? " (installed the game's packages first)" : ""}. ${opened} At the game's menu, pick Host and tell ${partner} your room code. ${partner} presses Play in his Idea Board, then joins with that code. Keep this PC on while you play.`,
                                    solo: `${gone}The game is open on this PC, but ${partner} can't join yet.`,
                                    unreachable: `${result?.host} is hosting, but his game didn't answer. Nothing was started here, so you two don't end up in separate games. Ask ${result?.host} to press Play again, then press Play here. To host it yourself instead, just press Play again now.`,
                                    "no-folder": `${gone}There's no OVREasy game on this PC, and nobody is hosting right now. Ask ${partner} to press Play first, then press Play again to join him. Have the game? Press Play and pick its folder.`,
                                    "wrong-folder": `${gone}There's no OVREasy game in that folder or the folders inside it (the game folder has OVREasy.html in it). Ask ${partner} to press Play first, then press Play again to join him.`,
                                    "fetch-failed": `Couldn't download the game right now (${result?.message || "no connection"}). Check your internet and press Play again.`,
                                    "no-node": "This PC needs Node.js to host the game. I opened the Node.js download page: install the LTS version, restart the Idea Board, then press Play again. (Or ask your partner to press Play first and join him instead.)",
                                    slow: "The game server window opened but the game didn't answer in time. Look at the \"OVREasy game server\" window for a red error.",
                                    error: "Couldn't start Play. Restart the Idea Board and try again."
                                };
                                const good = result?.state === "joined" || result?.state === "hosting";
                                const detail = good ? "" : (result?.checks || []).map(c => `${c.ok ? "\u2714" : "\u2716"} ${c.step}${c.detail ? `: ${c.detail}` : ""}`).join("\n");
                                toast(messages[result?.state] || messages.error, !good, detail);

                                if (["joined", "hosting", "solo"].includes(result?.state))
                                    {
                                        window.eggSounds?.play(good ? "chime" : "wobble");
                                        window.dispatchEvent(new CustomEvent("game-launched", {detail: {state: result.state}}));
                                    }
                            }
                        catch (error)
                            {
                                toast(`Play hit a problem: ${error.message || error}. Restart the Idea Board and try again.`, true);
                            }
                        finally
                            {
                                play.disabled = false;
                                play.classList.remove("is-starting");
                            }
                    };

                // Bad Eggs Online 2: joins your partner's game if they're playing, otherwise hosts it here.
                const playBadEggs = async () =>
                    {
                        play.disabled = true;
                        play.classList.add("is-starting");
                        say("Cracking open Bad Eggs...");
                        window.eggSounds?.play("crack");

                        try
                            {
                                const result = await desktop.playBadEggs();
                                const partner = result?.partner || "your partner";
                                const gone = result?.partnerGone ? `${result.partnerGone}'s Bad Eggs wasn't answering, so you're hosting instead. ` : "";
                                const messages = {
                                    joined: result?.already
                                        ? `You're already connected to ${result?.host}. Look for the Bad Eggs window.`
                                        : result?.connected === false
                                            ? `Bad Eggs opened, but it hasn't connected to ${result?.host} yet. Give it a minute. If the title bar still doesn't say ${result?.host} is connected, close Bad Eggs and press Play again.`
                                            : `Bad Eggs is open and connected to ${result?.host}. Sign in as normal; when ${result?.host} creates a game, you join it by yourself.`,
                                    unreachable: `${result?.host} is hosting Bad Eggs, but his game didn't answer. Nothing was started here, so you two don't end up in separate games. Ask ${result?.host} to press Play again, then press Play here. To host it yourself instead, just press Play again now.`,
                                    hosting: result?.already
                                        ? `You're already hosting Bad Eggs. ${partner} presses Play, picks Bad Eggs, and joins you.`
                                        : `${gone}Bad Eggs is open and waiting for ${partner}. ${partner} presses Play and picks Bad Eggs. When the title bar says he's connected, create a game: he joins it by himself and bots fill the empty seats. Keep the game open while you play (it's the server for both of you).`,
                                    solo: `${gone}Bad Eggs is open, but ${partner} can't join this time. See the Play report for why.`,
                                    "no-game": `There's no Bad Eggs on this PC yet, and Dopey hasn't shared it. Ask Dopey to press Share, then press Play again.`,
                                    "fetch-failed": `Couldn't download Bad Eggs right now (${result?.message || "no connection"}). Check your internet and press Play again.`,
                                    error: "Couldn't start Bad Eggs. Restart the Idea Board and try again."
                                };
                                const good = (result?.state === "joined" && result?.connected !== false) || result?.state === "hosting";
                                const detail = good ? "" : (result?.checks || []).map(c => `${c.ok ? "\u2714" : "\u2716"} ${c.step}${c.detail ? `: ${c.detail}` : ""}`).join("\n");
                                toast(messages[result?.state] || messages.error, !good, detail);
                                window.eggSounds?.play(good ? "chime" : "wobble");
                            }
                        catch (error)
                            {
                                toast(`Play hit a problem: ${error.message || error}. Restart the Idea Board and try again.`, true);
                            }
                        finally
                            {
                                play.disabled = false;
                                play.classList.remove("is-starting");
                            }
                    };

                // Play asks which game: a small menu under the button.
                const menu = document.createElement("div");
                menu.className = "play-chooser";
                menu.setAttribute("role", "menu");
                menu.hidden = true;
                const choice = (label, hint, run) =>
                    {
                        const item = document.createElement("button");
                        item.type = "button";
                        item.setAttribute("role", "menuitem");
                        item.className = "play-chooser-item";
                        const strong = document.createElement("strong");
                        strong.textContent = label;
                        const small = document.createElement("small");
                        small.textContent = hint;
                        item.append(strong, small);
                        item.addEventListener("click", () => { menu.hidden = true; run(); });
                        return item;
                    };
                menu.append(
                    choice("Play OVREasy", "Host or join in your browser", playOvreasy),
                    desktop.playBadEggs ? choice("Play Bad Eggs", "Bad Eggs Online 2 with your partner", playBadEggs) : "");
                document.body.append(menu);
                const closeMenu = () => { menu.hidden = true; };
                play.title = "Play: pick OVREasy or Bad Eggs. Joins your partner if they're playing, otherwise hosts here so they can join over the internet";
                play.setAttribute("aria-label", "Play OVREasy or Bad Eggs");
                play.setAttribute("aria-haspopup", "menu");
                play.addEventListener("click", event =>
                    {
                        event.stopPropagation();

                        if (!desktop.playBadEggs)
                            {
                                playOvreasy();
                                return;
                            }

                        if (!menu.hidden)
                            {
                                closeMenu();
                                return;
                            }

                        const box = play.getBoundingClientRect();
                        menu.style.top = `${Math.round(box.bottom + 6)}px`;
                        menu.style.left = `${Math.round(Math.max(8, box.left))}px`;
                        menu.hidden = false;
                        menu.querySelector("button")?.focus();
                    });
                document.addEventListener("click", event => { if (!menu.contains(event.target)) closeMenu(); });
                document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
                refreshButton.parentElement.prepend(play);
                desktop.onPlayProgress?.(data => toast(data?.text || ""));
            }

        // ---------- Share button (only on the PC that has the game and builds the app): posts the game privately for Gourds' Play ----------
        if (refreshButton && !$("share-game") && desktop.shareGame && desktop.gameShareInfo)
            {
                desktop.gameShareInfo().then(info =>
                    {
                        if (!info?.canShare || $("share-game"))
                            {
                                return;
                            }

                        const share = document.createElement("button");
                        share.id = "share-game";
                        share.type = "button";
                        share.className = "icon-button share-button";
                        const titled = when => { share.title = `Share the game with Gourds: packs your OVREasy game (no node_modules) and posts it privately on GitHub. His Play button downloads it.${when ? ` Last shared ${new Date(when).toLocaleString()}.` : ""}`; };
                        titled(info.sharedAt);
                        share.setAttribute("aria-label", "Share the game with Gourds");
                        const icon = document.createElement("span");
                        icon.className = "desktop-header-icon";
                        icon.textContent = "\u{1F95A}";
                        const text = document.createElement("span");
                        text.className = "desktop-header-label";
                        text.textContent = "Share";
                        share.append(icon, text);
                        share.classList.add("desktop-labelled");
                        share.addEventListener("click", async () =>
                            {
                                share.disabled = true;
                                share.classList.add("is-busy");
                                toast("Packing up the game for Gourds...");

                                try
                                    {
                                        const result = await desktop.shareGame();
                                        const mb = Math.max(1, Math.round((result?.size || 0) / 1048576));
                                        const messages = {
                                            shared: `Shared the game (${mb} MB)${result?.badEggs?.state === "shared" ? ` and Bad Eggs with ${result.badEggs.account}'s account (${Math.max(1, Math.round((result.badEggs.size || 0) / 1048576))} MB)` : result?.badEggs && result.badEggs.state !== "no-folder" ? `, but Bad Eggs didn't go up (${result.badEggs.message || result.badEggs.state})` : ""}. Next time Gourds presses Play, it downloads this copy. Press Share again whenever the game changes.`,
                                            "no-key": "Sign in to GitHub in Setup first, then Share can post the game.",
                                            "no-folder": "Couldn't find your OVREasy game (the folder with OVREasy.html). Pick your OVREasy folder in Setup, then press Share again.",
                                            error: `Couldn't share the game. ${result?.message || "Try again in a minute."}`
                                        };
                                        toast(messages[result?.state] || messages.error, result?.state !== "shared");
                                        window.eggSounds?.play(result?.state === "shared" ? "chime" : "wobble");

                                        if (result?.state === "shared")
                                            {
                                                titled(new Date().toISOString());
                                            }
                                    }
                                finally
                                    {
                                        share.disabled = false;
                                        share.classList.remove("is-busy");
                                    }
                            });
                        ($("play-game") || refreshButton).after(share);
                    });
            }

        // ---------- header buttons get a word under the icon (the window is wide enough) ----------
        const HEADER_LABELS = {
            "play-game": "Play",
            "update-app": "Update",
            "refresh-whiteboard": "Whiteboard",
            "toggle-idea-lab": "Idea Lab",
            "undo": "Undo",
            "recover-missing": "Recover",
            "restore-snapshot": "Roll back",
            "copy-board": "Copy all",
            "open-roadmap": "Roadmap",
            "refresh": "Refresh"
        };
        Object.entries(HEADER_LABELS).forEach(([id, label]) =>
            {
                const button = $(id);

                if (button && !button.querySelector(".desktop-header-label"))
                    {
                        const icon = document.createElement("span");
                        icon.className = "desktop-header-icon";
                        icon.textContent = button.textContent;
                        const text = document.createElement("span");
                        text.className = "desktop-header-label";
                        text.textContent = label;
                        button.textContent = "";
                        button.append(icon, text);
                        button.classList.add("desktop-labelled");
                    }
            });

        // ---------- version badge (always the real installed version) ----------
        function showVersion(version)
            {
                $("desktop-version-badge").textContent = `v${version}`;
                $("desktop-version-badge").setAttribute("aria-label", `Version ${version}. Click to check for updates`);
                const result = $("setup-check-updates-result");

                if (result && !result.dataset.checked)
                    {
                        result.textContent = `You're on version ${version}. Updates also arrive by themselves.`;
                    }
                $("setup-version").textContent = `OVREasy Idea Board v${version}`;
            }

        // ---------- Setup Center ----------
        function setPill(id, state, text)
            {
                const pill = $(id);
                pill.dataset.state = state;
                pill.textContent = text;
            }

        function renderInfo()
            {
                if (!info)
                    {
                        return;
                    }

                showVersion(info.version);
                $("setup-who").value = info.collaboratorName || "Auto";
                setPill("setup-who-status", "ok", info.collaboratorName === "Auto" ? "Automatic" : info.collaboratorName);
                $("setup-folder-path").textContent = info.projectFolder || "Not chosen";
                setPill("setup-folder-status", info.projectFolder ? "ok" : "off", info.projectFolder ? "Set" : "Not set");
                $("setup-startup").checked = info.startup;
                $("setup-tray").checked = info.closeToTray;
                $("setup-notify").checked = info.notifyPartner;
                $("setup-autosync").checked = info.autoSync;
                $("setup-autoupdate").checked = info.autoUpdate;
                $("setup-githubupdates").checked = info.githubUpdates;
                $("setup-githubupdates-status").hidden = !info.githubUpdateStatus;
                $("setup-githubupdates-status").textContent = info.githubUpdateStatus ? `Last check: ${info.githubUpdateStatus}.` : "";
                $("setup-prompt-target").value = info.promptTarget || "Claude";
                $("setup-remove-token").hidden = !info.hasToken;

                // Once GitHub works, the sign-in steps fold away so Setup is short; they open again with one click.
                const connectSteps = $("setup-connect-steps");

                const keyState = info.hasToken ? "saved" : "missing";
                if (connectSteps && connectSteps.dataset.keyState !== keyState)
                    {
                        connectSteps.open = !info.hasToken;
                        connectSteps.dataset.keyState = keyState;
                    }
                $("setup-test-again").hidden = !info.hasToken;

                const imported = info.importResult;
                $("setup-import").textContent = imported?.imported
                    ? `Brought over ${imported.ideas} ideas and ${imported.history} history copies from the VS Code extension on ${new Date(imported.at).toLocaleDateString([], {dateStyle: "medium"})}. The original files in your OVREasy folder were not changed.`
                    : "This PC's board copy is kept in your OVREasy Idea Board settings folder.";
            }

        function showConnection(result)
            {
                const box = $("setup-github-result");

                if (result.ok)
                    {
                        setPill("setup-github-status", "ok", "Working");
                        box.dataset.state = "ok";
                        box.textContent = `Connected as ${result.login}${result.collaborator === "Dopey" || result.collaborator === "Gourds" ? ` (${result.collaborator})` : ""}. The shared board on ${info?.repo || "GitHub"} can be read and saved.`;

                        if (result.collaborator !== "Dopey" && result.collaborator !== "Gourds")
                            {
                                box.textContent += ` This GitHub name isn't recognized as Dopey or Gourds, so pick who you are in step 2.`;
                            }
                    }
                else
                    {
                        setPill("setup-github-status", info?.hasToken ? "bad" : "off", info?.hasToken ? "Not working" : "Not connected");
                        box.dataset.state = info?.hasToken ? "bad" : "";
                        box.textContent = info?.hasToken ? `Problem: ${result.error}` : "Not connected yet. Ideas you add are kept on this device and shared once you connect.";
                    }
            }

        desktop.onInfoChanged?.(() => refreshInfo());

        async function refreshInfo()
            {
                info = await desktop.info();
                renderInfo();
                return info;
            }

        async function testAgain()
            {
                setPill("setup-github-status", "checking", "Checking...");
                showConnection(await desktop.testConnection());
            }

        $("setup-open-token-page").addEventListener("click", () => desktop.openUrl(info?.tokenUrl || "https://github.com/settings/tokens/new?scopes=repo&description=OVREasy%20Idea%20Board"));
        $("setup-save-token").addEventListener("click", async () =>
            {
                const token = $("setup-token").value.trim();
                const box = $("setup-github-result");

                if (!token)
                    {
                        box.dataset.state = "bad";
                        box.textContent = "Paste the GitHub key into the box first.";
                        return;
                    }

                $("setup-save-token").disabled = true;
                setPill("setup-github-status", "checking", "Testing...");
                box.dataset.state = "";
                box.textContent = "Testing the key with GitHub...";
                const result = await desktop.saveToken(token);
                $("setup-save-token").disabled = false;

                if (result.ok)
                    {
                        $("setup-token").value = "";
                    }

                await refreshInfo();

                if (!result.ok)
                    {
                        // The pill shows the connection that still works (the old key), so an automatic re-test can't wipe this message.
                        setPill("setup-github-status", info?.hasToken ? "ok" : "bad", info?.hasToken ? "Working (old key)" : "Not connected");
                        box.dataset.state = "bad";
                        // GitHub's "bad credentials" text talks about the saved key; here the person just pasted a new one.
                        const why = /did not accept the saved key|bad credentials|401/i.test(result.error || "")
                            ? "GitHub didn't accept it. Copy the whole key again (it starts with ghp_) and paste it here."
                            : result.error;
                        box.textContent = `That key didn't work, so it wasn't saved.${info?.hasToken ? " Your old connection still works." : ""} ${why}`;
                        return;
                    }

                showConnection(result);
            });
        $("setup-git-sign-in").addEventListener("click", async () =>
            {
                const box = $("setup-github-result");
                $("setup-git-sign-in").disabled = true;
                setPill("setup-github-status", "checking", "Signing in...");
                box.dataset.state = "";
                box.textContent = "Signing in with GitHub. If a GitHub window opens, finish signing in there...";
                const result = await desktop.gitSignIn();
                $("setup-git-sign-in").disabled = false;
                await refreshInfo();

                if (!result.ok)
                    {
                        setPill("setup-github-status", info?.hasToken ? "ok" : "bad", info?.hasToken ? "Working" : "Not connected");
                        box.dataset.state = "bad";
                        box.textContent = result.error;
                        return;
                    }

                showConnection(result);
            });
        $("setup-prompt-target").addEventListener("change", async event =>
            {
                info = await desktop.setSetting("promptTarget", event.target.value);
                renderInfo();
            });
        $("setup-token").addEventListener("keydown", event =>
            {
                if (event.key === "Enter")
                    {
                        $("setup-save-token").click();
                    }
            });
        $("setup-test-again").addEventListener("click", testAgain);
        $("setup-remove-token").addEventListener("click", async () =>
            {
                info = await desktop.removeToken();
                renderInfo();
                showConnection({ok: false});
            });
        $("setup-who").addEventListener("change", async event =>
            {
                info = await desktop.setSetting("collaboratorName", event.target.value);
                renderInfo();
            });
        $("setup-choose-folder").addEventListener("click", async () =>
            {
                info = await desktop.chooseFolder();
                renderInfo();
            });
        [["setup-startup", "startup"], ["setup-tray", "closeToTray"], ["setup-notify", "notifyPartner"], ["setup-autosync", "autoSync"], ["setup-autoupdate", "autoUpdate"], ["setup-githubupdates", "githubUpdates"]].forEach(([id, key]) =>
            {
                $(id).addEventListener("change", async event =>
                    {
                        info = await desktop.setSetting(key, event.target.checked);
                        renderInfo();
                    });
            });
        $("setup-open-backups").addEventListener("click", () => desktop.openFolder("backups"));
        $("setup-open-settings").addEventListener("click", () => desktop.openFolder("settings"));

        // ---------- snapshot picker (replaces VS Code's pick list) ----------
        const snapshotDialog = $("desktop-snapshot-dialog");
        const snapshotList = $("desktop-snapshot-list");
        const restoreButton = $("desktop-snapshot-restore");
        let chosenSnapshot = null;

        function escapeText(value)
            {
                const span = document.createElement("span");
                span.textContent = String(value ?? "");
                return span.innerHTML;
            }

        function showSnapshots(snapshots)
            {
                chosenSnapshot = null;
                restoreButton.disabled = true;
                restoreButton.textContent = "Restore this snapshot";
                snapshotList.innerHTML = snapshots.length
                    ? snapshots.map(item => `<button type="button" class="desktop-snapshot" data-name="${escapeText(item.name)}" role="option" aria-selected="false"><b>${escapeText(item.label)}</b><small>${item.ideas ?? "?"} ideas${item.imported ? " · brought over from VS Code" : ""}${item.beforeRollback ? " · your board just before a roll back" : ""}${item.archived ? " · older copy" : ""}</small>${item.change ? `<span class="desktop-snapshot-change">${escapeText(item.change)}</span>` : ""}</button>`).join("")
                    : `<p class="empty">No snapshots yet. One is made every time the board changes.</p>`;

                if (!snapshotDialog.open)
                    {
                        snapshotDialog.showModal();
                    }
            }

        snapshotList.addEventListener("click", event =>
            {
                const button = event.target.closest(".desktop-snapshot");

                if (!button)
                    {
                        return;
                    }

                snapshotList.querySelectorAll(".desktop-snapshot").forEach(item => item.setAttribute("aria-selected", String(item === button)));
                chosenSnapshot = button.dataset.name;
                restoreButton.disabled = false;
                restoreButton.textContent = `Restore ${button.querySelector("b").textContent}`;
            });
        $("desktop-snapshot-cancel").addEventListener("click", () => snapshotDialog.close());
        restoreButton.addEventListener("click", () =>
            {
                if (chosenSnapshot)
                    {
                        window.ideaBoardHost.send({type: "restoreSnapshotChoice", name: chosenSnapshot});
                        snapshotDialog.close();
                    }
            });

        // ---------- messages from the app ----------
        function handleMessage(message)
            {

                if (message?.type === "desktopSnapshotList")
                    {
                        showSnapshots(message.snapshots || []);
                    }
                else if (message?.type === "recoveryContext" && firstContext)
                    {
                        firstContext = false;
                        refreshInfo().then(current =>
                            {
                                // Connected PCs open straight on the Overview, like the extension did.
                                if (current.hasToken && typeof window.switchTab === "function")
                                    {
                                        // After a crash the screen comes back on the tab that was open.
                                        window.switchTab(current.afterCrash && window.ideaBoardLastTab?.() || "pulse");
                                    }
                                else if (typeof window.switchTab === "function")
                                    {
                                        // still load this PC's copy of the board in the background
                                        window.ideaBoardHost.send({type: "requestPlanning"});
                                    }
                            });
                        testAgain();
                    }
                else if (message?.type === "syncState" && message.status === "synced" && $("setup-github-status").dataset.state !== "ok" && info?.hasToken)
                    {
                        testAgain();
                    }
            }

        const early = window.__ideaBoardEarly || [];
        window.__ideaBoardEarly = null;
        early.forEach(handleMessage);
        window.addEventListener("message", event => handleMessage(event.data));

        // ---------- update prompt with countdown ----------
        const updateDialog = $("desktop-update-dialog");
        let countdownTimer = null;

        desktop.onUpdate(data =>
            {
                $("desktop-update-version").textContent = data.version;
                clearInterval(countdownTimer);

                // A game is being played through this PC: no dialog and no countdown. The Update button glows, and the
                // normal prompt comes back once hosting ends.
                if (data.mode === "held")
                    {
                        if (updateDialog.open)
                            {
                                updateDialog.close();
                            }

                        return;
                    }

                if (data.mode === "countdown")
                    {
                        let left = data.seconds || 60;
                        const tick = () =>
                            {
                                $("desktop-update-countdown").textContent = `Updating in ${left} second${left === 1 ? "" : "s"}...`;

                                if (left <= 0)
                                    {
                                        clearInterval(countdownTimer);
                                        desktop.updateNow();
                                    }
                                left -= 1;
                            };
                        tick();
                        countdownTimer = setInterval(tick, 1000);
                    }
                else
                    {
                        $("desktop-update-countdown").textContent = "Click Update when you're ready.";
                    }

                if (!updateDialog.open)
                    {
                        updateDialog.showModal();
                    }
            });
        $("desktop-update-now").addEventListener("click", () =>
            {
                clearInterval(countdownTimer);
                $("desktop-update-countdown").textContent = "Updating now. The app will reopen in a few seconds...";
                desktop.updateNow();
            });
        $("desktop-update-later").addEventListener("click", () =>
            {
                clearInterval(countdownTimer);
                desktop.updateLater();
                updateDialog.close();
            });
        updateDialog.addEventListener("cancel", event =>
            {
                event.preventDefault();
                $("desktop-update-later").click();
            });

        // ---------- one-click "Check for updates" (Setup button and the version in the corner) ----------
        let checking = false;

        async function checkUpdates()
            {
                if (checking)
                    {
                        return;
                    }

                checking = true;
                const button = $("setup-check-updates");
                const result = $("setup-check-updates-result");
                button.disabled = true;
                button.textContent = "Checking...";
                result.textContent = "Looking for a newer version...";
                result.dataset.checked = "true";

                try
                    {
                        const outcome = await desktop.checkUpdates();
                        const messages = {
                            found: `Version ${outcome.version} is ready. Press Update & Restart in the box that opened.`,
                            current: `You're up to date on version ${outcome.current}.`,
                            "no-key": "Connect GitHub in step 1 first, then updates can come through GitHub.",
                            busy: "Already checking. Try again in a few seconds.",
                            error: `Couldn't check right now. ${outcome.message || "Try again in a minute."}`
                        };
                        result.textContent = messages[outcome.state] || `You're on version ${outcome.current}.`;
                        window.eggSounds?.play(outcome.state === "found" ? "chime" : outcome.state === "current" ? "pop" : "wobble");
                    }
                catch (error)
                    {
                        result.textContent = `Couldn't check right now. ${error.message || ""}`.trim();
                    }
                finally
                    {
                        checking = false;
                        button.disabled = false;
                        button.textContent = "Check for updates";
                    }
            }

        $("setup-check-updates").addEventListener("click", checkUpdates);
        $("desktop-version-badge").addEventListener("click", () =>
            {
                checkUpdates();
                $("setup-check-updates-result").textContent = "Looking for a newer version...";
            });

        refreshInfo();
    })();

// Pop-out guides: a little whoosh when one pops out, a chime when one is finished.
window.addEventListener("guide-opened", () => window.eggSounds?.play("whoosh"));
window.addEventListener("guide-done", () => window.eggSounds?.play("chime"));
