<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\VisibleSystemException;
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
        $playerLevel = $this->game->getPlayerLevel($activePlayerId);
        $hasFinished = $playerLevel === 4;
        $choosablePages = $this->Pages->getCardsInLocation("board");

        return [
            "choosablePages" => $choosablePages,
            "playerLevel" => $playerLevel,
            "_no_notify" => $hasFinished,
        ];
    }

    public function onEnteringState(int $activePlayerId, array $args)
    {
        if ($args["_no_notify"]) {
            return BetweenTurns::class;
        }

        if ($this->game->getPlayerCount() === 1) {
            $playerLevel = $args["playerLevel"];
            $card = $this->Pages->moveStrayCard("solo", "hand", $playerLevel, $activePlayerId);

            $this->notify->all(
                "takePage",
                clienttranslate('${player_name} takes his next Page'),
                [
                    "playerId" => $activePlayerId,
                    "card" => $card,
                ]
            );

            return BetweenTurns::class;
        }
    }

    #[PossibleAction]
    public function actChoosePage(
        int $activePlayerId,
        array $args,
        #[IntParam(min: 7, max: 18)] int $cardId
    ): string {
        $choosablePages = $args["choosablePages"];
        $cardIds = array_column($choosablePages, "id");

        if (!in_array($cardId, $cardIds)) {
            throw new VisibleSystemException(cErrorMessage . "(code 20");
        }

        $this->Pages->choose($activePlayerId, $cardId);

        if ($this->globals->get(gPageBonus)) {
            $this->Cubes->takeByColorId($activePlayerId, 6);
            return PlaceCubes::class;
        }

        return BetweenTurns::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        $cards = $args["choosablePages"];
        $cardIds = array_column($cards, "id");
        
        return $this->actChoosePage(
            $playerId,
            $args,
            $this->getRandomZombieChoice($cardIds)
        );
    }
}
