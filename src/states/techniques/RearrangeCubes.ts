import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
import {
  TechniqueCard,
  Techniques,
} from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class RearrangeCubes extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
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

      _Spaces.setSelectionMode(
        "single",
        (selection, spaceId) => {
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
            } else {
              performAction();
            }
          }
        },
        selectableSpaces[cardId],
      );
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

        _Spaces.setSelectionMode(
          "single",
          (selection, spaceId) => {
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
              } else {
                performAction();
              }
            }
          },
          selectableSpaces[cardId],
        );
      };
    });
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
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

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
    const { usableTechniques } = args;

    const _Techniques = new Techniques(this.game);
    _Techniques.setSelectionMode("single", usableTechniques);

    this.game.addButton(
      () => {
        this.game.performAction("actFinishRearrangement");
      },
      {
        text: _("finish"),
        color: "secondary",
      },
    );
  }

  public async notif_removeCube(notif: {
    playerId: number;
    card: CubeCard;
  }): Promise<void> {
    const { playerId, card } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];
    await hand.addCard(card);
  }

  public async notif_finishRearrangement(notif: {
    playerId: number;
    cards: CubeCard[];
  }): Promise<void> {
    const { playerId, cards } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];
    await hand.removeCards(cards, {
      slideTo: document.getElementById("player_boards"),
    });
  }
}

interface Args {
  selectableSpaces: Record<CubeCard["id"], SPACE["id"][]>;
  usableTechniques: TechniqueCard[];
  storageTechniques: TechniqueCard[];
}
