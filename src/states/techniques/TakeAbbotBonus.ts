import { COLOR } from "../../components/cubes/Cubes";
import { Game } from "../../inkwell";
import { State } from "../State";

export class TakeAbbotBonus extends State {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    const { selectableColors } = args;
    const { gamedatas } = this.game;

    selectableColors.forEach((colorId) => {
      const { label: colorLabel } = gamedatas.COLORS[colorId];
      const title = this.bga.gameui.format_string("${colorLabel}", {
        colorLabel: _(colorLabel),
      });

      this.game.addButton(
        () => {
          this.game.performAction("actTakeAbbotBonus", { colorId });
        },
        {
          text: "${cubeIcon}",
          args: { cubeIcon: "", colorId },
          title,
        },
      );
    });

    this.restoreButtons(args);
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);

    this.game.addButton(
      () => {
        this.game.performAction("actSkip");
      },
      {
        text: _("skip"),
        type: "alert",
      },
    );
  }
}

interface Args {
  selectableColors: COLOR["id"][] | undefined;
}
