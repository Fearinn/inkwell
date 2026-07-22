<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\PlaceExtraCubes;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class TakeExtraCommon extends GameState
{
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 12,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may take up to 2 common cubes from the mat'),
            descriptionMyTurn: clienttranslate('${you} may take up to 2 common cubes from the mat'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        return [
            "selectableCubes" => $this->Cubes->getSelectableCards($activePlayerId, false),
        ];
    }

    #[PossibleAction]
    public function actTakeCubes(
        int $activePlayerId,
        #[IntArrayParam(min: 1, max: 2)] array $cardIds,
    ): string {
        if (count($cardIds) > 2) {
            throw new VisibleSystemException(cErrorMessage . "(code 8)");
        }

        if (isset($cardIds[1]) && $cardIds[0] === $cardIds[1]) {
            throw new VisibleSystemException(cErrorMessage . "(code 9)");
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

    public function zombie(int $playerId): string
    {
        $cards = $this->Cubes->getSelectableCards($playerId, false);
        $cardIds = array_column($cards, "id");
        shuffle($cardIds);

        return $this->actTakeCubes($playerId, array_slice($cardIds, 0, 2));
    }
}
