import {
  CardStock,
  LineStock,
  SlotStock,
  type Manager,
} from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";
import { CubeCard } from "../cubes/Cubes";
import { Spaces } from "../spaces/Spaces";

export class Techniques extends Cards {
  protected readonly TECHNIQUES: TechniqueDatas["TECHNIQUES"];

  constructor(game: Game) {
    super(game);
    this.TECHNIQUES = this.gamedatas.TECHNIQUES;
  }

  private build(): void {
    const manager = new BgaCards.Manager<TechniqueCard>({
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
        element.insertAdjacentHTML(
          "beforeend",
          `<div id="ink_cubeStorage-${card.id}" class="ink_cubeStorage"></div>`,
        );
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

    const stocks: _techniques["stocks"] = {
      board: new BgaCards.SlotStock(
        manager,
        document.getElementById("ink_techniqueInkwells"),
        {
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
        },
      ),
      hands: {},
      storages: {},
    };

    const { players, isSolo } = this.gamedatas;

    if (isSolo) {
      stocks.hands[0] = new BgaCards.CardStock(
        manager,
        document.getElementById("ink_techniqueHand-0"),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "solo";
          },
        },
      );
    }

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.CardStock(
        manager,
        document.getElementById(`ink_techniqueHand-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "hand" && location_arg === playerId;
          },
        },
      );

      stocks.hands[playerId].onCardAdded = (card) => {
        this.createCubeStorage(card);
      };

      stocks.storages[playerId] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_techniqueStorage-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "storage" && location_arg === playerId;
          },
        },
      );
    });

    this.game._techniques = {
      manager,
      stocks,
    };
  }

  public async setup(): Promise<void> {
    this.build();
    const { _techniques, _cubes, gamedatas } = this.game;
    const { publicTechniqueCards } = gamedatas;

    const { manager } = _techniques;
    await manager.placeCards(publicTechniqueCards);

    const { storageCubeCards } = this.gamedatas;
    _cubes.manager.placeCards(storageCubeCards);
  }

  private createCubeStorage({
    id: cardId,
    location,
    location_arg,
    type_arg: techniqueId,
  }: TechniqueCard): void {
    const playerId = location_arg;
    const { manager, stocks } = this.game._cubes;

    if (
      stocks.storages[cardId] ||
      techniqueId !== 18 ||
      (location !== "storage" && location !== "hand")
    ) {
      return;
    }

    stocks.storages[cardId] = new BgaCards.CardStock<CubeCard>(
      manager,
      document.getElementById(`ink_cubeStorage-${cardId}`),
      {
        autoPlace: ({ location, location_arg, storageId }) => {
          return (
            location === "storage" &&
            location_arg === playerId &&
            storageId === cardId
          );
        },
      },
    );
  }

  private onSelectionChange({
    id: cardId,
    location,
    type_arg: techniqueId,
  }: TechniqueCard): void {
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
      } else {
        performAction();
      }

      return;
    }

    this.game.unselectAllOtherStocks([techniqueStock]);

    this.game.addButton(
      () => {
        this.game.performAction("actUseTechnique", { cardId });
      },
      { text: _("use Technique") },
    );
  }

  public setSelectionMode(
    selectionMode: "none" | "single",
    selectableCards?: TechniqueCard[],
  ) {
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

export interface _techniques<T = TechniqueCard> {
  manager: Manager<T>;
  stocks: {
    board: SlotStock<T>;
    hands: Record<number, CardStock<T>>;
    storages: Record<number, LineStock<T>>;
  };
}

export interface TechniqueCard extends Card {
  location: "board" | "hand" | "storage" | "solo";
  uses: number;
  flipped: number;
}

interface TECHNIQUE {
  id: number;
  description: string;
  useLimit: number;
}

export interface TechniqueDatas {
  TECHNIQUES: Record<TECHNIQUE["id"], TECHNIQUE>;
  publicTechniqueCards: TechniqueCard[];
}
