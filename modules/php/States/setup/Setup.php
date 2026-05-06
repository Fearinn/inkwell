<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\setup;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\Inkwell\Game;

class Setup extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 2,
            type: StateType::MULTIPLE_ACTIVE_PLAYER,
            initialPrivate: 3,
            description: clienttranslate('Other player(s) must set up'),
        );
    }

    public function onEnteringState(): void
    {
        $this->gamestate->unsetPrivateStateForAllPlayers();
        $this->gamestate->setAllPlayersMultiactive();
        $this->gamestate->initializePrivateStateForAllActivePlayers();
    }
}
