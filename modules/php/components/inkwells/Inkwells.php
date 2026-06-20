<?php

namespace Bga\Games\Inkwell\components\inkwells;

use Bga\GameFramework\Bga;
use Bga\GameFramework\UserException;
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
            if (
                !$this->isEmpty($inkwellId)
            ) {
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

            if ($this->game->getPlayerCount() < $INKWELL["minPlayers"]) {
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

        $round = $this->bga->globals->inc(gRound, 1);

        $this->bga->notify->all(
            "advanceAbbot",
            clienttranslate('The mat is refilled and the Abbot advances one space'),
            [
                "round" => $round,
            ]
        );

        return $this->Techniques->abbotBonus();
    }

    public function take(int $playerId, int $inkwellId, bool $withTechnique = true): ?string
    {
        $cards = $this->Cubes->moveAllCardsInLocation("board", "hand", $inkwellId, $playerId);
        $INKWELL = $this->INKWELLS[$inkwellId];

        $this->bga->notify->all(
            "takeCubes",
            clienttranslate('${player_name} takes all cubes from a ${shapeLabel} inkwell'),
            [
                "i18n" => ["shapeLabel"],
                "playerId" => $playerId,
                "shapeLabel" => $INKWELL["shapeLabel"],
                "cards" => $cards,
                "fromSupply" => false,
            ]
        );

        $this->bga->globals->set(tBlockedTechnique, null);

        $tLastTakenColors = $this->bga->globals->get(tLastTakenColors);

        foreach ($cards as $card) {
            $colorId = (int) $card["type_arg"];
            $tLastTakenColors[] = $colorId;
        }

        $this->bga->globals->set(
            tLastTakenColors,
            array_unique($tLastTakenColors)
        );

        $inkwellShape = $INKWELL["shape"];
        $this->bga->globals->set(gLastTakenShape, $inkwellShape);

        $Workspaces = new Workspaces($this->game);
        $Workspaces->scoreRefill($playerId);
        $Workspaces->scoreLastInkwell($playerId, $inkwellShape);

        if ($inkwellShape === "diamond" && $withTechnique) {
            return $this->Techniques->take($playerId, $inkwellId);
        }

        return null;
    }

    public function isEmpty(int $inkwellId): bool
    {
        $noCubes = $this->Cubes->countCardsInLocation("board", $inkwellId) === 0;

        $noTechnique = $this->INKWELLS[$inkwellId]["shape"] !== "diamond"
            && $this->Techniques->countCardsInLocation("board", $inkwellId) === 0;

        return $noCubes && $noTechnique;;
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
        return $this->Cubes->canTakeCards($playerId, $cardIds);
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

    public function getSelectableInkwells(int $playerId): array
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
        $selectableInkwells = $this->getSelectableInkwells($playerId);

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
