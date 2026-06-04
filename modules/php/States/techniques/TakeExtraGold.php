<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\PlaceExtraCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class TakeExtraGold extends GameState
{
    protected readonly Inkwells $Inkwells;
    protected readonly array $INKWELLS;
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 9,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may take a gold cube from a star inkwell'),
            descriptionMyTurn: clienttranslate('${you} may take an extra gold cube from a star inkwell'),
        );

        $this->Inkwells = new Inkwells($this->game);
        $this->INKWELLS = $this->game->INKWELLS;
    }

    public function getArgs(int $activePlayerId): array
    {
        $selectableInkwells = $this->Inkwells->getSelectableInkwells($activePlayerId);
        $selectableInkwells = array_filter($selectableInkwells, function ($inkwellId) {
            return $this->INKWELLS[$inkwellId]["shape"] === "star";
        });

        return [
            "selectableInkwells" => array_values($selectableInkwells),
        ];
    }

    #[PossibleAction]
    public function actTakeInkwell(
        int $activePlayerId,
        #[IntParam(min: 1, max: 10)] int $inkwellId,
        array $args
    ): string {
        $selectableInkwells = $args["selectableInkwells"];

        if (!in_array($inkwellId, $selectableInkwells)) {
            throw new VisibleSystemException(cErrorMessage . "(code 4)");
        }

        $this->Inkwells->take($activePlayerId, $inkwellId);
        return PlaceExtraCubes::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $this->game->checkPossibleAction("actUndoTurn");
        $this->game->undoRestorePoint();
        return PlayerTurn::class;
    }

    #[PossibleAction]
    public function actSkip(): string
    {
        $this->game->checkPossibleAction("actSkip");
        return PlaceCubes::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        $selectableInkwells = $args["selectableInkwells"];
        $inkwellId = $this->getRandomZombieChoice($selectableInkwells);
        return $this->actTakeInkwell($playerId, $inkwellId, $args);
    }
}
