import type { LineStock, Manager } from "../../../bga-cards.d";
import { Game, InkPlayer } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";

export class Workspaces extends Cards {
  protected readonly WORKSPACES: WorkspaceDatas["WORKSPACES"];

  constructor(game: Game) {
    super(game);
    this.WORKSPACES = this.gamedatas.WORKSPACES;
  }

  private build(): void {
    const manager = new BgaCards.Manager<WorkspaceCard>({
      animationManager: this.game.animations,
      type: "ink_workspace",
      cardHeight: 361,
      cardWidth: 246,
      selectableCardStyle: {
        outlineColor: "darkgoldenrod",
      },
      isCardVisible: ({ id, side }) => {
        if (id === 0) {
          return true;
        }

        return side === "A";
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
      },
      setupFrontDiv: ({ id }, element) => {
        const { A } = this.WORKSPACES[id];
        this.bga.gameui.addTooltip(
          element.id,
          _(A),
          id !== 0 ? _("While choosing a side, click to flip it") : "",
        );
        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`workspaces/workspace_${id}A.jpg`)})`;
      },
      setupBackDiv: ({ id }, element) => {
        if (id === 0) {
          return;
        }

        const { B } = this.WORKSPACES[id];
        this.bga.gameui.addTooltip(
          element.id,
          _(B),
          _("While choosing a side, click to flip it"),
        );

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`workspaces/workspace_${id}B.jpg`)})`;
      },
    });

    const { players, isSolo } = this.gamedatas;

    const stocks: _workspaces["stocks"] = {
      board: new BgaCards.LineStock(
        manager,
        document.getElementById("ink_workspaceBoard"),
        {
          gap: "8px",
          autoPlace: (card) => {
            return card.location === "board";
          },
          selectableCardStyle: {
            outlineSize: 0,
          },
        },
      ),
      hands: {},
    };

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_workspaceHand-${playerId}`),
        {
          autoPlace: ({ id, location }) => {
            const { workspaceId } = this.bga.players.getPlayerById(playerId);
            return location === "hand" && id === workspaceId && id !== 0;
          },
        },
      );
    });

    if (isSolo) {
      stocks.hands[0] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_workspaceHand-0`),
        {
          autoPlace: ({ id, location }) => {
            return location === "hand" && id === 0;
          },
        },
      );
    }

    this.game._workspaces = {
      manager,
      stocks,
    };
  }

  public async setup(): Promise<void> {
    this.build();
    const { _workspaces, keysToNumbers, gamedatas } = this.game;
    const { players, gamestate, isSolo } = gamedatas;

    if (isSolo) {
      _workspaces.manager.placeCard({ id: 0, location: "hand" });

      if (gamestate.name === "ChooseWorkspace") {
        const cards: WorkspaceCard[] = [1, 2, 3, 4, 5].map((workspaceId) => {
          return { id: workspaceId, side: "B", location: "board" };
        });

        _workspaces.manager.placeCards(cards);
      }
    }

    const cards: WorkspaceCard[] = [];

    keysToNumbers(players).forEach((playerId) => {
      const { workspaceId, workspaceSide } =
        this.bga.players.getPlayerById(playerId);

      if (workspaceId === 0) {
        return;
      }

      cards.push({
        id: workspaceId,
        side: workspaceSide,
        location: "hand",
      });
    });

    _workspaces.manager.placeCards(cards);
  }
}

export interface _workspaces<T = WorkspaceCard> {
  manager: Manager<T>;
  stocks: {
    board: LineStock<T>;
    hands: Record<number, LineStock<T>>;
  };
}

export interface WORKSPACE {
  id: number;
  A: string;
  B: string;
}

export interface WorkspaceCard {
  id: InkPlayer["workspaceId"];
  location: "hand" | "board";
  side?: InkPlayer["workspaceSide"];
}

export interface WorkspaceDatas {
  WORKSPACES: Record<number, WORKSPACE>;
}
