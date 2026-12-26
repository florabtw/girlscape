import { getPlayerIcon } from "#data/db";
import type { PlayerRank } from "#types/rank";
import { normalizeRsn } from "#utils/names";

async function apply(ranks: PlayerRank[]) {
  const taken = new Set();

  for (const player of ranks) {
    if (player.summary.rank.current > 5) continue;

    const playerName = normalizeRsn(player.rsn);
    const preferredIcon = await getPlayerIcon(playerName);

    if (!preferredIcon) continue;

    if (!taken.has(preferredIcon)) {
      taken.add(preferredIcon);
      player.summary.rank.icon = preferredIcon;
    }
  }

  return ranks;
}

export default { apply };
