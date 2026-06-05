import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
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
      selectableInkwells,
      mayDiscardTechnique,
      mustTurn,
      usableTechniqueCards,
      selectableSpaces,
      canIgnoreCubes,
      selectableCubeCards,
      canIgnoreTechnique,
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
    const { _cubes, _workspaces, _pages, _techniques } = this.game;

    const { board: cubeBoard } = _cubes.stocks;
    const workspaceHand = _workspaces.stocks.hands[playerId];

    workspaceHand.setSelectionMode(mayDiscardTechnique ? "single" : "none");
    workspaceHand.onCardClick = (card) => {
      this.bga.states.setClientState("Client_DiscardTechnique", {
        descriptionmyturn: _(
          "${you} may discard a Technique to score 3 point(s)",
        ),
      });
    };

    if (!mustTurn) {
      if (canIgnoreCubes) {
        const { board: techniqueBoard } = _techniques.stocks;
        techniqueBoard.setSelectionMode("single");

        let cubeCards = [];
        cubeBoard.setSelectionMode("multiple", selectableCubeCards);

        cubeBoard.onSelectionChange = (
          selection,
          { location_arg: inkwellId },
        ) => {
          cubeBoard.unselectAll(true);

          selection = selection.filter(
            (card) => card.location_arg === inkwellId,
          );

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

          const cardsIds = cubeCards.map(({ id }) => id);

          this.game.addButton(
            () => {
              this.game.performAction("actTakeCubes", {
                cardsIds,
                inkwellId,
                withTechnique: true,
              });
            },
            {
              text:
                inkwellId > 11
                  ? _("take cube(s) and Technique")
                  : _("take cube(s)"),
            },
          );

          if (canIgnoreTechnique) {
            this.game.addButton(
              () => {
                this.game.performAction("actTakeCubes", {
                  cardsIds,
                  inkwellId,
                  withTechnique: false,
                });
              },
              { text: _("take cube(s) only") },
            );
          }

          const preservedStocks = canIgnoreTechnique
            ? [cubeBoard, techniqueBoard]
            : [cubeBoard];
          this.game.unselectAllOtherStocks(preservedStocks);
        };

        techniqueBoard.onSelectionChange = (
          selection,
          { location_arg: inkwellId },
        ) => {
          this.bga.statusBar.removeActionButtons();

          if (selection.length === 0) {
            return;
          }

          if (!canIgnoreTechnique) {
            this.game.unselectAllOtherStocks([techniqueBoard]);
          }

          if (
            canIgnoreTechnique &&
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
                cardsIds: [],
                inkwellId,
                withTechnique: true,
              });
            },
            {
              text: _("take Technique only"),
            },
          );
        };
      } else {
        cubeBoard.setSlotSelectionMode("single", selectableInkwells);
        cubeBoard.onSlotSelectionChange = (selection, inkwellId) => {
          this.bga.statusBar.removeActionButtons();

          if (selection.length === 0) {
            this.restoreButtons(args);
            return;
          }

          this.game.addButton(
            () => {
              this.game.performAction("actTakeInkwell", {
                inkwellId,
                withTechnique: true,
              });
            },
            {
              text: canIgnoreTechnique
                ? _("take cube(s) and Technique")
                : _("take inkwell"),
            },
          );

          if (canIgnoreTechnique) {
            this.game.addButton(
              () => {
                this.game.performAction("actTakeInkwell", {
                  inkwellId,
                  withTechnique: false,
                });
              },
              {
                text: _("take cube(s) only"),
              },
            );
          }

          this.game.unselectAllOtherStocks([cubeBoard]);
        };
      }
    }

    const _Techniques = new Techniques(this.game);
    _Techniques.setSelectionMode("single", usableTechniqueCards);
    const _Spaces = new Spaces(this.game);

    const pageHand = _pages.stocks.hands[playerId];
    pageHand.setSelectionMode("single");

    pageHand.onSelectionChange = (selection, card) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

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

    Object.values(_cubes.stocks.storages).forEach((storage) => {
      storage.setSelectionMode("single");

      storage.onSelectionChange = (selection, { id: cardId }) => {
        this.bga.statusBar.removeActionButtons();

        if (selection.length === 0) {
          this.restoreButtons(args);
          _Spaces.setSelectionMode("none");
          pageHand.setSelectionMode("single");
          return;
        }

        this.game.unselectAllOtherStocks([storage]);
        pageHand.setSelectionMode("none");

        _Spaces.setSelectionMode(
          "single",
          (spaceId, selected) => {
            this.bga.statusBar.removeActionButtons();

            if (!selected) {
              this.restoreButtons(args);
              return;
            }

            this.game.addButton(
              () => {
                this.game.performAction("actMoveCube", {
                  cardId: cardId,
                  spaceId,
                });
              },
              { text: _("move") },
            );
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
  selectableInkwells: number[];
  mayDiscardTechnique: boolean;
  mustTurn: boolean;
  usableTechniqueCards: TechniqueCard[];
  selectableSpaces: Record<CubeCard["id"], SPACE["id"][]>;
  canIgnoreCubes: boolean;
  selectableCubeCards: CubeCard[];
  canIgnoreTechnique: boolean;
}
