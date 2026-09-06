<?php

namespace Bga\Games\Inkwell\components\workspaces;

use Bga\GameFramework\Bga;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\Game;

class Workspaces
{
    protected readonly Game $game;
    protected readonly Bga $bga;
    protected readonly Cubes $Cubes;
    protected readonly array $COLORS;

    public function __construct(Game $game)
    {
        $this->game = $game;
        $this->bga = $this->game->bga;

        $this->Cubes = new Cubes($this->game);
        $this->COLORS = $this->game->COLORS;
    }

    public function chooseSide(int $playerId, string $side): void
    {
        $this->game->DbQuery("UPDATE `player` SET `workspaceSide`='{$side}' WHERE `player_id`={$playerId}");

        $this->bga->notify->all(
            "chooseSide",
            "",
            [
                "playerId" => $playerId,
                "workspaceSide" => $side,
            ]
        );
    }

    public function getId(int $playerId): int
    {
        return (int) $this->game->getUniqueValueFromDB("SELECT `workspaceId` FROM `player` WHERE `player_id`={$playerId}");
    }

    public function getSide(int $playerId): string
    {
        return (string) $this->game->getUniqueValueFromDB("SELECT `workspaceSide` FROM `player` WHERE `player_id`={$playerId}");
    }

    private function getWorkspace(int $playerId): array
    {
        return $this->game->getObjectFromDB("SELECT `workspaceId`, `workspaceSide` FROM `player` WHERE `player_id`={$playerId}");
    }

    private function notifyScore(int $playerId, int $points): void
    {
        if ($points === 0) {
            return;
        }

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

    public function score(int $playerId): int
    {
        $workspace = $this->getWorkspace($playerId);
        $workspaceSide = $workspace["workspaceSide"];

        if ($workspaceSide === "A") {
            $workspaceId = (int) $workspace["workspaceId"];
            $points = $this->Cubes->countByColorId($workspaceId, true, "pageAndStorage", $playerId);
            $this->notifyScore($playerId, $points);
        } else {
            $points = $this->scoreLeastCommon($playerId);
        }

        return $points;
    }

    private function scoreLeastCommon(int $playerId): int
    {
        $workspace = $this->getWorkspace($playerId);
        $workspaceId = (int) $workspace["workspaceId"];
        $workspaceSide = $workspace["workspaceSide"];

        if ($workspaceId !== 2 || $workspaceSide !== "B") {
            return 0;
        }

        $colorIds = array_filter(array_keys($this->COLORS), function ($colorId) {
            return $colorId !== 6;
        });

        $counts = $this->Cubes->countByColorIds(
            $colorIds,
            false,
            "pageAndStorage",
            $playerId
        );

        $counts = array_filter($counts, function ($count) {
            return $count > 0;
        });

        $points = min($counts) * 2;
        $this->notifyScore($playerId, $points);
        return $points;
    }

    public function scoreLastShape(int $playerId, string $shape): int
    {
        $workspace = $this->getWorkspace($playerId);
        $workspaceId = (int) $workspace["workspaceId"];
        $workspaceSide = $workspace["workspaceSide"];

        if ($workspaceId !== 3 || $workspaceSide !== "B") {
            return 0;
        }

        $points = 0;
        $lastShape = $this->bga->globals->get(gLastTakenShape);

        if ($lastShape && $lastShape !== $shape) {
            $points = 1;
            $this->notifyScore($playerId, $points);
        }

        return $points;;
    }

    public function scoreUniqueValue(int $playerId, int $illustrationPoints): int
    {
        $workspace = $this->getWorkspace($playerId);
        $workspaceId = (int) $workspace["workspaceId"];
        $workspaceSide = $workspace["workspaceSide"];

        if ($workspaceId !== 1 || $workspaceSide !== "B") {
            return 0;
        }

        $points = 0;
        $uniqueValues = $this->bga->globals->get(gUniqueValues, []);

        if (!in_array($illustrationPoints, $uniqueValues)) {
            $points = 4;
            $this->notifyScore($playerId, $points);

            $uniqueValues[] = $illustrationPoints;
            $this->bga->globals->set(gUniqueValues, $uniqueValues);
        }

        return $points;
    }

    public function scoreRefill(int $playerId): int
    {
        $workspace = $this->getWorkspace($playerId);
        $workspaceId = (int) $workspace["workspaceId"];
        $workspaceSide = $workspace["workspaceSide"];

        if ($workspaceId !== 4 || $workspaceSide !== "B") {
            return 0;
        }

        $points = 0;
        $Inkwells = new Inkwells($this->game);

        if ($Inkwells->mustRefill()) {
            $points = 5;
            $this->notifyScore($playerId, $points);
        }

        return $points;
    }

    public function mayDiscardTechnique(int $playerId): bool
    {
        $workspaceId = $this->getId($playerId);
        $workspaceSide = $this->getSide($playerId);

        if ($workspaceId !== 5 || $workspaceSide !== "B") {
            return false;
        }

        $Techniques = new Techniques($this->game);
        return $Techniques->countCardsInHand($playerId) > 0
            && $this->bga->globals->get(gDiscardCount) < 3;
    }

    public function discardTechnique(int $playerId, int $cardId): int
    {
        if (!$this->mayDiscardTechnique($playerId)) {
            throw new VisibleSystemException(cErrorMessage . "(code 5)");
        }

        $this->bga->globals->inc(gDiscardCount, 1);

        $Techniques = new Techniques($this->game);
        $Techniques->validateInHand($playerId, $cardId);
        $techniqueCard = $Techniques->moveCard($cardId, "box", $playerId);

        $cubeCards = $this->Cubes->getByStorage($playerId, $cardId);
        $cubeCardIds = array_column($cubeCards, "id");
        $cubeCards = $this->Cubes->discard($cubeCardIds);

        $this->bga->notify->all(
            "discardTechnique",
            clienttranslate('${player_name} discards a Technique'),
            [
                "playerId" => $playerId,
                "techniqueCard" => $techniqueCard,
                "cubeCards" => $cubeCards,
            ]
        );

        $points = 3;
        $this->notifyScore($playerId, $points);

        return $points;
    }
}
