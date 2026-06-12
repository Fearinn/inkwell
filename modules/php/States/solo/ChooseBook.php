<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\solo;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;

class ChooseBook extends GameState
{
    protected readonly Pages $Pages;
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 17,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must choose a set of pages'),
            descriptionMyTurn: clienttranslate('${you} must choose a set of pages'),
        );

        $this->Pages = new Pages($this->game);
    }

    #[PossibleAction]
    public function actChooseBook(
        int $activePlayerId,
        #[IntParam(min: 1, max: 6)] int $bookId
    ): string {
        $this->Pages->chooseBook($activePlayerId, $bookId);
        return ChooseWorkspace::class;
    }

    public function zombie(int $playerId): string
    {
        $bookId = bga_rand(1, 6);
        return $this->actChooseBook($playerId, $bookId);
    }
}
