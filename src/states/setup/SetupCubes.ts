import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
import { Game } from "../../inkwell";
import { State } from "./../State";

export class SetupCubes extends State<Args> {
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

    const { selectableSpacesIds } = args;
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

      if (actionArgs.spaceId) {
        this.game.addButton({ text: _("confirm") }, () => {
          this.game.performAction("actSetupCube", actionArgs);
        });
      }

      _Spaces.setSelectionMode(
        "single",
        (spaceId, selected) => {
          this.bga.statusBar.removeActionButtons();

          if (!selected) {
            this.restoreButtons(args);
            actionArgs.spaceId = null;
            return;
          }

          actionArgs.spaceId = spaceId;

          if (actionArgs.cardId) {
            this.game.addButton({ text: _("confirm") }, () => {
              this.game.performAction("actSetupCube", actionArgs);
            });
          }
        },
        selectableSpacesIds[cardId],
      );
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
    const playerId = this.bga.players.getCurrentPlayerId();

    const board = this.game._cubes.stocks.hands[playerId];
    board.setSelectionMode("none");

    const _Spaces = new Spaces(this.game);
    _Spaces.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
    this.game.addUndo("actUndoSetup");
  }

  public async notif_resetSetup(notif: {
    playerId: number;
    cards: CubeCard[];
  }): Promise<void> {
    const { playerId, cards } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];
    await hand.addCards(cards);
  }
}

interface Args {
  selectableSpacesIds: Record<CubeCard["id"], SPACE["id"][]>;
}
