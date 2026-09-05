<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlayerTurn;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class RearrangeCubes extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Pages $Pages;
    protected readonly Techniques $Techniques;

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
        $this->Techniques = new Techniques($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);
        $usableTechniques = $this->Techniques->getUsableCards($activePlayerId);
        $storageTechniques = $this->Techniques->getStorageCards($activePlayerId);

        return [
            "selectableSpaces" => $selectableSpaces,
            "usableTechniques" => $usableTechniques,
            "storageTechniques" => $storageTechniques,
        ];
    }

    #[PossibleAction]
    public function actRemoveCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
    ): string {
        $this->Cubes->validateInLocation($cardId, "page", $activePlayerId);
        $card = $this->Cubes->moveCard($cardId, "hand", $activePlayerId);

        $this->notify->all(
            "removeCube",
            "",
            [
                "playerId" => $activePlayerId,
                "card" => $card
            ]
        );

        return $this::class;
    }

    #[PossibleAction]
    public function actPlaceCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $this->Cubes->validateInHand($activePlayerId, $cardId);
        $this->Cubes->validatePlacement($activePlayerId, $cardId, $spaceId);
        $this->Cubes->place($activePlayerId, $cardId, $spaceId);
        return $this::class;
    }

    #[PossibleAction]
    public function actStoreCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 32)] int $storageId,
        array $args,
    ): string {
        $PlaceCubes = new PlaceCubes($this->game);
        $PlaceCubes->actStoreCube($activePlayerId, $cardId, $storageId, $args);
        return $this::class;
    }

    #[PossibleAction]
    public function actMoveCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $PlaceCubes = new PlaceCubes($this->game);
        $PlaceCubes->actMoveCube($activePlayerId, $cardId, $spaceId);
        return $this::class;
    }

    #[PossibleAction]
    public function actFinishRearrangement(int $activePlayerId): string
    {
        $cards = $this->Cubes->getHand($activePlayerId);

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
        $PlayerTurn = new PlayerTurn($this->game);
        return $PlayerTurn->actUndoTurn();
    }

    public function zombie(int $playerId): string
    {
        $hand = $this->Cubes->getHand($playerId, true);
        $cardIds = array_keys($hand);
        $cardId = $this->getRandomZombieChoice($cardIds);

        $spaceIds = $this->Cubes->getValidSpaces($playerId, $cardId);
        $spaceId = $this->getRandomZombieChoice($spaceIds);
        return $this->actPlaceCube($playerId, $cardId, $spaceId);
    }
}
