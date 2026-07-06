import { COLOR } from "../../components/cubes/Cubes";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class ExchangeCubes extends Undo<Args> {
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
    const { exchangeableCubes } = args;
    const { gamedatas, _cubes } = this.game;

    const hand = _cubes.stocks.hands[playerId];
    hand.setSelectionMode("multiple");

    hand.onSelectionChange = (selection) => {
      if (selection.length > 2) {
        this.bga.dialogs.showMessage(
          _("You must select exactly 2 cubes"),
          "error",
        );
        return;
      }

      this.bga.statusBar.removeActionButtons();

      if (selection.length < 2) {
        this.restoreButtons(args);
        return;
      }

      const cardIds = selection.map(({ id }) => {
        return id;
      });

      const [cardId1, cardId2] = cardIds;
      const selectableColors = exchangeableCubes[`${cardId1}-${cardId2}`];

      if (!selectableColors) {
        this.bga.dialogs.showMessage(
          _("You cannot discard these two cubes"),
          "error",
        );
        hand.unselectAll(true);
        return;
      }

      selectableColors.forEach((colorId) => {
        const { label: colorLabel } = gamedatas.COLORS[colorId];
        const title = this.bga.gameui.format_string("${colorLabel}", {
          colorLabel: _(colorLabel),
        });

        this.game.addButton(
          () => {
            this.game.performAction("actExchangeCubes", { cardIds, colorId });
          },
          {
            text: "${cubeIcon}",
            args: { cubeIcon: "", colorId },
            title,
          },
        );
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }
}

interface Args {
  exchangeableCubes: Record<string, COLOR["id"][] | undefined>;
}
