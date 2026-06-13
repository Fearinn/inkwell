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
    workspaceId: WorkspaceCard["id"];
  }): Promise<void> {
    const { workspaceId } = notif;
    
    await this.game._workspaces.manager.placeCard({
      id: workspaceId,
      side: "A",
      location: "hand",
    });
  }
}

interface Args {}
