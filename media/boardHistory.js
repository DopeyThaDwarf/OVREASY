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
                    push(board, label)
                        {
                            entries.push({board: clone(board), label: String(label || "Change")});

                            if (entries.length > limit)
                                {
                                    entries.shift();
                                }
                        },

                    undo()
                        {
                            const entry = entries.pop();
                            return entry ? {board: clone(entry.board), label: entry.label} : null;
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