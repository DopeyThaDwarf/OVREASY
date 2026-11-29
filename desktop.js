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

        // ---------- header buttons get a word under the icon (the window is wide enough) ----------
        const HEADER_LABELS = {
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
                        box.textContent = info?.hasToken ? `Problem: ${result.error}` : "Not connected yet. Ideas you add are kept on this PC and shared once you connect.";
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
                                        window.switchTab("pulse");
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
