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
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\PlaceExtraCubes;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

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
            description: clienttranslate('${actplayer} may exchange 2 taken cubes'),
            descriptionMyTurn: clienttranslate('${you} may exchange 2 taken cubes'),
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
        #[IntArrayParam(min: 2, max: 2)] array $cardIds,
        #[IntParam(min: 1, max: 5)] int $colorId,
        array $args,
    ): string {
        foreach ($cardIds as $cardId) {
            $this->Cubes->validateInHand($activePlayerId, $cardId);
        }

        $exchangeableCubes = $args["exchangeableCubes"];
        [$cardId1, $cardId2] = $cardIds;

        if (!isset($exchangeableCubes["{$cardId1}-{$cardId2}"])) {
            throw new UserException(clienttranslate("You cannot discard these cubes together"));
        }

        $this->Cubes->discard($cardIds);
        $this->Cubes->takeByColorId($activePlayerId, $colorId);

        return $this->globals->get(gExtraCircleTurn)
            ? PlaceExtraCubes::class
            : PlaceCubes::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $PlayerTurn = new PlayerTurn($this->game);
        return $PlayerTurn->actUndoTurn();
    }

    public function zombie(int $playerId, array $args): string
    {
        $exchangeableCubes = $args["exchangeableCubes"];

        if (!$exchangeableCubes) {
            return $this->globals->get(gExtraCircleTurn)
                ? PlaceExtraCubes::class
                : PlaceCubes::class;
        }

        $pairKey = $this->getRandomZombieChoice(array_keys($exchangeableCubes));
        $cardIds = array_map("intval", explode("-", $pairKey));
        $colorId = $this->getRandomZombieChoice($exchangeableCubes[$pairKey]);

        return $this->actExchangeCubes($playerId, $cardIds, $colorId, $args);
    }

    public function getExchangeableCubes(int $playerId): array
    {
        $exchangeableCubes = [];

        $cards = $this->Cubes->getHand($playerId, true);
        $cardIds = array_keys($cards);
        $count = count($cardIds);

        for ($i = 0; $i < $count; $i++) {
            for ($j = 0; $j < $count; $j++) {
                if ($i === $j) {
                    continue;
                }

                $cardId1 = $cardIds[$i];
                $cardId2 = $cardIds[$j];

                $selectableColors = $this->Cubes
                    ->getSelectableColors($playerId, [$cardId1, $cardId2]);

                if (!$selectableColors) {
                    continue;
                }

                $exchangeableCubes["{$cardId1}-{$cardId2}"] = $selectableColors;
            }
        }

        return $exchangeableCubes;
    }
}
