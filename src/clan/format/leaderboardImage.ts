import Canvas from "@napi-rs/canvas";
import { AttachmentBuilder } from "discord.js";
import { getIconPath } from "#utils/icon.js";
import type { PlayerRank } from "#types/rank";

const WIDTH = 800;

const TITLE_HEIGHT = 48;
const TITLE_LINE_HEIGHT = 60;

const HEADER_HEIGHT = 32;
const HEADER_LINE_HEIGHT = 40;

const TEXT_HEIGHT = 24;
const TEXT_LINE_HEIGHT = 36;

const PADDING_IN = 60;
const PADDING_X_OUT = 90;
const PADDING_Y_OUT = 60;

async function renderBackground(canvas: Canvas.Canvas) {
  const context = canvas.getContext("2d");

  context.fillStyle = "#966FD6";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const radiantImage = await Canvas.loadImage("./src/images/radiant.png");
  context.drawImage(radiantImage, 60, 15, 80, 160);

  const fashionImage = await Canvas.loadImage("./src/images/fashion.png");
  context.drawImage(fashionImage, PADDING_X_OUT + WIDTH - 50, 15, 80, 160);
}

function renderTitle(canvas: Canvas.Canvas) {
  const context = canvas.getContext("2d");

  context.font = `bold ${TITLE_HEIGHT}px DejaVu Sans Mono`;
  context.fillStyle = "white";

  const title = "GIRLSCAPE LEADERBOARD";
  const textWidth = context.measureText(title).width;

  // PADDING_X_OUT + textWidth / 2,
  context.fillText(
    title,
    PADDING_X_OUT + WIDTH / 2 - textWidth / 2,
    PADDING_Y_OUT + TITLE_HEIGHT,
  );
}

interface ColumnDef {
  align: "left" | "right";
  icon?: (player: PlayerRank) => {
    path: string;
    width: number;
    height: number;
  };
  header: string;
  value: (player: PlayerRank) => string;
  width: (w: number) => number;
}

const columns: ColumnDef[] = [
  {
    before: (player, rank) => `${rank}`.padStart(2),
    align: "left",
    header: "Player",
    value: (player) => player.rsn,
    width: (w) => w * 0.25,
  },
  {
    align: "right",
    header: "Tier",
    icon: (player) => ({
      path: getIconPath(player.summary.rank.icon),
      width: 24,
      height: 24,
    }),
    value: (player) =>
      String("").padStart(4).padStart(12, "·"),
    width: (w) => w * 0.25,
  },
  {
    align: "right",
    header: "Points",
    value: (player) =>
      String(player.summary.points || "—")
        .padStart(4)
        .padStart(12, "·"),
    width: (w) => w * 0.25,
  },
  {
    align: "right",
    header: "EHP/EHB",
    value: (player) =>
      String(player.summary.progress || "—")
        .padStart(6)
        .padStart(12, "·"),
    width: (w) => w * 0.25,
  },
];

interface TextAlignParams {
  align: "left" | "center" | "right";
  end: number;
  start: number;
  textWidth: number;
}

function textAlign({ align, end, start, textWidth }: TextAlignParams): number {
  if (align === "left") {
    return start;
  } else if (align === "center") {
    return start + (end - start) / 2 - textWidth / 2;
  } else /* align right */ {
    return end - textWidth;
  }
}

async function renderBoard(canvas: Canvas.Canvas, players: PlayerRank[]) {
  const context = canvas.getContext("2d");

  context.font = `${TEXT_HEIGHT}px DejaVu Sans Mono`;
  context.fillStyle = "white";

  const xStart = PADDING_X_OUT;
  const yStart = PADDING_Y_OUT + TITLE_LINE_HEIGHT + PADDING_IN;

  let columnXStart = xStart;
  for (let i = 0; i < columns.length; i++) {
    const column = columns[i]!;
    const columnWidth = column.width(WIDTH);
    let columnXEnd = columnXStart + columnWidth;

    // Header
    context.font = `bold ${HEADER_HEIGHT}px DejaVu Sans Mono`;
    const headerWidth = context.measureText(column.header).width;
    const headerX = textAlign({
      textWidth: headerWidth,
      align: column.align,
      start: columnXStart,
      end: columnXEnd,
    });
    const headerY = yStart + HEADER_HEIGHT;
    context.fillText(column.header, headerX, headerY);

    // Players
    context.font = `${TEXT_HEIGHT}px DejaVu Sans Mono`;
    for (let j = 0; j < players.length; j++) {
      const player = players[j]!;

      const y = yStart + HEADER_LINE_HEIGHT + (j + 1) * TEXT_LINE_HEIGHT;

      const before = "before" in column && column.before(player, j+1);
      if (before) {
        const textWidth = context.measureText(before).width;
        context.fillText(before, columnXStart - textWidth - 8, y);
      }

      const icon = "icon" in column && column.icon(player);
      if (icon) {
        const image = await Canvas.loadImage(icon.path);
        context.drawImage(
          image,
          columnXEnd - icon.width,
          y - icon.height + 4,
          icon.width,
          icon.height,
        );
      }

      const text = column.value(player, j);
      const textWidth = context.measureText(text).width;
      const x = textAlign({
        textWidth,
        align: column.align,
        start: columnXStart,
        end: columnXEnd,
      });

      context.fillText(text, x, y);
    }

    // increment x
    columnXStart = columnXEnd;
  }
}

export default async function leaderboardImage(players: PlayerRank[]) {
  const maxHeight =
    PADDING_Y_OUT +
    TITLE_LINE_HEIGHT +
    PADDING_IN +
    HEADER_LINE_HEIGHT + // Table Header
    players.length * TEXT_LINE_HEIGHT + // Players
    PADDING_Y_OUT;

  const canvas = Canvas.createCanvas(PADDING_X_OUT * 2 + WIDTH, maxHeight);

  await renderBackground(canvas);
  renderTitle(canvas);
  await renderBoard(canvas, players);

  const attachment = new AttachmentBuilder(await canvas.encode("png"), {
    name: "leaderboard.png",
  });

  return attachment;
}
