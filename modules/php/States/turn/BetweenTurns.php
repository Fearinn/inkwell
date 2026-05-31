<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\StateType;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\EndScore;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class BetweenTurns extends \Bga\GameFramework\States\GameState
{

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 90,
            type: StateType::GAME,
        );
    }

    public function onEnteringState(): string
    {
        $players = $this->game->loadPlayersBasicInfos();

        $allFinished = array_all(
            $players,
            function ($player, $playerId) {
                return $this->game->getPlayerLevel($playerId) === 4;
            }
        );

        if ($allFinished) {
            return EndScore::class;
        }

        $this->globals->set(gTurnBonus, false);
        $this->globals->set(gPerformedAction, false);
        $this->globals->set(tLastTakenTechnique, null);
        $this->globals->set(tLastTakenColors, []);
        $this->globals->set(tLastUsedTechniques, []);

        $this->game->activeNextPlayer();
        return PlayerTurn::class;
    }
}
