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
      isCardVisible: () => {
        return true;
      },
      setupDiv: (
        { id: cardId, type_arg: techniqueId, location_arg: playerId },
        element,
      ) => {
        element.classList.add("ink_card");

        if (techniqueId === 18) {
          const { manager, stocks } = this.game._cubes;

          stocks.storages[cardId] = new BgaCards.CardStock<CubeCard>(
            manager,
            document.getElementById(`ink_cubeStorage-${playerId}`),
            {
              autoPlace: ({ location, location_arg, spaceId }) => {
                return (
                  location === "storage" &&
                  location_arg === playerId &&
                  spaceId === cardId
                );
              },
            },
          );
        }
      },
      setupFrontDiv: ({ type_arg: techniqueId }, element) => {
        const { description } = this.TECHNIQUES[techniqueId];
        this.bga.gameui.addTooltip(element.id, _(description), "");

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`techniques/technique_${techniqueId}.jpg`)})`;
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
        },
      ),
      hands: {},
      storages: {},
    };

    const { players } = this.gamedatas;

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.CardStock(
        manager,
        document.getElementById(`ink_techniqueHand-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "hand" && location_arg === playerId;
          },
          selectableCardStyle: {
            outlineSize: 3,
          },
          selectedCardStyle: {
            outlineSize: 3,
          },
        },
      );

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
    const { _techniques, gamedatas } = this.game;
    const { publicTechniqueCards } = gamedatas;

    const { manager } = _techniques;
    manager.placeCards(publicTechniqueCards);
  }

  private onSelectionChange(card: TechniqueCard): void {
    const playerId = this.bga.players.getCurrentPlayerId();
    const { _techniques } = this.game;

    const hand = _techniques.stocks.hands[playerId];
    const storage = _techniques.stocks.storages[playerId];

    const techniqueStock = card.location === "storage" ? storage : hand;
    this.game.unselectAllOtherStocks([techniqueStock]);

    const _Spaces = new Spaces(this.game);
    _Spaces.setSelectionMode("none");

    this.game.addButton(
      () => {
        this.game.performAction("actUseTechnique", { cardId: card.id });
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
  location: "board" | "hand" | "storage";
}

interface TECHNIQUE {
  id: number;
  description: string;
}

export interface TechniqueDatas {
  TECHNIQUES: Record<TECHNIQUE["id"], TECHNIQUE>;
  publicTechniqueCards: TechniqueCard[];
}
