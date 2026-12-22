import { fileStorage } from "./file";
import { supabaseStorage } from "./supabase";
import type { Storage } from "./types";

let instance: Storage | null = null;
/** Supabase when its keys are set, otherwise JSON files under data/. */
export function storage(): Storage {
  const { SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;
  return (instance ??= SUPABASE_URL && SUPABASE_SERVICE_KEY ? supabaseStorage(SUPABASE_URL, SUPABASE_SERVICE_KEY) : fileStorage);
}
