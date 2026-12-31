import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function getAdmin(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export interface GiftBoxRow {
  id: string;
  slug: string;
  receipt_no: string;
  occasion: string;
  to_name: string;
  from_name: string;
  paper_style: string;
  tape_style: string;
  wax_seal: string;
  lock_mode: string;
  passkey_hash: string | null;
  passkey_hint: string;
  creator_token_hash: string;
  lifecycle_mode: string;
  unlock_at: string | null;
  allow_early_with_key: boolean;
  status: string;
  first_opened_at: string | null;
  burn_expires_at: string | null;
  open_count: number;
  payload: unknown;
  item_count: number;
  created_at: string;
  expires_at: string | null;
}

export async function loadBoxBySlug(slug: string): Promise<GiftBoxRow | null> {
  const admin = getAdmin();
  const { data, error } = await admin
    .from("gift_boxes")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data as GiftBoxRow) ?? null;
}

export async function purgeBox(box: GiftBoxRow): Promise<void> {
  const admin = getAdmin();
  const { data: assets } = await admin
    .from("box_media_assets")
    .select("storage_path")
    .eq("box_id", box.id);
  const paths = (assets ?? []).map((a: { storage_path: string }) => a.storage_path);
  if (paths.length > 0) {
    await admin.storage.from("box-media").remove(paths);
  }
  await admin.from("box_media_assets").delete().eq("box_id", box.id);
  await admin
    .from("gift_boxes")
    .update({ payload: {}, status: "burned", burn_expires_at: null })
    .eq("id", box.id);
}

export function isBurnExpired(box: GiftBoxRow): boolean {
  return (
    box.status === "burning" &&
    box.burn_expires_at !== null &&
    Date.now() > new Date(box.burn_expires_at).getTime()
  );
}
