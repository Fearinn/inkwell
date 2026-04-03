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

    public function setup(): void {}
}
