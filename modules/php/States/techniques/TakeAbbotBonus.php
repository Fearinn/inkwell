<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class TakeAbbotBonus extends GameState
{
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 14,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may take a common cube from the bag'),
            descriptionMyTurn: clienttranslate('${you} may take a common cube from the bag'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $selectableColors = $this->Cubes->getSelectableColors($activePlayerId);

        return [
            "selectableColors" => $selectableColors,
        ];
    }

    #[PossibleAction]
    public function actTakeAbbotBonus(
        int $activePlayerId,
        #[IntParam(min: 1, max: 5)] int $colorId,
        array $args,
    ): string {
        $selectableColors = $args["selectableColors"];

        if (!in_array($colorId, $selectableColors)) {
            throw new VisibleSystemException(cErrorMessage . "(code 15)");
        }

        $this->Cubes->takeByColorId($activePlayerId, $colorId);
        $PlaceAbbotBonus = new PlaceAbbotBonus($this->game);
        $PlaceAbbotBonus->removeAbbotBonus($activePlayerId);
        $abbotBonus = $this->game->bga->globals->get(tAbbotBonus);

        if (in_array($activePlayerId, $abbotBonus)) {
            return $this::class;
        }

        return PlaceAbbotBonus::class;
    }

    #[PossibleAction]
    public function actSkip(int $activePlayerId): string
    {
        $abbotBonus = $this->game->bga->globals->get(tAbbotBonus);
        
        $abbotBonus = array_values(array_filter(
            $abbotBonus,
            function ($playerId) use ($activePlayerId) {
                return $playerId !== $activePlayerId;
            }
        ));

        $this->game->bga->globals->set(tAbbotBonus, $abbotBonus);
        return PlaceCubes::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        $selectableColors = $args["selectableColors"];
        $colorId = $this->getRandomZombieChoice($selectableColors);
        return $this->actTakeAbbotBonus($playerId, $colorId, $args);
    }
}
