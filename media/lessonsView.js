// Lessons & Logs tab: lists the helper's lessons and logs and shows them as a readable page.
// The files come from the host ({type: "lessons"}); this script only displays them and never changes them.
// Progress (seen and done) is kept on this computer only, in localStorage ib.lessons.*.
(function ()
    {
        const panel = document.getElementById("lessons-panel");

        // The pop-out guide window has no Lessons tab: it only borrows the page renderer.
        window.OVREasyMarkdown = {render: source => renderMarkdown(source)};

        if (!panel)
            {
                return;
            }

        const api = typeof vscode !== "undefined" ? vscode : null;
        const listElement = document.getElementById("lessons-list");
        const readerElement = document.getElementById("lessons-reader");
        const statusElement = document.getElementById("lessons-status");
        const searchElement = document.getElementById("lessons-search");
        const progressElement = document.getElementById("lessons-progress");
        const folderButton = document.getElementById("lessons-open-folder");
        const refreshButton = document.getElementById("lessons-refresh");
        const GROUP_LABELS = {lessons: "Lessons", logs: "Logs"};
        const DONE_KEY = "ib.lessons.done";
        const SEEN_KEY = "ib.lessons.seen";
        const LAST_KEY = "ib.lessons.last";

        let library = {source: "loading", items: []};
        let selectedId = readJson(LAST_KEY, "") || "";
        let query = "";
        let requestedAt = 0;

        function readJson(key, fallback)
            {
                try
                    {
                        const value = localStorage.getItem(key);
                        return value === null ? fallback : JSON.parse(value);
                    }
                catch
                    {
                        return fallback;
                    }
            }

        function writeJson(key, value)
            {
                try
                    {
                        localStorage.setItem(key, JSON.stringify(value));
                    }
                catch
                    {
                    }
            }

        function escape(value)
            {
                return String(value ?? "").replace(/[&<>"']/g, character => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[character]));
            }

        // ---------- Markdown to safe HTML ----------
        // Every piece of text is escaped first; only the tags made here reach the page.
        function inline(text)
            {
                const codes = [];
                let html = escape(text).replace(/`([^`]+)`/g, (match, code) =>
                    {
                        codes.push(code);
                        return `\u0000${codes.length - 1}\u0000`;
                    });
                html = html
                    .replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, (match, label, href) => `<span class="lesson-link" title="${href}">${label}</span>`)
                    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
                    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, "$1<em>$2</em>")
                    .replace(/(^|[\s(])_([^_\s][^_]*?)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
                return html.replace(/\u0000(\d+)\u0000/g, (match, index) => `<code>${codes[Number(index)]}</code>`);
            }

        function splitRow(line)
            {
                const cells = [];
                let current = "";
                let inCode = false;
                const body = line.trim().replace(/^\|/, "").replace(/\|$/, "");

                for (let index = 0; index < body.length; index += 1)
                    {
                        const character = body[index];

                        if (character === "\\" && body[index + 1] === "|")
                            {
                                current += "|";
                                index += 1;
                            }
                        else if (character === "`")
                            {
                                inCode = !inCode;
                                current += character;
                            }
                        else if (character === "|" && !inCode)
                            {
                                cells.push(current.trim());
                                current = "";
                            }
                        else
                            {
                                current += character;
                            }
                    }

                cells.push(current.trim());
                return cells;
            }

        function renderMarkdownList(lines)
            {
                // lines: [{indent, ordered, text}] -> nested lists by indent.
                let html = "";
                const stack = [];

                for (const line of lines)
                    {
                        while (stack.length && line.indent < stack[stack.length - 1].indent)
                            {
                                html += `</li></${stack.pop().tag}>`;
                            }

                        const top = stack[stack.length - 1];

                        if (!top || line.indent > top.indent)
                            {
                                const tag = line.ordered ? "ol" : "ul";
                                html += line.ordered && line.start > 1 ? `<${tag} start="${line.start}">` : `<${tag}>`;
                                stack.push({indent: line.indent, tag});
                            }
                        else
                            {
                                html += "</li>";
                            }

                        const task = /^\[([ xX])\]\s+(.*)$/.exec(line.text);
                        html += task
                            ? `<li class="lesson-task${task[1] === " " ? "" : " is-checked"}"><span class="lesson-check" aria-hidden="true">${task[1] === " " ? "○" : "✓"}</span>${inline(task[2])}`
                            : `<li>${inline(line.text)}`;
                    }

                while (stack.length)
                    {
                        html += `</li></${stack.pop().tag}>`;
                    }

                return html;
            }

        function renderMarkdown(source)
            {
                const lines = String(source || "").replace(/\r\n?/g, "\n").split("\n");
                const headings = [];
                let html = "";
                let paragraph = [];
                let skippedTitle = false;
                let index = 0;

                const flush = () =>
                    {
                        if (paragraph.length)
                            {
                                html += `<p>${paragraph.map(inline).join("<br>")}</p>`;
                                paragraph = [];
                            }
                    };

                while (index < lines.length)
                    {
                        const line = lines[index];
                        const fence = /^\s*(```|~~~)\s*([\w+-]*)/.exec(line);

                        if (fence)
                            {
                                flush();
                                const code = [];
                                index += 1;

                                while (index < lines.length && !lines[index].trim().startsWith(fence[1]))
                                    {
                                        code.push(lines[index]);
                                        index += 1;
                                    }

                                index += 1;
                                const language = fence[2] || "text";
                                html += `<figure class="lesson-code"><figcaption><span>${escape(language)}</span><button type="button" class="lesson-copy" data-lesson-copy title="Copy this code">Copy</button></figcaption><pre><code>${escape(code.join("\n"))}</code></pre></figure>`;
                                continue;
                            }

                        const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);

                        if (heading)
                            {
                                flush();
                                const level = heading[1].length;

                                if (level === 1 && !skippedTitle)
                                    {
                                        skippedTitle = true;
                                    }
                                else
                                    {
                                        const id = `lesson-h-${headings.length + 1}`;
                                        const shown = Math.min(6, Math.max(3, level + 1));

                                        if (level <= 2)
                                            {
                                                headings.push({id, text: heading[2].replace(/[*_`]/g, "")});
                                            }

                                        html += `<h${shown} id="${id}">${inline(heading[2])}</h${shown}>`;
                                    }

                                index += 1;
                                continue;
                            }

                        if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line))
                            {
                                flush();
                                html += "<hr>";
                                index += 1;
                                continue;
                            }

                        if (/^\s*\|/.test(line) && /^\s*\|?\s*:?-{2,}/.test(lines[index + 1] || ""))
                            {
                                flush();
                                const head = splitRow(line);
                                const aligns = splitRow(lines[index + 1]).map(cell => (/^:-+:$/.test(cell) ? "center" : /-+:$/.test(cell) ? "right" : ""));
                                index += 2;
                                const rows = [];

                                while (index < lines.length && /^\s*\|/.test(lines[index]))
                                    {
                                        rows.push(splitRow(lines[index]));
                                        index += 1;
                                    }

                                const cell = (tag, value, column) => `<${tag}${aligns[column] ? ` class="align-${aligns[column]}"` : ""}>${inline(value)}</${tag}>`;
                                html += `<div class="lesson-table"><table><thead><tr>${head.map((value, column) => cell("th", value, column)).join("")}</tr></thead><tbody>${rows
                                    .map(row => `<tr>${head.map((unused, column) => cell("td", row[column] || "", column)).join("")}</tr>`).join("")}</tbody></table></div>`;
                                continue;
                            }

                        if (/^\s*>/.test(line))
                            {
                                flush();
                                const quote = [];

                                while (index < lines.length && /^\s*>/.test(lines[index]))
                                    {
                                        quote.push(lines[index].replace(/^\s*>\s?/, ""));
                                        index += 1;
                                    }

                                html += `<blockquote>${renderMarkdown(quote.join("\n")).html}</blockquote>`;
                                continue;
                            }

                        const item = /^(\s*)([-*+]|(\d+)[.)])\s+(.*)$/.exec(line);

                        if (item)
                            {
                                flush();
                                const items = [];

                                while (index < lines.length)
                                    {
                                        const next = /^(\s*)([-*+]|(\d+)[.)])\s+(.*)$/.exec(lines[index]);

                                        if (next)
                                            {
                                                items.push({indent: next[1].replace(/\t/g, "    ").length, ordered: Boolean(next[3]), start: Number(next[3]) || 1, text: next[4]});
                                                index += 1;
                                            }
                                        else if (lines[index].trim() && /^\s{2,}/.test(lines[index]) && items.length)
                                            {
                                                items[items.length - 1].text += ` ${lines[index].trim()}`;
                                                index += 1;
                                            }
                                        else
                                            {
                                                break;
                                            }
                                    }

                                html += renderMarkdownList(items);
                                continue;
                            }

                        if (!line.trim())
                            {
                                flush();
                            }
                        else
                            {
                                paragraph.push(line.trim());
                            }

                        index += 1;
                    }

                flush();
                return {html, headings};
            }

        // ---------- progress ----------
        function doneMap()
            {
                return readJson(DONE_KEY, {}) || {};
            }

        function seenMap()
            {
                return readJson(SEEN_KEY, {}) || {};
            }

        function badgeFor(item)
            {
                const seen = seenMap()[item.id];

                if (doneMap()[item.id])
                    {
                        return '<span class="lesson-badge is-done" title="You marked this done">Done</span>';
                    }

                if (!seen)
                    {
                        return '<span class="lesson-badge is-new" title="Not opened yet">New</span>';
                    }

                if (item.modified && item.modified > seen + 1000)
                    {
                        return '<span class="lesson-badge is-updated" title="Changed since you last read it">Updated</span>';
                    }

                return "";
            }

        function minutesToRead(text)
            {
                return Math.max(1, Math.round(String(text || "").split(/\s+/).length / 200));
            }

        function shortDate(value)
            {
                const date = new Date(Number(value) || Date.parse(value));
                return Number.isNaN(date.getTime()) || !date.getTime() ? "" : date.toLocaleDateString([], {month: "short", day: "numeric", year: "numeric"});
            }

        // ---------- rendering ----------
        function visibleItems()
            {
                const words = query.toLowerCase().split(/\s+/).filter(Boolean);
                return library.items.filter(item =>
                    {
                        const haystack = `${item.title}\n${item.file}\n${item.text}`.toLowerCase();
                        return words.every(word => haystack.includes(word));
                    });
            }

        function renderStatus()
            {
                const share = library.share || {};
                let text = "";

                if (library.source === "loading")
                    {
                        text = "Gathering lessons...";
                    }
                else if (library.source === "local")
                    {
                        const shareText = {
                            checking: "checking the shared copy...",
                            shared: "shared with your partner",
                            "not-connected": "not shared yet (connect GitHub in Setup)",
                            offline: `not shared right now${share.message ? ` (${share.message})` : ""}`,
                            empty: "nothing to share yet",
                            waiting: "shared with your partner"
                        }[share.state] || "";
                        text = `From ${library.folderName || "Lessons and Logs"} on this computer${shareText ? ` · ${shareText}` : ""}`;
                    }
                else if (library.source === "shared")
                    {
                        text = `Shared copy${library.sharedBy ? ` from ${library.sharedBy}` : ""}${library.sharedAt ? `, ${shortDate(library.sharedAt)}` : ""}`;
                    }
                else
                    {
                        text = library.message || "No lessons yet.";
                    }

                statusElement.textContent = text;
                statusElement.dataset.state = library.source === "local" ? share.state || "" : library.source;
                folderButton.hidden = library.source !== "local";

                const lessonsOnly = library.items.filter(item => item.group === "lessons");
                const done = doneMap();
                const finished = lessonsOnly.filter(item => done[item.id]).length;
                progressElement.hidden = !lessonsOnly.length;
                progressElement.innerHTML = `<span class="lessons-progress-bar"><span></span></span><span>${finished} of ${lessonsOnly.length} lesson${lessonsOnly.length === 1 ? "" : "s"} done</span>`;
                // Set through the style object: the app's security rules block style="" written in HTML.
                const fill = progressElement.querySelector(".lessons-progress-bar span");

                if (fill)
                    {
                        fill.style.width = `${lessonsOnly.length ? Math.round((finished / lessonsOnly.length) * 100) : 0}%`;
                    }
            }

        function renderList()
            {
                const items = visibleItems();

                if (!library.items.length)
                    {
                        listElement.innerHTML = library.source === "loading"
                            ? '<p class="lessons-empty">Warming up the nest...</p>'
                            : `<p class="lessons-empty">🥚 No lessons here yet. When the walkthrough helper writes one into the <b>${escape(library.folderName || "Lessons and Logs")}</b> folder, it hatches here.</p>`;
                        return;
                    }

                if (!items.length)
                    {
                        listElement.innerHTML = `<p class="lessons-empty">Nothing matches "${escape(query)}".</p>`;
                        return;
                    }

                listElement.innerHTML = Object.keys(GROUP_LABELS).map(group =>
                    {
                        const groupItems = items.filter(item => item.group === group);

                        if (!groupItems.length)
                            {
                                return "";
                            }

                        return `<div class="lessons-group"><h3>${GROUP_LABELS[group]} <b>${groupItems.length}</b></h3>${groupItems.map(item => `
                            <button type="button" class="lesson-entry${item.id === selectedId ? " is-selected" : ""}" data-lesson-id="${escape(item.id)}" title="${escape(item.file)}">
                                <span class="lesson-number">${item.number === null ? "•" : escape(item.number)}</span>
                                <span class="lesson-entry-text"><b>${escape(item.title)}</b>${item.summary ? `<small>${escape(item.summary)}</small>` : ""}</span>
                                ${badgeFor(item)}
                            </button>`).join("")}</div>`;
                    }).join("");
            }

        function renderReader()
            {
                const item = library.items.find(entry => entry.id === selectedId);

                if (!item)
                    {
                        readerElement.innerHTML = library.items.length
                            ? '<div class="lessons-welcome"><span class="lessons-welcome-egg" aria-hidden="true">🥚</span><h3>Pick a lesson to crack open</h3><p>Lessons teach one thing at a time with code you type yourself. Logs keep track of what the helpers did.</p></div>'
                            : "";
                        return;
                    }

                const {html, headings} = renderMarkdown(item.text);
                const done = Boolean(doneMap()[item.id]);
                const position = library.items.indexOf(item);
                const previous = library.items[position - 1];
                const next = library.items[position + 1];
                const kind = item.group === "logs" ? "Log" : "Lesson";
                readerElement.innerHTML = `
                    <header class="lesson-header">
                        <p class="eyebrow">${kind.toUpperCase()}${item.number === null ? "" : ` ${escape(item.number)}`}</p>
                        <h3 class="lesson-title">${escape(item.title)}</h3>
                        <p class="lesson-meta">${minutesToRead(item.text)} min read${item.modified ? ` · updated ${shortDate(item.modified)}` : ""}</p>
                        <div class="lesson-actions">
                            ${item.group === "lessons" ? `<button type="button" id="lesson-done" class="${done ? "is-done" : ""}" aria-pressed="${done}" title="${done ? "Mark as not done" : "Mark this lesson done"}">${done ? "✓ Done" : "Mark done"}</button>` : ""}
                            ${library.source === "local" && item.path ? `<button type="button" id="lesson-open-file" title="Open this file in your editor">Open file</button>` : ""}
                            ${window.ideaGuide ? `<button type="button" id="lesson-pop-out" title="Open this lesson in its own window beside your code">Pop out ↗</button>` : ""}
                        </div>
                        ${headings.length >= 3 ? `<nav class="lesson-toc" aria-label="On this page">${headings.map(heading => `<button type="button" data-lesson-jump="${heading.id}">${escape(heading.text)}</button>`).join("")}</nav>` : ""}
                    </header>
                    <div class="lesson-body">${html}</div>
                    <footer class="lesson-footer">
                        ${previous ? `<button type="button" data-lesson-id="${escape(previous.id)}" title="${escape(previous.title)}">← ${escape(previous.title)}</button>` : "<span></span>"}
                        ${next ? `<button type="button" data-lesson-id="${escape(next.id)}" title="${escape(next.title)}">${escape(next.title)} →</button>` : "<span></span>"}
                    </footer>`;
            }

        function render()
            {
                renderStatus();
                renderList();
                renderReader();
            }

        function select(id, {scroll = true} = {})
            {
                const item = library.items.find(entry => entry.id === id);

                if (!item)
                    {
                        return;
                    }

                selectedId = id;
                writeJson(LAST_KEY, id);
                const seen = seenMap();
                seen[id] = Math.max(Date.now(), Number(item.modified) || 0);
                writeJson(SEEN_KEY, seen);
                render();

                // Bring the top of the new page into view only when it is scrolled off the top (or below, on narrow screens).
                const top = readerElement.getBoundingClientRect?.().top;

                if (scroll && Number.isFinite(top) && (top < 0 || top > window.innerHeight * 0.8))
                    {
                        readerElement.scrollIntoView?.({block: "start", behavior: "smooth"});
                    }

                window.eggSounds?.play("pop");
                window.dispatchEvent(new CustomEvent("lessons-opened", {detail: {title: item.title, group: item.group, number: item.number}}));
            }

        function request()
            {
                requestedAt = Date.now();
                api?.postMessage({type: "lessons"});
            }

        // ---------- events ----------
        panel.addEventListener("click", event =>
            {
                const target = event.target.closest?.("button");

                if (!target)
                    {
                        return;
                    }

                if (target.dataset.lessonId)
                    {
                        select(target.dataset.lessonId);
                        return;
                    }

                if (target.dataset.lessonJump)
                    {
                        document.getElementById(target.dataset.lessonJump)?.scrollIntoView({behavior: "smooth", block: "start"});
                        return;
                    }

                if (target.hasAttribute("data-lesson-copy"))
                    {
                        const code = target.closest("figure")?.querySelector("code")?.textContent || "";
                        api?.postMessage({type: "copy", text: code, what: "Lesson code"});
                        target.textContent = "Copied";
                        setTimeout(() =>
                            {
                                target.textContent = "Copy";
                            }, 1400);
                        return;
                    }

                if (target.id === "lesson-done")
                    {
                        const done = doneMap();
                        const becameDone = !done[selectedId];

                        if (becameDone)
                            {
                                done[selectedId] = new Date().toISOString();
                            }
                        else
                            {
                                delete done[selectedId];
                            }

                        writeJson(DONE_KEY, done);
                        render();

                        if (becameDone)
                            {
                                window.eggSounds?.play("chime");
                                const box = document.getElementById("lesson-done")?.getBoundingClientRect();

                                if (box)
                                    {
                                        window.eggFx?.burst?.(box.left + box.width / 2, box.top + box.height / 2);
                                    }

                                window.dispatchEvent(new CustomEvent("lessons-done", {detail: {id: selectedId}}));
                            }
                        return;
                    }

                if (target.id === "lesson-open-file")
                    {
                        const item = library.items.find(entry => entry.id === selectedId);

                        if (item?.path)
                            {
                                api?.postMessage({type: "openLesson", path: item.path});
                            }
                        return;
                    }

                if (target.id === "lesson-pop-out")
                    {
                        const item = library.items.find(entry => entry.id === selectedId);

                        if (item && window.ideaGuide)
                            {
                                window.ideaGuide.open({
                                    id: item.id,
                                    kind: item.group === "logs" ? "log" : "lesson",
                                    eyebrow: `${item.group === "logs" ? "LOG" : "LESSON"}${item.number === null ? "" : ` ${item.number}`}`,
                                    title: item.title,
                                    text: item.text
                                });
                            }
                        return;
                    }

                if (target === folderButton)
                    {
                        api?.postMessage({type: "openLessonsFolder"});
                        return;
                    }

                if (target === refreshButton)
                    {
                        library = {...library, source: library.items.length ? library.source : "loading"};
                        request();
                    }
            });

        searchElement?.addEventListener("input", () =>
            {
                query = searchElement.value.trim();
                renderList();
            });

        window.addEventListener("message", event =>
            {
                const message = event.data;

                if (message?.type === "lessons")
                    {
                        library = {
                            source: message.source || "none",
                            items: Array.isArray(message.items) ? message.items : [],
                            folderName: message.folderName,
                            sharedBy: message.sharedBy,
                            sharedAt: message.sharedAt,
                            message: message.message,
                            share: message.share || {}
                        };

                        if (!library.items.some(item => item.id === selectedId))
                            {
                                selectedId = "";
                            }

                        render();
                    }
                else if (message?.type === "lessonsShare")
                    {
                        library.share = {state: message.state, message: message.message};
                        renderStatus();
                    }
            });

        // A lesson marked done in the pop-out guide window shows as done here too.
        window.addEventListener("guide-done", () => render());

        // The board calls this when the tab opens; the first visit loads the files.
        window.OVREasyLessons = {
            opened()
                {
                    // First visit loads the files; coming back after a minute picks up new lessons.
                    if (!requestedAt || Date.now() - requestedAt > 60000)
                        {
                            request();
                        }
                    render();
                },
            refresh: request,
            renderMarkdown: source => renderMarkdown(source).html
        };

        render();
    })();
