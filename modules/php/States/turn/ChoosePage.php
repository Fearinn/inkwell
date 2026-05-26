<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;

class ChoosePage extends GameState
{
    protected readonly Pages $Pages;
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 7,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must choose a new Page'),
            descriptionMyTurn: clienttranslate('${you} must choose a new Page'),
        );

        $this->Pages = new Pages($this->game);
        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $PAGE = $this->Pages->getPlayerPage($activePlayerId);
        $playerLevel = $PAGE["level"];

        return [
            "playerLevel" => $playerLevel,
            "_no_notify" => $playerLevel === 3,
        ];
    }

    public function onEnteringState(array $args)
    {
        if ($args["_no_notify"]) {
            return BetweenTurns::class;
        }
    }


    #[PossibleAction]
    public function actChoosePage(
        int $activePlayerId,
        #[IntParam(min: 7, max: 18)] int $cardId
    ): string {
        $this->Pages->choose($activePlayerId, $cardId);

        if ($this->globals->get(gVoluntaryTurn)) {
            $this->Cubes->takeByColorId($activePlayerId, 6);
            return PlaceCubes::class;
        }

        return BetweenTurns::class;
    }

    public function zombie(int $playerId): string
    {
        $cards = $this->Pages->getCardsInLocation("board", null, true);
        $cardsIds = array_keys($cards);
        return $this->actChoosePage($playerId, $this->getRandomZombieChoice($cardsIds));
    }
}
