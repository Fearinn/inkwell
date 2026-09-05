<?php

namespace Bga\Games\Inkwell\components\pages;

use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\components\Cards;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Override;

class Pages extends Cards
{
    public readonly array $PAGES;

    public function __construct(Game $game)
    {
        parent::__construct($game, $game->page_cards, "page");
        $this->PAGES = $this->game->PAGES;
    }

    public function setup(): void
    {
        $playerCount = $this->game->getPlayerCount();

        $cards = [
            1 => [],
            2 => [],
            3 => [],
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

        if ($playerCount === 1) {
            foreach ($cards as $level => $levelCards) {
                if ($level === 1) {
                    $this->deck->createCards($levelCards, "board");
                    continue;
                }

                $this->deck->createCards($levelCards, "box");
            }

            return;
        }

        foreach ($cards as $level => $levelCards) {
            $this->deck->createCards($levelCards, "deck-{$level}");
            $this->deck->shuffle("deck-{$level}");
        }

        $players = $this->game->loadPlayersBasicInfos();

        foreach ($players as $playerId => $player) {
            $this->pickCardForLocation("deck-1", "hand", $playerId);
        }

        $this->moveAllCardsInLocation("deck-1", "box");

        foreach ([2, 3] as $level) {
            $this->pickCardsForLocation(6 - $playerCount, "deck-{$level}", "box");
        }
    }

    public function getPlayerPage(int $playerId): ?array
    {
        $cards = $this->getHand($playerId);

        foreach ($cards as $card) {
            $pageId = (int) $card["type_arg"];
            $PAGE = $this->PAGES[$pageId];
            return $PAGE;
        }

        return null;
    }

    private function scoreIllustrations(
        int $playerId,
        array $PAGE,
        array $ignoredSpaces = []
    ): int
    {
        $points = 0;

        $ILLUSTRATIONS = $PAGE["illustrations"];
        $SPACES = $PAGE["spaces"];

        $Cubes = new Cubes($this->game);
        $counts = $Cubes->countByIllustrations($playerId, $PAGE);
        $Workspaces = new Workspaces($this->game);

        foreach ($ILLUSTRATIONS as $illustrationId => $ILLUSTRATION) {
            if (!array_key_exists($illustrationId, $counts)) {
                $counts[$illustrationId] = 0;
            }

            $count = $counts[$illustrationId];

            foreach ($ignoredSpaces as $key => $spaceId) {
                if ($SPACES[$spaceId]["illustrationId"] === $illustrationId) {
                    $count++;

                    unset($ignoredSpaces[$key]);
                }
            }

            if ($ILLUSTRATION["totalCost"] > $count) {
                continue;
            }

            $illustrationPoints = $ILLUSTRATION["points"];

            $Workspaces->scoreUniqueValue($playerId, $illustrationPoints);

            $points += $illustrationPoints;
        }

        $this->bga->notify->all(
            "message",
            clienttranslate('${player_name} scores ${points} point(s) from illustrations'),
            [
                "playerId" => $playerId,
                "points" => $points,
            ]
        );

        $this->bga->playerScore->inc($playerId, $points);
        return $points;
    }

    private function scoreMultiplier(int $playerId): int
    {
        $Cubes = new Cubes($this->game);
        $colorId = $Cubes->getPageMultiplierId($playerId);

        if (!$colorId) {
            return 0;
        }

        $points = $Cubes->countByColorId($colorId, true, "pageAndStorage", $playerId);

        if ($colorId === 6) {
            $points *= 2;
        }

        $this->bga->notify->all(
            "scoreMultiplier",
            clienttranslate('${player_name} scores ${points} point(s) from his Page multiplier'),
            [
                "playerId" => $playerId,
                "points" => $points,
            ]
        );

        $this->bga->playerScore->inc($playerId, $points);
        return $points;
    }


    public function turn(int $playerId, array $ignoredSpaces = []): void
    {
        $PAGE = $this->getPlayerPage($playerId);
        $points = $this->scoreIllustrations($playerId, $PAGE, $ignoredSpaces) +
            $this->scoreMultiplier($playerId);

        $this->bga->notify->all(
            "scorePage",
            "",
            [
                "playerId" => $playerId,
                "points" => $points,
            ]
        );

        $Workspaces = new Workspaces($this->game);
        $Workspaces->score($playerId);

        $Cubes = new Cubes($this->game);
        $Cubes->clearPage($playerId);

        $Techniques = new Techniques($this->game);
        $Techniques->clearWorkspace($playerId);

        $card = $this->moveStrayCard("hand", "discard", $playerId, $playerId);

        $this->bga->notify->all(
            "turnPage",
            clienttranslate('${player_name} turns his Page (${pageLabel})'),
            [
                "i18n" => ["pageLabel"],
                "playerId" => $playerId,
                "pageLabel" => $PAGE["label"],
                "card" => $card,
            ]
        );

        $level = $this->game->incPlayerLevel($playerId);
        $this->moveAllCardsInLocation("deck-{$level}", "board");

        $Workspaces = new Workspaces($this->game);

        if ($Workspaces->getId($playerId) === 5) {
            $this->bga->globals->set(gDiscardCount, 0);
        }
    }

    public function choose(int $playerId, int $cardId): void
    {
        $card = $this->moveCard($cardId, "hand", $playerId);

        $pageId = (int) $card["type_arg"];
        $PAGE = $this->PAGES[$pageId];

        $this->bga->notify->all(
            "choosePage",
            clienttranslate('${player_name} chooses a new Page (${pageLabel})'),
            [
                "i18n" => ["pageLabel"],
                "playerId" => $playerId,
                "pageLabel" => $PAGE["label"],
                "card" => $card,
            ]
        );

        $level = $PAGE["level"];
        $this->moveAllCardsInLocation("board", "deck-{$level}");
    }

    public function chooseBook(int $playerId, int $bookId): void
    {
        $sql = "SELECT {$this->cardFields} FROM {$this->dbTable} WHERE card_type='{$bookId}'";
        $cards = (array) $this->game->getCollectionFromDB($sql);

        $firstCard = null;

        foreach ($cards as $cardId => $card) {
            $pageId = (int) $card["type_arg"];
            $PAGE = $this->PAGES[$pageId];
            $pageLevel = (int) $PAGE["level"];

            if ($pageLevel === 1) {
                $firstCard = $this->moveCard($cardId, "hand", $playerId);
                continue;
            }

            $this->moveCard($cardId, "solo", $pageLevel);
        }

        $this->moveAllCardsInLocation("board", "box");

        $this->bga->notify->all(
            "chooseBook",
            clienttranslate('${player_name} chooses ${bookLabel} as his set of pages'),
            [
                "i18n" => ["bookLabel"],
                "playerId" => $playerId,
                "bookLabel" => $PAGE["bookLabel"],
                "card" => $firstCard,
            ]
        );
    }

    #[Override]
    public function getPublicCards(
        bool $includeKeys = false,
        array $locations = ["board", "discard", "hand", "deck-2", "deck-3"]
    ): array {
        return parent::getPublicCards($includeKeys, $locations);
    }

    public function getGamedatatas(): array
    {
        return [
            "PAGES" => $this->PAGES,
            "publicPageCards" => $this->getPublicCards(),
        ];
    }
}
