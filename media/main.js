const vscode = acquireVsCodeApi();
const history = window.OVREasyBoardHistory.createHistory(30);
const boardOperations = window.OVREasyBoardOperations;
const ideaGenerator = window.OVREasyIdeaGenerator;

const boardElement = document.getElementById("board");
const noticeElement = document.getElementById("notice");
const captureForm = document.getElementById("capture-form");
const captureTitle = document.getElementById("capture-title");
const captureDetails = document.getElementById("capture-details");
const captureCategory = document.getElementById("capture-category");
const captureDestination = document.getElementById("capture-destination");
const categoryPreview = document.getElementById("category-preview");
const searchInput = document.getElementById("search");
const statusFilter = document.getElementById("status-filter");
const categoryFilter = document.getElementById("category-filter");
const collaboratorFilter = document.getElementById("collaborator-filter");
const assigneeFilter = document.getElementById("assignee-filter");
const statsElement = document.getElementById("stats");
const editor = document.getElementById("editor");
const editorForm = document.getElementById("editor-form");
const editorId = document.getElementById("editor-id");
const editorTitle = document.getElementById("editor-title");
const editorCategory = document.getElementById("editor-category");
const editorAssignee = document.getElementById("editor-assignee");
const editorDetails = document.getElementById("editor-details");
const editorNote = document.createElement("p");
editorNote.className = "editor-note";
editorNote.setAttribute("role", "alert");
editorNote.hidden = true;
editorDetails.after(editorNote);
const trashConfirmation = document.getElementById("trash-confirmation");
const trashConfirmationMessage = document.getElementById("trash-confirmation-message");
const generatedCard = document.getElementById("generated-card");
const generatedCategory = document.getElementById("generated-category");
const generatedFlavor = document.getElementById("generated-flavor");
const generatedTitle = document.getElementById("generated-title");
const generatedDetails = document.getElementById("generated-details");
const generatorCount = document.getElementById("generator-count");
const generatorType = document.getElementById("generator-type");
const saveGeneratedInbox = document.getElementById("save-generated-inbox");
const saveGeneratedQueue = document.getElementById("save-generated-queue");
const copyGenerated = document.getElementById("copy-generated");
const undoButton = document.getElementById("undo");
const scanWorkspaceButton = document.getElementById("scan-workspace");
const reviewSeverity = document.getElementById("review-severity");
const reviewCategory = document.getElementById("review-category");
const reviewSummary = document.getElementById("review-summary");
const reviewResults = document.getElementById("review-results");
const showHiddenFindings = document.getElementById("show-hidden-findings");
const pulseStats = document.getElementById("pulse-stats");
const pulseFlow = document.getElementById("pulse-flow");
const pulseCategories = document.getElementById("pulse-categories");
const pulseCategoryChart = document.getElementById("pulse-category-chart");
const pulseSpotlight = document.getElementById("pulse-spotlight");
const rerollSpotlight = document.getElementById("reroll-spotlight");
const accessModeElement = document.getElementById("access-mode");
const boardLocationElement = document.getElementById("board-location");
const syncStateElement = document.getElementById("sync-state");
const trashList = document.getElementById("trash-list");
const trashSummary = document.getElementById("trash-summary");
const collaboratorStrip = document.getElementById("collaborator-strip");
const toggleIdeaLab = document.getElementById("toggle-idea-lab");
const debatesList = document.getElementById("debates-list");
const debateCounts = document.getElementById("debate-counts");
const debatesCollapseCount = document.getElementById("debates-collapse-count");
const reviewCollapseCount = document.getElementById("review-collapse-count");
const trashCollapseCount = document.getElementById("trash-collapse-count");
const debateDialog = document.getElementById("debate-dialog");
const debateForm = document.getElementById("debate-form");
const debateIdeaId = document.getElementById("debate-idea-id");
const debateTitle = document.getElementById("debate-title");
const debateThread = document.getElementById("debate-thread");
const debateKind = document.getElementById("debate-kind");
const debateMessage = document.getElementById("debate-message");
const debateResolution = document.getElementById("debate-resolution");
const debateResolutionControls = document.getElementById("debate-resolution-controls");
const reopenDebate = document.getElementById("reopen-debate");
const recoveryWorkspaceName = document.getElementById("recovery-workspace-name");
const recoveryWorkspacePath = document.getElementById("recovery-workspace-path");
const boardHeaderActions = document.getElementById("board-header-actions");
const collapseToolbar = document.getElementById("collapse-toolbar");

const sectionDefinitions = [
    {status: "active", title: "Active", empty: "No Active tasks yet. The nest is warm: press Make Active on any idea when you are ready. You can each have several."},
    {status: "queue", title: "Queue", empty: "The next tasks line up here in order, neat as an egg carton."},
    {status: "inbox", title: "Inbox", empty: "Capture unfinished thoughts here. Every great idea starts as an egg."},
    {status: "done", title: "Done", empty: "Hatched ideas are kept here."}
];

const categoryDefinitions = [
    {name: "Weapons", color: "#f0b429", pattern: /\b(weapon|gun|shotgun|bazooka|grenade|melee|ammo|reload|pan|bat|boot)\b/i},
    {name: "Projectiles", color: "#eb7b48", pattern: /\b(projectiles?|bullets?|pellets?|bubbles?|rockets?|trajector(?:y|ies)|velocit(?:y|ies)|spread|burst|impacts?|ballistic)\b/i},
    {name: "Combat", color: "#df5b57", pattern: /\b(damage|health|armor|turn|aim|power|explosion|blast|knockback|hit)\b/i},
    {name: "Physics", color: "#4aa58b", pattern: /\b(physics|collisions?|colliders?|rigid.?bod(?:y|ies)|gravity|rapier|impulses?|bounce|movement)\b/i},
    {name: "Maps", color: "#51a9a3", pattern: /\b(maps?|arenas?|battlegrounds?|levels?|stages?|spawn points?|map rotation)\b/i},
    {name: "Terrain", color: "#70a45a", pattern: /\b(terrain|maps?|ground|craters?|voxels?|csg|forest|cave|destruct(?:ible|ion)?|environment)\b/i},
    {name: "Multiplayer", color: "#4d8fcb", pattern: /\b(multiplayer|network|socket|server|client|lobby|matchmaking|steam|online|reconnect|anti.?cheat|authentication)\b/i},
    {name: "UI & UX", color: "#aa78c5", pattern: /\b(ui|ux|hud|menu|button|screen|chat|accessibility|interface|inventory|picker)\b/i},
    {name: "Audio & VFX", color: "#d76f9d", pattern: /\b(audio|sounds?|music|vfx|effects?|animations?|particles?|lighting|camera)\b/i},
    {name: "Infrastructure", color: "#7f91a3", pattern: /\b(test|build|deploy|hosting|database|logging|debug|performance|security|release|package)\b/i},
    {name: "General", color: "#9b8d75", pattern: null}
];

const savedState = vscode.getState() || {};
const viewStateVersion = 6;
let filters = {
    search: "",
    status: "all",
    category: "all",
    collaborator: "all",
    assignee: "all"
};
let activeTab = "recovery";
let ideaLabVisible = savedState.viewStateVersion === viewStateVersion && savedState.ideaLabVisible === true;
let ideaLabAllowed = false;
let generatorTypeId = ideaGenerator.ideaTypes.some(type => type.id === savedState.generatorTypeId) ? savedState.generatorTypeId : "all";
let generatorSeenByType = savedState.generatorSeenByType && typeof savedState.generatorSeenByType === "object"
    ? savedState.generatorSeenByType
    : {all: Array.isArray(savedState.generatorSeenIds) ? savedState.generatorSeenIds : []};
let generatorCycleByType = savedState.generatorCycleByType && typeof savedState.generatorCycleByType === "object"
    ? savedState.generatorCycleByType
    : {};
let generatorLastIdByType = savedState.generatorLastIdByType && typeof savedState.generatorLastIdByType === "object"
    ? savedState.generatorLastIdByType
    : {};
let currentGeneratedIdea = null;
let spotlightIdeaId = typeof savedState.spotlightIdeaId === "string" ? savedState.spotlightIdeaId : null;
let reviewReport = null;
let reviewLoading = false;
let reviewIgnoredIds = Array.isArray(savedState.reviewIgnoredIds) ? savedState.reviewIgnoredIds : [];
let reviewFilters = {
    severity: savedState.reviewSeverity || "all",
    category: savedState.reviewCategory || "all"
};
// Tidy start: every launch opens with only the signed-in person's own work (and Shared) unfolded.
// What you open or close is remembered until the app closes, never across launches.
const COLLAPSE_SESSION_KEY = "ib.collapse.session";
let collapseState = readSessionCollapse();
let panelFoldOverride = collapseState.__panels && typeof collapseState.__panels === "object" ? collapseState.__panels : {};
delete collapseState.__panels;
let accessMode = "owner";
let collaboratorName = "Unknown";
let planningAvailable = false;
let planningRequested = false;
let pendingTrashIdeaId = null;
let pendingDebateIdeaId = null;

// The number of the last board the app sent to this screen. A save sends it back so the merge knows exactly
// which board the change was made on, even when a newer board was already on its way here.
let boardRev = 0;
let editorOpenedWith = null;      // what the edit window showed when it opened, to save only what was really changed
let lastBoardContext = "";
let board = {version: 3, updatedAt: new Date().toISOString(), ideas: [], discussions: [], deletedIdeas: [], purgedIdeaIds: []};

function applyAccessMode()
    {
        accessModeElement.hidden = false;
        accessModeElement.textContent = `${collaboratorName} · Full access`;
        undoButton.hidden = false;
        document.getElementById("organize").hidden = false;
        ideaLabVisible = ideaLabAllowed && ideaLabVisible;
        toggleIdeaLab.hidden = !ideaLabAllowed;
        document.querySelector('[data-tab="generator"]').hidden = !ideaLabAllowed || !ideaLabVisible;
        document.querySelector('[data-panel="generator"]').hidden = !ideaLabAllowed || !ideaLabVisible || activeTab !== "generator";
        toggleIdeaLab.setAttribute("aria-pressed", String(ideaLabVisible));
        toggleIdeaLab.title = ideaLabVisible ? "Hide local Idea Lab" : "Show local Idea Lab";
        document.querySelector('[data-tab="review"]').hidden = false;

        if (!ideaLabVisible && activeTab === "generator")
            {
                activeTab = "recovery";
            }
    }

function inferCategory(title, details = "")
    {
        const searchableText = `${title} ${details}`;
        const projectileCategory = categoryDefinitions.find(category => category.name === "Projectiles");

        if (projectileCategory.pattern.test(searchableText))
            {
                return projectileCategory.name;
            }

        return categoryDefinitions.find(category => category.pattern?.test(searchableText))?.name || "General";
    }

function updateCaptureCategoryPreview()
    {
        categoryPreview.textContent = captureCategory.value === "auto"
            ? `Auto: ${inferCategory(captureTitle.value, captureDetails.value)}`
            : `Manual: ${captureCategory.value.replace(/^manual:/, "")}`;
    }

function categoryClass(categoryName)
    {
        return `category-${categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    }

function categoryRank(categoryName)
    {
        const index = categoryDefinitions.findIndex(category => category.name === categoryName);
        return index === -1 ? categoryDefinitions.length : index;
    }

function escapeHtml(value)
    {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

function makeId(title)
    {
        const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "idea";
        let id = `${base}-${Date.now().toString(36)}`;

        while (board.ideas.some(idea => idea.id === id))
            {
                id = `${base}-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 6)}`;
            }

        return id;
    }

// Prompt buttons come in pairs: one sends the prompt to Claude, the other to VS Code (Copilot Chat).
// The pair's button sets where the next prompt goes; other buttons fall back to the Setup default.
let nextPromptTarget = null;
const PROMPT_TARGET_NAMES = {Claude: "Claude", Copilot: "VS Code"};

document.addEventListener("click", event =>
    {
        const button = event.target.closest?.("button");

        if (button)
            {
                nextPromptTarget = PROMPT_TARGET_NAMES[button.dataset.target] ? button.dataset.target : null;
            }
    }, true);

function promptPair(attribute, action, id, label, title, extraClass = "")
    {
        const safeId = escapeHtml(id);
        return `<span class="prompt-pair ${extraClass}" role="group" aria-label="${escapeHtml(label)}: choose Claude or VS Code">`
            + `<button ${attribute}="${action}" data-id="${safeId}" data-target="Claude" class="prompt-pair-claude" title="${escapeHtml(title)} in Claude">${label} &middot; Claude</button>`
            + `<button ${attribute}="${action}" data-id="${safeId}" data-target="Copilot" class="prompt-pair-code" title="${escapeHtml(title)} in VS Code (Copilot Chat)">VS Code</button>`
            + `</span>`;
    }

function save(chatAction, ideaId)
    {
        board.updatedAt = new Date().toISOString();
        history.settle(board);
        vscode.postMessage({type: "save", board, baseRev: boardRev, chatAction, ideaId, target: chatAction ? nextPromptTarget : null});
    }

function openCopilotDiscussion(idea, action = "discuss")
    {
        vscode.postMessage({type: "chat", action, ideaId: idea.id, target: nextPromptTarget});
    }

function showNotice(message, isError = false)
    {
        noticeElement.textContent = message;
        noticeElement.classList.toggle("error", isError);
        noticeElement.hidden = false;
        window.clearTimeout(showNotice.timeoutId);
        showNotice.timeoutId = window.setTimeout(() =>
            {
                noticeElement.hidden = true;
            }, 3000);
    }

function updateUndoButton()
    {
        undoButton.disabled = history.size === 0;
        undoButton.title = history.size
            ? `Undo the last board change (${history.size} available)`
            : "Nothing to undo yet";
    }

function rememberBoard(label, options)
    {
        history.push(board, label, options);
        updateUndoButton();
    }

function undoLastChange()
    {
        const entry = history.undo();

        if (!entry)
            {
                showNotice("Nothing to undo.");
                return;
            }

        // Only this change is taken back. Whatever the other person did since stays.
        let after = entry.after;

        if (entry.addsCard)
            {
                const known = new Set([...entry.board.ideas, ...(entry.board.deletedIdeas || [])].map(idea => idea.id));
                const added = board.ideas
                    .filter(idea => !known.has(idea.id) && idea.createdBy === collaboratorName && entry.label === `Add idea: ${idea.title}`)
                    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))[0];
                after = {...entry.board, ideas: [...entry.board.ideas, ...(added ? [added] : [])]};
            }

        const result = boardOperations.undoChange(board, entry.board, after || board, collaboratorName);
        updateUndoButton();

        if (!result.undone)
            {
                showNotice(`Nothing left to undo for "${entry.label}". The card has changed since.`);
                return;
            }

        board = result.board;
        render();
        renderGeneratedIdea();
        renderReview();
        renderPulse();
        renderTrash();
        save();
        showNotice(entry.addsCard ? `Undid: ${entry.label}. The card is in Trash.` : `Undid: ${entry.label}`);
    }

function ideaSummary(idea, status)
    {
        return boardOperations.formatIdeaSummary(idea, status);
    }

function copyIdea(idea, status)
    {
        vscode.postMessage({type: "copy", text: ideaSummary(idea, status)});
        showNotice(`Copied "${idea.title}".`);
    }

function copyBoard()
    {
        vscode.postMessage({type: "copy", text: boardOperations.formatBoardSummary(board)});
        showNotice("Copied the complete board as Markdown.");
    }

function generateWalkthrough(ideaId)
    {
        vscode.postMessage({type: "walkthrough", ideaId: ideaId || null, collaborator: myQueueLane(), target: nextPromptTarget});
        showNotice(nextPromptTarget
            ? `Copied the walkthrough prompt and opened ${PROMPT_TARGET_NAMES[nextPromptTarget]}.`
            : "Copied the walkthrough prompt and opened Claude (it is also on your clipboard).");
    }

function persistViewState()
    {
        vscode.setState({
            ...(vscode.getState() || {}),      // unfinished text (drafts.js) lives here too in VS Code
            viewStateVersion,
            generatorTypeId,
            generatorSeenByType,
            generatorCycleByType,
            generatorLastIdByType,
            spotlightIdeaId,
            reviewIgnoredIds,
            reviewSeverity: reviewFilters.severity,
            reviewCategory: reviewFilters.category,
            ideaLabVisible
        });
        saveSessionCollapse();
    }

function readSessionCollapse()
    {
        try
            {
                const value = JSON.parse(window.sessionStorage.getItem(COLLAPSE_SESSION_KEY) || "{}");
                return value && typeof value === "object" && !Array.isArray(value) ? value : {};
            }
        catch
            {
                return {};
            }
    }

function saveSessionCollapse()
    {
        try
            {
                window.sessionStorage.setItem(COLLAPSE_SESSION_KEY, JSON.stringify({...collapseState, __panels: panelFoldOverride}));
            }
        catch
            {
                // Private or blocked storage: the folds still work, they just reset on reload.
            }
    }

// Which folds start open. Yours and Shared open, your partner's shut, everything else shut with its count showing.
function tidyDefaultOpen(key, details)
    {
        const me = myQueueLane().toLowerCase();
        const partner = otherQueueLane().toLowerCase();
        const mine = [
            "board-active", "board-active-mine", "board-queue", `board-queue-lane-${me}`, "board-queue-lane-shared",
            "overview-now-next", "debates-list", "review-results", "trash-list"
        ];
        const theirs = [`board-active-${partner}`, `board-queue-lane-${partner}`];

        if (theirs.includes(key))
            {
                return false;
            }

        if (mine.includes(key))
            {
                return true;
            }

        return details?.dataset.defaultOpen === "true" && !/^(board|overview|help)-/.test(key);
    }

function hasActiveBoardFilters()
    {
        return filters.search.trim() !== ""
            || filters.status !== "all"
            || filters.category !== "all"
            || filters.collaborator !== "all"
            || filters.assignee !== "all";
    }

function syncCollapseState(root = document)
    {
        root.querySelectorAll("details[data-collapse-key]").forEach(details =>
            {
                const forceOpen = details.dataset.filterReveal === "true" && hasActiveBoardFilters();
                const panel = details.closest(".tab-panel")?.dataset.panel || "";
                const defaultOpen = Object.hasOwn(panelFoldOverride, panel)
                    ? panelFoldOverride[panel]
                    : tidyDefaultOpen(details.dataset.collapseKey, details);
                details.open = Object.hasOwn(collapseState, details.dataset.collapseKey)
                    ? collapseState[details.dataset.collapseKey]
                    : forceOpen || defaultOpen;
                // Remember what the screen set, so the toggle listener only records real clicks.
                details.dataset.syncedOpen = String(details.open);
            });
    }

function setCurrentTabExpanded(expanded)
    {
        const panel = document.querySelector(`.tab-panel[data-panel="${activeTab}"]`);

        panel?.querySelectorAll("details[data-collapse-key]").forEach(details =>
            {
                delete collapseState[details.dataset.collapseKey];
            });
        // Sticks for groups that appear later too, until the app closes or Reset View.
        panelFoldOverride[activeTab] = expanded;
        persistViewState();
        syncCollapseState(panel || document);
    }

function resetView()
    {
        filters = {search: "", status: "all", category: "all", collaborator: "all", assignee: "all"};
        reviewFilters = {severity: "all", category: "all"};
        searchInput.value = "";
        statusFilter.value = "all";
        categoryFilter.value = "all";
        collaboratorFilter.value = "all";
        assigneeFilter.value = "all";
        reviewSeverity.value = "all";
        reviewCategory.value = "all";
        collapseState = {};
        panelFoldOverride = {};
        persistViewState();
        render();
        renderReview();
        syncCollapseState();
        showNotice("View reset. Filters cleared and every section is back to its tidy start.");
    }

function switchTab(tabName)
    {
        const planningTabs = ["pulse", "board", "debates", "review", "trash", "lessons", "models", "help", ...(ideaLabVisible ? ["generator"] : [])];
        const availableTabs = ["recovery", ...(planningAvailable ? planningTabs : [])];

        if (!availableTabs.includes(tabName))
            {
                return;
            }

        activeTab = tabName;
        document.querySelectorAll(".tab").forEach(button =>
            {
                const selected = button.dataset.tab === tabName;
                button.classList.toggle("is-selected", selected);
                button.setAttribute("aria-selected", String(selected));
            });
        document.querySelectorAll(".tab-panel").forEach(panel =>
            {
                panel.hidden = panel.dataset.panel !== tabName;
            });
        if (tabName === "lessons")
            {
                window.OVREasyLessons?.opened();
            }

        boardHeaderActions.hidden = tabName === "recovery";
        collaboratorStrip.hidden = tabName === "recovery";
        collapseToolbar.hidden = tabName === "recovery";

        if (tabName !== "recovery" && !planningRequested)
            {
                planningRequested = true;
                vscode.postMessage({type: "requestPlanning"});
            }
        persistViewState();
        syncCollapseState(document.querySelector(`.tab-panel[data-panel="${tabName}"]`) || document);

        if (tabName === "generator" && !currentGeneratedIdea)
            {
                rollIdea();
            }
        else if (tabName === "pulse")
            {
                renderPulse();
            }
        else if (tabName === "review")
            {
                renderReview();

                if (!reviewReport && !reviewLoading)
                    {
                        requestWorkspaceScan();
                    }
            }
        else if (tabName === "trash")
            {
                renderTrash();
            }
        else if (tabName === "debates")
            {
                renderDebates();
            }
    }

function touchIdea(idea)
    {
        idea.updatedAt = new Date().toISOString();
        idea.updatedBy = collaboratorName;
    }

// Who a card is waiting on: whoever has it Active, else its queue lane, else who it's assigned to.
// Shared / Both / Unassigned cards wait on the partner (the one who didn't press Nudge).
function nudgeTarget(idea)
    {
        const people = ["Dopey", "Gourds"];
        const owner = idea.status === "active" && people.includes(idea.activeBy) ? idea.activeBy
            : idea.status === "queue" && people.includes(idea.queueLane) ? idea.queueLane
            : people.includes(idea.assignedTo) ? idea.assignedTo
            : "";
        return owner || otherQueueLane();
    }

function nudgedForMe(idea)
    {
        return Boolean(idea.nudge && idea.nudge.to === collaboratorName && idea.status !== "done");
    }

function nudgeAge(at)
    {
        const minutes = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 60000));
        return minutes < 1 ? "just now" : minutes < 60 ? `${minutes}m ago` : minutes < 48 * 60 ? `${Math.round(minutes / 60)}h ago` : `${Math.round(minutes / 1440)}d ago`;
    }

// Nudged cards go first in a list; otherwise the order is kept.
function nudgeFirst(ideas)
    {
        return ideas
            .map((idea, index) => ({idea, index}))
            .sort((left, right) => Number(nudgedForMe(right.idea)) - Number(nudgedForMe(left.idea)) || left.index - right.index)
            .map(item => item.idea);
    }

function myQueueLane()
    {
        return collaboratorName === "Gourds" ? "Gourds" : "Dopey";
    }

function otherQueueLane()
    {
        return myQueueLane() === "Gourds" ? "Dopey" : "Gourds";
    }

function orderedLaneIdeas(lane)
    {
        return board.ideas
            .map((idea, index) => ({idea, index}))
            .filter(item => item.idea.status === "queue" && item.idea.queueLane === lane)
            .sort((left, right) => left.idea.queueOrder - right.idea.queueOrder || left.index - right.index)
            .map(item => item.idea);
    }

function openDebateForIdea(idea)
    {
        const discussion = board.discussions.find(item => item.ideaId === idea.id);

        if (!discussion)
            {
                pendingDebateIdeaId = idea.id;
                vscode.postMessage({type: "debateOpen", ideaId: idea.id, discussionId: `debate-${idea.id}`});
                return;
            }

        showDebateDialog(idea, discussion);
    }

function showDebateDialog(idea, discussion)
    {
        // A board refresh re-draws an open dialog; keep anything the person is still typing.
        const sameDebateStillOpen = debateDialog.open && debateIdeaId.value === idea.id && debateDialog.dataset.status === discussion.status;
        debateDialog.dataset.status = discussion.status;
        debateIdeaId.value = idea.id;
        debateTitle.textContent = idea.title;
        debateThread.innerHTML = discussion.messages.length
            ? discussion.messages.map(message => `<article class="debate-message kind-${escapeHtml(message.kind)}">
                <div><b>${escapeHtml(message.author)}</b><span>${escapeHtml(message.kind)} · ${escapeHtml(formatShortDate(message.createdAt))}</span></div>
                <p>${escapeHtml(message.body)}</p>
            </article>`).join("")
            : '<p class="empty">No messages yet. Add the first position or proposal.</p>';
        const resolved = discussion.status === "resolved";
        debateMessage.disabled = resolved;
        debateKind.disabled = resolved;
        document.getElementById("post-debate-message").hidden = resolved;
        debateResolutionControls.hidden = resolved;
        reopenDebate.hidden = !resolved;
        if (!sameDebateStillOpen)
            {
                debateResolution.value = resolved ? discussion.resolution || "" : "";
            }

        if (resolved && discussion.resolution)
            {
                debateThread.insertAdjacentHTML("beforeend", `<div class="debate-resolution"><b>Resolution</b><p>${escapeHtml(discussion.resolution)}</p></div>`);
            }

        if (!debateDialog.open)
            {
                debateDialog.showModal();
            }
    }

// A card in Trash keeps its debate, but it only shows up again once the card is restored.
function debatesOnBoard()
    {
        const trashed = new Set((board.deletedIdeas || []).map(idea => idea.id));
        return board.discussions.filter(discussion => !trashed.has(discussion.ideaId));
    }

function renderDebates()
    {
        const discussions = debatesOnBoard().sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt));
        const openCount = discussions.filter(item => item.status === "open").length;
        debatesCollapseCount.textContent = String(discussions.length);
        debateCounts.innerHTML = `<span><b>${openCount}</b> open</span><span><b>${discussions.length - openCount}</b> resolved</span>`;
        debatesList.innerHTML = discussions.length
            ? discussions.map(discussion =>
                {
                    const idea = findIdea(discussion.ideaId);
                    return `<article class="debate-list-item ${discussion.status === "open" ? "is-open" : "is-resolved"}">
                        <div><span class="debate-status">${escapeHtml(discussion.status)}</span><h3>${escapeHtml(idea?.title || "Removed idea")}</h3></div>
                        <p>${discussion.messages.length} message${discussion.messages.length === 1 ? "" : "s"} · updated ${escapeHtml(formatShortDate(discussion.updatedAt))}</p>
                        ${idea ? `<button data-debate-action="view" data-id="${escapeHtml(idea.id)}">View Debate</button>` : ""}
                    </article>`;
                }).join("")
            : '<p class="empty">No debates yet. Start one from any idea card when you two want to hash it out.</p>';
        syncCollapseState(document.getElementById("debates-panel"));
    }

function renderCollaboratorStrip()
    {
        const myLane = myQueueLane();
        const myCount = board.ideas.filter(idea => idea.status === "queue" && idea.queueLane === myLane).length;
        const sharedCount = board.ideas.filter(idea => idea.status === "queue" && idea.queueLane === "Shared").length;
        const debateCount = debatesOnBoard().filter(discussion => discussion.status === "open").length;
        const nudgeCount = board.ideas.filter(nudgedForMe).length;
        const nudgeButton = nudgeCount ? `<button data-strip-action="nudges" class="strip-nudge" title="Your partner wants these moving. They're at the top of the board."><b>${nudgeCount}</b> Nudge${nudgeCount === 1 ? "" : "s"} for you</button>` : "";
        collaboratorStrip.innerHTML = `<span><b>${escapeHtml(collaboratorName)}</b> signed in</span>${nudgeButton}<button data-strip-action="my-work"><b>${myCount}</b> My Queue</button><button data-strip-action="shared"><b>${sharedCount}</b> Shared</button><button data-strip-action="debates"><b>${debateCount}</b> Open Debates</button>`;
    }

function formatShortDate(value)
    {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleDateString([], {month: "short", day: "numeric", year: "numeric"});
    }

function renderTrash()
    {
        const deletedIdeas = [...(board.deletedIdeas || [])].sort((left, right) => Date.parse(right.deletedAt) - Date.parse(left.deletedAt));
        trashCollapseCount.textContent = String(deletedIdeas.length);
        trashSummary.textContent = `${deletedIdeas.length} recoverable idea${deletedIdeas.length === 1 ? "" : "s"}`;

        if (!deletedIdeas.length)
            {
                trashList.innerHTML = '<p class="empty">Trash is empty, not a cracked shell in sight. Deleted ideas wait here for 30 days.</p>';
                return;
            }

        trashList.innerHTML = deletedIdeas.map(idea =>
            {
                const daysRemaining = Math.max(1, Math.ceil((Date.parse(idea.purgeAfter) - Date.now()) / (24 * 60 * 60 * 1000)));
                const talk = board.discussions.find(discussion => discussion.ideaId === idea.id)?.messages.length || 0;
                return `<article class="idea-card trash-card ${categoryClass(idea.category)}">
                    <div class="card-heading">
                        <div>
                            <span class="category">${escapeHtml(idea.category || "General")}</span>
                            <h3>${escapeHtml(idea.title)}</h3>
                        </div>
                        <span class="trash-days" title="Days until permanent removal">${daysRemaining}d</span>
                    </div>
                    ${idea.details ? `<p>${escapeHtml(idea.details)}</p>` : '<p class="muted">No notes.</p>'}
                    <p class="idea-attribution">Deleted by ${escapeHtml(idea.deletedBy || "Unknown")} on ${formatShortDate(idea.deletedAt)} · permanently removed ${formatShortDate(idea.purgeAfter)}${talk ? ` · its debate (${talk} message${talk === 1 ? "" : "s"}) comes back with it` : ""}</p>
                    <div class="card-actions"><button data-trash-action="restore" data-id="${escapeHtml(idea.id)}" title="Restore this idea to Inbox">Restore to Inbox</button></div>
                </article>`;
            }).join("");
        syncCollapseState(document.getElementById("trash-panel"));
    }

function requestWorkspaceScan()
    {
        reviewLoading = true;
        reviewResults.innerHTML = `<div class="review-loading"><span></span><p>Reading OVREasy source files...</p></div>`;
        scanWorkspaceButton.disabled = true;
        scanWorkspaceButton.textContent = "Scanning";
        vscode.postMessage({type: "scanWorkspace"});
    }

function findingIdea(finding)
    {
        const location = finding.path ? `\n\nEvidence: ${finding.path}${finding.line ? `:${finding.line}` : ""}` : "";
        return {
            title: finding.title,
            category: finding.category,
            details: `${finding.details}\n\nRecommendation: ${finding.recommendation}${location}`
        };
    }

function saveReviewFinding(finding, status)
    {
        const sourceId = `review:${finding.id}`;

        if (board.ideas.some(idea => idea.sourceId === sourceId))
            {
                showNotice("That recommendation is already on the board.", true);
                return;
            }

        const idea = findingIdea(finding);
        rememberBoard(`Save review finding: ${idea.title}`);
        const newIdea = {
            id: makeId(idea.title),
            sourceId,
            title: idea.title,
            details: idea.details,
            category: idea.category,
            categoryMode: "manual",
            status: "inbox",
            assignedTo: status === "queue" ? myQueueLane() : "Unassigned",
            createdAt: new Date().toISOString(),
            createdBy: collaboratorName,
            updatedAt: new Date().toISOString(),
            updatedBy: collaboratorName
        };
        board.ideas.push(newIdea);

        if (status === "queue")
            {
                boardOperations.queueInLane(board, newIdea.id, myQueueLane());
            }
        render();
        renderReview();
        save();
    }

function updateReviewCategoryFilter(findings)
    {
        const categories = [...new Set(findings.map(finding => finding.category))].sort((left, right) => categoryRank(left) - categoryRank(right));
        reviewCategory.innerHTML = `<option value="all">All categories</option>${categories
            .map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}`;
        reviewCategory.value = categories.includes(reviewFilters.category) ? reviewFilters.category : "all";
        reviewFilters.category = reviewCategory.value;
    }

function reviewFindingCard(finding)
    {
        const isSaved = board.ideas.some(idea => idea.sourceId === `review:${finding.id}`);
        const location = finding.path ? `${finding.path}${finding.line ? `:${finding.line}` : ""}` : "Workspace";
        return `<article class="review-card severity-${finding.severity} ${categoryClass(finding.category)}">
            <div class="review-card-meta">
                <span class="severity">${escapeHtml(finding.severity)}</span>
                <span class="category">${escapeHtml(finding.category)}</span>
            </div>
            <h3>${escapeHtml(finding.title)}</h3>
            <button class="finding-location" data-review-action="open" data-id="${escapeHtml(finding.id)}" title="Open this evidence location">${escapeHtml(location)}</button>
            <p>${escapeHtml(finding.details)}</p>
            <div class="recommendation"><b>Recommendation</b>${escapeHtml(finding.recommendation)}</div>
            <div class="review-actions">
                <button class="icon-button" data-review-action="copy" data-id="${escapeHtml(finding.id)}" title="Copy finding" aria-label="Copy finding">&#128203;</button>
                ${promptPair("data-review-action", "discuss", finding.id, "&#128172; Discuss", "Discuss this finding")}
                ${isSaved
                    ? `<span class="saved-label">On board</span>`
                    : `<button class="secondary" data-review-action="inbox" data-id="${escapeHtml(finding.id)}" title="Save recommendation to Inbox">Inbox</button>
                       <button data-review-action="queue" data-id="${escapeHtml(finding.id)}" title="Append recommendation to your queue">My Queue</button>`}
                <button class="secondary" data-review-action="hide" data-id="${escapeHtml(finding.id)}" title="Hide this finding on this PC (Show Hidden brings it back)" aria-label="Hide finding">Hide</button>
            </div>
        </article>`;
    }

function renderReview()
    {
        scanWorkspaceButton.disabled = reviewLoading;
        scanWorkspaceButton.textContent = reviewLoading ? "Scanning" : "Rescan";
        reviewSeverity.value = reviewFilters.severity;

        if (!reviewReport)
            {
                reviewSummary.hidden = true;
                return;
            }

        updateReviewCategoryFilter(reviewReport.findings);
        const ignored = new Set(reviewIgnoredIds);
        const findings = reviewReport.findings.filter(finding => !ignored.has(finding.id)
            && (reviewFilters.severity === "all" || finding.severity === reviewFilters.severity)
            && (reviewFilters.category === "all" || finding.category === reviewFilters.category));
        const summary = reviewReport.summary;
        reviewCollapseCount.textContent = String(findings.length);

        reviewSummary.hidden = false;
        reviewSummary.innerHTML = `<span><b>${summary.files}</b> files</span><span><b>${summary.lines.toLocaleString()}</b> lines</span><span class="${summary.high ? "high" : ""}"><b>${summary.high}</b> high</span><span><b>${summary.medium}</b> medium</span><span><b>${summary.low}</b> low</span>`;
        showHiddenFindings.disabled = reviewIgnoredIds.length === 0;
        showHiddenFindings.hidden = reviewIgnoredIds.length === 0; // nothing hidden, nothing to show
        showHiddenFindings.textContent = reviewIgnoredIds.length ? `Show Hidden (${reviewIgnoredIds.length})` : "Show Hidden";
        reviewResults.innerHTML = findings.length
            ? findings.map(reviewFindingCard).join("")
            : reviewReport.findings.length
                ? `<p class="empty">No visible findings match these filters.</p>`
                : `<p class="empty">No problems found in the code. Clean as a fresh shell.</p>`;
        syncCollapseState(document.getElementById("review-panel"));
    }

function chooseSpotlight()
    {
        const idea = boardOperations.pickInboxSpotlight(board, spotlightIdeaId, Math.random);
        spotlightIdeaId = idea?.id || null;
        persistViewState();
        renderPulse();
    }

function renderCategoryChart(categoryEntries)
    {
        pulseCategoryChart.replaceChildren();

        const total = categoryEntries.reduce((sum, entry) => sum + entry[1], 0);

        if (total === 0)
            {
                pulseCategoryChart.hidden = true;
                return;
            }

        const svgNamespace = "http://www.w3.org/2000/svg";
        const chart = document.createElementNS(svgNamespace, "svg");
        const tooltip = document.createElement("div");
        const center = 64;
        const radius = 54;
        let startAngle = -Math.PI / 2;

        chart.setAttribute("viewBox", "0 0 128 128");
        chart.setAttribute("role", "img");
        chart.setAttribute("aria-label", `Category balance: ${categoryEntries.map(([category, count]) => `${category} ${count}`).join(", ")}`);
        tooltip.className = "pulse-category-chart__tooltip";
        tooltip.hidden = true;

        function showTooltip(label, clientX, clientY)
            {
                const bounds = pulseCategoryChart.getBoundingClientRect();
                const hasPointerPosition = Number.isFinite(clientX) && Number.isFinite(clientY);

                tooltip.textContent = label;
                tooltip.style.left = `${hasPointerPosition ? clientX - bounds.left : bounds.width / 2}px`;
                tooltip.style.top = `${hasPointerPosition ? clientY - bounds.top : bounds.height / 2}px`;
                tooltip.hidden = false;
            }

        function hideTooltip()
            {
                tooltip.hidden = true;
            }

        categoryEntries.forEach(([category, count]) =>
            {
                const sliceAngle = count / total * Math.PI * 2;
                const endAngle = startAngle + sliceAngle;
                const title = document.createElementNS(svgNamespace, "title");
                const slice = document.createElementNS(svgNamespace, count === total ? "circle" : "path");
                const label = `${category}: ${count} (${Math.round(count / total * 100)}%)`;

                title.textContent = label;
                slice.setAttribute("class", `pulse-category-chart__slice ${categoryClass(category)}`);
                slice.setAttribute("tabindex", "0");
                slice.setAttribute("role", "img");
                slice.setAttribute("aria-label", label);
                slice.addEventListener("pointerenter", event => showTooltip(label, event.clientX, event.clientY));
                slice.addEventListener("pointermove", event => showTooltip(label, event.clientX, event.clientY));
                slice.addEventListener("pointerleave", hideTooltip);
                slice.addEventListener("focus", () => showTooltip(label));
                slice.addEventListener("blur", hideTooltip);

                if (count === total)
                    {
                        slice.setAttribute("cx", String(center));
                        slice.setAttribute("cy", String(center));
                        slice.setAttribute("r", String(radius));
                    }
                else
                    {
                        const startX = center + Math.cos(startAngle) * radius;
                        const startY = center + Math.sin(startAngle) * radius;
                        const endX = center + Math.cos(endAngle) * radius;
                        const endY = center + Math.sin(endAngle) * radius;
                        const largeArc = sliceAngle > Math.PI ? 1 : 0;

                        slice.setAttribute("d", `M ${center} ${center} L ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY} Z`);
                    }

                slice.appendChild(title);
                chart.appendChild(slice);
                startAngle = endAngle;
            });

        pulseCategoryChart.hidden = false;
        pulseCategoryChart.appendChild(chart);
        pulseCategoryChart.appendChild(tooltip);
    }

function renderPulse()
    {
        const insights = boardOperations.summarizeBoard(board);
        const currentSpotlight = board.ideas.find(idea => idea.id === spotlightIdeaId && idea.status === "inbox");

        if (!currentSpotlight)
            {
                spotlightIdeaId = boardOperations.pickInboxSpotlight(board, spotlightIdeaId, Math.random)?.id || null;
                persistViewState();
            }

        const spotlight = board.ideas.find(idea => idea.id === spotlightIdeaId && idea.status === "inbox") || null;
        const spotlightHasDebate = spotlight ? boardOperations.hasOpenDebate(board, spotlight.id) : false;
        const counts = insights.statusCounts;
        pulseStats.innerHTML = `
            <span><b>${counts.active}</b> active</span>
            <span><b>${counts.queue}</b> queued</span>
            <span><b>${counts.inbox}</b> inbox</span>
            <span><b>${counts.done}</b> done</span>
            <span><b>${insights.completionPercent}%</b> complete</span>`;
        const activeIdeas = [...insights.activeIdeas].sort((left, right) => Number(right.activeBy === myQueueLane()) - Number(left.activeBy === myQueueLane()));
        const nextUp = orderedLaneIdeas(myQueueLane())[0] || orderedLaneIdeas("Shared")[0] || insights.next;
        pulseFlow.innerHTML = `
            <article><span>Active${activeIdeas.length > 1 ? ` (${activeIdeas.length})` : ""}</span>${activeIdeas.length
                ? `<ul class="pulse-active-list">${activeIdeas.map(idea => `<li><b>${escapeHtml(idea.title)}</b>${idea.activeBy === "Dopey" || idea.activeBy === "Gourds" ? `<small class="lane-badge lane-${idea.activeBy.toLowerCase()}">${idea.activeBy}</small>` : ""}${promptPair("data-pulse-flow-action", "walkthrough", idea.id, "Walkthrough", "Open a detailed walkthrough prompt", "prompt-pair-strong")}</li>`).join("")}</ul>`
                : "<b>No Active tasks</b>"}</article>
            <article><span>Next Up${nextUp?.queueLane ? ` &middot; ${escapeHtml(nextUp.queueLane)} queue` : ""}</span><b>${escapeHtml(nextUp?.title || "Queue is clear")}</b></article>`;
        const categoryEntries = Object.entries(insights.categoryCounts)
            .sort((left, right) => right[1] - left[1] || categoryRank(left[0]) - categoryRank(right[0]));
        pulseCategories.innerHTML = categoryEntries
            .map(([category, count]) => `<span class="${categoryClass(category)}"><i></i><b>${escapeHtml(category)}</b><em>${count}</em></span>`)
            .join("") || `<p class="empty">Capture an idea to begin tracking category balance.</p>`;
        renderCategoryChart(categoryEntries);
        rerollSpotlight.disabled = counts.inbox < 2;
        pulseSpotlight.innerHTML = spotlight
            ? `<article class="spotlight-card ${categoryClass(spotlight.category)}">
                <span class="category">${escapeHtml(spotlight.category)}</span>
                <h3>${escapeHtml(spotlight.title)}</h3>
                <p>${escapeHtml(spotlight.details || "No notes yet.")}</p>
                <div class="card-actions">
                    <button data-pulse-action="copy" data-id="${escapeHtml(spotlight.id)}" class="secondary" title="Copy idea summary">Copy</button>
                    ${promptPair("data-pulse-action", "discuss", spotlight.id, "Discuss", "Discuss this Inbox idea")}
                    ${spotlightHasDebate ? '<button data-pulse-action="debate" data-id="' + escapeHtml(spotlight.id) + '" title="View the open shared debate">View Debate</button>' : `<button data-pulse-action="queue" data-id="${escapeHtml(spotlight.id)}" class="secondary" title="Append this Inbox idea to My Queue">My Queue</button>
                    ${promptPair("data-pulse-action", "activate", spotlight.id, "Make Active", "Make this idea Active and open its prompt", "prompt-pair-strong")}`}
                </div>
            </article>`
            : `<p class="empty">Inbox is clear, every egg is in its basket. New captures will show up here.</p>`;
        syncCollapseState(document.getElementById("pulse-panel"));
    }

function renderGeneratedIdea()
    {
        const generatorSeenIds = generatorSeenByType[generatorTypeId] || [];
        const availableCount = ideaGenerator.availableIdeas(board.ideas, generatorSeenIds, generatorTypeId).length;
        const totalUnimplemented = ideaGenerator.availableIdeas(board.ideas, [], generatorTypeId).length;
        const filteredCatalogCount = ideaGenerator.availableIdeas([], [], generatorTypeId).length;
        const selectedType = ideaGenerator.ideaTypes.find(type => type.id === generatorTypeId);
        const cycleNumber = generatorCycleByType[generatorTypeId] || 1;
        generatedCard.className = `generator-card ${currentGeneratedIdea ? categoryClass(currentGeneratedIdea.category) : "category-general"}`;

        if (!currentGeneratedIdea)
            {
                generatedCategory.textContent = "Exhausted";
                generatedFlavor.textContent = "Idea Lab";
                generatedTitle.textContent = "No unused ideas remain in this catalog";
                generatedDetails.textContent = "Every curated suggestion is already represented on the board. New catalog ideas can be added in a future extension update.";
                saveGeneratedInbox.disabled = true;
                saveGeneratedQueue.disabled = true;
                copyGenerated.disabled = true;
            }
        else
            {
                generatedCategory.textContent = currentGeneratedIdea.category;
                generatedFlavor.textContent = currentGeneratedIdea.flavor;
                generatedTitle.textContent = currentGeneratedIdea.title;
                generatedDetails.textContent = currentGeneratedIdea.details;
                saveGeneratedInbox.disabled = false;
                saveGeneratedQueue.disabled = false;
                copyGenerated.disabled = false;
            }

        generatorCount.textContent = `${selectedType?.label || "All ideas"} · cycle ${cycleNumber} · ${generatorSeenIds.length} rolled · ${availableCount} unseen · ${totalUnimplemented}/${filteredCatalogCount} not on board`;
    }

function rollIdea()
    {
        if (!ideaLabAllowed)
            {
                return;
            }

        const result = ideaGenerator.rollCycle(
            board.ideas,
            generatorSeenByType[generatorTypeId] || [],
            generatorTypeId,
            Math.random,
            generatorLastIdByType[generatorTypeId] || null
        );
        currentGeneratedIdea = result.idea;
        generatorSeenByType[generatorTypeId] = result.seenIds;

        if (currentGeneratedIdea)
            {
                generatorLastIdByType[generatorTypeId] = currentGeneratedIdea.id;
            }

        if (!generatorCycleByType[generatorTypeId])
            {
                generatorCycleByType[generatorTypeId] = 1;
            }

        if (result.startedNewCycle)
            {
                generatorCycleByType[generatorTypeId] += 1;
                showNotice(`Starting ${ideaGenerator.ideaTypes.find(type => type.id === generatorTypeId)?.label || "Idea Lab"} cycle ${generatorCycleByType[generatorTypeId]}.`);
            }

        persistViewState();
        renderGeneratedIdea();
    }

function saveGeneratedIdea(status)
    {
        if (!ideaLabAllowed || !currentGeneratedIdea)
            {
                return;
            }

        if (ideaGenerator.isAlreadyKnown(currentGeneratedIdea, board.ideas))
            {
                showNotice("That idea is already on the board. Rolling another.", true);
                rollIdea();
                return;
            }

        const savedTitle = currentGeneratedIdea.title;
        rememberBoard(`Save generated idea: ${savedTitle}`);
        const newIdea = {
            id: makeId(savedTitle),
            sourceId: currentGeneratedIdea.id,
            title: savedTitle,
            details: currentGeneratedIdea.details,
            category: currentGeneratedIdea.category,
            categoryMode: "manual",
            status: "inbox",
            assignedTo: status === "queue" ? myQueueLane() : "Unassigned",
            createdAt: new Date().toISOString(),
            createdBy: collaboratorName,
            updatedAt: new Date().toISOString(),
            updatedBy: collaboratorName
        };
        board.ideas.push(newIdea);

        if (status === "queue")
            {
                boardOperations.queueInLane(board, newIdea.id, myQueueLane());
            }
        render();
        save();
        currentGeneratedIdea = null;
        rollIdea();
    }

function actionButtons(idea, indexInSection, sectionLength)
    {
        const assignedToMe = idea.assignedTo === collaboratorName || idea.assignedTo === "Both";
        const openDebate = boardOperations.hasOpenDebate(board, idea.id);
        const buttons = [
            `<button data-action="toggle-my-assignment" data-id="${escapeHtml(idea.id)}" class="secondary" title="${assignedToMe ? "Remove yourself as owner" : "Add yourself as an owner"}">${assignedToMe ? "Unassign me" : "Assign to me"}</button>`,
            `<button data-action="toggle-category-lock" data-id="${escapeHtml(idea.id)}" class="icon-button" title="${idea.categoryMode === "manual" ? "Unlock category and classify from title and notes" : "Lock the current category so Auto-organize cannot change it"}" aria-label="${idea.categoryMode === "manual" ? "Unlock category" : "Lock category"}">${idea.categoryMode === "manual" ? "&#128275;" : "&#128274;"}</button>`,
            `<button data-action="edit" data-id="${escapeHtml(idea.id)}" class="icon-button" title="Edit idea" aria-label="Edit idea">&#9998;</button>`,
            `<button data-action="copy" data-id="${escapeHtml(idea.id)}" class="icon-button" title="Copy idea summary" aria-label="Copy idea summary">&#128203;</button>`,
            promptPair("data-action", "discuss", idea.id, "&#128172; Discuss", "Discuss this idea privately"),
            `<button data-action="debate" data-id="${escapeHtml(idea.id)}" class="secondary" title="${openDebate ? "View the open shared debate" : "Start or view a shared debate"}">${openDebate ? "View Debate" : "Start Debate"}</button>`
        ];

        if (!openDebate && idea.status !== "active" && idea.status !== "done")
            {
                buttons.push(promptPair("data-action", "activate", idea.id, "Make Active", "Make this idea Active and open its prompt", "prompt-pair-strong"));
            }

        if (!openDebate && idea.status === "inbox")
            {
                buttons.push(`<button data-action="queue" data-lane="${myQueueLane()}" data-id="${escapeHtml(idea.id)}" class="secondary" title="Add to your queue">My Queue</button>`);
                buttons.push(`<button data-action="queue" data-lane="Shared" data-id="${escapeHtml(idea.id)}" class="secondary" title="Add to Shared Queue">Shared Queue</button>`);
                buttons.push(`<button data-action="queue" data-lane="${otherQueueLane()}" data-id="${escapeHtml(idea.id)}" class="secondary" title="Hand off to ${otherQueueLane()}">${otherQueueLane()} Queue</button>`);
            }

        if (idea.status === "queue")
            {
                const queue = orderedLaneIdeas(idea.queueLane);
                const queueIndex = queue.findIndex(candidate => candidate.id === idea.id);
                buttons.push(`<button data-action="move-up" data-id="${escapeHtml(idea.id)}" class="icon-button" title="Move up" aria-label="Move up" ${queueIndex === 0 ? "disabled" : ""}>&#8593;</button>`);
                buttons.push(`<button data-action="move-down" data-id="${escapeHtml(idea.id)}" class="icon-button" title="Move down" aria-label="Move down" ${queueIndex === queue.length - 1 ? "disabled" : ""}>&#8595;</button>`);
                [myQueueLane(), "Shared", otherQueueLane()].filter(lane => lane !== idea.queueLane).forEach(lane =>
                    buttons.push(`<button data-action="handoff" data-lane="${lane}" data-id="${escapeHtml(idea.id)}" class="secondary" title="Move to ${lane} queue">To ${lane}</button>`));
                buttons.push(`<button data-action="remove-queue" data-id="${escapeHtml(idea.id)}" class="secondary" title="Return this idea to Inbox">Remove from Queue</button>`);
            }

        if (idea.status === "active")
            {
                buttons.push(promptPair("data-action", "walkthrough", idea.id, "Walkthrough", "Open a detailed walkthrough prompt", "prompt-pair-strong"));

                // Desktop app only: follow the walkthrough Claude wrote in its own window beside your code.
                if (window.ideaGuide)
                    {
                        buttons.push(`<button data-action="pop-out-guide" data-id="${escapeHtml(idea.id)}" class="secondary" title="Open this task's walkthrough in its own window: paste what Claude wrote, tick steps, copy code line by line">Guide ↗</button>`);
                    }

                // The other person's Active card: show only what makes sense for me, so one click of mine
                // can't finish their task, start my next one, or pull their task into my queue by surprise.
                if (["Dopey", "Gourds"].includes(idea.activeBy) && idea.activeBy !== collaboratorName && ["Dopey", "Gourds"].includes(collaboratorName))
                    {
                        buttons.push(`<button data-action="takeover" data-id="${escapeHtml(idea.id)}" class="secondary" title="${escapeHtml(idea.activeBy)} started this. Take it over so it becomes your Active task.">Take Over</button>`);
                    }
                else
                    {
                        buttons.push(`<button data-action="complete" data-id="${escapeHtml(idea.id)}" title="Finish this idea and make the next idea in your queue Active">Complete &amp; Start Next</button>`);
                        buttons.push(`<button data-action="queue" data-lane="${myQueueLane()}" data-id="${escapeHtml(idea.id)}" class="secondary" title="Stop working on this for now and put it back in your queue">Back to My Queue</button>`);
                    }
            }

        if (nudgedForMe(idea))
            {
                buttons.push(`<button data-action="nudge-ack" data-id="${escapeHtml(idea.id)}" class="nudge-ack" title="Tell ${escapeHtml(idea.nudge.by)} you're on it and clear the nudge">On it</button>`);
            }
        else if (idea.status !== "done" && ["Dopey", "Gourds"].includes(collaboratorName))
            {
                const target = nudgeTarget(idea);
                const already = idea.nudge && idea.nudge.by === collaboratorName && idea.nudge.to === target;
                buttons.push(`<button data-action="nudge" data-id="${escapeHtml(idea.id)}" class="nudge-button${already ? " is-sent" : ""}" title="${already ? `You nudged ${escapeHtml(target)} ${nudgeAge(idea.nudge.at)}. Press again to nudge harder.` : `Poke ${escapeHtml(target)}: this card goes to the top of their board and pops up a notification`}">&#128276; ${already ? `Nudged${idea.nudge.count > 1 ? ` &times;${idea.nudge.count}` : ""}` : `Nudge ${escapeHtml(target)}`}</button>`);
            }

        if (idea.status !== "done")
            {
                buttons.push(`<button data-action="done" data-id="${escapeHtml(idea.id)}" class="secondary" title="Mark done without starting another idea">Done</button>`);
            }
        else
            {
                buttons.push(`<button data-action="inbox" data-id="${escapeHtml(idea.id)}" class="secondary" title="Return to inbox">Reopen</button>`);
            }

        buttons.push(`<button data-action="delete" data-id="${escapeHtml(idea.id)}" class="icon-button danger" title="Move to shared Trash for 30 days" aria-label="Move idea to Trash">&#215;</button>`);

        // Active cards keep their main moves in view (Edit, Walkthrough, Guide, Complete or Take Over);
        // everything else tucks into a "More" menu so the card stays one tidy row.
        if (idea.status === "active")
            {
                const main = /data-action="(edit|walkthrough|pop-out-guide|complete|takeover|nudge|nudge-ack)"/;
                const front = buttons.filter(html => main.test(html));
                const tucked = buttons.filter(html => !main.test(html));
                return front.join("")
                    + `<details class="card-more"><summary class="secondary" title="More actions for this idea" aria-label="More actions for this idea">More &#9662;</summary>`
                    + `<div class="card-more-menu" role="group" aria-label="More actions">${tucked.join("")}</div></details>`;
            }

        return buttons.join("");
    }

function renderCard(idea, indexInSection, sectionLength)
    {
        const queueIndex = idea.status === "queue" ? orderedLaneIdeas(idea.queueLane).findIndex(candidate => candidate.id === idea.id) : -1;
        const queueNumber = idea.status === "queue" ? `<span class="queue-number" title="Queue position">${queueIndex + 1}</span>` : "";
        const category = escapeHtml(idea.category);
        const discussion = board.discussions.find(item => item.ideaId === idea.id);
        const debateBadge = discussion ? `<span class="debate-badge ${discussion.status}">${discussion.status === "open" ? "Open debate" : "Debate resolved"}</span>` : "";
        const activeOwner = idea.activeBy === "Dopey" || idea.activeBy === "Gourds" ? idea.activeBy : "";
        const laneBadge = idea.status === "queue" ? `<span class="lane-badge lane-${escapeHtml(idea.queueLane.toLowerCase())}">${escapeHtml(idea.queueLane)} queue</span>`
            : idea.status === "active" ? `<span class="lane-badge active-badge ${activeOwner ? `lane-${activeOwner.toLowerCase()}` : "lane-shared"}" title="${activeOwner ? `${activeOwner} made this Active` : "Active"}">Active${activeOwner ? ` &middot; ${activeOwner}` : ""}</span>` : "";

        const nudgeBanner = nudgedForMe(idea)
            ? `<p class="nudge-banner" role="status">&#128276; <b>${escapeHtml(idea.nudge.by)} nudged you</b>${idea.nudge.count > 1 ? ` &times;${idea.nudge.count}` : ""} &middot; ${nudgeAge(idea.nudge.at)}. Keep this one moving.</p>`
            : idea.nudge && idea.nudge.by === collaboratorName && idea.status !== "done"
            ? `<p class="nudge-sent">&#128276; You nudged ${escapeHtml(idea.nudge.to)} ${nudgeAge(idea.nudge.at)}</p>`
            : "";

        return `<article class="idea-card ${categoryClass(idea.category)} ${idea.status === "active" ? "is-active" : ""} ${nudgedForMe(idea) ? "is-nudged" : ""}" data-idea-id="${escapeHtml(idea.id)}">${nudgeBanner}
            <div class="card-heading">
                <div>
                    <span class="category">${category}</span>
                    <span class="category-mode" title="${idea.categoryMode === "manual" ? "This category stays fixed when the title, notes, or Auto-organize changes." : "This category is recalculated from the title and notes."}">${idea.categoryMode === "manual" ? "Category locked" : "Category automatic"}</span>
                    ${laneBadge}${debateBadge}
                    <h3>${escapeHtml(idea.title)}</h3>
                </div>
                ${queueNumber}
            </div>
            ${notesBlock(idea)}
            <p class="idea-assignee"><b>Assigned:</b> ${escapeHtml(idea.assignedTo || "Unassigned")}</p>
            <p class="idea-attribution">${idea.createdBy && idea.createdBy !== "Unknown" ? `Created by ${escapeHtml(idea.createdBy)}` : "Added before names were tracked"} · last changed by ${escapeHtml(idea.updatedBy && idea.updatedBy !== "Unknown" ? idea.updatedBy : idea.createdBy && idea.createdBy !== "Unknown" ? idea.createdBy : "someone")}</p>
            <div class="card-actions">${actionButtons(idea, indexInSection, sectionLength)}</div>
        </article>`;
    }

function matchesFilters(idea)
    {
        const search = filters.search.trim().toLowerCase();
        const matchesSearch = !search || `${idea.title} ${idea.details} ${idea.category}`.toLowerCase().includes(search);
        const matchesStatus = filters.status === "all" || idea.status === filters.status;
        const matchesCategory = filters.category === "all" || idea.category === filters.category;
        const creator = idea.createdBy || "Unknown";
        const matchesCollaborator = filters.collaborator === "all" || creator === filters.collaborator;
        const assignedTo = idea.assignedTo || "Unassigned";
        const matchesAssignee = filters.assignee === "all"
            || (filters.assignee === "me"
                ? assignedTo === collaboratorName || assignedTo === "Both" || (idea.status === "queue" && idea.queueLane === myQueueLane())
                : assignedTo === filters.assignee);
        return matchesSearch && matchesStatus && matchesCategory && matchesCollaborator && matchesAssignee;
    }

function renderGroupedIdeas(ideas, status)
    {
        const groups = new Map();

        ideas.forEach(idea =>
            {
                const group = groups.get(idea.category) || [];
                group.push(idea);
                groups.set(idea.category, group);
            });

        return [...groups.entries()]
            .sort(([left], [right]) => categoryRank(left) - categoryRank(right))
            .map(([category, groupIdeas]) => `<details class="category-group ${categoryClass(category)}" data-collapse-key="board-${status}-category-${categoryClass(category)}" data-default-open="true" data-filter-reveal="true" open>
                <summary class="category-heading">
                    <span>${escapeHtml(category)}</span><b>${groupIdeas.length}</b>
                </summary>
                <div class="idea-list">${groupIdeas.map((idea, index) => renderCard(idea, index, groupIdeas.length)).join("")}</div>
            </details>`).join("");
    }

function updateCategoryFilter()
    {
        const categories = [...new Set(board.ideas.map(idea => idea.category))]
            .sort((left, right) => categoryRank(left) - categoryRank(right));
        categoryFilter.innerHTML = `<option value="all">All categories</option>${categories
            .map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}`;
        categoryFilter.value = categories.includes(filters.category) ? filters.category : "all";
        filters.category = categoryFilter.value;
    }

function updateStats(filteredCount)
    {
        const active = board.ideas.filter(idea => idea.status === "active").length;
        const queued = board.ideas.filter(idea => idea.status === "queue").length;
        statsElement.innerHTML = `<span><b>${filteredCount}</b> shown</span><span><b>${active}</b> active</span><span><b>${queued}</b> queued</span><span><b>${board.ideas.length}</b> total</span>`;
    }

function render()
    {
        updateCategoryFilter();
        const visibleIdeas = board.ideas.filter(matchesFilters);
        updateStats(visibleIdeas.length);

        boardElement.innerHTML = sectionDefinitions.map(section =>
            {
                const ideas = visibleIdeas.filter(idea => idea.status === section.status);

                if (section.status === "active")
                    {
                        // your own Active tasks first, then your partner's
                        ideas.sort((left, right) => Number(right.activeBy === myQueueLane()) - Number(left.activeBy === myQueueLane()));
                    }

                // Nudges are prioritized: a nudged card jumps to the top of its section.
                ideas.splice(0, ideas.length, ...nudgeFirst(ideas));

                const allSectionIdeas = board.ideas.filter(idea => idea.status === section.status);

                if (filters.status !== "all" && filters.status !== section.status)
                    {
                        return "";
                    }

                const cards = ideas.length
                    ? (section.status === "active"
                        ? renderActiveGroups(ideas)
                        : section.status === "queue"
                        ? renderQueueLanes(ideas)
                        : section.status === "inbox" || section.status === "done"
                        ? renderGroupedIdeas(ideas, section.status)
                        : `<div class="idea-list">${ideas.map((idea, index) => renderCard(idea, index, ideas.length)).join("")}</div>`)
                    : `<p class="empty">${allSectionIdeas.length ? "No ideas match the current filters." : section.empty}</p>`;

                return `<details class="board-section" data-status="${section.status}" data-collapse-key="board-${section.status}" data-default-open="true" data-filter-reveal="true" open>
                    <summary class="section-heading">
                        <h2>${section.title}</h2>
                        <span>${ideas.length}${ideas.length !== allSectionIdeas.length ? ` / ${allSectionIdeas.length}` : ""}</span>
                    </summary>
                    ${cards}
                </details>`;
            }).join("");
        renderCollaboratorStrip();
        syncCollapseState(boardElement);
    }

// Active splits into yours (open) and your partner's (folded), so your own work is what you see first.
function renderActiveGroups(ideas)
    {
        const partner = otherQueueLane();
        const mine = ideas.filter(idea => idea.activeBy !== partner);
        const theirs = ideas.filter(idea => idea.activeBy === partner);
        const list = group => `<div class="idea-list">${group.map((idea, index) => renderCard(idea, index, group.length)).join("")}</div>`;
        const mineBlock = mine.length ? list(mine) : '<p class="empty">Nothing Active for you yet. Press Make Active on a card in your queue when you are ready to hatch it.</p>';

        if (!theirs.length)
            {
                return mineBlock;
            }

        return `${mineBlock}
            <details class="queue-lane active-partner lane-${partner.toLowerCase()}" data-collapse-key="board-active-${partner.toLowerCase()}" data-default-open="false" data-filter-reveal="true">
                <summary class="queue-lane-heading"><h3>${partner} is working on</h3><span>${theirs.length}</span></summary>
                ${list(theirs)}
            </details>`;
    }

function renderQueueLanes(visibleIdeas)
    {
        return ["Dopey", "Gourds", "Shared"].map(lane =>
            {
                const allLaneIdeas = orderedLaneIdeas(lane);
                const visibleIds = new Set(visibleIdeas.map(idea => idea.id));
                const laneIdeas = allLaneIdeas.filter(idea => visibleIds.has(idea.id));
                const emptyState = allLaneIdeas.length
                    ? `<p class="empty">${allLaneIdeas.length} queued idea${allLaneIdeas.length === 1 ? " is" : "s are"} hidden by the current filters. <button data-action="clear-filters" class="secondary">Clear filters</button></p>`
                    : '<p class="empty">No work in this lane. Fresh out of eggs.</p>';
                return `<details class="queue-lane lane-${lane.toLowerCase()}" data-collapse-key="board-queue-lane-${lane.toLowerCase()}" data-default-open="true" data-filter-reveal="true" open>
                    <summary class="queue-lane-heading"><h3>${lane}</h3><span>${laneIdeas.length}${laneIdeas.length !== allLaneIdeas.length ? ` / ${allLaneIdeas.length}` : ""}</span></summary>
                    ${laneIdeas.length ? `<div class="idea-list">${nudgeFirst(laneIdeas).map((idea, index) => renderCard(idea, index, laneIdeas.length)).join("")}</div>` : emptyState}
                </details>`;
            }).join("");
    }

function findIdea(id)
    {
        return board.ideas.find(idea => idea.id === id);
    }

function populateEditorCategories(idea)
    {
        const knownCategory = categoryDefinitions.some(category => category.name === idea.category);
        const customOption = !knownCategory ? `<option value="manual:${escapeHtml(idea.category)}">Lock to ${escapeHtml(idea.category)} (custom)</option>` : "";
        editorCategory.innerHTML = `<option value="auto">Automatic — follow title and notes (${escapeHtml(inferCategory(idea.title, idea.details))})</option>${categoryDefinitions
            .map(category => `<option value="manual:${escapeHtml(category.name)}">Lock to ${escapeHtml(category.name)}</option>`).join("")}${customOption}`;
        editorCategory.value = idea.categoryMode === "manual" ? `manual:${idea.category}` : "auto";
    }

function persistFilters()
    {
        persistViewState();
        render();
    }

function activateIdea(idea)
    {
        rememberBoard(`Make active: ${idea.title}`);
        const activated = boardOperations.activate(board, idea.id, myQueueLane());

        if (!activated)
            {
                history.undo();
                updateUndoButton();
                showNotice("Resolve the open debate before making this idea Active.", true);
                return;
            }
        touchIdea(idea);
        render();
        revealActiveIdea(idea);
        save("activate", idea.id);
    }

// After "Make Active" the card moves to the Active section at the top. Scroll to it and
// highlight it so it never looks like it vanished; explain when filters are hiding it.
function revealActiveIdea(idea)
    {
        if (activeTab !== "board")
            {
                showNotice(`"${idea.title}" is now Active.`);
                return;
            }

        const card = [...boardElement.querySelectorAll("article.idea-card.is-active")]
            .find(element => element.querySelector(`[data-id="${CSS.escape(idea.id)}"]`));

        if (!card)
            {
                showNotice(`"${idea.title}" is now Active. Your search or filters are hiding it; press Reset View to see it.`);
                return;
            }

        card.scrollIntoView({block: "center", behavior: "smooth"});
        card.classList.add("just-moved");
        setTimeout(() => card.classList.remove("just-moved"), 2200);
        showNotice(`"${idea.title}" is now Active (top of the board).`);
    }

function moveQueueIdea(idea, offset)
    {
        const queue = orderedLaneIdeas(idea.queueLane);
        const currentQueueIndex = queue.findIndex(candidate => candidate.id === idea.id);
        const target = queue[currentQueueIndex + offset];

        if (!target)
            {
                return;
            }

        rememberBoard(`Reorder queue: ${idea.title}`);
        const ids = queue.map(candidate => candidate.id);
        [ids[currentQueueIndex], ids[currentQueueIndex + offset]] = [ids[currentQueueIndex + offset], ids[currentQueueIndex]];
        boardOperations.reorderQueueLane(board, idea.queueLane, ids);
        touchIdea(idea);
        touchIdea(target);
        render();
        save();
    }

captureForm.addEventListener("submit", event =>
    {
        event.preventDefault();
        const title = captureTitle.value.trim();

        if (!title)
            {
                showNotice("Type a title for the idea first.", true);
                captureTitle.focus();
                return;
            }

        rememberBoard(`Add idea: ${title}`, {addsCard: true});
        const selectedCategory = captureCategory.value;
        vscode.postMessage({type: "capture", idea: {
            title,
            details: captureDetails.value.trim(),
            categoryMode: selectedCategory === "auto" ? "auto" : "manual",
            category: selectedCategory === "auto" ? inferCategory(title, captureDetails.value) : selectedCategory.replace(/^manual:/, ""),
            destination: captureDestination.value
        }});
        captureTitle.value = "";
        captureDetails.value = "";
        captureCategory.value = "auto";
        captureDestination.value = "inbox";
        categoryPreview.textContent = "Auto: General";
        render();
        captureTitle.focus();
    });

// Long notes start folded to a few lines so the board stays easy to scan; "Show more" opens them.
const LONG_NOTES = 360;
// Active cards' "More" menu: one open at a time; it closes after a choice, a click elsewhere or Escape.
document.addEventListener("click", event =>
    {
        const inside = event.target.closest?.(".card-more");
        document.querySelectorAll(".card-more[open]").forEach(menu =>
            {
                if (menu !== inside || event.target.closest(".card-more-menu button"))
                    {
                        menu.open = false;
                    }
            });
    });

document.addEventListener("keydown", event =>
    {
        if (event.key !== "Escape")
            {
                return;
            }

        document.querySelectorAll(".card-more[open]").forEach(menu =>
            {
                menu.open = false;
                menu.querySelector("summary")?.focus();
            });
    });

const expandedNotes = new Set();

function notesBlock(idea)
    {
        if (!idea.details)
            {
                return `<p class="muted">No notes yet.</p>`;
            }

        if (idea.details.length <= LONG_NOTES)
            {
                return `<p class="idea-notes">${escapeHtml(idea.details)}</p>`;
            }

        const open = expandedNotes.has(idea.id);
        return `<p class="idea-notes is-long ${open ? "is-open" : ""}">${escapeHtml(idea.details)}</p>
            <button type="button" class="notes-toggle" data-notes-toggle="${escapeHtml(idea.id)}" aria-expanded="${open}">${open ? "Show less" : "Show more"}</button>`;
    }

boardElement.addEventListener("click", event =>
    {
        const toggle = event.target.closest("button[data-notes-toggle]");

        if (!toggle)
            {
                return;
            }

        const id = toggle.dataset.notesToggle;
        const open = !expandedNotes.has(id);
        open ? expandedNotes.add(id) : expandedNotes.delete(id);
        toggle.previousElementSibling?.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.textContent = open ? "Show less" : "Show more";
    });

boardElement.addEventListener("click", event =>
    {
        const button = event.target.closest("button[data-action]");

        if (!button)
            {
                return;
            }

        if (button.dataset.action === "clear-filters")
            {
                filters = {search: "", status: "all", category: "all", collaborator: "all", assignee: "all"};
                searchInput.value = "";
                statusFilter.value = "all";
                categoryFilter.value = "all";
                collaboratorFilter.value = "all";
                assigneeFilter.value = "all";
                persistFilters();
                showNotice("Board filters cleared.");
                return;
            }

        const idea = findIdea(button.dataset.id);

        if (!idea)
            {
                return;
            }

        switch (button.dataset.action)
            {
                case "toggle-category-lock":
                    rememberBoard(`${idea.categoryMode === "manual" ? "Unlock" : "Lock"} category: ${idea.title}`);

                    if (idea.categoryMode === "manual")
                        {
                            idea.categoryMode = "auto";
                            idea.category = inferCategory(idea.title, idea.details);
                            showNotice(`Category unlocked. "${idea.title}" now follows its title and notes.`);
                        }
                    else
                        {
                            idea.categoryMode = "manual";
                            showNotice(`Locked "${idea.title}" to ${idea.category}.`);
                        }

                    touchIdea(idea);
                    render();
                    save();
                    break;
                case "toggle-my-assignment":
                    if (collaboratorName === "Unknown")
                        {
                            showNotice("Sign in to GitHub before assigning work.", true);
                            break;
                        }

                    rememberBoard(`Change assignment: ${idea.title}`);

                    boardOperations.toggleAssignee(idea, collaboratorName);
                    touchIdea(idea);
                    render();
                    save();
                    break;
                case "edit":
                    editorId.value = idea.id;
                    editorTitle.value = idea.title;
                    editorDetails.value = idea.details;
                    populateEditorCategories(idea);
                    editorAssignee.value = idea.assignedTo || "Unassigned";
                    editorOpenedWith = {title: idea.title, details: idea.details || "", category: editorCategory.value, assignedTo: editorAssignee.value};
                    editorNote.hidden = true;
                    editor.showModal();
                    editorTitle.focus();
                    break;
                case "copy":
                    copyIdea(idea, idea.status);
                    break;
                case "discuss":
                    openCopilotDiscussion(idea);
                    break;
                case "debate":
                    openDebateForIdea(idea);
                    break;
                case "activate":
                    activateIdea(idea);
                    break;
                case "walkthrough":
                    generateWalkthrough(idea.id);
                    break;
                case "pop-out-guide":
                    window.ideaGuide?.open({id: `walkthrough/${idea.id}`, kind: "walkthrough", eyebrow: "WALKTHROUGH", title: idea.title, text: ""});
                    break;
                case "nudge":
                    {
                        const target = nudgeTarget(idea);

                        if (!["Dopey", "Gourds"].includes(collaboratorName) || target === collaboratorName)
                            {
                                showNotice("Sign in to GitHub before nudging.", true);
                                break;
                            }

                        const again = idea.nudge && idea.nudge.by === collaboratorName && idea.nudge.to === target;

                        if (again && Date.now() - Date.parse(idea.nudge.at) < 60000)
                            {
                                showNotice(`You nudged ${target} less than a minute ago. Give the board a moment to reach them.`);
                                break;
                            }

                        idea.nudge = {by: collaboratorName, to: target, at: new Date().toISOString(), count: again ? Math.min(99, (idea.nudge.count || 1) + 1) : 1};
                        touchIdea(idea);
                        render();
                        save();
                        showNotice(`Nudged ${target}: "${idea.title}" is now at the top of their board.`);
                    }
                    break;
                case "nudge-ack":
                    {
                        const from = idea.nudge?.by || "your partner";
                        delete idea.nudge;
                        touchIdea(idea);
                        render();
                        save();
                        showNotice(`Cleared. ${from} can see you're on it.`);
                    }
                    break;
                case "takeover":
                    rememberBoard(`Take over: ${idea.title}`);
                    idea.activeBy = collaboratorName;
                    touchIdea(idea);
                    render();
                    save();
                    showNotice(`"${idea.title}" is now your Active task.`);
                    break;
                case "queue":
                    rememberBoard(`Queue idea: ${idea.title}`);
                    boardOperations.queueInLane(board, idea.id, button.dataset.lane || myQueueLane());
                    touchIdea(idea);
                    render();
                    save();
                    break;
                case "handoff":
                    rememberBoard(`Handoff queue idea: ${idea.title}`);
                    boardOperations.handoffQueueItem(board, idea.id, button.dataset.lane);
                    idea.assignedTo = button.dataset.lane === "Shared" ? "Both" : button.dataset.lane;
                    touchIdea(idea);
                    render();
                    save();
                    break;
                case "move-up":
                    moveQueueIdea(idea, -1);
                    break;
                case "move-down":
                    moveQueueIdea(idea, 1);
                    break;
                case "remove-queue":
                    rememberBoard(`Remove from queue: ${idea.title}`);
                    boardOperations.removeFromQueue(board.ideas, idea.id);
                    touchIdea(idea);
                    render();
                    save();
                    break;
                case "complete":
                    rememberBoard(`Complete idea: ${idea.title}`);
                    {
                        const next = boardOperations.completeAndStartNext(board, idea.id, myQueueLane());
                        touchIdea(idea);

                        if (next)
                            {
                                next.status = "active";
                                touchIdea(next);
                                render();
                                save("activate", next.id);
                            }
                        else
                            {
                                render();
                                save();
                            }
                    }
                    break;
                case "done":
                    rememberBoard(`Mark done: ${idea.title}`);
                    idea.status = "done";
                    touchIdea(idea);
                    render();
                    save();
                    break;
                case "inbox":
                    rememberBoard(`Reopen idea: ${idea.title}`);
                    idea.status = "inbox";
                    touchIdea(idea);
                    render();
                    save();
                    break;
                case "delete":
                    pendingTrashIdeaId = idea.id;
                    trashConfirmationMessage.textContent = `“${idea.title}” will leave the board.`;
                    trashConfirmation.showModal();
                    break;
            }
    });

editorForm.addEventListener("submit", event =>
    {
        event.preventDefault();
        const idea = findIdea(editorId.value);

        if (!idea || !editorTitle.value.trim())
            {
                return;
            }

        // The card can change on the other PC while this window is open. Save only what was changed here, so the
        // other person's words stay. If both changed the notes, show both before saving.
        const opened = editorOpenedWith || {};
        const title = editorTitle.value.trim();
        const details = editorDetails.value.trim();
        const theirs = (idea.details || "").trim();

        if (details !== (opened.details || "").trim() && theirs !== (opened.details || "").trim() && !details.includes(theirs))
            {
                const together = `${details}\n\n[${idea.updatedBy || "The other person"} wrote]\n${theirs}`;

                if (together.length <= 4000)
                    {
                        editorDetails.value = together;
                        editorDetails.dispatchEvent(new Event("input", {bubbles: true}));
                        editorOpenedWith = {...opened, details: idea.details};
                        editorDetails.focus();
                        editorDetails.setSelectionRange(details.length, details.length);
                        editorNote.textContent = `${idea.updatedBy || "The other person"} changed these notes while you were typing. Their words are under yours now. Tidy up, then press Save again.`;
                        editorNote.hidden = false;
                        return;
                    }
            }

        rememberBoard(`Edit idea: ${idea.title}`);

        if (title !== opened.title)
            {
                idea.title = title;
            }

        if (details !== (opened.details || "").trim())
            {
                idea.details = details;
            }

        if (editorCategory.value !== opened.category)
            {
                idea.categoryMode = editorCategory.value === "auto" ? "auto" : "manual";
                idea.category = editorCategory.value.replace(/^manual:/, "");
            }

        if (idea.categoryMode !== "manual")
            {
                idea.category = inferCategory(idea.title, idea.details);
            }

        if (editorAssignee.value !== opened.assignedTo)
            {
                idea.assignedTo = editorAssignee.value;
            }

        touchIdea(idea);
        editor.close();
        render();
        save();
    });

document.getElementById("cancel-edit").addEventListener("click", () => editor.close());
document.getElementById("cancel-trash").addEventListener("click", () =>
    {
        pendingTrashIdeaId = null;
        trashConfirmation.close();
    });
document.getElementById("confirm-trash").addEventListener("click", () =>
    {
        const idea = findIdea(pendingTrashIdeaId);

        if (!idea)
            {
                pendingTrashIdeaId = null;
                trashConfirmation.close();
                showNotice("That idea changed before it could be deleted. Refresh and try again.", true);
                return;
            }

        rememberBoard(`Move to Trash: ${idea.title}`);
        boardOperations.moveToTrash(board, idea.id, collaboratorName);
        pendingTrashIdeaId = null;
        trashConfirmation.close();
        render();
        renderTrash();
        save();
    });
undoButton.addEventListener("click", undoLastChange);
document.getElementById("restore-snapshot").addEventListener("click", () => vscode.postMessage({type: "restoreSnapshot"}));
document.getElementById("recover-missing").addEventListener("click", () => vscode.postMessage({type: "recoverMissing"}));
document.getElementById("recovery-reopen-last").addEventListener("click", () => vscode.postMessage({type: "chatRecovery", action: "reopenLast"}));
document.getElementById("recovery-history").addEventListener("click", () => vscode.postMessage({type: "chatRecovery", action: "history"}));
document.getElementById("recovery-sessions").addEventListener("click", () => vscode.postMessage({type: "chatRecovery", action: "sessions"}));
document.getElementById("recovery-new-chat").addEventListener("click", () => vscode.postMessage({type: "chatRecovery", action: "newWorkspaceChat"}));
document.getElementById("refresh").addEventListener("click", () => vscode.postMessage({type: "refresh"}));
document.getElementById("copy-board").addEventListener("click", copyBoard);
document.getElementById("open-roadmap").addEventListener("click", () => vscode.postMessage({type: "openRoadmap"}));
document.getElementById("help-open-roadmap").addEventListener("click", () => vscode.postMessage({type: "openRoadmap"}));
document.getElementById("reroll-idea").addEventListener("click", rollIdea);
copyGenerated.addEventListener("click", () =>
    {
        if (currentGeneratedIdea)
            {
                copyIdea(currentGeneratedIdea);
            }
    });
saveGeneratedInbox.addEventListener("click", () => saveGeneratedIdea("inbox"));
saveGeneratedQueue.addEventListener("click", () => saveGeneratedIdea("queue"));
generatorType.addEventListener("change", () =>
    {
        generatorTypeId = generatorType.value;
        currentGeneratedIdea = null;
        rollIdea();
    });
scanWorkspaceButton.addEventListener("click", requestWorkspaceScan);
reviewSeverity.addEventListener("change", () =>
    {
        reviewFilters.severity = reviewSeverity.value;
        persistViewState();
        renderReview();
    });
reviewCategory.addEventListener("change", () =>
    {
        reviewFilters.category = reviewCategory.value;
        persistViewState();
        renderReview();
    });
showHiddenFindings.addEventListener("click", () =>
    {
        reviewIgnoredIds = [];
        persistViewState();
        renderReview();
    });
rerollSpotlight.addEventListener("click", chooseSpotlight);
trashList.addEventListener("click", event =>
    {
        const button = event.target.closest("button[data-trash-action='restore']");

        if (!button)
            {
                return;
            }

        const idea = (board.deletedIdeas || []).find(candidate => candidate.id === button.dataset.id);

        if (!idea)
            {
                return;
            }

        rememberBoard(`Restore idea: ${idea.title}`);
        boardOperations.restoreFromTrash(board, idea.id, collaboratorName);
        renderTrash();
        render();
        save();
    });
pulseFlow.addEventListener("click", event =>
    {
        const walkthroughButton = event.target.closest("button[data-pulse-flow-action='walkthrough']");

        if (walkthroughButton)
            {
                generateWalkthrough(walkthroughButton.dataset.id);
            }
    });
pulseSpotlight.addEventListener("click", event =>
    {
        const button = event.target.closest("button[data-pulse-action]");
        const idea = button ? findIdea(button.dataset.id) : null;

        if (!idea || idea.status !== "inbox")
            {
                return;
            }

        switch (button.dataset.pulseAction)
            {
                case "copy":
                    copyIdea(idea, idea.status);
                    break;
                case "discuss":
                    openCopilotDiscussion(idea);
                    break;
                case "queue":
                    rememberBoard(`Queue spotlight idea: ${idea.title}`);
                    boardOperations.queueInLane(board, idea.id, myQueueLane());
                    idea.assignedTo = myQueueLane();
                    touchIdea(idea);
                    spotlightIdeaId = null;
                    render();
                    renderPulse();
                    save();
                    break;
                case "activate":
                    spotlightIdeaId = null;
                    activateIdea(idea);
                    renderPulse();
                    break;
            }
    });
toggleIdeaLab.addEventListener("click", () =>
    {
        if (!ideaLabAllowed)
            {
                return;
            }

        ideaLabVisible = !ideaLabVisible;
        applyAccessMode();
        persistViewState();
        switchTab(activeTab);
    });
collaboratorStrip.addEventListener("click", event =>
    {
        const action = event.target.closest("button[data-strip-action]")?.dataset.stripAction;

        if (action === "debates")
            {
                switchTab("debates");
            }
        else if (action === "nudges")
            {
                filters.status = "all";
                statusFilter.value = "all";
                switchTab("board");
                persistFilters();
                const first = boardElement.querySelector(".idea-card.is-nudged");
                first?.closest("details:not([open])")?.setAttribute("open", "");
                first?.scrollIntoView({behavior: "smooth", block: "center"});
            }
        else if (action === "my-work")
            {
                filters.assignee = "me";
                filters.status = "all";
                assigneeFilter.value = "me";
                statusFilter.value = "all";
                switchTab("board");
                persistFilters();
            }
        else if (action === "shared")
            {
                filters.status = "queue";
                statusFilter.value = "queue";
                switchTab("board");
                persistFilters();
            }
    });
debatesList.addEventListener("click", event =>
    {
        const idea = findIdea(event.target.closest("button[data-debate-action]")?.dataset.id);
        const discussion = idea ? board.discussions.find(item => item.ideaId === idea.id) : null;

        if (idea && discussion)
            {
                showDebateDialog(idea, discussion);
            }
    });
debateForm.addEventListener("submit", event =>
    {
        event.preventDefault();
        const body = debateMessage.value.trim();

        if (!body)
            {
                debateMessage.setCustomValidity("Type a message first.");
                debateMessage.reportValidity();
                return;
            }

        vscode.postMessage({type: "debateAppend", ideaId: debateIdeaId.value, messageId: `message-${debateIdeaId.value}-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 8)}`, kind: debateKind.value, body});
        debateMessage.value = "";
    });
document.getElementById("resolve-debate").addEventListener("click", () =>
    {
        const resolution = debateResolution.value.trim();

        if (!resolution)
            {
                // The page notice sits behind the open dialog, so point at the box itself.
                debateResolution.setCustomValidity("Write the decision here first, then press Resolve debate.");
                debateResolution.reportValidity();
                return;
            }

        vscode.postMessage({type: "debateStatus", ideaId: debateIdeaId.value, status: "resolved", resolution});
    });
debateResolution.addEventListener("input", () => debateResolution.setCustomValidity(""));
debateMessage.addEventListener("input", () => debateMessage.setCustomValidity(""));
reopenDebate.addEventListener("click", () => vscode.postMessage({type: "debateStatus", ideaId: debateIdeaId.value, status: "open"}));
document.getElementById("close-debate").addEventListener("click", () => debateDialog.close());
reviewResults.addEventListener("click", event =>
    {
        const button = event.target.closest("button[data-review-action]");

        if (!button || !reviewReport)
            {
                return;
            }

        const finding = reviewReport.findings.find(candidate => candidate.id === button.dataset.id);

        if (!finding)
            {
                return;
            }

        switch (button.dataset.reviewAction)
            {
                case "open":
                    vscode.postMessage({type: "openFinding", path: finding.path, line: finding.line});
                    break;
                case "copy":
                    copyIdea(findingIdea(finding));
                    break;
                case "discuss":
                    vscode.postMessage({type: "discussFinding", finding, target: nextPromptTarget});
                    break;
                case "inbox":
                    saveReviewFinding(finding, "inbox");
                    break;
                case "queue":
                    saveReviewFinding(finding, "queue");
                    break;
                case "hide":
                    reviewIgnoredIds = [...new Set([...reviewIgnoredIds, finding.id])];
                    persistViewState();
                    renderReview();
                    break;
            }
    });
document.querySelectorAll(".tab").forEach(button =>
    {
        button.addEventListener("click", () => switchTab(button.dataset.tab));
    });
document.getElementById("clear-search").addEventListener("click", () =>
    {
        searchInput.value = "";
        filters.search = "";
        persistFilters();
        searchInput.focus();
    });
document.getElementById("expand-all").addEventListener("click", () => setCurrentTabExpanded(true));
document.getElementById("collapse-all").addEventListener("click", () => setCurrentTabExpanded(false));
document.getElementById("reset-view").addEventListener("click", resetView);
document.addEventListener("toggle", event =>
    {
        const details = event.target.closest?.("details[data-collapse-key]");

        if (!details)
            {
                return;
            }

        if (details.dataset.syncedOpen === String(details.open))
            {
                return;
            }

        details.dataset.syncedOpen = String(details.open);
        collapseState[details.dataset.collapseKey] = details.open;
        persistViewState();
    }, true);
document.getElementById("organize").addEventListener("click", () =>
    {
        let changed = 0;

        const changedIdeas = board.ideas.filter(idea => idea.categoryMode !== "manual"
            && inferCategory(idea.title, idea.details) !== idea.category);

        if (changedIdeas.length)
            {
                rememberBoard("Auto-organize ideas");
            }

        board.ideas.forEach(idea =>
            {
                if (idea.categoryMode !== "manual")
                    {
                        const category = inferCategory(idea.title, idea.details);

                        if (category !== idea.category)
                            {
                                idea.category = category;
                                touchIdea(idea);
                                changed += 1;
                            }
                    }
            });

        render();
        save();
        showNotice(changed ? `Organized ${changed} idea${changed === 1 ? "" : "s"}.` : "Everything is already organized.");
    });

captureTitle.addEventListener("input", () =>
    {
        updateCaptureCategoryPreview();
    });
captureDetails.addEventListener("input", () =>
    {
        updateCaptureCategoryPreview();
    });
captureCategory.addEventListener("change", updateCaptureCategoryPreview);
searchInput.addEventListener("input", () =>
    {
        filters.search = searchInput.value;
        persistFilters();
    });
statusFilter.addEventListener("change", () =>
    {
        filters.status = statusFilter.value;
        persistFilters();
    });
categoryFilter.addEventListener("change", () =>
    {
        filters.category = categoryFilter.value;
        persistFilters();
    });
collaboratorFilter.addEventListener("change", () =>
    {
        filters.collaborator = collaboratorFilter.value;
        persistFilters();
    });
assigneeFilter.addEventListener("change", () =>
    {
        filters.assignee = assigneeFilter.value;
        persistFilters();
    });
document.addEventListener("keydown", event =>
    {
        const isTyping = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement;

        if (event.altKey && ["1", "2", "3", "4", "5", "6", "7", "8"].includes(event.key))
            {
                event.preventDefault();
            switchTab({"1": "recovery", "2": "board", "3": "pulse", "4": "debates", "5": "review", "6": "trash", "7": "help", "8": "lessons"}[event.key]);
            }
        else if (event.ctrlKey && event.key.toLowerCase() === "z" && !isTyping)
            {
                event.preventDefault();
                undoLastChange();
            }
        else if (event.ctrlKey && event.key === "Enter")
            {
                event.preventDefault();

                if (editor.open)
                    {
                        editorForm.requestSubmit();
                    }
                else if (activeTab === "board")
                    {
                        captureForm.requestSubmit();
                    }
            }
        else if (event.key === "/" && !isTyping)
            {
                event.preventDefault();
                switchTab("board");
                searchInput.focus();
            }
        else if (event.key.toLowerCase() === "r" && ideaLabAllowed && activeTab === "generator" && !isTyping)
            {
                event.preventDefault();
                rollIdea();
            }
        else if (event.key === "Escape" && document.activeElement === searchInput)
            {
                searchInput.value = "";
                filters.search = "";
                persistFilters();
                searchInput.blur();
            }
    });

window.addEventListener("message", event =>
    {
        const message = event.data;

        if (message?.type === "recoveryContext")
            {
                planningAvailable = message.planningAvailable === true;
                recoveryWorkspaceName.textContent = message.workspaceName || "No workspace open";
                recoveryWorkspacePath.textContent = message.workspacePath || "";
                recoveryWorkspacePath.title = message.workspacePath || "";
                document.querySelectorAll("[data-planning-tab]").forEach(tab =>
                    {
                        tab.hidden = !planningAvailable || (tab.dataset.tab === "generator" && (!ideaLabAllowed || !ideaLabVisible));
                    });

                if (!planningAvailable && activeTab !== "recovery")
                    {
                        switchTab("recovery");
                    }
            }
        else if (message?.type === "board")
            {
                const boardContext = `${message.collaboratorName}|${message.ideaLabAllowed === true}|${message.boardLocation || ""}`;
                boardRev = Number(message.rev) || 0;

                // The app checks GitHub every few seconds. When nothing changed, leave the screen exactly as it is
                // so open menus, typed text and scroll position are never disturbed.
                if (planningRequested && boardContext === lastBoardContext && JSON.stringify(board) === JSON.stringify(message.board))
                    {
                        return;
                    }

                lastBoardContext = boardContext;
                planningRequested = true;
                accessMode = "collaborator";
                collaboratorName = message.collaboratorName || "Unknown";
                const otherDestination = captureDestination.querySelector('option[value="other"]');

                if (otherDestination && collaboratorName !== "Unknown")
                    {
                        otherDestination.textContent = `${otherQueueLane()}'s Queue`;
                    }
                ideaLabAllowed = message.ideaLabAllowed === true;
                applyAccessMode();
                boardLocationElement.hidden = !message.boardLocation;
                boardLocationElement.textContent = message.boardLocation ? `Board: ${message.boardLocation}` : "";
                boardLocationElement.title = message.boardLocation || "";
                board = message.board;
                board.deletedIdeas = Array.isArray(board.deletedIdeas) ? board.deletedIdeas : [];
                board.discussions = Array.isArray(board.discussions) ? board.discussions : [];
                board.purgedIdeaIds = Array.isArray(board.purgedIdeaIds) ? board.purgedIdeaIds : [];
                board.ideas.forEach(idea =>
                    {
                        idea.categoryMode = idea.categoryMode === "manual" ? "manual" : "auto";
                    });

                if (currentGeneratedIdea && ideaGenerator.isAlreadyKnown(currentGeneratedIdea, board.ideas))
                    {
                        currentGeneratedIdea = null;
                    }

                searchInput.value = filters.search;
                statusFilter.value = filters.status;
                collaboratorFilter.value = ["all", "Dopey", "Gourds", "Unknown"].includes(filters.collaborator)
                    ? filters.collaborator
                    : "all";
                filters.collaborator = collaboratorFilter.value;
                assigneeFilter.value = ["all", "me", "Dopey", "Gourds", "Both", "Unassigned"].includes(filters.assignee)
                    ? filters.assignee
                    : "all";
                filters.assignee = assigneeFilter.value;
                generatorType.innerHTML = ideaGenerator.ideaTypes
                    .map(type => `<option value="${escapeHtml(type.id)}">${escapeHtml(type.label)} (${ideaGenerator.availableIdeas([], [], type.id).length})</option>`).join("");
                generatorType.value = generatorTypeId;
                // A sync can arrive while someone is filling in New Idea: keep the category they already picked.
                const pickedCategory = captureCategory.value;
                captureCategory.innerHTML = `<option value="auto">Automatic</option>${categoryDefinitions
                    .map(category => `<option value="manual:${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`).join("")}`;
                captureCategory.value = [...captureCategory.options].some(option => option.value === pickedCategory) ? pickedCategory : "auto";
                updateCaptureCategoryPreview();
                render();
                switchTab(activeTab);
                renderGeneratedIdea();
                renderReview();
                renderPulse();
                renderTrash();
                renderDebates();
                updateUndoButton();

                if (pendingDebateIdeaId)
                    {
                        const idea = findIdea(pendingDebateIdeaId);
                        const discussion = board.discussions.find(item => item.ideaId === pendingDebateIdeaId);
                        pendingDebateIdeaId = null;

                        if (idea && discussion)
                            {
                                showDebateDialog(idea, discussion);
                            }
                    }
                else if (debateDialog.open)
                    {
                        const idea = findIdea(debateIdeaId.value);
                        const discussion = board.discussions.find(item => item.ideaId === debateIdeaId.value);

                        if (idea && discussion)
                            {
                                showDebateDialog(idea, discussion);
                            }
                    }
            }
        else if (message?.type === "operationSuccess")
            {
                showNotice(message.message || "Changes shared.");
            }
        else if (message?.type === "workspaceReport")
            {
                reviewLoading = false;
                reviewReport = message.report;
                updateReviewCategoryFilter(reviewReport.findings);
                renderReview();
                persistViewState();
            }
        else if (message?.type === "syncState")
            {
                syncStateElement.dataset.status = message.status || "idle";
                syncStateElement.textContent = message.message || "Local board";
                syncStateElement.title = message.message || "";
            }
        else if (message?.type === "error")
            {
                if (reviewLoading)
                    {
                        reviewLoading = false;
                        scanWorkspaceButton.disabled = false;
                        scanWorkspaceButton.textContent = "Scan";
                        reviewResults.innerHTML = `<p class="empty">The workspace scan could not finish. Try again after reviewing the error.</p>`;
                    }
                showNotice(message.message, true);
            }
    });

vscode.postMessage({type: "ready"});
