<?php

namespace Bga\Games\Inkwell\components\inkwells;

use Bga\GameFramework\Bga;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;

class Inkwells
{
    protected readonly Game $game;
    protected readonly Bga $bga;
    protected readonly array $INKWELLS;
    protected readonly Cubes $Cubes;
    protected readonly Techniques $Techniques;

    public function __construct(Game $game)
    {
        $this->game = $game;
        $this->bga = $this->game->bga;

        $this->INKWELLS = $this->game->INKWELLS;
        $this->Cubes = new Cubes($this->game);
        $this->Techniques = new Techniques($this->game);
    }

    public function mustRefill(): bool
    {
        $inkwellIds = $this->getNonEmpty();

        return !array_all(
            ["diamond", "circle", "star"],
            function ($shape) use ($inkwellIds) {
                return array_any(
                    $inkwellIds,
                    function ($inkwellId) use ($shape) {
                        $INKWELL = $this->INKWELLS[$inkwellId];
                        return $shape === $INKWELL["shape"];
                    }
                );
            }
        );
    }

    public function refill(): ?string
    {
        if (!$this->mustRefill()) {
            return null;
        }

        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if ($this->game->getPlayerCount() < $INKWELL["minPlayers"]) {
                continue;
            }

            if (!$this->isEmpty($inkwellId)) {
                $cubeCards = $this->Cubes->pickCardsForLocation(1, "deck", "board", $inkwellId);

                $this->bga->notify->all(
                    "refillInkwell",
                    "",
                    [
                        "cards" => $cubeCards,
                    ]
                );

                continue;
            }

            $shape = $INKWELL["shape"];
            $techniqueCard = $shape === "diamond"
                ? $this->Techniques->pickCardForLocation("deck", "board", $inkwellId) : null;

            if ($techniqueCard) {
                $this->bga->notify->all(
                    "refillTechnique",
                    "",
                    [
                        "card" => $techniqueCard,
                    ]
                );
            }

            $cubeCards = $this->Cubes->pickCardsForLocation(
                $INKWELL["cubeAmount"],
                $shape === "star" ? "goldSupply" : "deck",
                "board",
                $inkwellId
            );

            $this->bga->notify->all(
                "refillInkwell",
                "",
                [
                    "cards" => $cubeCards,
                ]
            );
        }

        $this->bga->notify->all(
            "message",
            clienttranslate('The mat is refilled')
        );

        $this->game->advanceAbbot();
        return $this->Techniques->abbotBonus();
    }

    public function take(int $playerId, int $inkwellId, bool $withTechnique = true): ?string
    {
        $cards = $this->Cubes->moveAllCardsInLocation("board", "hand", $inkwellId, $playerId);

        $nbr = count($cards);
        $INKWELL = $this->INKWELLS[$inkwellId];

        $this->bga->notify->all(
            "takeCubes",
            clienttranslate('${player_name} takes ${nbr} cubes from a ${shapeLabel} inkwell'),
            [
                "i18n" => ["shapeLabel"],
                "playerId" => $playerId,
                "shapeLabel" => $INKWELL["shapeLabel"],
                "cards" => $cards,
                "nbr" => $nbr,
                "fromSupply" => false,
            ]
        );

        $tLastTakenColors = $this->bga->globals->get(tLastTakenColors);

        foreach ($cards as $card) {
            $colorId = (int) $card["type_arg"];
            $tLastTakenColors[] = $colorId;
        }

        $this->bga->globals->set(
            tLastTakenColors,
            array_unique($tLastTakenColors)
        );

        $shape = $INKWELL["shape"];
        $Workspaces = new Workspaces($this->game);
        $Workspaces->scoreLastShape($playerId, $shape);

        $this->bga->globals->set(tBlockedTechnique, null);
        $this->bga->globals->set(gLastTakenShape, $shape);
        $this->bga->playerStats->inc(sCubesTaken, $nbr, $playerId);

        $nextState = null;

        if ($shape === "diamond" && $withTechnique) {
            $nextState = $this->Techniques->take($playerId, $inkwellId);
        }

        $Workspaces->scoreRefill($playerId);
        return $nextState;
    }

    public function isEmpty(int $inkwellId): bool
    {
        $noCubes = $this->Cubes->countCardsInLocation("board", $inkwellId) === 0;

        $noTechnique = $this->INKWELLS[$inkwellId]["shape"] !== "diamond"
            || $this->Techniques->countCardsInLocation("board", $inkwellId) === 0;

        return $noCubes && $noTechnique;
    }

    private function getNonEmpty(): array
    {
        $inkwellIds = [];

        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if (!$this->isEmpty($inkwellId)) {
                $inkwellIds[] = $inkwellId;
            }
        }

        return $inkwellIds;
    }

    private function canTakeCubes(int $playerId, int $inkwellId): bool
    {
        $cards = $this->Cubes->getCardsInLocation("board", $inkwellId, true);
        $cardIds = array_keys($cards);

        if ($this->Cubes->canTakeCards($playerId, $cardIds, $inkwellId)) {
            return true;
        }

        return $this->Cubes->canTakeCardsWithExchange($playerId, $cardIds, $inkwellId);
    }

    private function canTakeTechnique(int $playerId, int $inkwellId): bool
    {
        if ($this->Techniques->canIgnoreTechnique($playerId)) {
            return true;
        }

        if (
            $this->INKWELLS[$inkwellId]["shape"] === "diamond"
            && $this->Techniques->countCardsInHand($playerId) === 2
        ) {
            return false;
        }

        return true;
    }

    public function getSelectable(int $playerId): array
    {
        $inkwellIds = $this->getNonEmpty();

        $selectableInkwells = array_filter(
            $inkwellIds,
            function ($inkwellId) use ($playerId) {
                return $this->canTakeTechnique($playerId, $inkwellId)
                    && $this->canTakeCubes($playerId, $inkwellId);
            }
        );

        return array_values($selectableInkwells);
    }

    public function canTakeShape(int $playerId, string $shape): bool
    {
        $selectableInkwells = $this->getSelectable($playerId);

        return array_any($selectableInkwells, function ($inkwellId) use ($shape) {
            return $this->INKWELLS[$inkwellId]["shape"] === $shape;
        });
    }

    public function canTakeColor(int $playerId, int $colorId): bool
    {
        $inkwellIds = $this->getNonEmpty();

        return array_any($inkwellIds, function ($inkwellId) use ($colorId) {
            return !!$this->Cubes->getByColor($colorId, "board", $inkwellId);
        });
    }
}
