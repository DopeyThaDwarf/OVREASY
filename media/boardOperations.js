(function (root, factory)
    {
        const api = factory();

        if (typeof module === "object" && module.exports)
            {
                module.exports = api;
            }
        else
            {
                root.OVREasyBoardOperations = api;
            }
    })(typeof globalThis !== "undefined" ? globalThis : this, function ()
    {
        const QUEUE_LANES = new Set(["Dopey", "Gourds", "Shared"]);

        function boardParts(boardOrIdeas, discussions = [])
            {
                return Array.isArray(boardOrIdeas)
                    ? {ideas: boardOrIdeas, discussions}
                    : {ideas: boardOrIdeas?.ideas || [], discussions: boardOrIdeas?.discussions || []};
            }

        function hasOpenDebate(boardOrDiscussions, ideaId)
            {
                const discussions = Array.isArray(boardOrDiscussions)
                    ? boardOrDiscussions
                    : boardOrDiscussions?.discussions || [];
                return discussions.some(discussion => discussion.ideaId === ideaId && discussion.status === "open");
            }

        function orderedLaneIdeas(ideas, lane)
            {
                return ideas
                    .map((idea, index) => ({idea, index}))
                    .filter(item => item.idea.status === "queue" && (item.idea.queueLane || "Shared") === lane)
                    .sort((left, right) =>
                        {
                            const leftOrder = Number.isFinite(left.idea.queueOrder) ? left.idea.queueOrder : left.index;
                            const rightOrder = Number.isFinite(right.idea.queueOrder) ? right.idea.queueOrder : right.index;
                            return leftOrder - rightOrder || left.index - right.index;
                        })
                    .map(item => item.idea);
            }

        function reindexLane(ideas, lane)
            {
                orderedLaneIdeas(ideas, lane).forEach((idea, index) =>
                    {
                        idea.queueLane = lane;
                        idea.queueOrder = index;
                    });
            }

        function queueInLane(boardOrIdeas, ideaId, lane = "Shared", discussions = [])
            {
                if (!QUEUE_LANES.has(lane))
                    {
                        return null;
                    }

                const parts = boardParts(boardOrIdeas, discussions);
                const ideas = parts.ideas;
                const index = ideas.findIndex(idea => idea.id === ideaId);

                if (index === -1 || hasOpenDebate(parts.discussions, ideaId))
                    {
                        return null;
                    }

                const [idea] = ideas.splice(index, 1);
                const previousLane = idea.status === "queue" ? idea.queueLane : null;

                if (previousLane !== lane)
                    {
                        // a card joining a lane goes to the end of it, whatever its old number was
                        delete idea.queueOrder;
                    }

                idea.status = "queue";
                idea.queueLane = lane;
                ideas.push(idea);
                reindexLane(ideas, lane);

                if (previousLane && previousLane !== lane)
                    {
                        reindexLane(ideas, previousLane);
                    }

                return idea;
            }

        function moveToQueueEnd(boardOrIdeas, ideaId, lane = "Shared", discussions = [])
            {
                return queueInLane(boardOrIdeas, ideaId, lane, discussions);
            }

        function handoffQueueItem(boardOrIdeas, ideaId, destinationLane, discussions = [])
            {
                const {ideas} = boardParts(boardOrIdeas, discussions);
                const idea = ideas.find(candidate => candidate.id === ideaId && candidate.status === "queue");

                if (!idea)
                    {
                        return null;
                    }

                return queueInLane(boardOrIdeas, ideaId, destinationLane, discussions);
            }

        function reorderQueueLane(boardOrIdeas, lane, ideaIds)
            {
                if (!QUEUE_LANES.has(lane) || !Array.isArray(ideaIds))
                    {
                        return null;
                    }

                const {ideas} = boardParts(boardOrIdeas);
                const current = orderedLaneIdeas(ideas, lane);
                const currentIds = current.map(idea => idea.id);

                if (ideaIds.length !== currentIds.length
                    || new Set(ideaIds).size !== ideaIds.length
                    || ideaIds.some(id => !currentIds.includes(id)))
                    {
                        return null;
                    }

                const rank = new Map(ideaIds.map((id, index) => [id, index]));
                const reordered = [...current].sort((left, right) => rank.get(left.id) - rank.get(right.id));
                const laneIndexes = ideas
                    .map((idea, index) => idea.status === "queue" && (idea.queueLane || "Shared") === lane ? index : -1)
                    .filter(index => index !== -1);
                reordered.forEach((idea, index) =>
                    {
                        idea.queueOrder = index;
                        ideas[laneIndexes[index]] = idea;
                    });
                return orderedLaneIdeas(ideas, lane);
            }

        function removeFromQueue(boardOrIdeas, ideaId)
            {
                const {ideas} = boardParts(boardOrIdeas);
                const idea = ideas.find(candidate => candidate.id === ideaId && candidate.status === "queue");

                if (!idea)
                    {
                        return null;
                    }

                const lane = idea.queueLane;
                idea.status = "inbox";
                delete idea.queueLane;
                delete idea.queueOrder;

                if (QUEUE_LANES.has(lane))
                    {
                        reindexLane(ideas, lane);
                    }

                return idea;
            }

        function activate(boardOrIdeas, ideaId, collaborator = "Shared", discussions = [])
            {
                const parts = boardParts(boardOrIdeas, discussions);
                const ideas = parts.ideas;
                const target = ideas.find(idea => idea.id === ideaId);

                if (!target || hasOpenDebate(parts.discussions, ideaId))
                    {
                        return null;
                    }

                // Several ideas can be Active at once; this never moves another Active idea.
                const targetLane = target.status === "queue" ? target.queueLane || "Shared" : null;
                target.status = "active";
                target.activeBy = collaborator === "Dopey" || collaborator === "Gourds" ? collaborator : "Unknown";
                delete target.queueLane;
                delete target.queueOrder;

                if (targetLane)
                    {
                        reindexLane(ideas, targetLane);
                    }

                return target;
            }

        function completeAndStartNext(boardOrIdeas, ideaId, collaborator = "Shared")
            {
                const {ideas} = boardParts(boardOrIdeas);
                const completed = ideas.find(idea => idea.id === ideaId);

                if (!completed)
                    {
                        return null;
                    }

                completed.status = "done";
                delete completed.queueLane;
                delete completed.queueOrder;
                const actorLane = collaborator === "Dopey" || collaborator === "Gourds" ? collaborator : "Shared";
                const next = orderedLaneIdeas(ideas, actorLane)[0]
                    || (actorLane === "Shared" ? null : orderedLaneIdeas(ideas, "Shared")[0])
                    || null;

                if (next)
                    {
                        next.status = "active";
                        next.activeBy = actorLane === "Shared" ? "Unknown" : actorLane;
                        const lane = next.queueLane;
                        delete next.queueLane;
                        delete next.queueOrder;
                        reindexLane(ideas, lane);
                    }

                return next;
            }

        function moveToTrash(board, ideaId, collaborator, now = new Date())
            {
                const index = (board?.ideas || []).findIndex(idea => idea.id === ideaId);

                if (index === -1)
                    {
                        return null;
                    }

                const [idea] = board.ideas.splice(index, 1);
                const deletedAt = now.toISOString();
                board.deletedIdeas = Array.isArray(board.deletedIdeas) ? board.deletedIdeas : [];
                board.deletedIdeas.push({
                    ...idea,
                    deletedAt,
                    deletedBy: collaborator || "Unknown",
                    purgeAfter: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
                });
                return idea;
            }

        function restoreFromTrash(board, ideaId, collaborator, now = new Date())
            {
                const index = (board?.deletedIdeas || []).findIndex(idea => idea.id === ideaId);

                if (index === -1)
                    {
                        return null;
                    }

                const [deletedIdea] = board.deletedIdeas.splice(index, 1);
                const {deletedAt, deletedBy, purgeAfter, ...idea} = deletedIdea;
                idea.status = "inbox";
                idea.updatedAt = now.toISOString();
                idea.updatedBy = collaborator || "Unknown";
                board.ideas.push(idea);
                return idea;
            }

        // Takes back one change (before -> after) on a board that may have moved on since: only what that change did
        // is undone, and only where nobody touched the same thing afterwards. A card it added goes to Trash.
        function undoChange(currentBoard, before, after, collaborator, now = new Date())
            {
                const board = JSON.parse(JSON.stringify(currentBoard));
                board.ideas = board.ideas || [];
                board.deletedIdeas = board.deletedIdeas || [];
                const PLACE = ["status", "queueLane", "queueOrder", "activeBy"];
                const CATEGORY = ["category", "categoryMode"];
                const TRASH = ["deletedAt", "deletedBy", "purgeAfter"];
                const STAMP = ["updatedAt", "updatedBy"];
                const same = (left, right) => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
                const sameFields = (left, right, fields) => fields.every(field => same(left[field], right[field]));
                const put = (target, source, fields) => fields.forEach(field =>
                    {
                        if (source[field] === undefined)
                            {
                                delete target[field];
                            }
                        else
                            {
                                target[field] = source[field];
                            }
                    });
                const index = source => new Map([
                    ...(source?.deletedIdeas || []).map(idea => [idea.id, {idea, trashed: true}]),
                    ...(source?.ideas || []).map(idea => [idea.id, {idea, trashed: false}])
                ]);
                const olds = index(before);
                const lanes = new Set();
                let undone = 0;

                for (const [id, made] of index(after))
                    {
                        const old = olds.get(id);
                        const here = index(board).get(id);

                        if (!here || (old && old.trashed === made.trashed && same(old.idea, made.idea)))
                            {
                                continue;
                            }

                        if (!old)
                            {
                                if (!here.trashed)
                                    {
                                        lanes.add(here.idea.queueLane);
                                        moveToTrash(board, id, collaborator, now);
                                        undone += 1;
                                    }
                                continue;
                            }

                        const card = here.idea;
                        const was = JSON.stringify(card);
                        const fields = [...new Set([...Object.keys(old.idea), ...Object.keys(made.idea)])]
                            .filter(field => ![...PLACE, ...CATEGORY, ...TRASH, ...STAMP].includes(field));

                        fields.filter(field => !same(old.idea[field], made.idea[field]) && same(card[field], made.idea[field]))
                            .forEach(field => put(card, old.idea, [field]));

                        if (!sameFields(old.idea, made.idea, CATEGORY) && sameFields(card, made.idea, CATEGORY))
                            {
                                put(card, old.idea, CATEGORY);
                            }

                        const moved = old.trashed !== made.trashed || !sameFields(old.idea, made.idea, PLACE);

                        if (moved && here.trashed === made.trashed && sameFields(card, made.idea, ["status", "queueLane"]))
                            {
                                lanes.add(card.queueLane).add(old.idea.queueLane);
                                put(card, old.idea, PLACE);

                                if (here.trashed && !old.trashed)
                                    {
                                        put(card, {}, TRASH);
                                        board.deletedIdeas = board.deletedIdeas.filter(idea => idea.id !== id);
                                        board.ideas.push(card);
                                    }
                                else if (!here.trashed && old.trashed)
                                    {
                                        put(card, old.idea, TRASH);
                                        board.ideas = board.ideas.filter(idea => idea.id !== id);
                                        board.deletedIdeas.push(card);
                                    }
                            }

                        // A neighbour that only slid along in the queue wasn't changed by anyone.
                        const {queueOrder, ...cardNow} = card;
                        const {queueOrder: oldOrder, ...cardWas} = JSON.parse(was);

                        if (!same(cardNow, cardWas))
                            {
                                card.updatedAt = now.toISOString();
                                card.updatedBy = collaborator || "Unknown";
                            }

                        if (JSON.stringify(card) !== was)
                            {
                                undone += 1;
                            }
                    }

                // Cards go back to where they were in the list; cards added since stay at the end.
                const places = new Map((before?.ideas || []).map((idea, place) => [idea.id, place]));
                board.ideas = board.ideas
                    .map((idea, place) => ({idea, place: places.get(idea.id) ?? places.size + place}))
                    .sort((left, right) => left.place - right.place)
                    .map(entry => entry.idea);
                lanes.forEach(lane => QUEUE_LANES.has(lane) && reindexLane(board.ideas, lane));
                return {board, undone};
            }

        function toggleAssignee(idea, collaborator)
            {
                if (!idea || (collaborator !== "Dopey" && collaborator !== "Gourds"))
                    {
                        return null;
                    }

                if (idea.assignedTo === collaborator)
                    {
                        idea.assignedTo = "Unassigned";
                    }
                else if (idea.assignedTo === "Both")
                    {
                        idea.assignedTo = collaborator === "Dopey" ? "Gourds" : "Dopey";
                    }
                else if (idea.assignedTo === "Dopey" || idea.assignedTo === "Gourds")
                    {
                        idea.assignedTo = "Both";
                    }
                else
                    {
                        idea.assignedTo = collaborator;
                    }

                return idea.assignedTo;
            }

        function formatIdeaSummary(idea, status)
            {
                return `${idea.title}\nCategory: ${idea.category}${status ? `\nStatus: ${status}` : ""}\n\n${idea.details || "No notes yet."}`;
            }

        function formatWalkthroughPrompt(idea)
            {
                return `Check the OVREasy Ideas active task and create an in-depth walkthrough for that task. Guide me step by step and file by file, explain why each change is needed, show exactly where code belongs, include focused validation after each meaningful step, and do not make gameplay, networking, or HUD edits for me unless I explicitly ask. Read .ovreasy/ideas.json and ROADMAP.md for additional project context.\n\nActive task context:\n\n${formatIdeaSummary(idea, idea.status || "active")}`;
            }

        function formatBoardSummary(board)
            {
                const sections = [
                    {status: "active", title: "Active"},
                    {status: "queue", title: "Queue"},
                    {status: "inbox", title: "Inbox"},
                    {status: "done", title: "Done"}
                ];
                const lines = ["# OVREasy Idea Board", "", `Updated: ${board.updatedAt || "Unknown"}`];

                sections.forEach(section =>
                    {
                        const ideas = (board.ideas || []).filter(idea => idea.status === section.status);
                        lines.push("", `## ${section.title}`);

                        if (!ideas.length)
                            {
                                lines.push("", "_None_");
                                return;
                            }

                        ideas.forEach((idea, index) =>
                            {
                                const marker = section.status === "queue" ? `${index + 1}.` : "-";
                                lines.push("", `${marker} **${idea.title}** [${idea.category || "General"}]`);

                                if (idea.details)
                                    {
                                        lines.push(`   ${String(idea.details).replace(/\r?\n/g, "\n   ")}`);
                                    }
                            });
                    });

                return `${lines.join("\n")}\n`;
            }

        function summarizeBoard(board)
            {
                const ideas = Array.isArray(board?.ideas) ? board.ideas : [];
                const statusCounts = {active: 0, queue: 0, inbox: 0, done: 0};
                const categoryCounts = {};

                ideas.forEach(idea =>
                    {
                        if (Object.hasOwn(statusCounts, idea.status))
                            {
                                statusCounts[idea.status] += 1;
                            }

                        const category = idea.category || "General";
                        categoryCounts[category] = (categoryCounts[category] || 0) + 1;
                    });

                return {
                    total: ideas.length,
                    statusCounts,
                    categoryCounts,
                    active: ideas.find(idea => idea.status === "active") || null,
                    activeIdeas: ideas.filter(idea => idea.status === "active"),
                    next: ideas.find(idea => idea.status === "queue") || null,
                    completionPercent: ideas.length ? Math.round((statusCounts.done / ideas.length) * 100) : 0
                };
            }

        function pickInboxSpotlight(board, previousId = null, random = Math.random)
            {
                let candidates = (board?.ideas || []).filter(idea => idea.status === "inbox");

                if (candidates.length > 1 && previousId)
                    {
                        candidates = candidates.filter(idea => idea.id !== previousId);
                    }

                if (!candidates.length)
                    {
                        return null;
                    }

                const index = Math.min(candidates.length - 1, Math.floor(random() * candidates.length));
                return candidates[index];
            }

        return {hasOpenDebate, queueInLane, moveToQueueEnd, handoffQueueItem, reorderQueueLane, removeFromQueue, activate, completeAndStartNext, moveToTrash, restoreFromTrash, undoChange, toggleAssignee, formatIdeaSummary, formatWalkthroughPrompt, formatBoardSummary, summarizeBoard, pickInboxSpotlight};
    });