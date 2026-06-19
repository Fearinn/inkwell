import { Game, InkPlayer } from "../../inkwell";
import { State } from "./../State";

export class ChooseSideSolo extends State<Args> {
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

    const hand = this.game._workspaces.stocks.hands[playerId];
    hand.setSelectionMode("single");

    let { workspaceSide } = args;

    hand.onSelectionChange = (selection, card) => {
      hand.unselectCard(card, true);
      hand.flipCard(card);

      workspaceSide = workspaceSide === "A" ? "B" : "A";
      this.bga.statusBar.removeActionButtons();

      this.game.addButton(
        () => {
          this.game.performAction("actChooseSide", { workspaceSide });
        },
        {
          text: _("confirm (${workspaceSide})"),
          args: {
            workspaceSide,
          },
        },
      );
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
    const { workspaceSide } = args;

    this.game.addButton(
      () => {
        this.game.performAction("actChooseSide", { workspaceSide });
      },
      {
        text: _("confirm (${workspaceSide})"),
        args: {
          workspaceSide,
        },
      },
    );
  }
}

interface Args {
  workspaceSide: InkPlayer["workspaceSide"];
}
