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
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\PlaceExtraCubes;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class TakeExtraGold extends GameState
{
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

        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $selectableCubes = $this->Cubes->getByColor(6, "board");

        return [
            "selectableCubes" => $selectableCubes,
        ];
    }

    #[PossibleAction]
    public function actTakeCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        array $args
    ): string {
        $selectableCubes = $args["selectableCubes"];
        $cardIds = array_column($selectableCubes, "id");

        if (!in_array($cardId, $cardIds)) {
            throw new VisibleSystemException(cErrorMessage . "(code 14)");
        }

        $shape = $this->Cubes->getShapeForCards([$cardId]);

        $this->Cubes->takeById($activePlayerId, $cardId);
        $this->Cubes->scoreWorkspaceBonuses($activePlayerId, $shape);

        $this->notify->all(
            "message",
            clienttranslate('${player_name} takes a gold cube from the mat'),
            [
                "playerId" => $activePlayerId,
            ]
        );

        return PlaceExtraCubes::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $PlayerTurn = new PlayerTurn($this->game);
        return $PlayerTurn->actUndoTurn();
    }

    #[PossibleAction]
    public function actSkip(): string
    {
        return PlaceCubes::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        $selectableCubes = $args["selectableCubes"];
        $cardIds = array_column($selectableCubes, "id");
        $cardId = $this->getRandomZombieChoice($cardIds);
        return $this->actTakeCube($playerId, $cardId, $args);
    }
}
