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
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class PlaceExtraCubes extends GameState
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
            id: 11,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must place ${nbr} cube(s)'),
            descriptionMyTurn: clienttranslate('${you} must place ${nbr} cube(s)'),
        );

        $this->Cubes = new Cubes($this->game);
        $this->Pages = new Pages($this->game);
        $this->Techniques = new Techniques($this->game);
    }

    public function onEnteringState(array $args)
    {
        if ($args["_no_notify"]) {
            if ($this->globals->get(gTookFromMat) && !$this->globals->get(gExtraCircleTurn)) {
                return PlaceCubes::class;
            }

            return PlayerTurn::class;
        }
    }

    public function getArgs(int $activePlayerId): array
    {
        $nbr = $this->Cubes->countCardsInHand($activePlayerId);
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);
        $usableTechniques = $this->Techniques->getUsableCards($activePlayerId);
        $storageTechniques = $this->Techniques->getStorageCards($activePlayerId);

        return [
            "nbr" => $nbr,
            "selectableSpaces" => $selectableSpaces,
            "usableTechniques" => $usableTechniques,
            "storageTechniques" => $storageTechniques,
            "_no_notify" => $nbr === 0,
        ];
    }

    #[PossibleAction]
    public function actPlaceCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $PlaceCubes = new PlaceCubes($this->game);
        $PlaceCubes->actPlaceCube($activePlayerId, $cardId, $spaceId);
        return $this::class;
    }

    #[PossibleAction]
    public function actStoreCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 32)] int $storageId,
        array $args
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
    public function actUseTechnique(
        int $activePlayerId,
        #[IntParam(min: 1, max: 32)] int $cardId
    ): string {
        $PlaceCubes = new PlaceCubes($this->game);
        $nextState = $PlaceCubes->actUseTechnique($activePlayerId, $cardId);

        if ($nextState !== PlaceCubes::class) {
            return $nextState;
        }

        return $this::class;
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
        $hand = $this->Cubes->getHand($playerId, true);
        $placements = [];

        foreach (array_keys($hand) as $cardId) {
            $spaces = $this->Cubes->getValidSpaces($playerId, $cardId);
            if ($spaces) {
                $placements[$cardId] = $spaces;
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
            return $this->actUseTechnique($playerId, (int) $techniqueCard["id"]);
        }

        return PlayerTurn::class;
    }
}
