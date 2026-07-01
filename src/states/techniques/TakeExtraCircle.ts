import { CubeCard } from "../../components/cubes/Cubes";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class TakeExtraCircle extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);

    const { selectableInkwells, selectableCubes, canIgnoreCubes } = args;
    const { _cubes, _techniques } = this.game;
    const { board: cubeBoard } = _cubes.stocks;

    if (canIgnoreCubes) {
      this.bga.statusBar.setTitle(_("${you} may take cubes or turn your page"));

      const { board: techniqueBoard } = _techniques.stocks;
      techniqueBoard.setSelectionMode("single");

      let cubeCards = [];
      cubeBoard.setSelectionMode("multiple", selectableCubes);

      cubeBoard.onSelectionChange = (
        selection,
        { location_arg: inkwellId },
      ) => {
        cubeBoard.unselectAll(true);

        selection = selection.filter((card) => card.location_arg === inkwellId);

        selection.forEach((card) => {
          cubeBoard.selectCard(card, true);
        });

        this.bga.statusBar.removeActionButtons();
        cubeCards = selection;

        if (cubeCards.length === 0) {
          this.restoreButtons(args);
          return;
        }

        const techniqueCard = techniqueBoard.getSelection()[0];
        if (techniqueCard && techniqueCard.location_arg !== inkwellId) {
          techniqueBoard.unselectAll(true);
        }

        this.game.addButton(
          () => {
            this.game.performAction("actTakeCubes", {
              cardIds: cubeCards.map(({ id }) => id),
              inkwellId,
            });
          },
          { text: _("take") },
        );

        this.game.unselectAllOtherStocks([cubeBoard, techniqueBoard]);
      };

      techniqueBoard.onSelectionChange = (
        selection,
        { location_arg: inkwellId },
      ) => {
        this.bga.statusBar.removeActionButtons();

        if (selection.length === 0) {
          return;
        }

        if (
          cubeCards.some((card) => {
            return card.location_arg !== inkwellId;
          })
        ) {
          cubeBoard.unselectAll(true);
          cubeCards = [];
        }

        this.game.addButton(
          () => {
            this.game.performAction("actTakeCubes", {
              cardIds: cubeCards.map(({ id }) => id),
              inkwellId,
            });
          },
          { text: _("take") },
        );
      };
    } else {
      cubeBoard.setSelectionMode("none");
      cubeBoard.onSelectionChange = () => {};
      cubeBoard.setSlotSelectionMode("single", selectableInkwells);
      cubeBoard.onSlotSelectionChange = (selection, inkwellId) => {
        this.bga.statusBar.removeActionButtons();

        if (selection.length === 0) {
          this.restoreButtons(args);
          return;
        }

        this.game.addButton(
          () => {
            this.game.performAction("actTakeInkwell", { inkwellId });
          },
          { text: _("take") },
        );

        this.game.unselectAllOtherStocks([cubeBoard]);
      };
    }
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }
}

interface Args {
  selectableInkwells: number[];
  selectableCubes: CubeCard[];
  canIgnoreCubes: boolean;
}
