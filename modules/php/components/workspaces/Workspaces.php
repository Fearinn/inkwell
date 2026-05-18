<?php

namespace Bga\Games\Inkwell\components\workspaces;

use Bga\GameFramework\Bga;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;

class Workspaces
{
    protected readonly Game $game;
    protected readonly Bga $bga;
    protected readonly Cubes $Cubes;

    public function __construct(Game $game)
    {
        $this->game = $game;
        $this->bga = $this->game->bga;

        $this->Cubes = new Cubes($this->game);
    }

    public function getWorkspaceId(int $playerId): int
    {
        return (int) $this->game->getUniqueValueFromDB("SELECT `workspaceId` FROM `player` WHERE `player_id`={$playerId}");
    }

    public function getWorkspaceSide(int $playerId): string
    {
        return (string) $this->game->getUniqueValueFromDB("SELECT `workspaceSide` FROM `player` WHERE `player_id`={$playerId}");
    }

    public function score(int $playerId): int
    {
        $workspaceSide = $this->getWorkspaceSide($playerId);

        if ($workspaceSide === "B") {
            $workspaceId = $this->getWorkspaceId($playerId);
            $points = $this->Cubes->countByColorId($workspaceId, "page", $playerId);
        } else {
            $points = $this->scoreSideB($playerId);
        }

        if ($points > 0) {
            $this->bga->notify->all(
                "scoreWorkspace",
                clienttranslate('${player_name} scores ${points} point(s) from his workspace'),
                [
                    "playerId" => $playerId,
                    "points" => $points,
                ],
            );

            $this->bga->playerScore->inc($playerId, $points);
        }

        return $points;
    }

    private function scoreSideB(int $playerId): int
    {
        $workspaceId = $this->getWorkspaceId($playerId);

        return match ($workspaceId) {
            1 => 0,
            2 => 0,
            default => 0,
        };
    }
}
