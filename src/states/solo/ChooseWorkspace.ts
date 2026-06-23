import { PageCard } from "../../components/pages/Pages";
import { WorkspaceCard } from "../../components/workspaces/Workspaces";
import { Game } from "../../inkwell";
import { State } from "../State";

export class ChooseWorkspace extends State {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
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

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }

  public async notif_chooseWorkspace(notif: {
    playerId: number;
    workspaceId: WorkspaceCard["id"];
  }): Promise<void> {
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

interface Args {}
