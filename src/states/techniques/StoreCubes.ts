import { CubeCard } from "../../components/cubes/Cubes";
import { TechniqueCard } from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class StoreCubes extends Undo<Args> {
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
    const { _cubes } = this.game;

    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("single");

    cubeHand.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.game.addButton(
        () => {
          this.game.performAction("actStoreCube", { cardId });
        },
        { text: _("store") },
      );
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const playerId = this.bga.players.getCurrentPlayerId();
    const { _cubes } = this.game;

    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }

  public async notif_storeCube(notif: {
    playerId: number;
    card: CubeCard;
    techniqueCardId: TechniqueCard["id"];
  }): Promise<void> {
    const { playerId, card, techniqueCardId } = notif;
    const storage = this.game._cubes.stocks.storages[playerId];

    await storage.addCard(card, {
      forceToElement: document.getElementById(
        `ink_technique-${techniqueCardId}`,
      ),
    });
  }
}

interface Args {}
