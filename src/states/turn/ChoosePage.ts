import { PageCard } from "../../components/pages/Pages";
import { TechniqueCard } from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "./Undo";

export class ChoosePage extends Undo<Args> {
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

    board.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.game.addButton(() => {
        this.game.performAction("actChoosePage", { cardId });
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const { board } = this.game._pages.stocks;
    board.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }

  public async notif_revealPageDeck(notif: {
    cards: PageCard[];
  }): Promise<void> {
    const { cards } = notif;
    await this.game._pages.manager.placeCards(cards);
  }

  public async notif_choosePage(notif: {
    oldCard: PageCard;
    newCard: PageCard;
  }): Promise<void> {
    const { oldCard, newCard } = notif;
    const { manager, stocks } = this.game._pages;

    const playerPanels = document.getElementById("player_boards");

    await manager.removeCard(oldCard, {
      slideTo: playerPanels,
    });

    await manager.placeCard(newCard);
    await stocks.board.removeAll({ slideTo: playerPanels });
  }
}

interface Args {}
