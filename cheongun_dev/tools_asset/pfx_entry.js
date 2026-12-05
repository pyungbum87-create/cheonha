import { play, unlockAudio, volume, muted, preload } from "plinkfx/core";
import { swordHit, hitHeavy, swing, whoosh, hurt, warning, explosionDistant, explosion, summon, crit, bodyFall, levelUp, success, victory, gameOver, bossIntro, toggleOn, tap, coinBag, questNew, block } from "plinkfx/sounds";
const S = { "sword-hit": swordHit, "hit-heavy": hitHeavy, swing, whoosh, hurt, warning, "explosion-distant": explosionDistant, explosion, summon, crit, "body-fall": bodyFall, "level-up": levelUp, success, victory, "game-over": gameOver, "boss-intro": bossIntro, "toggle-on": toggleOn, tap, "coin-bag": coinBag, "quest-new": questNew, block };
window.PFX = { play, unlockAudio, volume, muted, preload, S };
