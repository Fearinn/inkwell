import type { LineStock, Manager } from "../../../bga-cards.d";
import { Game, InkPlayer } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Cards } from "../Cards";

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
        outlineColor: "darkorchid",
      },
      isCardVisible: ({ side }) => {
        return side === "A";
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
      },
      setupFrontDiv: ({ id }, element) => {
        const { A } = this.WORKSPACES[id];
        this.bga.gameui.addTooltip(element.id, _(A), "");

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`workspaces/workspace_${id}A.jpg`)})`;
      },
      setupBackDiv: ({ id }, element) => {
        const { B } = this.WORKSPACES[id];
        this.bga.gameui.addTooltip(element.id, _(B), "");

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`workspaces/workspace_${id}B.jpg`)})`;
      },
    });

    const { players } = this.gamedatas;
    const stocks: _workspaces["stocks"] = {
      boards: {},
    };

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.boards[playerId] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_workspaceBoard-${playerId}`),
        {
          autoPlace: ({ id }) => {
            const { workspaceId } = this.bga.players.getPlayer(playerId);
            return id === workspaceId;
          },
        },
      );
    });

    this.game._workspaces = {
      manager,
      stocks,
    };
  }

  public async setup(): Promise<void> {
    this.build();
    const { _workspaces, keysToNumbers, gamedatas } = this.game;

    const cards: WorkspaceCard[] = keysToNumbers(gamedatas.players).map(
      (playerId) => {
        const { workspaceId, workspaceSide } =
          this.bga.players.getPlayer(playerId);

        return {
          id: workspaceId,
          side: workspaceSide,
        };
      },
    );

    _workspaces.manager.placeCards(cards);
  }
}

export interface _workspaces<T = WorkspaceCard> {
  manager: Manager<T>;
  stocks: {
    boards: Record<number, LineStock<T>>;
  };
}

export interface WORKSPACE {
  id: 1 | 2 | 3 | 4 | 5;
  A: string;
  B: string;
}

interface WorkspaceCard {
  id: InkPlayer["workspaceId"];
  side: InkPlayer["workspaceSide"];
}

export interface WorkspaceDatas {
  WORKSPACES: Record<number, WORKSPACE>;
}
