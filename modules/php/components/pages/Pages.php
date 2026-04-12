<?php

namespace Bga\Games\Inkwell\components\pages;

use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\components\Cards;

class Pages extends Cards
{
    protected readonly Game $game;
    protected readonly array $PAGES;

    public function __construct(Game $game)
    {
        parent::__construct($game, $game->page_cards, "page");
        $this->PAGES = $this->game->PAGES;
    }

    public function setup(): void
    {
        $cards = [
            1 => [],
            2 => [],
            3 => []
        ];

        foreach ($this->PAGES as $pageId => $PAGE) {
            $card = [
                "type" => (string) $PAGE["type"],
                "type_arg" => $pageId,
                "nbr" => 1
            ];

            $level = $PAGE["level"];
            $cards[$level][] = $card;
        }

        foreach ($cards as $level => $levelCards) {
            $this->deck->createCards($levelCards, "deck_{$level}");
            $this->deck->shuffle("deck_{$level}");
        }

        $players = $this->game->loadPlayersBasicInfos();
        foreach ($players as $playerId => $player) {
            $this->deck->pickCard("deck_1", $playerId);
        }
    }

    protected function castCard(?array &$card): void
    {
        if (!$card) {
            return;
        }

        parent::castCard($card);
        $card["type"] = isset($card["type"]) ? (int) $card["type"] : null;
    }
}
