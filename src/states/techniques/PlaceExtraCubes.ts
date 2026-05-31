import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
import {
  TechniqueCard,
  Techniques,
} from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class PlaceExtraCubes extends Undo<Args> {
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

    const { selectableSpaces, usableTechniqueCards } = args;
    const { _cubes } = this.game;

    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("single");

    const actionArgs: { cardId: number | null; spaceId: number | null } = {
      cardId: null,
      spaceId: null,
    };

    const _Spaces = new Spaces(this.game);
    const _Techniques = new Techniques(this.game);

    cubeHand.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        _Spaces.setSelectionMode("none");
        _Techniques.setSelectionMode("none");

        actionArgs.cardId = null;
        actionArgs.spaceId = null;
        return;
      }

      this.game.unselectAllOtherStocks([cubeHand]);
      actionArgs.cardId = cardId;
      actionArgs.spaceId = null;

      _Techniques.setSelectionMode(
        "single",
        usableTechniqueCards.filter(({ type_arg: techniqueId }) => {
          return techniqueId !== 18;
        }),
      );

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

          if (actionArgs.cardId !== null) {
            this.game.addButton(
              () => {
                this.game.performAction("actPlaceCube", {
                  cardId: actionArgs.cardId,
                  spaceId: actionArgs.spaceId!,
                });
              },
              { text: _("place") },
            );
          }
        },
        selectableSpaces[cardId],
      );
    };

    Object.values(_cubes.stocks.storages).forEach((storage) => {
      storage.setSelectionMode("single");
      storage.onSelectionChange = (selection, { id: cardId }) => {
        this.bga.statusBar.removeActionButtons();

        if (selection.length === 0) {
          this.restoreButtons(args);
          _Spaces.setSelectionMode("none");
          actionArgs.cardId = null;
          actionArgs.spaceId = null;
          return;
        }

        this.game.unselectAllOtherStocks([storage]);
        _Techniques.setSelectionMode("none");

        actionArgs.cardId = cardId;
        actionArgs.spaceId = null;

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

            if (actionArgs.cardId !== null) {
              this.game.addButton(
                () => {
                  this.game.performAction("actMoveCube", {
                    cardId: actionArgs.cardId!,
                    spaceId: actionArgs.spaceId!,
                  });
                },
                { text: _("move") },
              );
            }
          },
          selectableSpaces[cardId],
        );
      };
    });
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const playerId = this.bga.players.getCurrentPlayerId();
    const { _cubes } = this.game;

    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("none");

    const _Spaces = new Spaces(this.game);
    _Spaces.setSelectionMode("none");

    const _Techniques = new Techniques(this.game);
    _Techniques.setSelectionMode("none");

    Object.values(_cubes.stocks.storages).forEach((storage) => {
      storage.setSelectionMode("none");
    });
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
    const { usableTechniqueCards } = args;

    const _Techniques = new Techniques(this.game);
    _Techniques.setSelectionMode(
      "single",
      usableTechniqueCards.filter(({ type_arg: techniqueId }) => {
        return techniqueId !== 18;
      }),
    );
  }
}

interface Args {
  selectableSpaces: Record<CubeCard["id"], SPACE["id"][]>;
  usableTechniqueCards: TechniqueCard[];
}
