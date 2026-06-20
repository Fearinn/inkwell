<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States;

use Bga\GameFramework\StateType;
use Bga\Games\Inkwell\Game;

const ST_END_GAME = 99;

class EndScore extends \Bga\GameFramework\States\GameState
{

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 98,
            type: StateType::GAME,
        );
    }

    public function onEnteringState(int $activePlayerId): int
    {
        if ($this->game->getPlayerCount() === 1) {
            if ($this->playerScore->get($activePlayerId) < 100) {
                $this->playerScore->set($activePlayerId, 0);
            }
        }

        return ST_END_GAME;
    }
}
