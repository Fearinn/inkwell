<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\setup;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\Inkwell\Game;

class ChooseSide extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 3,
            type: StateType::PRIVATE,
            descriptionMyTurn: clienttranslate('You must choose a side (A or B) for your workspace'),
        );
    }

    public function actChooseSide(): string
    {
        return ChooseSide::class;
    }

    function zombie(): void {}
}
