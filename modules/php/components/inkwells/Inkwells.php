<?php

namespace Bga\Games\Inkwell\components\inkwells;

use Bga\GameFramework\Bga;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;

class Inkwells
{
    protected readonly Game $game;
    protected readonly Bga $bga;
    protected readonly array $INKWELLS;
    protected readonly Cubes $Cubes;

    public function __construct(Game $game)
    {
        $this->game = $game;
        $this->bga = $this->game->bga;

        $this->INKWELLS = $this->game->INKWELLS;
        $this->Cubes = new Cubes($this->game);
    }

    public function take(int $playerId, int $inkwellId): void
    {
        $cards = $this->Cubes->moveAllCardsInLocation("board", "hand", $inkwellId, $playerId);
        $INKWELL = $this->INKWELLS[$inkwellId];

        $this->bga->notify->all(
            "takeInkwell",
            clienttranslate('${player_name} takes all cubes from a ${shapeLabel} inkwell'),
            [
                "i18n" => ["shapeLabel"],
                "playerId" => $playerId,
                "shapeLabel" => $INKWELL["shapeLabel"],
                "cards" => $cards,
            ]
        );
    }

    public function getNonEmptyIds(): array
    {
        $inkwellIds = [];

        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if ($this->Cubes->countCardsInLocation("board", $inkwellId) > 0) {
                $inkwellIds[] = $inkwellId;
            }
        }

        return $inkwellIds;
    }
}
