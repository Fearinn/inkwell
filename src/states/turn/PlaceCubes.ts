import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
import {
  TechniqueCard,
  Techniques,
} from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "./Undo";

export class PlaceCubes extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    const {
      selectableSpaces,
      mayDiscardTechnique,
      storageTechniques,
      canFinish,
    } = args;

    if (!this.bga.players.isCurrentPlayerActive()) {
      if (canFinish) {
        this.bga.statusBar.setTitle(_("${actplayer} may finish your turn"));
      }

      return;
    }

    this.restoreButtons(args);
    const playerId = this.bga.players.getCurrentPlayerId();

    const { _cubes, _workspaces } = this.game;

    const cubeHand = _cubes.stocks.hands[playerId];
    cubeHand.setSelectionMode("single");

    const workspaceHand = _workspaces.stocks.hands[playerId];
    workspaceHand.setSelectionMode(mayDiscardTechnique ? "single" : "none");

    workspaceHand.onCardClick = (card) => {
      this.bga.states.setClientState("Client_DiscardTechnique", {
        descriptionmyturn: _(
          "${you} may discard a Technique to score 3 point(s)",
        ),
      });
    };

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

        actionArgs.cardId = null;
        actionArgs.spaceId = null;
        return;
      }

      this.game.unselectAllOtherStocks([cubeHand]);
      actionArgs.cardId = cardId;
      actionArgs.spaceId = null;

      _Techniques.setSelectionMode("single", storageTechniques);

      _Spaces.setSelectionMode(
        "single",
        (selection, spaceId) => {
          this.bga.statusBar.removeActionButtons();

          if (selection.length === 0) {
            this.restoreButtons(args);
            actionArgs.spaceId = null;
            return;
          }

          actionArgs.spaceId = spaceId;

          if (actionArgs.cardId !== null) {
            const performAction = () => {
              this.game.performAction("actPlaceCube", {
                cardId: actionArgs.cardId,
                spaceId: actionArgs.spaceId,
              });
            };

            if (this.bga.userPreferences.get(101) === 1) {
              this.game.addButton(performAction, { text: _("place") });
            } else {
              performAction();
            }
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
          (selection, spaceId) => {
            this.bga.statusBar.removeActionButtons();

            if (selection.length === 0) {
              this.restoreButtons(args);
              actionArgs.spaceId = null;
              return;
            }

            actionArgs.spaceId = spaceId;

            if (actionArgs.cardId !== null) {
              const performAction = () => {
                this.game.performAction("actMoveCube", {
                  cardId: actionArgs.cardId,
                  spaceId: actionArgs.spaceId,
                });
              };

              if (this.bga.userPreferences.get(101) === 1) {
                this.game.addButton(performAction, { text: _("move") });
              } else {
                performAction();
              }
            }
          },
          selectableSpaces[cardId],
        );
      };
    });
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
    const { usableTechniques, canFinish } = args;

    const _Techniques = new Techniques(this.game);
    _Techniques.setSelectionMode("single", usableTechniques);

    if (canFinish) {
      this.bga.statusBar.setTitle(_("${you} may finish your turn"));

      this.game.addButton(
        () => {
          this.game.performAction("actFinish");
        },
        { text: _("finish"), color: "secondary" },
      );
    }
  }

  public async notif_storeCube(notif: { card: CubeCard }): Promise<void> {
    const { card } = notif;
    await this.game._cubes.manager.placeCard(card);
  }
}

interface Args {
  selectableSpaces: Record<CubeCard["id"], SPACE["id"][]>;
  mayDiscardTechnique: boolean;
  usableTechniques: TechniqueCard[];
  storageTechniques: TechniqueCard[];
  canFinish: boolean;
}
