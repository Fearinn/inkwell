<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\setup;

use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;

class ChooseSide extends GameState
{
    protected readonly Workspaces $Workspaces;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 3,
            type: StateType::PRIVATE,
            description: clienttranslate('Other player(s) must set up'),
            descriptionMyTurn: clienttranslate('You must choose a side (A or B) for your workspace'),
        );

        $this->Workspaces = new Workspaces($this->game);
    }

    public function getArgs(int $currentPlayerId): array
    {
        $workspaceSide = $this->Workspaces->getWorkspaceSide($currentPlayerId);

        return [
            "workspaceSide" => $workspaceSide,
        ];
    }

    #[PossibleAction]
    public function actChooseSide(
        int $currentPlayerId,
        #[StringParam(enum: ["A", "B"])] string $workspaceSide,
    ): void {
        $this->game->DbQuery("UPDATE `player` SET `workspaceSide`='{$workspaceSide}' WHERE `player_id`={$currentPlayerId}");

        $this->notify->all(
            "chooseSide",
            "",
            [
                "playerId" => $currentPlayerId,
                "workspaceSide" => $workspaceSide,
            ]
        );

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
