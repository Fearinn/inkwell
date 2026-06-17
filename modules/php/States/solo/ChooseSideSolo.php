<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\solo;

use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class ChooseSideSolo extends GameState
{
    protected readonly Workspaces $Workspaces;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 19,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('Other player(s) must set up'),
            descriptionMyTurn: clienttranslate('You must choose a side (A or B) for your Workspace'),
        );

        $this->Workspaces = new Workspaces($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $workspaceSide = $this->Workspaces->getSide($activePlayerId);

        return [
            "workspaceSide" => $workspaceSide,
        ];
    }

    #[PossibleAction]
    public function actChooseSide(
        int $activePlayerId,
        #[StringParam(enum: ["A", "B"])] string $workspaceSide,
    ): string {
        $this->Workspaces->chooseSide($activePlayerId, $workspaceSide);
        return PlayerTurn::class;
    }

    public function zombie(int $playerId): string
    {
        return $this->actChooseSide(
            $playerId,
            $this->getRandomZombieChoice(["A", "B"])
        );
    }
}
