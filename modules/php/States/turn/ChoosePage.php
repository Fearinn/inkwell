<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;

class ChoosePage extends GameState
{
    protected readonly Pages $Pages;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 7,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must choose a new page'),
            descriptionMyTurn: clienttranslate('${you} must choose a new page'),
        );

        $this->Pages = new Pages($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        return [];
    }

    public function zombie(int $playerId, array $args): void {}
}
