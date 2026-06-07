<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class ExchangeCubes extends GameState
{
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 13,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may discard 2 cubes and take a common cube from the bag'),
            descriptionMyTurn: clienttranslate('${you} may discard 2 cubes and take a common cube from the bag'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $exchangeableCubes = $this->getExchangeableCubes($activePlayerId);

        return [
            "exchangeableCubes" => $exchangeableCubes,
        ];
    }

    #[PossibleAction]
    public function actExchangeCubes(
        int $activePlayerId,
        #[IntArrayParam(min: 2, max: 2)] array $cardsIds,
        #[IntParam(min: 1, max: 5)] int $colorId,
        array $args,
    ): string {
        foreach ($cardsIds as $cardId) {
            $this->Cubes->validateHand($activePlayerId, $cardId);
        }

        $exchangeableCubes = $args["exchangeableCubes"];
        [$cardId1, $cardId2] = $cardsIds;

        if (!isset($exchangeableCubes["{$cardId1}{$cardId2}"])) {
            throw new UserException(clienttranslate("You cannot discard these cubes together"));
        }

        $discardedCards = $this->Cubes->getCards($cardsIds);
        $discardedCards = $this->Cubes->discard($discardedCards);
        $this->Cubes->takeByColorId($activePlayerId, $colorId);

        return PlaceCubes::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $PlaceCubes = new PlaceCubes($this->game);
        return $PlaceCubes->actUndoTurn();
    }

    public function zombie(int $playerId): string
    {
        return "";
    }

    public function getExchangeableCubes(int $playerId,): array
    {
        $exchangeableCubes = [];

        $cards = $this->Cubes->getHand($playerId, true);
        $cardsIds = array_keys($cards);
        $count = count($cardsIds);

        for ($i = 0; $i <= $count; $i++) {
            for ($j = $i + 1; $j < $count; $j++) {
                $cardId1 = $cardsIds[$i];
                $cardId2 = $cardsIds[$j];
                $selectableColors =  $this->Cubes->getSelectableColors($playerId, [$cardId1, $cardId2]);

                if (!$selectableColors) {
                    continue;
                }

                $exchangeableCubes["{$cardId1}{$cardId2}"] = $selectableColors;
            }
        }

        return $exchangeableCubes;
    }
}
