const BgaAnimations = await globalThis.importEsmLib("bga-animations", "1.x");
const BgaCards = await globalThis.importEsmLib("bga-cards", "1.x");
const [BgaHelp, BgaZoom] = (await globalThis.importDojoLibs([
    `${g_gamethemeurl}modules/js/bga-help.js`,
    `${g_gamethemeurl}modules/js/bga-zoom.js`,
]));

class Cards {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
        this.gamedatas = game.gamedatas;
    }
}

class Pages extends Cards {
    constructor(game) {
        super(game);
        this.PAGES = this.gamedatas.PAGES;
    }
    build() {
        const manager = new BgaCards.Manager({
            animationManager: this.game.animations,
            type: "ink_page",
            cardHeight: 300.5,
            cardWidth: 205,
            isCardVisible: ({ type_arg: pageId }) => {
                return !!pageId;
            },
            setupDiv: (card, element) => {
                element.classList.add("ink_card");
            },
            setupFrontDiv: ({ type_arg: pageId }, element) => {
                if (!pageId) {
                    return;
                }
                const { label, sourceLabel, spaces } = this.PAGES[pageId];
                this.bga.gameui.addTooltip(element.id, this.bga.gameui.format_string_recursive("${sourceLabel} - ${pageLabel}", {
                    pageLabel: _(label),
                    sourceLabel: _(sourceLabel),
                }), "");
                let spacesHTML = ``;
                this.game.keysToNumbers(spaces).forEach((spaceId) => {
                    const { illustrationId, colorId } = spaces[spaceId];
                    spacesHTML +=
                        /* html */
                        ` 
          <div data-spaceId="${spaceId}" data-colorId="${colorId}" 
            data-pageId="${pageId}" data-illustrationId="${illustrationId}"></div>
          `;
                });
                element.insertAdjacentHTML("beforeend", 
                /* html */
                `<div id="ink_pageSpaces-${pageId}" class="ink_pageSpaces">${spacesHTML}</div>`);
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/page_${pageId}.jpg`)})`;
            },
            setupBackDiv: ({ type }, element) => {
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/pageBack_${type}.jpg`)})`;
            },
        });
        const { players } = this.gamedatas;
        const stocks = {
            hands: {},
        };
        this.game.keysToNumbers(players).forEach((playerId) => {
            stocks.hands[playerId] = new BgaCards.LineStock(manager, document.getElementById(`ink_pageHand-${playerId}`), {
                autoPlace: ({ location, location_arg }) => {
                    return location === "hand" && location_arg === playerId;
                },
            });
        });
        this.game._pages = {
            manager,
            stocks,
        };
    }
    async setup() {
        this.build();
        const { publicPageCards, handPageCards } = this.gamedatas;
        const { _pages } = this.game;
        _pages.manager.placeCards(publicPageCards);
        _pages.manager.placeCards(handPageCards);
    }
}

/// <reference path="../bga-framework.d.ts" />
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
        `<div id="ink_undoActions" class="ink_undoActions"></div>`);
        const gameAreaContainer = this.bga.gameArea.getElement();
        gameAreaContainer.insertAdjacentHTML("beforeend", 
        /* html */
        `<div id="ink_gameArea" class="ink_gameArea">`);
        const gameArea = document.getElementById("ink_gameArea");
        new BgaZoom.ZoomManager({
            element: gameArea,
            localStorageZoomKey: "bga-zoom_ink",
            zoomLevels: [
                0.3, 0.35, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.125, 1.25, 1.5,
            ],
            defaultZoom: window.innerWidth <= 400 ? 0.3 : 1,
        });
        gameArea.insertAdjacentHTML("beforeend", 
        /* html */
        `
      <div id="ink_mat" class="ink_mat"></div>
      <div id="ink_playerZones" class="ink_playerZones"></div>
      `);
        const { players } = this.gamedatas;
        const playerZones = document.getElementById("ink_playerZones");
        this.keysToNumbers(players).forEach((playerId) => {
            playerZones.insertAdjacentHTML("beforeend", 
            /* html */
            `
        <div id="ink_playerZone-${playerId}" class="ink_playerZone">
          <div id="ink_workspaceContainer-${playerId}"></div>
          <div id="ink_pageHand-${playerId}" class="ink_pageHand"></div>
        </div>
        `);
        });
    }
    setupStocks() {
        const _Pages = new Pages(this);
        _Pages.setup();
    }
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
                params.destination = document.getElementById("ink_undoActions");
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
            id: "ink_undoButton",
            type: "undo",
            confirm: () => {
                return _("Your turn will be restarted");
            },
            tooltip: _("restart turn"),
        });
    }
    removeUndo() {
        document.getElementById("ink_undoActions").innerHTML = "";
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
