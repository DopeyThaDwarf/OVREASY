// Gives the board screen the same "acquireVsCodeApi" it had inside VS Code,
// so the board itself runs unchanged in the desktop app.
(function ()
    {
        let cachedState = null;

        try
            {
                cachedState = window.ideaBoardHost.getState();
            }
        catch
            {
                cachedState = null;
            }

        const api = {
            postMessage: message => window.ideaBoardHost.send(JSON.parse(JSON.stringify(message))),
            getState: () => cachedState,
            setState: state =>
                {
                    cachedState = state;
                    window.ideaBoardHost.setState(JSON.parse(JSON.stringify(state)));
                    return state;
                }
        };

        window.acquireVsCodeApi = () => api;

        // Remember messages that can arrive before desktop.js has loaded.
        window.__ideaBoardEarly = [];
        window.addEventListener("message", event =>
            {
                if (event.data?.type === "recoveryContext" || event.data?.type === "desktopSnapshotList")
                    {
                        window.__ideaBoardEarly?.push(event.data);
                    }
            });
    })();
