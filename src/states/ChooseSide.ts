import { Game } from "../inkwell";
import { State } from "./State";

export class ChooseSide extends State<Args> {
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
    const { stocks } = this.game._workspaces;

    const board = stocks.boards[playerId];
    board.setSelectionMode("single");
    let side = "A";

    board.onSelectionChange = (selection, card) => {
      board.unselectCard(card, true);
      board.flipCard(card);

      side = side === "A" ? "B" : "A";
      this.bga.statusBar.removeActionButtons();

      this.game.addButton(
        {
          text: _("confirm (${side})"),
          args: {
            side,
          },
        },
        () => {
          this.game.performAction("actChooseSide");
        },
      );
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);

    this.game.addButton(
      {
        text: _("confirm (${side})"),
        args: {
          side: "A",
        },
      },
      () => {
        this.game.performAction("actChooseSide");
      },
    );
  }
}

interface Args {}
