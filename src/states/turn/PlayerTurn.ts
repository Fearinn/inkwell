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
      usableTechniques,
      selectableSpaces,
      canIgnoreCubes,
      selectableCubes,
      canIgnoreTechnique,
      canIgnoreSpaces,
      isWorkspaceFull,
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
        this.bga.statusBar.setTitle(
          _("${you} may take cubes or turn your page"),
        );

        const { board: techniqueBoard } = _techniques.stocks;

        let cubeCards = [];
        cubeBoard.setSelectionMode("multiple", selectableCubes);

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

          const cardIds = cubeCards.map(({ id }) => id);

          if (inkwellId < 11) {
            this.game.addButton(
              () => {
                this.game.performAction("actTakeCubes", {
                  cardIds,
                  inkwellId,
                  withTechnique: false,
                });
              },
              {
                text: _("take cube(s)"),
              },
            );
          }

          if (inkwellId >= 11) {
            if (!isWorkspaceFull) {
              this.game.addButton(
                () => {
                  this.game.performAction("actTakeCubes", {
                    cardIds,
                    inkwellId,
                    withTechnique: true,
                  });
                },
                {
                  text: _("take cube(s) and Technique"),
                },
              );
            }

            if (canIgnoreTechnique) {
              this.game.addButton(
                () => {
                  this.game.performAction("actTakeCubes", {
                    cardIds,
                    inkwellId,
                    withTechnique: false,
                  });
                },
                { text: _("take cube(s)") },
              );
            }
          }

          this.game.unselectAllOtherStocks([cubeBoard]);
        };

        techniqueBoard.setSelectionMode(isWorkspaceFull ? "none" : "single");

        techniqueBoard.onSelectionChange = (
          selection,
          { location_arg: inkwellId },
        ) => {
          this.bga.statusBar.removeActionButtons();

          if (selection.length === 0) {
            return;
          }

          this.game.unselectAllOtherStocks([techniqueBoard]);

          this.game.addButton(
            () => {
              this.game.performAction("actTakeCubes", {
                cardIds: cubeCards.map(({ id }) => id),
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
          inkwellId = Number(inkwellId);

          this.bga.statusBar.removeActionButtons();

          if (selection.length === 0) {
            this.restoreButtons(args);
            return;
          }

          if (inkwellId < 11) {
            this.game.addButton(
              () => {
                this.game.performAction("actTakeInkwell", {
                  inkwellId,
                  withTechnique: false,
                });
              },
              {
                text: _("take inkwell"),
              },
            );
          }

          if (inkwellId >= 11) {
            if (!isWorkspaceFull) {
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
            }

            if (canIgnoreTechnique) {
              this.game.addButton(
                () => {
                  this.game.performAction("actTakeInkwell", {
                    inkwellId,
                    withTechnique: false,
                  });
                },
                {
                  text: _("take cube(s)"),
                },
              );
            }
          }

          this.game.unselectAllOtherStocks([cubeBoard]);
        };
      }
    }

    const _Techniques = new Techniques(this.game);
    _Techniques.setSelectionMode("single", usableTechniques);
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
            return canIgnoreSpaces
              ? null
              : _("You'll score your Page as it is");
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
          (selection, spaceId) => {
            this.bga.statusBar.removeActionButtons();

            if (selection.length === 0) {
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
  usableTechniques: TechniqueCard[];
  selectableSpaces: Record<CubeCard["id"], SPACE["id"][]>;
  canIgnoreCubes: boolean;
  selectableCubes: CubeCard[];
  canIgnoreTechnique: boolean;
  canIgnoreSpaces: boolean;
  isWorkspaceFull: boolean;
}
