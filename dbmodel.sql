-- ------
-- BGA framework: Gregory Isabelli & Emmanuel Colin & BoardGameArena
-- Inkwell implementation : © Matheus Gomes matheusgomesforwork@gmail.com
-- 
-- This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
-- See http://en.boardgamearena.com/#!doc/Studio for more information.
-- -----
CREATE TABLE IF NOT EXISTS `page` (
    `card_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `card_type` VARCHAR(16) NOT NULL,
    `card_type_arg` INT NOT NULL,
    `card_location` VARCHAR(16) NOT NULL,
    `card_location_arg` INT NOT NULL,
    PRIMARY KEY (`card_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 AUTO_INCREMENT = 1;
CREATE TABLE IF NOT EXISTS `cube` (
    `card_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `card_type` VARCHAR(16) NOT NULL,
    `card_type_arg` INT NOT NULL,
    `card_location` VARCHAR(16) NOT NULL,
    `card_location_arg` INT NOT NULL,
    `spaceId` TINYINT NOT NULL DEFAULT 0,
    `storageId` TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (`card_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 AUTO_INCREMENT = 1;
CREATE TABLE IF NOT EXISTS `technique` (
    `card_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `card_type` VARCHAR(16) NOT NULL,
    `card_type_arg` INT NOT NULL,
    `card_location` VARCHAR(16) NOT NULL,
    `card_location_arg` INT NOT NULL,
    `uses` TINYINT NOT NULL DEFAULT 0,
    `flipped` TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (`card_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 AUTO_INCREMENT = 1;
CREATE TABLE IF NOT EXISTS `dice` (
    `card_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `card_type` VARCHAR(16) NOT NULL,
    `card_type_arg` INT NOT NULL,
    `card_location` VARCHAR(16) NOT NULL,
    `card_location_arg` INT NOT NULL,
    `face` TINYINT NOT NULL DEFAULT 6,
    PRIMARY KEY (`card_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 AUTO_INCREMENT = 1;
ALTER TABLE `player`
ADD `workspaceId` TINYINT;
ALTER TABLE `player`
ADD `workspaceSide` VARCHAR(1) NOT NULL DEFAULT "A";
ALTER TABLE `player`
ADD `level` TINYINT NOT NULL DEFAULT 1;