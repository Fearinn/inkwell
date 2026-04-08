<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States;

use Bga\GameFramework\StateType;
use Bga\Games\Inkwell\Game;

class NextPlayer extends \Bga\GameFramework\States\GameState
{

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 90,
            type: StateType::GAME,
            updateGameProgression: true,
        );
    }
}
