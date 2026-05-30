import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
import { TechniqueCard } from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class ManageStorage extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);
    const { storageId, selectableSpaces } = args;

    const playerId = this.bga.players.getCurrentPlayerId();
    const { _cubes, _techniques } = this.game;

    _techniques.manager
      .getCardElement({ id: storageId } as TechniqueCard)
      .classList.add("ink_technique-highlight");

    const { hands, storages } = _cubes.stocks;

    const cubeHand = hands[playerId];
    cubeHand.setSelectionMode("single");
    const _Spaces = new Spaces(this.game);

    cubeHand.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();
      _Spaces.setSelectionMode("none");

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.game.unselectAllOtherStocks([cubeHand]);

      this.game.addButton(
        () => {
          this.game.performAction("actStoreCube", { cardId });
        },
        { text: _("store") },
      );
    };

    const actionArgs = {
      cardId: null,
      spaceId: null,
    };

    const cubeStorage = storages[storageId];
    cubeStorage.setSelectionMode("single");

    cubeStorage.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        _Spaces.setSelectionMode("none");

        actionArgs.cardId = null;
        actionArgs.spaceId = null;
        return;
      }

      this.game.unselectAllOtherStocks([cubeStorage]);
      actionArgs.cardId = cardId;

      _Spaces.setSelectionMode(
        "single",
        (spaceId, selected) => {
          this.bga.statusBar.removeActionButtons();

          if (!selected) {
            this.restoreButtons(args);
            actionArgs.spaceId = null;
            return;
          }

          actionArgs.spaceId = spaceId;

          if (actionArgs.cardId) {
            this.game.addButton(
              () => {
                this.game.performAction("actMoveCube", actionArgs);
              },
              { text: _("move") },
            );
          }
        },
        selectableSpaces[cardId],
      );
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
    const playerId = this.bga.players.getCurrentPlayerId();

    const { storageId } = args;
    const { _cubes, _techniques } = this.game;
    const { hands, storages } = _cubes.stocks;

    hands[playerId].setSelectionMode("none");
    storages[storageId].setSelectionMode("none");

    _techniques.manager
      .getCardElement({ id: storageId } as TechniqueCard)
      .classList.remove("ink_technique-highlight");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);

    this.game.addButton(
      () => {
        this.game.performAction("actFinishStorage");
      },
      { text: _("finish"), color: "secondary" },
    );
  }

  public async notif_storeCube(notif: { card: CubeCard }): Promise<void> {
    const { card } = notif;
    await this.game._cubes.manager.placeCard(card);
  }
}

interface Args {
  selectableSpaces: Record<CubeCard["id"], SPACE["id"][]>;
  storageId: TechniqueCard["id"];
}
