<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Technique;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;

class PlaceCubes extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Workspaces $Workspaces;
    protected readonly Pages $Pages;
    protected readonly Techniques $Techniques;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 6,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must place ${nbr} cube(s)'),
            descriptionMyTurn: clienttranslate('${you} must place ${nbr} cube(s)'),
        );

        $this->Cubes = new Cubes($this->game);
        $this->Workspaces = new Workspaces($this->game);
        $this->Pages = new Pages($this->game);
        $this->Techniques = new Techniques($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $nbr = $this->Cubes->countCardsInHand($activePlayerId);
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);
        $mayDiscardTechnique = $this->Workspaces->mayDiscardTechnique($activePlayerId);
        $usableTechniques = $this->Techniques->getUsableCards($activePlayerId);
        $storageTechniques = $this->Techniques->getStorageCards($activePlayerId);

        return [
            "nbr" => $nbr,
            "selectableSpaces" => $selectableSpaces,
            "mayDiscardTechnique" => $mayDiscardTechnique,
            "usableTechniques" => $usableTechniques,
            "storageTechniques" => $storageTechniques,
            "canFinish" => $nbr === 0,
        ];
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
        array $args
    ): string {
        $this->Cubes->validateInHand($activePlayerId, $cardId);

        $storageTechniques = $args["storageTechniques"];
        $storageIds = array_column($storageTechniques, "id");

        if (!in_array($storageId, $storageIds)) {
            throw new VisibleSystemException(cErrorMessage . "(code 16)");
        }

        $cards = $this->Cubes->getByStorage($activePlayerId, $storageId);

        if (count($cards) >= 3) {
            throw new VisibleSystemException(cErrorMessage . "(code 21)");
        }

        $this->Cubes->store($activePlayerId, $cardId, $storageId);
        return $this::class;
    }

    #[PossibleAction]
    public function actMoveCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $PlayerTurn = new PlayerTurn($this->game);
        $PlayerTurn->actMoveCube($activePlayerId, $cardId, $spaceId);
        return $this::class;
    }

    #[PossibleAction]
    public function actDiscardTechnique(
        int $activePlayerId,
        #[IntParam(min: 1, max: 32)] int $cardId
    ): string {
        $PlayerTurn = new PlayerTurn($this->game);
        $PlayerTurn->actDiscardTechnique($activePlayerId, $cardId);
        return $this::class;
    }

    #[PossibleAction]
    public function actUseTechnique(
        int $activePlayerId,
        #[IntParam(min: 1, max: 32)] int $cardId
    ): string {
        $Technique = new Technique($this->game, $cardId);

        if (!$Technique->isUsable($activePlayerId)) {
            throw new VisibleSystemException(cErrorMessage . "(code 6)");
        }

        $nextState = $Technique->use($activePlayerId);

        if ($nextState) {
            return $nextState;
        }

        return $this::class;
    }

    #[PossibleAction]
    public function actFinish(int $activePlayerId): string
    {
        $this->bga->notify->all(
            "message",
            clienttranslate('${player_name} finishes his turn'),
            [
                "playerId" => $activePlayerId,
            ]
        );

        return BetweenTurns::class;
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
        if (!empty($args["canFinish"])) {
            return $this->actFinish($playerId);
        }

        $hand = $this->Cubes->getHand($playerId, true);
        $cardIds = array_keys($hand);

        $placements = [];
        foreach ($cardIds as $cardId) {
            $spacesIds = $this->Cubes->getValidSpaces($playerId, $cardId);
            if ($spacesIds) {
                $placements[$cardId] = $spacesIds;
            }
        }

        if ($placements) {
            $cardId = $this->getRandomZombieChoice(array_keys($placements));
            $spaceId = $this->getRandomZombieChoice($placements[$cardId]);
            return $this->actPlaceCube($playerId, $cardId, $spaceId);
        }

        $exchangeTechniques = array_filter(
            $args["usableTechniques"],
            fn(array $card): bool => (int) $card["type_arg"] === 17
        );

        if ($exchangeTechniques) {
            $techniqueCard = $this->getRandomZombieChoice(array_values($exchangeTechniques));
            $Technique = new Technique($this->game, (int) $techniqueCard["id"]);
            return $Technique->use($playerId) ?? $this::class;
        }

        return $this->actFinish($playerId);
    }
}
