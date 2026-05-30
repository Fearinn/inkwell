import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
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

    const { selectableSpaces } = args;
    const { _cubes, _techniques } = this.game;

    const _Spaces = new Spaces(this.game);
    const techniqueHand = _techniques.stocks.hands[playerId];

    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("single");

    const actionArgs = {
      cardId: null,
      spaceId: null,
    };

    cubeHand.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        _Spaces.setSelectionMode("none");

        actionArgs.cardId = null;
        actionArgs.spaceId = null;
        return;
      }

      this.restoreButtons(args);

      techniqueHand.unselectAll(true);
      actionArgs.cardId = cardId;

      _Spaces.setSelectionMode(
        "single",
        (spaceId, selected) => {
          this.bga.statusBar.removeActionButtons();

          if (!selected) {
            if (!actionArgs.cardId) {
              this.restoreButtons(args);
            }

            actionArgs.spaceId = null;
            return;
          }

          actionArgs.spaceId = spaceId;

          if (actionArgs.cardId) {
            this.game.addButton(
              () => {
                this.game.performAction("actPlaceCube", {
                  cardId: actionArgs.cardId,
                  spaceId: actionArgs.spaceId,
                });
              },
              { text: _("place") },
            );
          }
        },
        selectableSpaces[cardId],
      );
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const playerId = this.bga.players.getCurrentPlayerId();
    const { _cubes } = this.game;

    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("none");

    const _Spaces = new Spaces(this.game);
    _Spaces.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);

    this.game.addButton(
      () => {
        this.game.performAction("actFinishRearrangement");
      },
      {
        text: _("finish"),
        confirm: () => {
          return _("All unplaced cubes will be discarded");
        },
        color: "secondary",
      },
    );
  }

  public async notif_rearrangeCubes(notif: {
    playerId: number;
    cards: CubeCard[];
  }): Promise<void> {
    const { playerId, cards } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];
    await hand.addCards(cards);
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
}
