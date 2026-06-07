<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class RearrangeCubes extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Pages $Pages;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 8,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may rearrange his cubes'),
            descriptionMyTurn: clienttranslate('${you} may rearrange your cubes'),
        );

        $this->Cubes = new Cubes($this->game);
        $this->Pages = new Pages($this->game);
    }

    public function onEnteringState(array $args)
    {
        if ($args["_no_notify"]) {
            return PlayerTurn::class;
        }
    }

    public function getArgs(int $activePlayerId): array
    {
        $nbr = $this->Cubes->countCardsInHand($activePlayerId);
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);

        return [
            "nbr" => $nbr,
            "selectableSpaces" => $selectableSpaces,
            "_no_notify" => $nbr === 0,
        ];
    }

    #[PossibleAction]
    public function actPlaceCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $this->Cubes->validateHand($activePlayerId, $cardId);
        $this->Cubes->validatePlacement($activePlayerId, $cardId, $spaceId);
        $this->Cubes->place($activePlayerId, $cardId, $spaceId);
        return self::class;
    }

    #[PossibleAction]
    public function actFinishRearrangement(int $activePlayerId): string
    {
        $cards = $this->Cubes->getCardsInLocation("hand", $activePlayerId);

        $cards = array_map(
            function ($card) {
                $cardId = (int) $card["id"];
                $type = (string) $card["type"];

                return $this->Cubes->moveCard(
                    $cardId,
                    $type === "gold" ? "goldSupply" : "deck"
                );
            },
            $cards
        );


        $this->notify->all(
            "finishRearrangement",
            clienttranslate('${player_name} finishes rearranging his cubes. ${nbr} cube(s) discarded'),
            [
                "playerId" => $activePlayerId,
                "nbr" => count($cards),
                "cards" => $cards,
            ]
        );

        return PlayerTurn::class;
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
        $hand = $this->Cubes->getHand($playerId, true);
        $cardsIds = array_keys($hand);
        $cardId = $this->getRandomZombieChoice($cardsIds);

        $spacesIds = $this->Cubes->getValidSpaces($playerId, $cardId);
        $spaceId = $this->getRandomZombieChoice($spacesIds);
        return $this->actPlaceCube($playerId, $cardId, $spaceId);
    }
}
