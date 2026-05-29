import { CubeCard } from "../../components/cubes/Cubes";
import {
  TechniqueCard,
  Techniques,
} from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { State } from "../State";

export class PlayerTurn extends State<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);
    const playerId = this.bga.players.getCurrentPlayerId();
    isCurrentPlayerActive = !this.bga.players.isCurrentPlayerActive();

    const {
      selectableInkwellsIds,
      mayDiscardTechnique,
      mustTurn,
      usableTechniqueCards,
    } = args;

    if (mustTurn) {
      const title = isCurrentPlayerActive
        ? _("${you} must turn your Page")
        : _("${actplayer} must turn his Page");
      this.bga.statusBar.setTitle(title);
    }

    if (isCurrentPlayerActive) {
      return;
    }

    this.restoreButtons(args);

    const { _cubes, _pages, _workspaces } = this.game;

    const { board: cubeBoard } = _cubes.stocks;
    const pageHand = _pages.stocks.hands[playerId];
    const workspaceHand = _workspaces.stocks.hands[playerId];

    pageHand.setSelectionMode("single");
    pageHand.onSelectionChange = (selection, card) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      cubeBoard.unselectAllSlots();
      this.game.unselectAllOtherStocks([pageHand]);
      pageHand.selectCard(card, true);

      this.game.addButton(
        () => {
          this.game.performAction("actTurnPage");
        },
        {
          text: _("turn Page"),
          confirm: () => {
            return _("You'll score your Page as it is");
          },
        },
      );
    };

    workspaceHand.setSelectionMode(mayDiscardTechnique ? "single" : "none");
    workspaceHand.onCardClick = (card) => {
      this.bga.states.setClientState("Client_DiscardTechnique", {
        descriptionmyturn: _(
          "${you} may discard a Technique to score 3 point(s)",
        ),
      });
    };

    if (!mustTurn) {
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

        this.game.unselectAllOtherStocks([cubeBoard]);
      };
    }

    const _Techniques = new Techniques(this.game);
    _Techniques.setSelectionMode("single", usableTechniqueCards);
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const playerId = this.bga.players.getCurrentPlayerId();
    const { _cubes, _pages, _workspaces } = this.game;

    const { board: cubeBoard } = _cubes.stocks;
    const pageHand = _pages.stocks.hands[playerId];
    const workspaceHand = _workspaces.stocks.hands[playerId];

    cubeBoard.setSlotSelectionMode("none");
    pageHand.setSelectionMode("none");
    workspaceHand.setSelectionMode("none");

    const _Techniques = new Techniques(this.game);
    _Techniques.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }

  public async notif_takeCubes(notif: {
    playerId: number;
    cards: CubeCard[];
    fromSupply: boolean;
  }): Promise<void> {
    const { playerId, cards, fromSupply } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];

    await hand.addCards(cards, {
      fromElement: fromSupply
        ? document.getElementById("player_boards")
        : undefined,
    });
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
  mustTurn: boolean;
  usableTechniqueCards: TechniqueCard[];
}
