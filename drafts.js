// Unfinished text: keeps what is being typed (a new idea, an edit, a debate reply) on this PC, so an update,
// a restart or a crash of the screen can't lose it. Sending, saving or cancelling clears it.
(function ()
    {
        const KEY = "ib.drafts.v1";
        const TAB_KEY = "ib.lastTab";
        const $ = id => document.getElementById(id);
        const capture = {title: $("capture-title"), details: $("capture-details"), category: $("capture-category"), destination: $("capture-destination")};
        const editor = {dialog: $("editor"), id: $("editor-id"), title: $("editor-title"), details: $("editor-details")};
        const debate = {dialog: $("debate-dialog"), id: $("debate-idea-id"), message: $("debate-message")};
        let opened = null;      // the text the editor opened with, to tell a real change from a look
        // In VS Code the board keeps its notes with VS Code's own memory; the app and the phone use the page's storage.
        const vsCode = !window.ideaBoardHost && typeof vscode !== "undefined" ? vscode : null;
        const say = text => (window.ideaBoardToast || window.showNotice)?.(text);

        function read()
            {
                try
                    {
                        return (vsCode ? vsCode.getState()?.drafts : JSON.parse(localStorage.getItem(KEY) || "{}")) || {};
                    }
                catch
                    {
                        return {};
                    }
            }

        function write(part, value)
            {
                try
                    {
                        const all = {...read()};

                        if (value)
                            {
                                all[part] = value;
                            }
                        else
                            {
                                delete all[part];
                            }

                        if (vsCode)
                            {
                                vsCode.setState({...(vsCode.getState() || {}), drafts: all});
                            }
                        else
                            {
                                localStorage.setItem(KEY, JSON.stringify(all));
                            }
                    }
                catch
                    {
                    }
            }

        // ---------- the tab that is open (used only after a crash; a normal start opens on the Overview) ----------
        window.ideaBoardLastTab = () =>
            {
                try
                    {
                        return localStorage.getItem(TAB_KEY) || "";
                    }
                catch
                    {
                        return "";
                    }
            };

        document.addEventListener("click", () => setTimeout(() =>
            {
                try
                    {
                        localStorage.setItem(TAB_KEY, document.querySelector(".tab.is-selected")?.dataset.tab || "");
                    }
                catch
                    {
                    }
            }, 0), true);

        // ---------- a new idea ----------
        function keepCapture()
            {
                const typed = capture.title.value.trim() || capture.details.value.trim();
                write("capture", typed ? {title: capture.title.value, details: capture.details.value, category: capture.category.value, destination: capture.destination.value} : null);
            }

        [capture.title, capture.details].forEach(field => field?.addEventListener("input", keepCapture));
        [capture.category, capture.destination].forEach(field => field?.addEventListener("change", keepCapture));
        // The board empties the boxes itself when the idea is added, so look again right after.
        $("capture-form")?.addEventListener("submit", () => setTimeout(keepCapture, 0));

        // ---------- an edit ----------
        function keepEdit()
            {
                const changed = opened && (editor.title.value !== opened.title || editor.details.value !== opened.details);
                write("edit", changed ? {id: editor.id.value, title: editor.title.value, details: editor.details.value, was: opened} : null);
            }

        function editorOpened()
            {
                opened = {title: editor.title.value, details: editor.details.value};
                const draft = read().edit;

                if (!draft || draft.id !== editor.id.value)
                    {
                        return;
                    }

                if (draft.was?.title === opened.title && draft.was?.details === opened.details)
                    {
                        editor.title.value = draft.title;
                        editor.details.value = draft.details;
                        say("Your unsaved changes to this idea are back. Save to keep them, or Cancel to drop them.");
                    }
                else
                    {
                        // Someone changed the idea since. Keep their words and put the unsaved ones underneath.
                        editor.details.value = `${opened.details}\n\n[My unsaved text]\n${draft.title !== opened.title ? `${draft.title}\n` : ""}${draft.details}`.trim();
                        say("This idea changed since you were editing it. Your unsaved text is at the end of the notes.");
                    }
                keepEdit();
            }

        [editor.title, editor.details].forEach(field => field?.addEventListener("input", keepEdit));

        // ---------- a debate reply (one per debate, kept until it is sent) ----------
        function debateOpened()
            {
                const draft = read().debates?.[debate.id.value] || "";

                if (debate.message.disabled || debate.message.value === draft)
                    {
                        return;
                    }

                // The box is shared by every debate, so it must never show words typed for another one.
                debate.message.value = draft;

                if (draft)
                    {
                        say("Your unfinished reply is back.");
                    }
            }

        function keepDebate()
            {
                const all = {...read().debates};
                delete all[debate.id.value];

                if (debate.message.value.trim())
                    {
                        all[debate.id.value] = debate.message.value;
                    }
                write("debates", Object.keys(all).length ? all : null);
            }

        debate.message?.addEventListener("input", keepDebate);
        $("debate-form")?.addEventListener("submit", () => setTimeout(keepDebate, 0));

        // The board opens both dialogs itself; watch for that instead of changing the board's own code.
        function watch(dialog, onOpen)
            {
                if (!dialog)
                    {
                        return;
                    }

                new MutationObserver(() =>
                    {
                        if (dialog.open)
                            {
                                onOpen();
                            }
                    }).observe(dialog, {attributes: true, attributeFilter: ["open"]});
            }
        watch(editor.dialog, editorOpened);
        watch(debate.dialog, debateOpened);
        // Save, Cancel and Escape all close the editor on purpose. A crash or a restart never gets here.
        editor.dialog?.addEventListener("close", () => { opened = null; write("edit", null); });

        // ---------- bring back what was unfinished ----------
        const left = read();

        if (left.capture && !capture.title.value && !capture.details.value)
            {
                capture.title.value = left.capture.title || "";
                capture.details.value = left.capture.details || "";
                capture.title.dispatchEvent(new Event("input", {bubbles: true}));

                [[capture.category, left.capture.category], [capture.destination, left.capture.destination]].forEach(([list, value]) =>
                    {
                        const choose = () =>
                            {
                                const found = [...list.options].some(option => option.value === value);

                                if (found)
                                    {
                                        list.value = value;
                                        list.dispatchEvent(new Event("change", {bubbles: true}));
                                    }
                                return found;
                            };

                        // The board fills in the categories a moment after the page opens.
                        if (value && !choose())
                            {
                                const waiting = new MutationObserver(() => choose() && waiting.disconnect());
                                waiting.observe(list, {childList: true});
                            }
                    });
            }

        // Say it once, not at every start.
        const replies = Object.keys(left.debates || {}).length;
        const waiting = [left.capture && "a new idea on the Ideas tab", left.edit && `an edit to "${left.edit.was?.title || left.edit.title}" (press Edit on that card)`, replies && `${replies === 1 ? "a debate reply" : `${replies} debate replies`} (open the debate)`].filter(Boolean).join(", ");

        if (waiting && waiting !== left.told)
            {
                write("told", waiting);
                setTimeout(() => say(`Unfinished text is still here: ${waiting}.`), 1500);
            }
        else if (!waiting)
            {
                write("told", null);
            }
    })();
