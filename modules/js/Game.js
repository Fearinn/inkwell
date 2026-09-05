const BgaAnimations = await globalThis.importEsmLib("bga-animations", "1.x");
const BgaCards = await globalThis.importEsmLib("bga-cards", "1.x");
const BgaDice = await globalThis.importEsmLib("bga-dice", "1.x");
const BgaZoom = await globalThis.importEsmLib("bga-zoom", "1.x");

class Cards {
    constructor(game) {
        this.game = game;
        this.bga = this.game.bga;
        this.gamedatas = this.game.gamedatas;
    }
}

class Abbot extends Cards {
    constructor(game) {
        super(game);
    }
    build() {
        const manager = new BgaCards.Manager({
            animationManager: this.game.animations,
            type: "ink_abbot",
            cardHeight: 50,
            cardWidth: 50,
            getId: () => {
                return 1;
            },
            isCardVisible: () => {
                return true;
            },
            setupDiv: (card, element) => {
                element.classList.add("ink_card");
                this.bga.gameui.addTooltip(element.id, _("Abbot"), "");
            },
            setupFrontDiv: (card, element) => {
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`abbot.svg`)})`;
            },
        });
        this.game._abbot = {
            manager,
            stocks: {
                board: new BgaCards.SlotStock(manager, document.getElementById("ink_abbotSlots"), {
                    slotsIds: [1, 2, 3, 4, 5, 6, 7, 8, 9],
                    mapCardToSlot: ({ slotId }) => {
                        return slotId;
                    },
                    autoPlace: () => {
                        return true;
                    },
                }),
            },
        };
    }
    async setup() {
        this.build();
        const { _abbot, gamedatas } = this.game;
        const { round } = gamedatas;
        if (round === 10) {
            return;
        }
        const { manager } = _abbot;
        manager.placeCard({ slotId: round });
    }
}

class Pages extends Cards {
    constructor(game) {
        super(game);
        this.PAGES = this.game.gamedatas.PAGES;
    }
    build() {
        const manager = new BgaCards.Manager({
            animationManager: this.game.animations,
            type: "ink_page",
            cardHeight: 361,
            cardWidth: 246,
            selectableCardStyle: {
                outlineColor: "darkorchid",
            },
            isCardVisible: ({ type_arg: pageId, location }) => {
                if (location === "discard") {
                    return false;
                }
                if (location === "hand") {
                    return true;
                }
                if (location === "board" && this.gamedatas.isSolo) {
                    return false;
                }
                return !!pageId;
            },
            setupDiv: ({ type_arg: pageId }, element) => {
                element.classList.add("ink_card");
                if (!pageId) {
                    return;
                }
                const { spaces } = this.PAGES[pageId];
                let spacesHTML = ``;
                this.game.keysToNumbers(spaces).forEach((spaceId) => {
                    const { colorId } = spaces[spaceId];
                    spacesHTML +=
                        /* html */
                        ` 
          <div class="ink_space" data-space-id="${spaceId}" data-color-id="${colorId}" data-page-id="${pageId}"></div>
          `;
                });
                element.insertAdjacentHTML("beforeend", 
                /* html */
                `<div id="ink_pageSpaces-${pageId}" class="ink_pageSpaces" data-page-id="${pageId}">${spacesHTML}</div>`);
            },
            setupFrontDiv: ({ type_arg: pageId }, element) => {
                if (!pageId) {
                    return;
                }
                const { label, bookLabel } = this.PAGES[pageId];
                this.bga.gameui.addTooltip(element.id, this.bga.gameui.format_string("${bookLabel} - ${pageLabel}", {
                    pageLabel: _(label),
                    bookLabel: _(bookLabel),
                }), "");
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/page_${pageId}.jpg`)})`;
            },
            setupBackDiv: ({ id, type }, element) => {
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/pageBack_${type}.jpg`)})`;
                const bookId = Number(type);
                const pageIds = [bookId * 3 - 2, bookId * 3 - 1, bookId * 3];
                let tooltipContent = "";
                pageIds.forEach((pageId) => {
                    tooltipContent += `<div class="ink_card ink_page ink_pageTooltip"
               style="background-image: url(${this.bga.images.getImgUrl(`pages/page_${pageId}.jpg`)});"></div>`;
                });
                this.bga.gameui.addTooltipHtml(element.id, `<div id="ink_bookTooltip-${bookId}-${id}" class="ink_bookTooltip">
          <div class="ink_pageTooltips">${tooltipContent}</div>
          <h4 class="ink_bookTitle">${_(this.PAGES[pageIds[0]].bookLabel)}</h4>
          </div>`);
            },
        });
        const stocks = {
            hands: {},
            board: new BgaCards.LineStock(manager, document.getElementById("ink_pageBoard"), {
                autoPlace: ({ location }) => {
                    return ["board", "solo", "deck-2", "deck-3"].includes(location);
                },
                selectableCardStyle: {
                    outlineSize: 0,
                },
                sort: ({ type_arg: pageId1 }, { type_arg: pageId2 }) => {
                    const PAGE1 = this.PAGES[pageId1];
                    const PAGE2 = this.PAGES[pageId2];
                    if (PAGE1.level !== PAGE2.level) {
                        return PAGE1.level - PAGE2.level;
                    }
                    return PAGE1.type - PAGE2.type;
                },
            }),
        };
        const { players } = this.gamedatas;
        this.game.keysToNumbers(players).forEach((playerId) => {
            stocks.hands[playerId] = new BgaCards.CardStock(manager, document.getElementById(`ink_pageHand-${playerId}`), {
                autoPlace: ({ location, location_arg }) => {
                    return ((location === "hand" || location === "discard") &&
                        location_arg === playerId);
                },
                sort: ({ type_arg: a }, { type_arg: b }) => {
                    return this.PAGES[a].level - this.PAGES[b].level;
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
        const { publicPageCards } = this.gamedatas;
        const { _pages } = this.game;
        _pages.manager.placeCards(publicPageCards);
    }
    getPageCardId(playerId) {
        const { stocks } = this.game._pages;
        const hand = stocks.hands[playerId];
        const card = hand.getCards().find((card) => {
            return card.location === "hand";
        });
        return card.id;
    }
}

class Cubes extends Cards {
    constructor(game) {
        super(game);
        this.COLORS = this.gamedatas.COLORS;
    }
    build() {
        const manager = new BgaCards.Manager({
            animationManager: this.game.animations,
            type: "ink_cube",
            cardHeight: 21,
            cardWidth: 21,
            selectableCardStyle: {
                outlineSize: 0,
            },
            selectedCardStyle: {
                class: "ink_cube-selected",
            },
            isCardVisible: () => {
                return true;
            },
            setupDiv: (card, element) => {
                element.classList.add("ink_card");
            },
            setupFrontDiv: ({ type_arg: colorId }, element) => {
                const { label } = this.COLORS[colorId];
                this.bga.gameui.addTooltip(element.id, _(label), "");
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`cubes/cube_${colorId}`)}.png)`;
                element.dataset.colorId = `${colorId}`;
            },
            autoPlace: {
                addSettings: ({ location, location_arg, spaceId }) => {
                    if (location === "page") {
                        const playerId = location_arg;
                        const _Pages = new Pages(this.game);
                        const pageCardId = _Pages.getPageCardId(playerId);
                        return {
                            forceToElement: document
                                .getElementById(`ink_page-${pageCardId}`)
                                .querySelector(`[data-space-id="${spaceId}"]`),
                        };
                    }
                    if (location === "board") {
                        return { fromElement: document.getElementById("player_boards") };
                    }
                },
            },
        });
        const boardElement = document.getElementById("ink_cubeBoard");
        const { players } = this.gamedatas;
        const board = new BgaCards.SlotStock(manager, boardElement, {
            slotsIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
            mapCardToSlot: ({ location_arg: inkwellId }) => {
                return inkwellId;
            },
            autoPlace: ({ location }) => {
                return location === "board";
            },
            selectableSlotStyle: {
                class: "ink_inkwell-selectable",
            },
            selectedSlotStyle: {
                class: "ink_inkwell-selected",
            },
        });
        board.onCardAdded = ({ location_arg: inkwellId }) => {
            const inkwellCards = board.getCards().filter((card) => {
                return card.location_arg === inkwellId;
            });
            const cardCount = inkwellCards.length;
            if (cardCount > 3) {
                const cubeElements = inkwellCards.map((card) => {
                    return board.getCardElement(card);
                });
                cubeElements.forEach((cubeElement) => {
                    let scale = 1 - 0.05 * (cardCount - 3);
                    if (scale < 0.7) {
                        scale = 0.7;
                    }
                    cubeElement.style.zoom = `${scale}`;
                });
            }
        };
        const stocks = {
            board,
            scoreTrack: new BgaCards.SlotStock(manager, document.getElementById("ink_scoreTrack"), {
                slotsIds: Array.from({ length: 50 }, (_, i) => i + 1),
                mapCardToSlot: ({ location_arg }) => {
                    return location_arg;
                },
                gap: "4px",
            }),
            extraScore50: new BgaCards.LineStock(manager, document.getElementById("ink_extraScore-50")),
            extraScore100: new BgaCards.LineStock(manager, document.getElementById("ink_extraScore-100")),
            hands: {},
            pages: {},
            storages: {},
        };
        this.game.keysToNumbers(players).forEach((playerId) => {
            stocks.hands[playerId] = new BgaCards.LineStock(manager, document.getElementById(`ink_cubeHand-${playerId}`), {
                autoPlace: ({ location, location_arg }) => {
                    return location === "hand" && location_arg === playerId;
                },
                sort: BgaCards.sort("type_arg"),
            });
            stocks.pages[playerId] = new BgaCards.CardStock(manager, document.getElementById(`ink_cubePage-${playerId}`), {
                autoPlace: ({ location, location_arg }) => {
                    return location === "page" && location_arg === playerId;
                },
            });
        });
        this.game._cubes = {
            manager,
            stocks,
        };
        boardElement
            .querySelectorAll("[data-slot-id]")
            .forEach((slotElement) => {
            slotElement.classList.add("ink_inkwell");
            const slotId = Number(slotElement.dataset.slotId);
            if (slotId <= 3) {
                slotElement.dataset.shape = "star";
                return;
            }
            if (slotId <= 10) {
                slotElement.dataset.shape = "circle";
                return;
            }
            slotElement.dataset.shape = "diamond";
        });
    }
    async setup() {
        this.build();
        const { _cubes, gamedatas, keysToNumbers } = this.game;
        const { publicCubeCards, players } = gamedatas;
        const { manager } = _cubes;
        manager.placeCards(publicCubeCards);
        keysToNumbers(players).forEach((playerId) => {
            const player = this.bga.players.getPlayerById(playerId);
            this.game.updateScore(playerId, Number(player.score));
        });
    }
}

class Spaces extends Cards {
    constructor(game) {
        super(game);
        this.selectedClass = "ink_space-selected";
        this.selectableClass = "ink_space-selectable";
        this.unselectableClass = "ink_space-unselectable";
        this._Pages = new Pages(this.game);
    }
    getSpaceElements() {
        const playerId = this.bga.players.getCurrentPlayerId();
        const pageCardId = this._Pages.getPageCardId(playerId);
        const spaceElements = document
            .getElementById(`ink_page-${pageCardId}`)
            .querySelectorAll("[data-space-id]");
        return spaceElements;
    }
    setSelectionMode(selectionMode, onSelectionChange = (selection, spaceId) => { }, selectableSpaces) {
        if (selectionMode === "none") {
            document
                .querySelectorAll("[data-space-id]")
                .forEach((spaceElement) => {
                spaceElement.classList.remove(this.unselectableClass);
                spaceElement.classList.remove(this.selectableClass);
                spaceElement.classList.remove(this.selectedClass);
                spaceElement.onclick = undefined;
            });
            return;
        }
        const spaceElements = this.getSpaceElements();
        spaceElements.forEach((spaceElement) => {
            const spaceId = Number(spaceElement.dataset.spaceId);
            spaceElement.classList.remove(this.unselectableClass);
            if (selectableSpaces && !selectableSpaces.includes(spaceId)) {
                spaceElement.classList.add(this.unselectableClass);
                spaceElement.classList.remove(this.selectableClass);
                spaceElement.classList.remove(this.selectedClass);
                spaceElement.onclick = undefined;
                return;
            }
            spaceElement.classList.add(this.selectableClass);
            spaceElement.onclick = () => {
                this.toggleSelection(spaceElement, selectionMode, onSelectionChange);
            };
        });
    }
    toggleSelection(targetElement, selectionMode, onSelectionChange) {
        targetElement.classList.toggle(this.selectedClass);
        const targetSpaceId = Number(targetElement.dataset.spaceId);
        const spaceElements = this.getSpaceElements();
        if (selectionMode === "single") {
            spaceElements.forEach((spaceElement) => {
                const spaceId = Number(spaceElement.dataset.spaceId);
                if (spaceId !== targetSpaceId) {
                    spaceElement.classList.add(this.selectableClass);
                    spaceElement.classList.remove(this.selectedClass);
                }
            });
        }
        const selection = Array.from(document.querySelectorAll(`[data-space-id].${this.selectedClass}`)).map((element) => {
            return Number(element.dataset.spaceId);
        });
        onSelectionChange(selection, targetSpaceId);
    }
}

class Techniques extends Cards {
    constructor(game) {
        super(game);
        this.TECHNIQUES = this.gamedatas.TECHNIQUES;
    }
    build() {
        const manager = new BgaCards.Manager({
            animationManager: this.game.animations,
            type: "ink_technique",
            cardHeight: 90,
            cardWidth: 124.2,
            isCardVisible: ({ flipped }) => {
                return !flipped;
            },
            selectableCardStyle: {
                outlineColor: "darkorchid",
                outlineSize: 3,
            },
            selectedCardStyle: {
                outlineSize: 3,
            },
            unselectableCardStyle: {
                class: "ink_technique-unselectable",
            },
            setupDiv: (card, element) => {
                element.classList.add("ink_card");
                element.insertAdjacentHTML("beforeend", `<div id="ink_cubeStorage-${card.id}" class="ink_cubeStorage"></div>`);
                this.createCubeStorage(card);
            },
            setupFrontDiv: ({ type_arg: techniqueId, uses }, element) => {
                const { description, useLimit } = this.TECHNIQUES[techniqueId];
                this.bga.gameui.addTooltip(element.id, _(description), "");
                if (uses === 1 && useLimit > 1) {
                    element.classList.add("ink_technique-used");
                }
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`techniques/technique_${techniqueId}.jpg`)})`;
            },
            setupBackDiv: (card, element) => {
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`techniques/technique_0.jpg`)})`;
            },
            autoPlace: {
                addSettings: ({ location }) => {
                    if (location === "board") {
                        return {
                            fromElement: document.getElementById("player_boards"),
                        };
                    }
                },
            },
        });
        const stocks = {
            board: new BgaCards.SlotStock(manager, document.getElementById("ink_techniqueInkwells"), {
                slotsIds: [11, 12, 13, 14, 15, 16],
                mapCardToSlot: ({ location_arg: inkwellId }) => {
                    return inkwellId;
                },
                autoPlace: ({ location }) => {
                    return location === "board";
                },
                selectableCardStyle: {
                    outlineSize: 0,
                },
            }),
            hands: {},
            storages: {},
        };
        const { players, isSolo } = this.gamedatas;
        if (isSolo) {
            stocks.hands[0] = new BgaCards.CardStock(manager, document.getElementById("ink_techniqueHand-0"), {
                autoPlace: ({ location, location_arg }) => {
                    return location === "solo";
                },
            });
        }
        this.game.keysToNumbers(players).forEach((playerId) => {
            stocks.hands[playerId] = new BgaCards.CardStock(manager, document.getElementById(`ink_techniqueHand-${playerId}`), {
                autoPlace: ({ location, location_arg }) => {
                    return location === "hand" && location_arg === playerId;
                },
            });
            stocks.hands[playerId].onCardAdded = (card) => {
                this.createCubeStorage(card);
            };
            stocks.storages[playerId] = new BgaCards.LineStock(manager, document.getElementById(`ink_techniqueStorage-${playerId}`), {
                autoPlace: ({ location, location_arg }) => {
                    return location === "storage" && location_arg === playerId;
                },
            });
        });
        this.game._techniques = {
            manager,
            stocks,
        };
    }
    async setup() {
        this.build();
        const { _techniques, _cubes, gamedatas } = this.game;
        const { publicTechniqueCards } = gamedatas;
        const { manager } = _techniques;
        await manager.placeCards(publicTechniqueCards);
        const { storageCubeCards } = this.gamedatas;
        _cubes.manager.placeCards(storageCubeCards);
    }
    createCubeStorage({ id: cardId, location, location_arg, type_arg: techniqueId, }) {
        const playerId = location_arg;
        const { manager, stocks } = this.game._cubes;
        if (stocks.storages[cardId] ||
            techniqueId !== 18 ||
            (location !== "storage" && location !== "hand")) {
            return;
        }
        stocks.storages[cardId] = new BgaCards.CardStock(manager, document.getElementById(`ink_cubeStorage-${cardId}`), {
            autoPlace: ({ location, location_arg, storageId }) => {
                return (location === "storage" &&
                    location_arg === playerId &&
                    storageId === cardId);
            },
        });
    }
    onSelectionChange({ id: cardId, location, type_arg: techniqueId, }) {
        const playerId = this.bga.players.getCurrentPlayerId();
        const { _techniques, _cubes } = this.game;
        const hand = _techniques.stocks.hands[playerId];
        const storage = _techniques.stocks.storages[playerId];
        const techniqueStock = location === "storage" ? storage : hand;
        const _Spaces = new Spaces(this.game);
        _Spaces.setSelectionMode("none");
        const selectedCubeCard = _cubes.stocks.hands[playerId].getSelection()[0];
        if (techniqueId === 18 && selectedCubeCard) {
            const performAction = () => {
                this.game.performAction("actStoreCube", {
                    cardId: selectedCubeCard.id,
                    storageId: cardId,
                });
            };
            if (this.bga.userPreferences.get(101) === 1) {
                this.game.addButton(performAction, { text: _("place") });
            }
            else {
                performAction();
            }
            return;
        }
        this.game.unselectAllOtherStocks([techniqueStock]);
        this.game.addButton(() => {
            this.game.performAction("actUseTechnique", { cardId });
        }, { text: _("use Technique") });
    }
    setSelectionMode(selectionMode, selectableCards) {
        const playerId = this.bga.players.getCurrentPlayerId();
        const { _techniques } = this.game;
        const hand = _techniques.stocks.hands[playerId];
        hand.setSelectionMode(selectionMode, selectableCards);
        const storage = _techniques.stocks.storages[playerId];
        storage.setSelectionMode(selectionMode, selectableCards);
        hand.onSelectionChange = (selection, card) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                return;
            }
            storage.unselectAll(true);
            this.onSelectionChange(card);
        };
        storage.onSelectionChange = (selection, card) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                return;
            }
            hand.unselectAll(true);
            this.onSelectionChange(card);
        };
    }
}

class Workspaces extends Cards {
    constructor(game) {
        super(game);
        this.WORKSPACES = this.gamedatas.WORKSPACES;
    }
    build() {
        const manager = new BgaCards.Manager({
            animationManager: this.game.animations,
            type: "ink_workspace",
            cardHeight: 361,
            cardWidth: 246,
            selectableCardStyle: {
                outlineColor: "darkorchid",
            },
            isCardVisible: ({ id, side }) => {
                if (id === 0) {
                    return true;
                }
                return side === "A";
            },
            setupDiv: (card, element) => {
                element.classList.add("ink_card");
            },
            setupFrontDiv: ({ id }, element) => {
                const { A } = this.WORKSPACES[id];
                this.bga.gameui.addTooltip(element.id, _(A), id !== 0 ? _("While choosing a side, click to flip it") : "");
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`workspaces/workspace_${id}A.jpg`)})`;
            },
            setupBackDiv: ({ id }, element) => {
                if (id === 0) {
                    return;
                }
                const { B } = this.WORKSPACES[id];
                this.bga.gameui.addTooltip(element.id, _(B), _("While choosing a side, click to flip it"));
                element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`workspaces/workspace_${id}B.jpg`)})`;
            },
        });
        const { players, isSolo } = this.gamedatas;
        const stocks = {
            board: new BgaCards.LineStock(manager, document.getElementById("ink_workspaceBoard"), {
                gap: "8px",
                autoPlace: (card) => {
                    return card.location === "board";
                },
                selectableCardStyle: {
                    outlineSize: 0,
                },
            }),
            hands: {},
        };
        this.game.keysToNumbers(players).forEach((playerId) => {
            stocks.hands[playerId] = new BgaCards.LineStock(manager, document.getElementById(`ink_workspaceHand-${playerId}`), {
                autoPlace: ({ id, location }) => {
                    const { workspaceId } = this.bga.players.getPlayerById(playerId);
                    return location === "hand" && id === workspaceId && id !== 0;
                },
            });
        });
        if (isSolo) {
            stocks.hands[0] = new BgaCards.LineStock(manager, document.getElementById(`ink_workspaceHand-0`), {
                autoPlace: ({ id, location }) => {
                    return location === "hand" && id === 0;
                },
            });
        }
        this.game._workspaces = {
            manager,
            stocks,
        };
    }
    async setup() {
        this.build();
        const { _workspaces, keysToNumbers, gamedatas } = this.game;
        const { players, gamestate, isSolo } = gamedatas;
        if (isSolo) {
            _workspaces.manager.placeCard({ id: 0, location: "hand" });
            if (gamestate.name === "ChooseWorkspace") {
                const cards = [1, 2, 3, 4, 5].map((workspaceId) => {
                    return { id: workspaceId, side: "B", location: "board" };
                });
                _workspaces.manager.placeCards(cards);
            }
        }
        const cards = [];
        keysToNumbers(players).forEach((playerId) => {
            const { workspaceId, workspaceSide } = this.bga.players.getPlayerById(playerId);
            if (workspaceId === 0) {
                return;
            }
            cards.push({
                id: workspaceId,
                side: workspaceSide,
                location: "hand",
            });
        });
        _workspaces.manager.placeCards(cards);
    }
}

class State {
    constructor(game) {
        this.game = game;
        this.bga = this.game.bga;
    }
    onEnteringState(args, isCurrentPlayerActive) { }
    onPlayerActivationChange(args, isCurrentPlayerActive) { }
    onLeavingState(args, isCurrentPlayerActive) {
        this.game.disableAllSelections();
        this.game.removeUndo();
    }
    restoreButtons(args) { }
    async notif_placeCube(notif) {
        const { card } = notif;
        const { manager } = this.game._cubes;
        await manager.placeCard(card);
    }
    async notif_refillInkwell(notif) {
        const { cards } = notif;
        await this.game._cubes.manager.placeCards(cards);
        await this.bga.gameui.wait(500);
    }
    async notif_refillTechnique(notif) {
        const { card } = notif;
        await this.game._techniques.manager.placeCard(card);
    }
    async notif_advanceAbbot(notif) {
        const { round } = notif;
        const { manager } = this.game._abbot;
        const card = { slotId: round };
        if (round === 10) {
            await manager.removeCard(card, {
                slideTo: document.getElementById("player_boards"),
            });
            return;
        }
        await manager.placeCard(card);
    }
    async notif_clearWorkspace(notif) {
        const { cards } = notif;
        await this.game._techniques.manager.placeCards(cards);
    }
    async notif_scorePage(notif) {
        const { playerId, points } = notif;
        await this.game.displayScoring(`ink_pageHand-${playerId}`, playerId, points);
    }
    async notif_scoreWorkspace(notif) {
        const { playerId, points } = notif;
        await this.game.displayScoring(`ink_workspaceHand-${playerId}`, playerId, points);
    }
    async notif_turnPage(notif) {
        const { card } = notif;
        const { manager } = this.game._pages;
        manager.updateCardInformations(card);
        manager.setCardVisible(card, false);
        await this.bga.gameui.wait(500);
    }
    async notif_setPlayerCounter(notif) {
        const { playerId, name, value } = notif;
        if (name === "player_score") {
            this.game.updateScore(playerId, value);
        }
    }
    async notif_registerUse(notif) {
        const { card } = notif;
        const { manager } = this.game._techniques;
        manager.updateCardInformations(card);
        await this.bga.gameui.wait(500);
    }
    async notif_discardCubes(notif) {
        const { cards } = notif;
        const promises = [];
        cards.forEach((card) => {
            promises.push(this.game._cubes.manager.removeCard(card, {
                slideTo: document.getElementById("player_boards"),
            }));
        });
        await Promise.all(promises);
    }
    async notif_rollDice(notif) {
        const { dice } = notif;
        const { board } = this.game._dice.stocks;
        await board.rollDie(dice, {
            effect: "rollIn",
            duration: [500, 1000],
        });
        await this.bga.gameui.wait(1000);
    }
    async notif_moveDice(notif) {
        const { dice } = notif;
        const { board } = this.game._dice.stocks;
        await board.addDie(dice);
    }
    async notif_takeTechniqueSolo(notif) {
        const { card } = notif;
        const hand = this.game._techniques.stocks.hands[0];
        await hand.addCard(card);
    }
    async notif_clearWorkspaceSolo() {
        const hand = this.game._techniques.stocks.hands[0];
        await hand.removeAll({ slideTo: document.getElementById("player_boards") });
    }
}

class ChooseSide extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const hand = this.game._workspaces.stocks.hands[playerId];
        hand.setSelectionMode("single");
        let { workspaceSide } = args;
        hand.onSelectionChange = (selection, card) => {
            hand.unselectCard(card, true);
            hand.flipCard(card);
            workspaceSide = workspaceSide === "A" ? "B" : "A";
            this.bga.statusBar.removeActionButtons();
            this.game.addButton(() => {
                this.game.performAction("actChooseSide", { workspaceSide });
            }, {
                text: _("confirm (${workspaceSide})"),
                args: {
                    workspaceSide,
                },
            });
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        const { workspaceSide } = args;
        this.game.addButton(() => {
            this.game.performAction("actChooseSide", { workspaceSide });
        }, {
            text: _("confirm (${workspaceSide})"),
            args: {
                workspaceSide,
            },
        });
    }
    async notif_chooseSide(notif) {
        const { playerId, workspaceSide } = notif;
        const { gamedatas, _workspaces } = this.game;
        const player = gamedatas.players[playerId];
        player.workspaceSide = workspaceSide;
        _workspaces.manager.updateCardInformations({
            id: player.workspaceId,
            side: workspaceSide,
            location: "hand",
        });
    }
}

class Setup extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
    }
    onPlayerActivationChange(args, isCurrentPlayerActive) {
        super.onPlayerActivationChange(args, isCurrentPlayerActive);
        if (!isCurrentPlayerActive) {
            this.restoreButtons(args);
        }
        this.game.disableAllSelections();
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
        this.onPlayerActivationChange(args, false);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        this.game.addUndo("actUndoSetup");
    }
    async notif_undoSetup(notif) {
        const { playerId, cards } = notif;
        const hand = this.game._cubes.stocks.hands[playerId];
        await hand.addCards(cards);
    }
}

class SetupCubes extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const { selectableSpaces } = args;
        const _Spaces = new Spaces(this.game);
        const hand = this.game._cubes.stocks.hands[playerId];
        hand.setSelectionMode("single");
        const actionArgs = {
            cardId: null,
            spaceId: null,
        };
        hand.onSelectionChange = (selection, { id: cardId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                _Spaces.setSelectionMode("none");
                actionArgs.cardId = null;
                actionArgs.spaceId = null;
                return;
            }
            actionArgs.cardId = cardId;
            _Spaces.setSelectionMode("single", (selection, spaceId) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    actionArgs.spaceId = null;
                    return;
                }
                actionArgs.spaceId = spaceId;
                if (actionArgs.cardId) {
                    this.game.addButton(() => {
                        this.game.performAction("actSetupCube", actionArgs);
                    });
                }
            }, selectableSpaces[cardId]);
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        this.game.addUndo("actUndoSetup");
    }
}

class Undo extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
        this.game.removeUndo();
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        this.game.addUndo("actUndoTurn");
    }
}

class RearrangeCubes extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const { selectableSpaces, storageTechniques } = args;
        const { _cubes } = this.game;
        const _Spaces = new Spaces(this.game);
        const _Techniques = new Techniques(this.game);
        const { hands, pages } = _cubes.stocks;
        const cubePages = pages[playerId];
        cubePages.setSelectionMode("single");
        cubePages.getCards().forEach((card) => {
            const cardElement = cubePages.getCardElement(card);
            cardElement.onclick = () => {
                this.game.performAction("actRemoveCube", { cardId: card.id });
                cardElement.onclick = null;
            };
        });
        const actionArgs = {
            cardId: null,
            spaceId: null,
        };
        const cubeHand = hands[playerId];
        cubeHand.setSelectionMode("single");
        cubeHand.onSelectionChange = (selection, { id: cardId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                _Spaces.setSelectionMode("none");
                _Techniques.setSelectionMode("none");
                actionArgs.cardId = null;
                actionArgs.spaceId = null;
                return;
            }
            this.game.unselectAllOtherStocks([cubeHand]);
            actionArgs.cardId = cardId;
            actionArgs.spaceId = null;
            _Techniques.setSelectionMode("single", storageTechniques);
            _Spaces.setSelectionMode("single", (selection, spaceId) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    actionArgs.spaceId = null;
                    return;
                }
                actionArgs.spaceId = spaceId;
                if (actionArgs.cardId !== null) {
                    const performAction = () => {
                        this.game.performAction("actPlaceCube", {
                            cardId: actionArgs.cardId,
                            spaceId: actionArgs.spaceId,
                        });
                    };
                    if (this.bga.userPreferences.get(101) === 1) {
                        this.game.addButton(performAction, { text: _("place") });
                    }
                    else {
                        performAction();
                    }
                }
            }, selectableSpaces[cardId]);
        };
        Object.values(_cubes.stocks.storages).forEach((storage) => {
            storage.setSelectionMode("single");
            storage.onSelectionChange = (selection, { id: cardId }) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    _Spaces.setSelectionMode("none");
                    actionArgs.cardId = null;
                    actionArgs.spaceId = null;
                    return;
                }
                this.game.unselectAllOtherStocks([storage]);
                _Techniques.setSelectionMode("none");
                actionArgs.cardId = cardId;
                actionArgs.spaceId = null;
                _Spaces.setSelectionMode("single", (selection, spaceId) => {
                    this.bga.statusBar.removeActionButtons();
                    if (selection.length === 0) {
                        this.restoreButtons(args);
                        actionArgs.spaceId = null;
                        return;
                    }
                    actionArgs.spaceId = spaceId;
                    if (actionArgs.cardId !== null) {
                        const performAction = () => {
                            this.game.performAction("actMoveCube", {
                                cardId: actionArgs.cardId,
                                spaceId: actionArgs.spaceId,
                            });
                        };
                        if (this.bga.userPreferences.get(101) === 1) {
                            this.game.addButton(performAction, { text: _("move") });
                        }
                        else {
                            performAction();
                        }
                    }
                }, selectableSpaces[cardId]);
            };
        });
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
        if (!isCurrentPlayerActive) {
            return;
        }
        const { pages } = this.game._cubes.stocks;
        const playerId = this.bga.players.getCurrentPlayerId();
        const cubePages = pages[playerId];
        cubePages.setSelectionMode("single");
        cubePages.getCards().forEach((card) => {
            const cardElement = cubePages.getCardElement(card);
            cardElement.onclick = undefined;
        });
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        const { usableTechniques } = args;
        const _Techniques = new Techniques(this.game);
        _Techniques.setSelectionMode("single", usableTechniques);
        this.game.addButton(() => {
            this.game.performAction("actFinishRearrangement");
        }, {
            text: _("finish"),
            color: "secondary",
        });
    }
    async notif_removeCube(notif) {
        const { playerId, card } = notif;
        const hand = this.game._cubes.stocks.hands[playerId];
        await hand.addCard(card);
    }
    async notif_finishRearrangement(notif) {
        const { playerId, cards } = notif;
        const hand = this.game._cubes.stocks.hands[playerId];
        await hand.removeCards(cards, {
            slideTo: document.getElementById("player_boards"),
        });
    }
}

class ChoosePage extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const { choosablePages } = args;
        const { board } = this.game._pages.stocks;
        board.setSelectionMode("single", choosablePages);
        board.onSelectionChange = (selection, { id: cardId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                return;
            }
            this.game.addButton(() => {
                this.game.performAction("actChoosePage", { cardId });
            });
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
    }
    async notif_choosePage(notif) {
        const { card } = notif;
        const { manager } = this.game._pages;
        await manager.placeCard(card);
    }
    async notif_takePage(notif) {
        const { playerId, card } = notif;
        const { stocks } = this.game._pages;
        const hand = stocks.hands[playerId];
        await hand.addCard(card, {
            fromElement: document.getElementById("player_boards"),
        });
    }
}

class Client_DiscardTechnique extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const hand = this.game._techniques.stocks.hands[playerId];
        hand.setSelectionMode("single");
        hand.onSelectionChange = (selection, { id: cardId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                return;
            }
            this.game.addButton(() => {
                this.game.performAction("actDiscardTechnique", { cardId });
            });
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        this.game.addButton(() => {
            this.bga.states.restoreServerGameState();
        }, { text: _("cancel"), type: "alert" });
    }
    async notif_discardTechnique(notif) {
        const { techniqueCard, cubeCards } = notif;
        const { _cubes, _techniques } = this.game;
        const slideTo = document.getElementById("player_boards");
        const promises = [];
        cubeCards.forEach((card) => {
            promises.push(_cubes.manager.removeCard(card), { slideTo });
        });
        await Promise.all(promises);
        await this.bga.gameui.wait(500);
        await _techniques.manager.removeCard(techniqueCard, {
            slideTo,
        });
    }
}

class PlaceCubes extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        const { selectableSpaces, mayDiscardTechnique, storageTechniques, canFinish, } = args;
        if (!this.bga.players.isCurrentPlayerActive()) {
            if (canFinish) {
                this.bga.statusBar.setTitle(_("${actplayer} may finish his turn"));
            }
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const { _cubes, _workspaces } = this.game;
        const cubeHand = _cubes.stocks.hands[playerId];
        cubeHand.setSelectionMode("single");
        const workspaceHand = _workspaces.stocks.hands[playerId];
        workspaceHand.setSelectionMode(mayDiscardTechnique ? "single" : "none");
        workspaceHand.onCardClick = (card) => {
            this.bga.states.setClientState("Client_DiscardTechnique", {
                descriptionmyturn: _("${you} may discard a Technique to score 3 point(s)"),
            });
        };
        const actionArgs = {
            cardId: null,
            spaceId: null,
        };
        const _Spaces = new Spaces(this.game);
        const _Techniques = new Techniques(this.game);
        cubeHand.onSelectionChange = (selection, { id: cardId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                _Spaces.setSelectionMode("none");
                actionArgs.cardId = null;
                actionArgs.spaceId = null;
                return;
            }
            this.game.unselectAllOtherStocks([cubeHand]);
            actionArgs.cardId = cardId;
            actionArgs.spaceId = null;
            _Techniques.setSelectionMode("single", storageTechniques);
            _Spaces.setSelectionMode("single", (selection, spaceId) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    actionArgs.spaceId = null;
                    return;
                }
                actionArgs.spaceId = spaceId;
                if (actionArgs.cardId !== null) {
                    const performAction = () => {
                        this.game.performAction("actPlaceCube", {
                            cardId: actionArgs.cardId,
                            spaceId: actionArgs.spaceId,
                        });
                    };
                    if (this.bga.userPreferences.get(101) === 1) {
                        this.game.addButton(performAction, { text: _("place") });
                    }
                    else {
                        performAction();
                    }
                }
            }, selectableSpaces[cardId]);
        };
        Object.values(_cubes.stocks.storages).forEach((storage) => {
            storage.setSelectionMode("single");
            storage.onSelectionChange = (selection, { id: cardId }) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    _Spaces.setSelectionMode("none");
                    actionArgs.cardId = null;
                    actionArgs.spaceId = null;
                    return;
                }
                this.game.unselectAllOtherStocks([storage]);
                _Techniques.setSelectionMode("none");
                actionArgs.cardId = cardId;
                actionArgs.spaceId = null;
                _Spaces.setSelectionMode("single", (selection, spaceId) => {
                    this.bga.statusBar.removeActionButtons();
                    if (selection.length === 0) {
                        this.restoreButtons(args);
                        actionArgs.spaceId = null;
                        return;
                    }
                    actionArgs.spaceId = spaceId;
                    if (actionArgs.cardId !== null) {
                        const performAction = () => {
                            this.game.performAction("actMoveCube", {
                                cardId: actionArgs.cardId,
                                spaceId: actionArgs.spaceId,
                            });
                        };
                        if (this.bga.userPreferences.get(101) === 1) {
                            this.game.addButton(performAction, { text: _("move") });
                        }
                        else {
                            performAction();
                        }
                    }
                }, selectableSpaces[cardId]);
            };
        });
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        const { usableTechniques, canFinish } = args;
        const _Techniques = new Techniques(this.game);
        _Techniques.setSelectionMode("single", usableTechniques);
        if (canFinish) {
            this.bga.statusBar.setTitle(_("${you} may finish your turn"));
            this.game.addButton(() => {
                this.game.performAction("actFinish");
            }, { text: _("finish"), color: "secondary" });
        }
    }
    async notif_storeCube(notif) {
        const { card } = notif;
        await this.game._cubes.manager.placeCard(card);
    }
}

class PlayerTurn extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        const playerId = this.bga.players.getCurrentPlayerId();
        isCurrentPlayerActive = this.bga.players.isCurrentPlayerActive();
        const { selectableInkwells, mayDiscardTechnique, mustTurn, usableTechniques, selectableSpaces, canIgnoreCubes, selectableCubes, canIgnoreTechnique, isWorkspaceFull, } = args;
        if (mustTurn) {
            const title = isCurrentPlayerActive
                ? _("${you} must turn your Page")
                : _("${actplayer} must turn his Page");
            this.bga.statusBar.setTitle(title);
        }
        if (!isCurrentPlayerActive) {
            return;
        }
        this.restoreButtons(args);
        const { _cubes, _workspaces, _pages, _techniques } = this.game;
        const { board: cubeBoard } = _cubes.stocks;
        const workspaceHand = _workspaces.stocks.hands[playerId];
        workspaceHand.setSelectionMode(mayDiscardTechnique ? "single" : "none");
        workspaceHand.onCardClick = (card) => {
            this.bga.states.setClientState("Client_DiscardTechnique", {
                descriptionmyturn: _("${you} may discard a Technique to score 3 point(s)"),
            });
        };
        if (!mustTurn) {
            if (canIgnoreCubes) {
                this.bga.statusBar.setTitle(_("${you} may take cubes or turn your page"));
                const { board: techniqueBoard } = _techniques.stocks;
                let cubeCards = [];
                cubeBoard.setSelectionMode("multiple", selectableCubes);
                cubeBoard.onSelectionChange = (selection, { location_arg: inkwellId }) => {
                    cubeBoard.unselectAll(true);
                    selection = selection.filter((card) => card.location_arg === inkwellId);
                    selection.forEach((card) => {
                        cubeBoard.selectCard(card, true);
                    });
                    this.bga.statusBar.removeActionButtons();
                    cubeCards = selection;
                    if (cubeCards.length === 0) {
                        this.restoreButtons(args);
                        return;
                    }
                    const techniqueCard = techniqueBoard.getSelection()[0];
                    if (techniqueCard && techniqueCard.location_arg !== inkwellId) {
                        techniqueBoard.unselectAll(true);
                    }
                    const cardIds = cubeCards.map(({ id }) => id);
                    if (inkwellId < 11) {
                        this.game.addButton(() => {
                            this.game.performAction("actTakeCubes", {
                                cardIds,
                                inkwellId,
                                withTechnique: false,
                            });
                        }, {
                            text: _("take cube(s)"),
                        });
                    }
                    if (inkwellId >= 11) {
                        if (!isWorkspaceFull) {
                            this.game.addButton(() => {
                                this.game.performAction("actTakeCubes", {
                                    cardIds,
                                    inkwellId,
                                    withTechnique: true,
                                });
                            }, {
                                text: _("take cube(s) and Technique"),
                            });
                        }
                        if (canIgnoreTechnique) {
                            this.game.addButton(() => {
                                this.game.performAction("actTakeCubes", {
                                    cardIds,
                                    inkwellId,
                                    withTechnique: false,
                                });
                            }, { text: _("take cube(s)") });
                        }
                    }
                    this.game.unselectAllOtherStocks([cubeBoard]);
                };
                techniqueBoard.setSelectionMode(isWorkspaceFull ? "none" : "single");
                techniqueBoard.onSelectionChange = (selection, { location_arg: inkwellId }) => {
                    this.bga.statusBar.removeActionButtons();
                    if (selection.length === 0) {
                        return;
                    }
                    this.game.unselectAllOtherStocks([techniqueBoard]);
                    this.game.addButton(() => {
                        this.game.performAction("actTakeCubes", {
                            cardIds: cubeCards.map(({ id }) => id),
                            inkwellId,
                            withTechnique: true,
                        });
                    }, {
                        text: _("take Technique only"),
                    });
                };
            }
            else {
                cubeBoard.setSlotSelectionMode("single", selectableInkwells);
                cubeBoard.onSlotSelectionChange = (selection, inkwellId) => {
                    inkwellId = Number(inkwellId);
                    this.bga.statusBar.removeActionButtons();
                    if (selection.length === 0) {
                        this.restoreButtons(args);
                        return;
                    }
                    if (inkwellId < 11) {
                        this.game.addButton(() => {
                            this.game.performAction("actTakeInkwell", {
                                inkwellId,
                                withTechnique: false,
                            });
                        }, {
                            text: _("take inkwell"),
                        });
                    }
                    if (inkwellId >= 11) {
                        if (!isWorkspaceFull) {
                            this.game.addButton(() => {
                                this.game.performAction("actTakeInkwell", {
                                    inkwellId,
                                    withTechnique: true,
                                });
                            }, {
                                text: canIgnoreTechnique
                                    ? _("take cube(s) and Technique")
                                    : _("take inkwell"),
                            });
                        }
                        if (canIgnoreTechnique) {
                            this.game.addButton(() => {
                                this.game.performAction("actTakeInkwell", {
                                    inkwellId,
                                    withTechnique: false,
                                });
                            }, {
                                text: _("take cube(s)"),
                            });
                        }
                    }
                    this.game.unselectAllOtherStocks([cubeBoard]);
                };
            }
        }
        const _Techniques = new Techniques(this.game);
        _Techniques.setSelectionMode("single", usableTechniques);
        const _Spaces = new Spaces(this.game);
        const pageHand = _pages.stocks.hands[playerId];
        pageHand.setSelectionMode("single");
        pageHand.onSelectionChange = (selection, card) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                return;
            }
            this.game.unselectAllOtherStocks([pageHand]);
            pageHand.selectCard(card, true);
            this.game.addButton(() => {
                this.game.performAction("actTurnPage");
            }, {
                text: _("turn Page"),
            });
        };
        Object.values(_cubes.stocks.storages).forEach((storage) => {
            storage.setSelectionMode("single");
            storage.onSelectionChange = (selection, { id: cardId }) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    _Spaces.setSelectionMode("none");
                    pageHand.setSelectionMode("single");
                    return;
                }
                this.game.unselectAllOtherStocks([storage]);
                pageHand.setSelectionMode("none");
                console.log(selectableSpaces);
                _Spaces.setSelectionMode("single", (selection, spaceId) => {
                    this.bga.statusBar.removeActionButtons();
                    if (selection.length === 0) {
                        this.restoreButtons(args);
                        return;
                    }
                    const performAction = () => {
                        this.game.performAction("actMoveCube", {
                            cardId: cardId,
                            spaceId,
                        });
                    };
                    if (this.bga.userPreferences.get(101) === 1) {
                        this.game.addButton(performAction, { text: _("move") });
                    }
                    else {
                        performAction();
                    }
                }, selectableSpaces[cardId]);
            };
        });
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
    }
    async notif_takeCubes(notif) {
        const { playerId, cards, fromSupply } = notif;
        const hand = this.game._cubes.stocks.hands[playerId];
        await hand.addCards(cards, {
            fromElement: fromSupply
                ? document.getElementById("player_boards")
                : undefined,
        });
    }
    async notif_takeTechnique(notif) {
        const { playerId, card } = notif;
        const hand = this.game._techniques.stocks.hands[playerId];
        await hand.addCard(card);
    }
}

class PlaceExtraCubes extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const { selectableSpaces, storageTechniques } = args;
        const { _cubes } = this.game;
        const cubeHand = _cubes.stocks.hands[playerId];
        cubeHand.setSelectionMode("single");
        const actionArgs = {
            cardId: null,
            spaceId: null,
        };
        const _Spaces = new Spaces(this.game);
        const _Techniques = new Techniques(this.game);
        cubeHand.onSelectionChange = (selection, { id: cardId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                _Spaces.setSelectionMode("none");
                _Techniques.setSelectionMode("none");
                actionArgs.cardId = null;
                actionArgs.spaceId = null;
                return;
            }
            this.game.unselectAllOtherStocks([cubeHand]);
            actionArgs.cardId = cardId;
            actionArgs.spaceId = null;
            _Techniques.setSelectionMode("single", storageTechniques);
            _Spaces.setSelectionMode("single", (selection, spaceId) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    actionArgs.spaceId = null;
                    return;
                }
                actionArgs.spaceId = spaceId;
                if (actionArgs.cardId !== null) {
                    const performAction = () => {
                        this.game.performAction("actPlaceCube", {
                            cardId: actionArgs.cardId,
                            spaceId: actionArgs.spaceId,
                        });
                    };
                    if (this.bga.userPreferences.get(101) === 1) {
                        this.game.addButton(performAction, { text: _("place") });
                    }
                    else {
                        performAction();
                    }
                }
            }, selectableSpaces[cardId]);
        };
        Object.values(_cubes.stocks.storages).forEach((storage) => {
            storage.setSelectionMode("single");
            storage.onSelectionChange = (selection, { id: cardId }) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    _Spaces.setSelectionMode("none");
                    actionArgs.cardId = null;
                    actionArgs.spaceId = null;
                    return;
                }
                this.game.unselectAllOtherStocks([storage]);
                _Techniques.setSelectionMode("none");
                actionArgs.cardId = cardId;
                actionArgs.spaceId = null;
                _Spaces.setSelectionMode("single", (selection, spaceId) => {
                    this.bga.statusBar.removeActionButtons();
                    if (selection.length === 0) {
                        this.restoreButtons(args);
                        actionArgs.spaceId = null;
                        return;
                    }
                    actionArgs.spaceId = spaceId;
                    if (actionArgs.cardId !== null) {
                        const performAction = () => {
                            this.game.performAction("actMoveCube", {
                                cardId: actionArgs.cardId,
                                spaceId: actionArgs.spaceId,
                            });
                        };
                        if (this.bga.userPreferences.get(101) === 1) {
                            this.game.addButton(performAction, { text: _("move") });
                        }
                        else {
                            performAction();
                        }
                    }
                }, selectableSpaces[cardId]);
            };
        });
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        const { usableTechniques } = args;
        const _Techniques = new Techniques(this.game);
        _Techniques.setSelectionMode("single", usableTechniques);
    }
}

class TakeExtraCircle extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const { selectableInkwells, selectableCubes, canIgnoreCubes } = args;
        const { _cubes, _techniques } = this.game;
        const { board: cubeBoard } = _cubes.stocks;
        if (canIgnoreCubes) {
            this.bga.statusBar.setTitle(_("${you} may take cubes or turn your page"));
            const { board: techniqueBoard } = _techniques.stocks;
            techniqueBoard.setSelectionMode("single");
            let cubeCards = [];
            cubeBoard.setSelectionMode("multiple", selectableCubes);
            cubeBoard.onSelectionChange = (selection, { location_arg: inkwellId }) => {
                cubeBoard.unselectAll(true);
                selection = selection.filter((card) => card.location_arg === inkwellId);
                selection.forEach((card) => {
                    cubeBoard.selectCard(card, true);
                });
                this.bga.statusBar.removeActionButtons();
                cubeCards = selection;
                if (cubeCards.length === 0) {
                    this.restoreButtons(args);
                    return;
                }
                const techniqueCard = techniqueBoard.getSelection()[0];
                if (techniqueCard && techniqueCard.location_arg !== inkwellId) {
                    techniqueBoard.unselectAll(true);
                }
                this.game.addButton(() => {
                    this.game.performAction("actTakeCubes", {
                        cardIds: cubeCards.map(({ id }) => id),
                        inkwellId,
                    });
                }, { text: _("take") });
                this.game.unselectAllOtherStocks([cubeBoard, techniqueBoard]);
            };
            techniqueBoard.onSelectionChange = (selection, { location_arg: inkwellId }) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    return;
                }
                if (cubeCards.some((card) => {
                    return card.location_arg !== inkwellId;
                })) {
                    cubeBoard.unselectAll(true);
                    cubeCards = [];
                }
                this.game.addButton(() => {
                    this.game.performAction("actTakeCubes", {
                        cardIds: cubeCards.map(({ id }) => id),
                        inkwellId,
                    });
                }, { text: _("take") });
            };
        }
        else {
            cubeBoard.setSelectionMode("none");
            cubeBoard.onSelectionChange = () => { };
            cubeBoard.setSlotSelectionMode("single", selectableInkwells);
            cubeBoard.onSlotSelectionChange = (selection, inkwellId) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    return;
                }
                this.game.addButton(() => {
                    this.game.performAction("actTakeInkwell", { inkwellId });
                }, { text: _("take") });
                this.game.unselectAllOtherStocks([cubeBoard]);
            };
        }
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
}

class TakeExtraCommon extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const { selectableCubes } = args;
        const { board: cubeBoard } = this.game._cubes.stocks;
        cubeBoard.setSelectionMode("multiple", selectableCubes);
        cubeBoard.onSelectionChange = (selection, lastChange) => {
            if (selection.length > 2) {
                cubeBoard.unselectCard(lastChange, true);
                this.bga.dialogs.showMessage(_("You cannot select more than 2 cubes"), "error");
                return;
            }
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                return;
            }
            const cardIds = selection.map(({ id }) => id);
            this.game.addButton(() => {
                this.game.performAction("actTakeCubes", {
                    cardIds,
                });
            }, { text: _("take cube(s)") });
            this.game.unselectAllOtherStocks([cubeBoard]);
            return;
            this.restoreButtons(args);
        };
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        this.game.addButton(() => {
            this.game.performAction("actSkip");
        }, {
            text: _("skip"),
            type: "alert",
        });
    }
}

class TakeExtraGold extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const { selectableCubes } = args;
        const { board } = this.game._cubes.stocks;
        board.setSelectionMode("single", selectableCubes);
        board.onSelectionChange = (selection, { id: cardId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                return;
            }
            this.game.addButton(() => {
                this.game.performAction("actTakeCube", { cardId });
            }, { text: _("take") });
            this.game.unselectAllOtherStocks([board]);
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        this.game.addButton(() => {
            this.game.performAction("actSkip");
        }, {
            text: _("skip"),
            type: "alert",
        });
    }
}

class ExchangeCubes extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const { exchangeableCubes } = args;
        const { gamedatas, _cubes } = this.game;
        const hand = _cubes.stocks.hands[playerId];
        hand.setSelectionMode("multiple");
        hand.onSelectionChange = (selection) => {
            if (selection.length > 2) {
                this.bga.dialogs.showMessage(_("You must select exactly 2 cubes"), "error");
                return;
            }
            this.bga.statusBar.removeActionButtons();
            if (selection.length < 2) {
                this.restoreButtons(args);
                return;
            }
            const cardIds = selection.map(({ id }) => {
                return id;
            });
            const [cardId1, cardId2] = cardIds;
            const selectableColors = exchangeableCubes[`${cardId1}-${cardId2}`];
            if (!selectableColors) {
                this.bga.dialogs.showMessage(_("You cannot discard these two cubes"), "error");
                hand.unselectAll(true);
                return;
            }
            selectableColors.forEach((colorId) => {
                const { label: colorLabel } = gamedatas.COLORS[colorId];
                const title = this.bga.gameui.format_string("${colorLabel}", {
                    colorLabel: _(colorLabel),
                });
                this.game.addButton(() => {
                    this.game.performAction("actExchangeCubes", { cardIds, colorId });
                }, {
                    text: "${cubeIcon}",
                    args: { cubeIcon: "", colorId },
                    title,
                });
            });
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
    }
}

class TakeAbbotBonus extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        const { selectableColors } = args;
        const { gamedatas } = this.game;
        selectableColors.forEach((colorId) => {
            const { label: colorLabel } = gamedatas.COLORS[colorId];
            const title = this.bga.gameui.format_string("${colorLabel}", {
                colorLabel: _(colorLabel),
            });
            this.game.addButton(() => {
                this.game.performAction("actTakeAbbotBonus", { colorId });
            }, {
                text: "${cubeIcon}",
                args: { cubeIcon: "", colorId },
                title,
            });
        });
        this.restoreButtons(args);
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        this.game.addButton(() => {
            this.game.performAction("actSkip");
        }, {
            text: _("skip"),
            type: "alert",
        });
    }
}

class PlaceAbbotBonus extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const { selectableSpaces, usableTechniques, storageTechniques } = args;
        const { _cubes } = this.game;
        const cubeHand = _cubes.stocks.hands[playerId];
        cubeHand.setSelectionMode("single");
        const actionArgs = {
            cardId: null,
            spaceId: null,
        };
        const _Spaces = new Spaces(this.game);
        const _Techniques = new Techniques(this.game);
        cubeHand.onSelectionChange = (selection, { id: cardId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                _Spaces.setSelectionMode("none");
                _Techniques.setSelectionMode("none");
                actionArgs.cardId = null;
                actionArgs.spaceId = null;
                return;
            }
            this.game.unselectAllOtherStocks([cubeHand]);
            actionArgs.cardId = cardId;
            actionArgs.spaceId = null;
            _Techniques.setSelectionMode("single", storageTechniques);
            _Spaces.setSelectionMode("single", (selection, spaceId) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    actionArgs.spaceId = null;
                    return;
                }
                actionArgs.spaceId = spaceId;
                if (actionArgs.cardId !== null) {
                    const performAction = () => {
                        this.game.performAction("actPlaceCube", {
                            cardId: actionArgs.cardId,
                            spaceId: actionArgs.spaceId,
                        });
                    };
                    if (this.bga.userPreferences.get(101) === 1) {
                        this.game.addButton(performAction, { text: _("place") });
                    }
                    else {
                        performAction();
                    }
                }
            }, selectableSpaces[cardId]);
        };
        Object.values(_cubes.stocks.storages).forEach((storage) => {
            storage.setSelectionMode("single");
            storage.onSelectionChange = (selection, { id: cardId }) => {
                this.bga.statusBar.removeActionButtons();
                if (selection.length === 0) {
                    this.restoreButtons(args);
                    _Spaces.setSelectionMode("none");
                    actionArgs.cardId = null;
                    actionArgs.spaceId = null;
                    return;
                }
                this.game.unselectAllOtherStocks([storage]);
                _Techniques.setSelectionMode("none");
                actionArgs.cardId = cardId;
                actionArgs.spaceId = null;
                _Spaces.setSelectionMode("single", (selection, spaceId) => {
                    this.bga.statusBar.removeActionButtons();
                    if (selection.length === 0) {
                        this.restoreButtons(args);
                        actionArgs.spaceId = null;
                        return;
                    }
                    actionArgs.spaceId = spaceId;
                    if (actionArgs.cardId !== null) {
                        const performAction = () => {
                            this.game.performAction("actMoveCube", {
                                cardId: actionArgs.cardId,
                                spaceId: actionArgs.spaceId,
                            });
                        };
                        if (this.bga.userPreferences.get(101) === 1) {
                            this.game.addButton(performAction, { text: _("move") });
                        }
                        else {
                            performAction();
                        }
                    }
                }, selectableSpaces[cardId]);
            };
        });
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        const { usableTechniques } = args;
        const _Techniques = new Techniques(this.game);
        _Techniques.setSelectionMode("single", usableTechniques);
    }
}

class IgnoreSpaces extends Undo {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const { selectableSpaces, nbr } = args;
        const _Spaces = new Spaces(this.game);
        _Spaces.setSelectionMode("multiple", (selection) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                return;
            }
            if (selection.length > nbr) {
                this.bga.dialogs.showMessage(_("You cannot ignore more spaces"), "error");
                _Spaces.setSelectionMode("none");
                _Spaces.setSelectionMode("multiple");
                this.restoreButtons(args);
                return;
            }
            this.game.addButton(() => {
                this.game.performAction("actIgnoreSpaces", {
                    spaceIds: selection,
                });
            }, {
                text: _("turn Page"),
            });
        }, selectableSpaces);
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
        const _Spaces = new Spaces(this.game);
        _Spaces.setSelectionMode("none");
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        this.game.addButton(() => {
            this.game.performAction("actIgnoreSpaces", {
                spaceIds: [],
            });
        }, {
            text: _("turn Page"),
        });
    }
}

class Dice extends Cards {
    constructor(game) {
        super(game);
    }
    build() {
        const manager = new BgaDice.Manager({
            animationManager: this.game.animations,
            type: "ink_dice",
            size: 32,
            getDieFace: ({ face }) => face,
            setupDieDiv: (dice, element) => {
                element.classList.add("ink_dice");
                this.bga.gameui.addTooltip(element.id, _("die"), "");
            },
            setupFaceDiv: (dice, element, face) => {
                element.classList.add("ink_diceFace");
                element.style.backgroundPosition = `${(face - 1) * -100}%`;
            },
        });
        this.game._dice = {
            manager,
            stocks: {
                board: new BgaDice.SlotStock(manager, document.getElementById("ink_diceSlots"), {
                    slotsIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
                    mapDieToSlot: ({ location_arg: slotId }) => {
                        return slotId;
                    },
                    autoPlace: () => true,
                }),
            },
        };
    }
    setup() {
        this.build();
        const { dice } = this.gamedatas;
        if (!dice) {
            return;
        }
        this.game._dice.manager.placeDie(dice);
    }
}

class ChooseBook extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const { board } = this.game._pages.stocks;
        board.setSelectionMode("single");
        board.onSelectionChange = (selection, { type: bookId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                return;
            }
            this.game.addButton(() => {
                this.game.performAction("actChooseBook", { bookId: Number(bookId) });
            });
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
    }
    async notif_chooseBook(notif) {
        const { card } = notif;
        const { _pages, _workspaces } = this.game;
        const { manager, stocks } = _pages;
        await manager.placeCard(card);
        await stocks.board.removeAll({
            slideTo: document.getElementById("player_boards"),
        });
        const cards = [1, 2, 3, 4, 5].map((workspaceId) => {
            return { id: workspaceId, side: "B", location: "board" };
        });
        await _workspaces.manager.placeCards(cards);
    }
}

class ChooseWorkspace extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const { board } = this.game._workspaces.stocks;
        board.setSelectionMode("single");
        board.onSelectionChange = (selection, { id: workspaceId }) => {
            this.bga.statusBar.removeActionButtons();
            if (selection.length === 0) {
                this.restoreButtons(args);
                return;
            }
            this.game.addButton(() => {
                this.game.performAction("actChooseWorkspace", {
                    workspaceId,
                });
            });
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
    }
    async notif_chooseWorkspace(notif) {
        const { playerId, workspaceId } = notif;
        const { _workspaces, gamedatas } = this.game;
        const { hands, board } = _workspaces.stocks;
        const player = gamedatas.players[playerId];
        player.workspaceId = workspaceId;
        await hands[playerId].addCard({
            id: workspaceId,
            side: "A",
            location: "hand",
        });
        await board.removeAll({
            slideTo: document.getElementById("player_boards"),
        });
    }
}

class ChooseSideSolo extends State {
    constructor(game) {
        super(game);
    }
    onEnteringState(args, isCurrentPlayerActive) {
        super.onEnteringState(args, isCurrentPlayerActive);
        if (!this.bga.players.isCurrentPlayerActive()) {
            return;
        }
        this.restoreButtons(args);
        const playerId = this.bga.players.getCurrentPlayerId();
        const hand = this.game._workspaces.stocks.hands[playerId];
        hand.setSelectionMode("single");
        let { workspaceSide } = args;
        hand.onSelectionChange = (selection, card) => {
            hand.unselectCard(card, true);
            hand.flipCard(card);
            workspaceSide = workspaceSide === "A" ? "B" : "A";
            this.bga.statusBar.removeActionButtons();
            this.game.addButton(() => {
                this.game.performAction("actChooseSide", { workspaceSide });
            }, {
                text: _("confirm (${workspaceSide})"),
                args: {
                    workspaceSide,
                },
            });
        };
    }
    onLeavingState(args, isCurrentPlayerActive) {
        super.onLeavingState(args, isCurrentPlayerActive);
    }
    restoreButtons(args) {
        super.restoreButtons(args);
        const { workspaceSide } = args;
        this.game.addButton(() => {
            this.game.performAction("actChooseSide", { workspaceSide });
        }, {
            text: _("confirm (${workspaceSide})"),
            args: {
                workspaceSide,
            },
        });
    }
}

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
            handlers: [...this.bga.states.getStateClasses(), new State(this)],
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
        new BgaZoom.Manager({
            element: gameArea,
            localStorageZoomKey: "bga-zoom_inkwell",
            zoomLevels: [0.5, 0.625, 0.75, 0.875, 1],
            defaultZoom: window.innerWidth <= 400 ? 0.5 : 1,
            zoomControls: {
                position: "top-start",
            }
        });
        gameArea.insertAdjacentHTML("beforeend", 
        /* html */
        `
      <div id="ink_main" class="ink_main">
        <div id="ink_mat" class="ink_mat">
          <div id="ink_abbotSlots" class="ink_abbotSlots"></div>
          <div id="ink_techniqueInkwells" class="ink_techniqueInkwells"></div>
          <div id="ink_cubeBoard" class="ink_cubeBoard"></div>
          <div id="ink_extraScore-50" class="ink_extraScore ink_extraScore-50"></div>
          <div id="ink_extraScore-100" class="ink_extraScore ink_extraScore-100"></div>
          <div id="ink_scoreTrack" class="ink_scoreTrack"></div>
          <div id="ink_diceSlots" class="ink_diceSlots"></div>
        </div>
      </div>
      <div id="ink_playerZones" class="ink_playerZones"></div>
      <div id="ink_workspaceBoard" class="ink_workspaceBoard"></div>
      <div id="ink_pageBoard" class="ink_pageBoard"></div>
      `);
        const { players, isSolo } = this.gamedatas;
        this.keysToNumbers(players).forEach((playerId) => {
            const isCurrentPlayer = playerId === this.bga.players.getCurrentPlayerId();
            const { color } = players[playerId];
            const playerName = this.bga.players.getFormattedPlayerName(playerId);
            const container = isCurrentPlayer
                ? document.getElementById("ink_main")
                : document.getElementById("ink_playerZones");
            container.insertAdjacentHTML("beforeend", 
            /* html */
            `
        <div id="ink_playerZone-${playerId}" class="ink_playerZone" style="--playerColor: #${color};">
          <div id="ink_playerZoneHeader" class="ink_playerZoneHeader">
            <h3 id="ink_playerZoneTitle-${playerId}" class="ink_playerZoneTitle ink_title">
              ${playerName}
            </h3>
            <div id="ink_cubeHand-${playerId}" class="ink_cubeHand"></div>
          </div>
          <div id="ink_playerResources-${playerId}" class="ink_playerResources">
            <div id="ink_workspaceHand-${playerId}" class="ink_workspaceHand">
              <div id="ink_techniqueHand-${playerId}" class="ink_techniqueHand"></div>
            </div>
            <div id="ink_pageHand-${playerId}" class="ink_pageHand">
              <div id="ink_cubePage-${playerId}" class="ink_cubePage"></div>
            </div>
          </div>
          <div id="ink_techniqueStorage-${playerId}" class="ink_techniqueStorage"></div>
        </div>
        `);
            if (isSolo) {
                document
                    .getElementById(`ink_playerResources-${playerId}`)
                    .insertAdjacentHTML("beforeend", `<div id="ink_workspaceHand-0" class="ink_workspaceHand">
              <div id="ink_techniqueHand-0" class="ink_techniqueHand"></div>
            </div>`);
            }
        });
    }
    setupStocks() {
        const _Pages = new Pages(this);
        _Pages.setup();
        const _Workspaces = new Workspaces(this);
        _Workspaces.setup();
        const _Abbot = new Abbot(this);
        _Abbot.setup();
        const _Cubes = new Cubes(this);
        _Cubes.setup();
        const _Techniques = new Techniques(this);
        _Techniques.setup();
        const _Dice = new Dice(this);
        _Dice.setup();
    }
    registerStates() {
        const states = {
            Setup: new Setup(this),
            ChooseSide: new ChooseSide(this),
            SetupCubes: new SetupCubes(this),
            PlayerTurn: new PlayerTurn(this),
            TakeExtraCircle: new TakeExtraCircle(this),
            TakeExtraCommon: new TakeExtraCommon(this),
            TakeExtraGold: new TakeExtraGold(this),
            PlaceExtraCubes: new PlaceExtraCubes(this),
            PlaceCubes: new PlaceCubes(this),
            Client_DiscardTechnique: new Client_DiscardTechnique(this),
            ChoosePage: new ChoosePage(this),
            RearrangeCubes: new RearrangeCubes(this),
            ExchangeCubes: new ExchangeCubes(this),
            TakeAbbotBonus: new TakeAbbotBonus(this),
            PlaceAbbotBonus: new PlaceAbbotBonus(this),
            IgnoreSpaces: new IgnoreSpaces(this),
            ChooseBook: new ChooseBook(this),
            ChooseWorkspace: new ChooseWorkspace(this),
            ChooseSideSolo: new ChooseSideSolo(this),
        };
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
        await this.bga.actions.performAction(actionName, args, params);
    }
    getAllStocks() {
        const stockComponents = [
            this._cubes?.stocks,
            this._pages?.stocks,
            this._workspaces?.stocks,
            this._techniques?.stocks,
        ];
        const stocks = [];
        const extractStocks = (value) => {
            if ("unselectAll" in value) {
                stocks.push(value);
                return;
            }
            Object.values(value).forEach((nestedValue) => {
                extractStocks(nestedValue);
            });
        };
        stockComponents.forEach((stockComponent) => {
            extractStocks(stockComponent);
        });
        return stocks;
    }
    unselectAllOtherStocks(exceptionStocks = []) {
        const stocks = this.getAllStocks();
        stocks.forEach((stock) => {
            if (exceptionStocks.includes(stock)) {
                return;
            }
            if ("unselectAllSlots" in stock) {
                stock.unselectAllSlots();
            }
            stock.unselectAll(true);
        });
    }
    disableAllSelections(exceptionStocks = []) {
        const stocks = this.getAllStocks();
        stocks.forEach((stock) => {
            if (exceptionStocks.includes(stock)) {
                return;
            }
            stock.setSelectionMode("none");
            if ("setSlotSelectionMode" in stock) {
                stock.setSlotSelectionMode("none");
            }
        });
        new Spaces(this).setSelectionMode("none");
    }
    addButton(callback, params = { text: _("confirm") }) {
        let { type = "general" } = params;
        if (type === "alert" || type === "undo") {
            params.color = "alert";
            if (type === "undo") {
                params.destination = document.getElementById("ink_undoActions");
            }
        }
        document.getElementById(params.id)?.remove();
        return this.bga.statusBar.addActionButton(this.bga.gameui.format_string_recursive(_(params.text), params.args || {}), callback, params);
    }
    addUndo(actionName) {
        return this.addButton(() => {
            this.performAction(actionName, {}, { checkAction: false, checkPossibleActions: true });
        }, {
            text: `<i class="fa6 fa6-backward-fast"></i>`,
            id: "ink_undoButton",
            type: "undo",
            tooltip: _("restart turn"),
        });
    }
    removeUndo() {
        document.getElementById("ink_undoActions").innerHTML = "";
    }
    async displayScoring(elementId, playerId, score) {
        this.bga.gameui.displayScoring(elementId, this.bga.players.getPlayerById(playerId).color, score);
        await this.bga.gameui.wait(1000);
    }
    bgaFormatText(log, args) {
        try {
        }
        catch (error) {
            console.error(error);
        }
        Object.keys(args).forEach((key) => {
            if (key.includes("Label")) {
                args[key] = `<span style="font-weight: bold;">${_(args[key])}</span>`;
            }
            if (key === "cubeIcon" && args["colorId"]) {
                const backgroundImage = `url(${this.bga.images.getImgUrl(`cubes/cube_${args.colorId}.png`)})`;
                args[key] =
                    `<i class="ink_cubeIcon ink_cube" style="background-image: ${backgroundImage};"></i>`;
            }
        });
        return { log, args };
    }
    updateScore(playerId, score) {
        if (score === 0) {
            return;
        }
        const { scoreTrack, extraScore50, extraScore100 } = this._cubes.stocks;
        const player = this.bga.players.getPlayerById(playerId);
        const colorId = player.workspaceId;
        if (score > 100) {
            extraScore100.addCard({
                id: Number(`${playerId}100`),
                type: "common",
                type_arg: colorId,
            });
            score -= 100;
        }
        if (score > 50) {
            extraScore50.addCard({
                id: Number(`${playerId}50`),
                type: "common",
                type_arg: colorId,
            });
            score -= 50;
        }
        scoreTrack.addCard({
            id: playerId,
            type: "common",
            type_arg: colorId,
            location_arg: score,
        });
    }
}

export { Game };
