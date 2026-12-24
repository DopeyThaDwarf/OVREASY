(function (root, factory)
    {
        const api = factory();

        if (typeof module === "object" && module.exports)
            {
                module.exports = api;
            }
        else
            {
                root.OVREasyBoardHistory = api;
            }
    })(typeof globalThis !== "undefined" ? globalThis : this, function ()
    {
        function clone(value)
            {
                return JSON.parse(JSON.stringify(value));
            }

        function createHistory(limit = 20)
            {
                const entries = [];

                return {
                    // addsCard: the app makes the new card itself, so what it looks like afterwards isn't known yet.
                    push(board, label, {addsCard = false} = {})
                        {
                            entries.push({board: clone(board), after: null, addsCard, label: String(label || "Change")});

                            if (entries.length > limit)
                                {
                                    entries.shift();
                                }
                        },

                    // What the board looked like right after the newest change, so Undo can take back that change alone.
                    settle(board)
                        {
                            const entry = entries[entries.length - 1];

                            if (entry && !entry.after && !entry.addsCard)
                                {
                                    entry.after = clone(board);
                                }
                        },

                    undo()
                        {
                            const entry = entries.pop();
                            return entry ? {board: clone(entry.board), after: entry.after ? clone(entry.after) : null, addsCard: entry.addsCard, label: entry.label} : null;
                        },

                    clear()
                        {
                            entries.length = 0;
                        },

                    get size()
                        {
                            return entries.length;
                        }
                };
            }

        return {createHistory};
    });