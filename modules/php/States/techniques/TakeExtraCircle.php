<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class TakeExtraCircle extends GameState
{
    protected readonly Inkwells $Inkwells;
    protected readonly array $INKWELLS;
    protected readonly Cubes $Cubes;
    protected readonly Techniques $Techniques;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 10,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may take an circle inkwell'),
            descriptionMyTurn: clienttranslate('${you} may take an extra circle inkwell'),
        );

        $this->Inkwells = new Inkwells($this->game);
        $this->INKWELLS = $this->game->INKWELLS;
        $this->Cubes = new Cubes($this->game);
        $this->Techniques = new Techniques($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $selectableInkwells = $this->Inkwells->getSelectableInkwells($activePlayerId);
        $selectableInkwells = array_filter($selectableInkwells, function ($inkwellId) {
            return $this->INKWELLS[$inkwellId]["shape"] === "circle";
        });

        $canIgnoreCubes = $this->Techniques->canIgnoreCubes($activePlayerId);

        $selectableCubeCards = $canIgnoreCubes
            ? $this->Cubes->getSelectableCards($activePlayerId, false)
            : [];

        $selectableCubeCards = array_filter($selectableCubeCards, function ($card) {
            $inkwellId = $card["location_arg"];
            return $this->INKWELLS[$inkwellId]["shape"] === "circle";
        });

        return [
            "selectableInkwells" => array_values($selectableInkwells),
            "canIgnoreCubes" => $canIgnoreCubes,
            "selectableCubeCards" => array_values($selectableCubeCards),
        ];
    }

    #[PossibleAction]
    public function actTakeInkwell(
        int $activePlayerId,
        #[IntParam(min: 4, max: 10)] int $inkwellId,
        array $args
    ): string {
        $PlayerTurn = new PlayerTurn($this->game);
        $PlayerTurn->actTakeInkwell($activePlayerId, $inkwellId, false, $args);
        return PlaceExtraCubes::class;
    }

    #[PossibleAction]
    public function actTakeCubes(
        int $activePlayerId,
        #[IntArrayParam] array $cardsIds,
        #[IntParam(min: 1, max: 16)] int $inkwellId,
        array $args,
    ): string {
        $PlayerTurn = new PlayerTurn($this->game);
        $nextState = $PlayerTurn->actTakeCubes(
            $activePlayerId,
            $cardsIds,
            $inkwellId,
            false,
            $args
        );

        if ($nextState === PlaceCubes::class) {
            return PlaceExtraCubes::class;
        }

        return $nextState;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $PlaceCubes = new PlaceCubes($this->game);
        return $PlaceCubes->actUndoTurn();
    }

    public function zombie(int $playerId, array $args): string
    {
        $PlayerTurn = new PlayerTurn($this->game);
        return $PlayerTurn->zombie($playerId, $args);
    }
}
