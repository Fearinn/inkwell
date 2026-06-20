<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\solo;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\dice\Dice;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\BetweenTurns;

class BotTurn extends GameState
{
    protected readonly Pages $Pages;
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 20,
            type: StateType::GAME,
            description: "Rolling the die...",
        );

        $this->Pages = new Pages($this->game);
    }

    public function onEnteringState(int $activePlayerId): string
    {
        $Dice = new Dice($this->game);
        $inkwellId = $Dice->roll($activePlayerId);

        $this->bga->globals->get(gBotTurn, false);
        return BetweenTurns::class;
    }
}
