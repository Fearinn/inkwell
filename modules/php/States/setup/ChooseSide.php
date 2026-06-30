<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\setup;

use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class ChooseSide extends GameState
{
    protected readonly Workspaces $Workspaces;
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 3,
            type: StateType::PRIVATE,
            description: clienttranslate('Other player(s) must set up'),
            descriptionMyTurn: clienttranslate('You must choose a side (A or B) for your Workspace'),
        );

        $this->Workspaces = new Workspaces($this->game);
        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(int $currentPlayerId): array
    {
        $workspaceSide = $this->Workspaces->getSide($currentPlayerId);

        return [
            "workspaceSide" => $workspaceSide,
        ];
    }

    #[PossibleAction]
    public function actChooseSide(
        int $currentPlayerId,
        #[StringParam(enum: ["A", "B"])] string $workspaceSide,
    ): void {
        $this->Workspaces->chooseSide($currentPlayerId, $workspaceSide);

        if ($this->Cubes->countCardsInHand($currentPlayerId) === 0) {
            $this->gamestate->setPlayerNonMultiactive($currentPlayerId, PlayerTurn::class);
            return;
        }

        $this->gamestate->nextPrivateState($currentPlayerId, SetupCubes::class);
    }

    public function zombie(int $playerId): void
    {
        $this->actChooseSide(
            $playerId,
            $this->getRandomZombieChoice(["A", "B"])
        );
    }
}
