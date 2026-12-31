import { z } from "zod";

export type OccasionMode = "nye" | "mom" | "bestie" | "classic";
export type LockMode = "none" | "passkey" | "name_match";
export type LifecycleMode = "keepsake" | "ephemeral" | "midnight";

export interface LetterItem {
  paper: "cream" | "ruled" | "grid" | "airmail" | "gold";
  ink: string;
  text: string;
  postmark: boolean;
}

export interface StickerItem {
  id: string;
  source: "drawn" | "iconify" | "klipy" | "upload";
  finish: "gloss" | "holo" | "matte";
  strokes?: [number, number, number[]][];
  svgMarkup?: string;
  storagePath?: string;
  signedUrl?: string;
  label?: string;
}

export interface TuneOrTrackItem {
  mode: "song" | "musicbox";
  cassetteColor: string;
  dedication: string;
  song?: {
    source: "itunes" | "audius" | "deezer";
    title: string;
    artist: string;
    album?: string;
    coverUrl?: string;
    audioUrl: string;
    externalUrl?: string;
  };
  notes?: { col: number; row: number }[];
}

export interface StitchItem {
  gridSize: 16;
  emojiSource?: string;
  motifName?: string;
  cells: [number, number, string][];
}

export interface KeychainItem {
  charmTint: string;
  engraving: {
    mode: "text" | "draw";
    text?: string;
    paths?: string[];
  };
}

export interface MediaKeepsakeItem {
  id: string;
  kind: "photo" | "vector" | "audio";
  frame: "polaroid" | "film" | "postcard" | "vintage";
  caption: string;
  dateLabel?: string;
  storagePath?: string;
  signedUrl?: string;
  svgMarkup?: string;
}

export interface SealConfig {
  paper: "sage" | "blush" | "cream" | "ice" | "kraft" | "navy";
  tape: "rosewood" | "petal" | "kraft" | "slate" | "charcoal" | "champagne" | "gingham";
  wax: "LOVE ♥" | "FOR YOU" | "BESTIE" | "MOM" | "✦" | "NYE ★" | "2027";
}

export interface BoxPayload {
  letter: LetterItem | null;
  stickers: StickerItem[];
  stitch: StitchItem | null;
  tune: TuneOrTrackItem | null;
  keychain: KeychainItem | null;
  media: MediaKeepsakeItem[];
}

export interface BoxDraft extends BoxPayload {
  toName: string;
  fromName: string;
  occasion: OccasionMode;
  seal: SealConfig;
  updatedAt: number;
}

export function emptyDraft(): BoxDraft {
  return {
    toName: "",
    fromName: "",
    occasion: "nye",
    seal: { paper: "cream", tape: "petal", wax: "LOVE ♥" },
    letter: null,
    stickers: [],
    stitch: null,
    tune: null,
    keychain: null,
    media: [],
    updatedAt: Date.now(),
  };
}

export function draftItemCount(d: BoxPayload): number {
  return (
    (d.letter ? 1 : 0) +
    d.stickers.length +
    (d.stitch ? 1 : 0) +
    (d.tune ? 1 : 0) +
    (d.keychain ? 1 : 0) +
    d.media.length
  );
}

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const letterSchema = z.object({
  paper: z.enum(["cream", "ruled", "grid", "airmail", "gold"]),
  ink: hexColor,
  text: z.string().max(4000),
  postmark: z.boolean(),
});

export const stickerSchema = z.object({
  id: z.string().min(1).max(64),
  source: z.enum(["drawn", "iconify", "klipy", "upload"]),
  finish: z.enum(["gloss", "holo", "matte"]),
  strokes: z
    .array(z.tuple([z.number().int().min(0).max(7), z.number().int().min(0).max(2), z.array(z.number()).max(4000)]))
    .max(200)
    .optional(),
  svgMarkup: z.string().max(200_000).optional(),
  label: z.string().max(60).optional(),
});

export const tuneSchema = z.object({
  mode: z.enum(["song", "musicbox"]),
  cassetteColor: z.string().max(32),
  dedication: z.string().max(200),
  song: z
    .object({
      source: z.enum(["itunes", "audius", "deezer"]),
      title: z.string().max(200),
      artist: z.string().max(200),
      album: z.string().max(200).optional(),
      coverUrl: z.string().url().max(500).optional(),
      audioUrl: z.string().url().max(500),
      externalUrl: z.string().url().max(500).optional(),
    })
    .optional(),
  notes: z
    .array(z.object({ col: z.number().int().min(0).max(15), row: z.number().int().min(0).max(5) }))
    .max(96)
    .optional(),
});

export const stitchSchema = z.object({
  gridSize: z.literal(16),
  emojiSource: z.string().max(16).optional(),
  motifName: z.string().max(40).optional(),
  cells: z.array(z.tuple([z.number().int().min(0).max(15), z.number().int().min(0).max(15), hexColor])).max(256),
});

export const keychainSchema = z.object({
  charmTint: hexColor,
  engraving: z.object({
    mode: z.enum(["text", "draw"]),
    text: z.string().max(12).optional(),
    paths: z.array(z.string().max(6000)).max(60).optional(),
  }),
});

export const mediaSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(["photo", "vector", "audio"]),
  frame: z.enum(["polaroid", "film", "postcard", "vintage"]),
  caption: z.string().max(120),
  dateLabel: z.string().max(24).optional(),
  svgMarkup: z.string().max(200_000).optional(),
});

export const payloadSchema = z.object({
  letter: letterSchema.nullable(),
  stickers: z.array(stickerSchema).max(6),
  stitch: stitchSchema.nullable(),
  tune: tuneSchema.nullable(),
  keychain: keychainSchema.nullable(),
  media: z.array(mediaSchema).max(5),
});

export const createBoxSchema = z
  .object({
    toName: z.string().trim().min(1).max(40),
    fromName: z.string().trim().max(40).default(""),
    occasion: z.enum(["nye", "mom", "bestie", "classic"]),
    paperStyle: z.enum(["sage", "blush", "cream", "ice", "kraft", "navy"]),
    tapeStyle: z.enum(["rosewood", "petal", "kraft", "slate", "charcoal", "champagne", "gingham"]),
    waxSeal: z.enum(["LOVE ♥", "FOR YOU", "BESTIE", "MOM", "✦", "NYE ★", "2027"]),
    lockMode: z.enum(["none", "passkey", "name_match"]),
    passkey: z.string().max(64).optional(),
    passkeyHint: z.string().max(120).default(""),
    lifecycleMode: z.enum(["keepsake", "ephemeral", "midnight"]),
    unlockAt: z.string().datetime({ offset: true }).optional(),
    allowEarlyWithKey: z.boolean().default(false),
    payload: payloadSchema,
  })
  .superRefine((v, ctx) => {
    if (v.lockMode === "passkey" && (!v.passkey || v.passkey.trim().length < 2)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "a secret passkey is needed for this lock" });
    }
    if (v.lifecycleMode === "midnight") {
      if (!v.unlockAt) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "midnight boxes need an unlock time" });
      } else if (new Date(v.unlockAt).getTime() <= Date.now()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "unlock time must be in the future" });
      }
    }
    if (draftItemCount(v.payload) < 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "pack at least one keepsake first" });
    }
  });

export type CreateBoxInput = z.infer<typeof createBoxSchema>;

export interface NormalizedTrack {
  source: "itunes" | "audius" | "deezer";
  id: string;
  title: string;
  artist: string;
  album?: string;
  coverUrl?: string;
  audioUrl: string;
  durationSec?: number;
  externalUrl?: string;
}

export interface BoxMeta {
  status: "sealed" | "burning" | "burned";
  toName: string;
  fromName: string;
  occasion: OccasionMode;
  paperStyle: string;
  tapeStyle: string;
  waxSeal: string;
  lockMode: LockMode;
  passkeyHint: string;
  lifecycleMode: LifecycleMode;
  unlockAt: string | null;
  allowEarlyWithKey: boolean;
  itemCount: number;
}

export interface UnlockResult {
  payload: BoxPayload;
  toName: string;
  fromName: string;
  occasion: OccasionMode;
  lifecycleMode: LifecycleMode;
  status: "sealed" | "burning";
  burnExpiresAt: string | null;
  unlockSessionToken: string;
}

export const MAX_BOX_MEDIA_BYTES = Math.floor(3.8 * 1024 * 1024); // fits cleanly under Vercel 4.5 MB function payload limit
