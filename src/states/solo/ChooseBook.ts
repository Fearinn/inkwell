import { PageCard } from "../../components/pages/Pages";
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
    const { manager, stocks } = this.game._pages;

    await manager.placeCard(card);
    await stocks.board.removeAll({
      slideTo: document.getElementById("player_boards"),
    });
  }
}

interface Args {}
