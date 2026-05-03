import { Game, InkPlayer } from "../../inkwell";
import { State } from "./../State";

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
    const board = this.game._workspaces.stocks.boards[playerId];

    board.setSelectionMode("single");
    let { workspaceSide } = args;

    board.onSelectionChange = (selection, card) => {
      board.unselectCard(card, true);
      board.flipCard(card);

      workspaceSide = workspaceSide === "A" ? "B" : "A";
      this.bga.statusBar.removeActionButtons();

      this.game.addButton(
        {
          text: _("confirm (${workspaceSide})"),
          args: {
            workspaceSide,
          },
        },
        () => {
          this.game.performAction("actChooseSide", { workspaceSide });
        },
      );
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const playerId = this.bga.players.getCurrentPlayerId();
    const board = this.game._workspaces.stocks.boards[playerId];
    board.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
    const { workspaceSide } = args;

    this.game.addButton(
      {
        text: _("confirm (${workspaceSide})"),
        args: {
          workspaceSide,
        },
      },
      () => {
        this.game.performAction("actChooseSide", { workspaceSide });
      },
    );
  }

  public async notif_chooseSide(notif: {
    playerId: number;
    workspaceSide: InkPlayer["workspaceSide"];
  }): Promise<void> {
    const { playerId, workspaceSide } = notif;
    const { gamedatas, _workspaces } = this.game;

    const board = _workspaces.stocks.boards[playerId];
    const player = gamedatas.players[playerId];
    player.workspaceSide = workspaceSide;
    console.log(this.bga.players.getCurrentPlayerId(), gamedatas.players);

    board.setCardVisible(
      { id: player.workspaceId, side: workspaceSide },
      workspaceSide === "A",
    );
  }
}

interface Args {
  workspaceSide: InkPlayer["workspaceSide"];
}
