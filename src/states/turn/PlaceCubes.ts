import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
import { TechniqueCard } from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "./Undo";

export class PlaceCubes extends Undo<Args> {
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

    const { selectableSpacesIds, mayDiscardTechnique, usableTechniqueCards } =
      args;
    const { _cubes, _workspaces, _techniques } = this.game;

    const _Spaces = new Spaces(this.game);
    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("single");

    const workspaceHand = _workspaces.stocks.hands[playerId];
    workspaceHand.setSelectionMode(mayDiscardTechnique ? "single" : "none");

    workspaceHand.onCardClick = (card) => {
      this.bga.states.setClientState("DiscardTechnique", {
        descriptionmyturn: _(
          "${you} may discard a Technique to score 3 point(s)",
        ),
      });
    };

    const actionArgs = {
      cardId: null,
      spaceId: null,
    };

    cubeHand.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        _Spaces.setSelectionMode("none");

        actionArgs.cardId = null;
        actionArgs.spaceId = null;
        return;
      }

      workspaceHand.unselectAll(true);
      actionArgs.cardId = cardId;

      if (actionArgs.spaceId) {
        this.game.addButton(() => {
          this.game.performAction("actPlaceCube", actionArgs);
        });
      }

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
            this.game.addButton(() => {
              this.game.performAction("actPlaceCube", actionArgs);
            });
          }
        },
        selectableSpacesIds[cardId],
      );
    };

    const techniqueHand = _techniques.stocks.hands[playerId];
    techniqueHand.setSelectionMode("single");
    techniqueHand.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        return;
      }

      this.game.addButton(
        () => {
          this.game.performAction("actUseTechnique", { cardId });
        },
        { text: _("use Technique") },
      );
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const playerId = this.bga.players.getCurrentPlayerId();
    const { _cubes, _workspaces } = this.game;

    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("none");

    const workspaceHand = _workspaces.stocks.hands[playerId];
    workspaceHand.setSelectionMode("none");

    const _Spaces = new Spaces(this.game);
    _Spaces.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }
}

interface Args {
  selectableSpacesIds: Record<CubeCard["id"], SPACE["id"][]>;
  mayDiscardTechnique: boolean;
  usableTechniqueCards: TechniqueCard[];
}
