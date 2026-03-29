const BgaAnimations = await globalThis.importEsmLib("bga-animations", "1.x");
const BgaCards = await globalThis.importEsmLib("bga-cards", "1.x");
const [BgaHelp, BgaZoom] = (await globalThis.importDojoLibs([
    g_gamethemeurl + "modules/js/bga-help.js",
    g_gamethemeurl + "modules/js/bga-zoom.js",
]));

class Game {
    constructor(bga) {
        this.bga = bga;
        this.registerStates();
    }
    setup(gamedatas) {
        this.gamedatas = gamedatas;
        this.animations = new BgaAnimations.Manager({
            animationsActive: () => this.bga.gameui.bgaAnimationsActive(),
        });
        this.preloadImages();
        this.setupTemplate();
        this.setupStocks();
        this.setupNotifications();
    }
    setupNotifications() {
        this.bga.notifications.setupPromiseNotifications({
            handlers: [],
        });
    }
    preloadImages() { }
    setupTemplate() {
        document.getElementById("gotonexttable_wrap").insertAdjacentHTML("afterend", 
        /* html */
        `<div id="pac_undoActions" class="pac_undoActions"></div>`);
        const gameAreaContainer = this.bga.gameArea.getElement();
        gameAreaContainer.insertAdjacentHTML("beforeend", 
        /* html */
        `<div id="pac_gameArea" class="pac_gameArea">`);
        const gameArea = document.getElementById("pac_gameArea");
        new BgaZoom.ZoomManager({
            element: gameArea,
            localStorageZoomKey: "bga-zoom_Ink",
            zoomLevels: [
                0.3, 0.35, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.125, 1.25, 1.5,
            ],
            defaultZoom: window.innerWidth <= 400 ? 0.3 : 1,
        });
    }
    setupStocks() { }
    registerStates() {
        const states = {};
        for (const stateName in states) {
            const stateClass = states[stateName];
            this.bga.states.register(stateName, stateClass);
        }
    }
    keysToNumbers(object) {
        return Object.keys(object).map((key) => {
            return Number(key);
        });
    }
    async performAction(actionName, args, params) {
        await this.bga.actions.performAction(actionName, args, params).catch(() => {
            this.bga.states.restoreServerGameState();
        });
    }
    addButton(label, callback, params = {}) {
        let { type = "general" } = params;
        if (type === "alert" || type === "undo") {
            params.color = "alert";
            if (type === "undo") {
                params.destination = document.getElementById("pac_undoActions");
            }
        }
        document.getElementById(params.id)?.remove();
        return this.bga.statusBar.addActionButton(label, callback, params);
    }
    addUndo(actionName) {
        return this.addButton(`<i class="fa6 fa6-backward-fast"></i>`, () => {
            this.bga.states.restoreServerGameState();
            this.performAction(actionName, {}, { checkAction: false, checkPossibleActions: true });
        }, {
            id: "pac_undoButton",
            type: "undo",
            confirm: () => {
                return _("Your turn will be restarted");
            },
            tooltip: _("restart turn"),
        });
    }
    removeUndo() {
        document.getElementById("pac_undoActions").innerHTML = "";
    }
    bgaFormatText(log, args) {
        try {
        }
        catch (error) {
            console.error(error);
        }
        return { log, args };
    }
}

export { Game };
