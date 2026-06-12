import { PageCard } from "../../components/pages/Pages";
import { WorkspaceCard } from "../../components/workspaces/Workspaces";
import { Game } from "../../inkwell";
import { State } from "../State";

export class ChooseBook extends State {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);

    const { board } = this.game._pages.stocks;
    board.setSelectionMode("single");

    board.onSelectionChange = (selection, { type: bookId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.game.addButton(() => {
        this.game.performAction("actChooseBook", { bookId: Number(bookId) });
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }

  public async notif_chooseBook(notif: { card: PageCard }): Promise<void> {
    const { card } = notif;
    const { _pages, _workspaces } = this.game;
    const { manager, stocks } = _pages;

    await manager.placeCard(card);
    await stocks.board.removeAll({
      slideTo: document.getElementById("player_boards"),
    });

    const cards: WorkspaceCard[] = [1, 2, 3, 4, 5].map((workspaceId) => {
      return { id: workspaceId, side: "B", location: "board" };
    });

    await _workspaces.manager.placeCards(cards);
  }
}

interface Args {}
