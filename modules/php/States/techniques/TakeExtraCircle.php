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
        $selectableInkwells = $this->Inkwells->getSelectable($activePlayerId);
        $selectableInkwells = array_filter($selectableInkwells, function ($inkwellId) {
            return $this->INKWELLS[$inkwellId]["shape"] === "circle";
        });

        $canIgnoreCubes = $this->Techniques->canIgnoreCubes($activePlayerId);

        $selectableCubes = $canIgnoreCubes
            ? $this->Cubes->getSelectableCards($activePlayerId, false)
            : [];

        $selectableCubes = array_filter($selectableCubes, function ($card) {
            $inkwellId = $card["location_arg"];
            return $this->INKWELLS[$inkwellId]["shape"] === "circle";
        });

        return [
            "selectableInkwells" => array_values($selectableInkwells),
            "canIgnoreCubes" => $canIgnoreCubes,
            "selectableCubes" => array_values($selectableCubes),
        ];
    }

    #[PossibleAction]
    public function actTakeInkwell(
        int $activePlayerId,
        #[IntParam(min: 4, max: 10)] int $inkwellId,
        array $args
    ): string {
        $this->globals->set(gPerformedAction, true);
        $selectableInkwells = $args["selectableInkwells"];

        if (!in_array($inkwellId, $selectableInkwells)) {
            throw new VisibleSystemException(cErrorMessage . "(code 4)");
        }

        $techniqueState = $this->Inkwells->take($activePlayerId, $inkwellId);

        if ($techniqueState) {
            return $techniqueState;
        }

        $this->globals->set(gExtraCircleTurn, true);
        return PlaceExtraCubes::class;
    }

    #[PossibleAction]
    public function actTakeCubes(
        int $activePlayerId,
        #[IntArrayParam(min: 1)] array $cardIds,
        #[IntParam(min: 1, max: 16)] int $inkwellId,
        array $args,
    ): string {
        $this->globals->set(gPerformedAction, true);
        $canIgnoreCubes = !empty($args["canIgnoreCubes"]);

        if (!$canIgnoreCubes) {
            throw new VisibleSystemException(cErrorMessage . "(code 10)");
        }

        if (array_any(
            $cardIds,
            function ($cardId) use ($inkwellId) {
                $card = $this->Cubes->getCard($cardId);
                return (int) $card["location_arg"] !== $inkwellId;
            }
        )) {
            throw new VisibleSystemException(cErrorMessage . "(code 13)");
        }

        if (!$this->Cubes->canTakeCards($activePlayerId, $cardIds)) {
            throw new UserException(clienttranslate("You cannot take these cubes together"));
        };

        $shape = $this->Cubes->getShapeForCards($cardIds);

        foreach ($cardIds as $cardId) {
            $this->Cubes->takeById($activePlayerId, $cardId);
        }

        $this->Cubes->scoreWorkspaceBonuses($activePlayerId, $shape);

        $this->notify->all(
            "message",
            clienttranslate('${player_name} takes ${nbr} cube(s) from the mat'),
            [
                "playerId" => $activePlayerId,
                "nbr" => count($cardIds),
            ]
        );

        $this->globals->set(gExtraCircleTurn, true);
        return PlaceExtraCubes::class;;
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
        $selectableInkwells = $args["selectableInkwells"];

        if ($selectableInkwells) {
            $inkwellId = $this->getRandomZombieChoice($selectableInkwells);
            return $this->actTakeInkwell($playerId, $inkwellId, $args);
        }

        $selectableCubes = $args["selectableCubes"];
        $card = $this->getRandomZombieChoice($selectableCubes);
        $cardId = (int) $card["id"];
        $inkwellId = (int) $card["location_arg"];

        return $this->actTakeCubes(
            $playerId,
            [$cardId],
            $inkwellId,
            $args,
        );
    }
}
