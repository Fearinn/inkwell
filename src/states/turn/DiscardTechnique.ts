import { CubeCard } from "../../components/cubes/Cubes";
import { TechniqueCard } from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "./Undo";

export class Client_DiscardTechnique extends Undo<Args> {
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
    const hand = this.game._techniques.stocks.hands[playerId];

    hand.setSelectionMode("single");
    hand.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.game.addButton(() => {
        this.game.performAction("actDiscardTechnique", { cardId });
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);

    this.game.addButton(
      () => {
        this.bga.states.restoreServerGameState();
      },
      { text: _("cancel"), type: "alert" },
    );
  }

  public async notif_discardTechnique(notif: {
    techniqueCard: TechniqueCard;
    cubeCards: CubeCard[];
  }): Promise<void> {
    const { techniqueCard, cubeCards } = notif;
    const { _cubes, _techniques } = this.game;

    const slideTo = document.getElementById("player_boards");
    const promises = [];

    cubeCards.forEach((card) => {
      promises.push(_cubes.manager.removeCard(card), { slideTo });
    });

    await Promise.all(promises);
    await this.bga.gameui.wait(500);

    await _techniques.manager.removeCard(techniqueCard, {
      slideTo,
    });
  }
}

interface Args {}
