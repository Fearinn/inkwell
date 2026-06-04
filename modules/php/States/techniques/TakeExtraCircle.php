<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\Game;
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
            "selectableCubeCards" => array_values($selectableCubeCards),
            "canIgnoreCubes" => $canIgnoreCubes,
        ];
    }

    #[PossibleAction]
    public function actTakeInkwell(
        int $activePlayerId,
        #[IntParam(min: 4, max: 10)] int $inkwellId,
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
    public function actTakeCubes(
        int $activePlayerId,
        #[IntArrayParam(min: 1)] array $cardsIds,
        array $args
    ): string {
        if (!$this->Techniques->canIgnoreCubes($activePlayerId)) {
            throw new VisibleSystemException(cErrorMessage . "(code 10)");
        }

        $card = $this->Cubes->getCard($cardsIds[0]);
        $inkwellId = (int) $card["location_arg"];

        if (array_any($cardsIds, function ($cardId) use ($inkwellId) {
            $card = $this->Cubes->getCard($cardId);
            return (int) $card["location_arg"] !== $inkwellId;
        })) {
            throw new VisibleSystemException(cErrorMessage . "(code 11)");
        }

        $selectableCubeCards = $args["selectableCubeCards"];
        $selectableCardsIds = array_column($selectableCubeCards, "id");

        foreach ($cardsIds as $cardId) {
            if (!in_array($cardId, $selectableCardsIds)) {
                throw new VisibleSystemException(cErrorMessage . "(code 12)");
            }

            $this->Cubes->takeById($activePlayerId, $cardId);
        }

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

    public function zombie(int $playerId, array $args): string
    {
        $selectableInkwells = $args["selectableInkwells"];
        $inkwellId = $this->getRandomZombieChoice($selectableInkwells);
        return $this->actTakeInkwell($playerId, $inkwellId, $args);
    }
}
