import { CubeCard } from "../../components/cubes/Cubes";
import { TechniqueCard } from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { State } from "../State";

export class PlayerTurn extends State<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);
    const playerId = this.bga.players.getCurrentPlayerId();

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);

    const { selectableInkwellsIds, mayDiscardTechnique } = args;
    const { _cubes, _pages, _workspaces } = this.game;

    const { board: cubeBoard } = _cubes.stocks;
    const pageHand = _pages.stocks.hands[playerId];
    const workspaceHand = _workspaces.stocks.hands[playerId];

    cubeBoard.setSlotSelectionMode("single", selectableInkwellsIds);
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
        { text: _("take inkwell") },
      );

      pageHand.unselectAll(true);
      workspaceHand.unselectAll(true);
    };

    pageHand.setSelectionMode("single");
    pageHand.onSelectionChange = (selection, card) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      cubeBoard.unselectAllSlots();
      workspaceHand.unselectAll(true);
      pageHand.selectCard(card, true);

      this.game.addButton(
        () => {
          this.game.performAction("actTurnPage");
        },
        {
          text: _("turn page"),
          confirm: () => {
            return _("You'll score your page as it is");
          },
        },
      );
    };

    workspaceHand.setSelectionMode(mayDiscardTechnique ? "single" : "none");
    workspaceHand.onCardClick = (card) => {
      cubeBoard.unselectAllSlots();
      pageHand.unselectAll();

      this.bga.states.setClientState("DiscardTechnique", {
        descriptionmyturn: _(
          "${you} may discard a technique to score 3 point(s)",
        ),
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const playerId = this.bga.players.getCurrentPlayerId();
    const { _cubes, _pages, _workspaces } = this.game;

    const { board: cubeBoard } = _cubes.stocks;
    const pageHand = _pages.stocks.hands[playerId];
    const workspaceHand = _workspaces.stocks.hands[playerId];

    cubeBoard.setSelectionMode("none");
    pageHand.setSelectionMode("none");
    workspaceHand.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }

  public async notif_takeInkwell(notif: {
    playerId: number;
    cards: CubeCard[];
  }): Promise<void> {
    const { playerId, cards } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];
    await hand.addCards(cards);
  }

  public async notif_takeTechnique(notif: {
    playerId: number;
    card: TechniqueCard;
  }): Promise<void> {
    const { playerId, card } = notif;
    const hand = this.game._techniques.stocks.hands[playerId];
    await hand.addCard(card);
  }
}

interface Args {
  selectableInkwellsIds: number[];
  mayDiscardTechnique: boolean;
}
