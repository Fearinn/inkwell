<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\solo;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\setup\ChooseSide;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class ChooseWorkspace extends GameState
{
    protected readonly Pages $Pages;
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 18,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must choose a workspace'),
            descriptionMyTurn: clienttranslate('${you} must choose a workspace'),
        );

        $this->Pages = new Pages($this->game);
    }

    #[PossibleAction]
    public function actChooseWorkspace(
        int $activePlayerId,
        #[IntParam(min: 1, max: 5)] int $workspaceId,
    ): string {
        $this->game->DbQuery("UPDATE `player` SET `workspaceId`={$workspaceId} WHERE player_id={$activePlayerId}");

        $this->bga->notify->all(
            "chooseWorkspace",
            clienttranslate('${player_name} chooses his workspace'),
            [
                "playerId" => $activePlayerId,
                "workspaceId" => $activePlayerId,
            ]
        );

        return ChooseSideSolo::class;
    }

    public function zombie(int $playerId): string
    {
        return PlayerTurn::class;
    }
}
