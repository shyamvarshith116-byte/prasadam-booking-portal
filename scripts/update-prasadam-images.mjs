import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const PRASADAM_IMAGE_MAP = [
  { slug: "tirupati-laddu", wikiFile: "File:A_Tirupathi_laddu.jpg", matchNames: ["Srivari Laddu (Single)", "Simhachalam Laddu"] },
  { slug: "medu-vada", wikiFile: "File:Medu_Vada.JPG", matchNames: ["Vada Prasadam"] },
  { slug: "pulihora", wikiFile: "File:Andhra_Pulihora.jpg", matchNames: ["Pulihora Packet", "Puliyogare Pack"] },
  { slug: "sakkarai-pongal", wikiFile: "File:Sakkarai_pongal_in_banana_leaf.jpg", matchNames: ["Sakkarai Pongal", "Chakkara Pongali"] },
  { slug: "kanika", wikiFile: "File:Saffron_Rice_Or_Basmati_Rice_Kesari_Bath_-_higher_resolution.jpg", matchNames: ["Kanika Sweet Rice"] },
  { slug: "panchamirtham", wikiFile: "File:Palani_temple_prasadham_panchamirtham.jpg", matchNames: ["Panchamirtham Cup"] },
  { slug: "bilva-panchamrit", wikiFile: "File:Bael_(Aegle_marmelos)_leaf.jpg", matchNames: ["Bilva & Panchamrit Pack"] },
  { slug: "dry-fruit-mishri", wikiFile: "File:Fancy_raw_mixed_nuts_macro.jpg", matchNames: ["Dry Fruit Mishri Pack"] },
  { slug: "ven-pongal", wikiFile: "File:Venpongal.jpg", matchNames: ["Ven Pongal"] },
  { slug: "peda", wikiFile: "File:Kesar_Peda.jpg", matchNames: ["Kashi Peda Box"] },
  { slug: "mawa-modak", wikiFile: "File:Modak_mithai.jpg", matchNames: ["Mawa Modak Box"] },
  { slug: "besan-laddu", wikiFile: "File:Besan_ke_laddoo_Indian_festivals_hero.JPG", matchNames: ["Besan Laddu Box"] },
  { slug: "churma-laddu", wikiFile: "File:Choorma_ladoo.jpg", matchNames: ["Churma Laddu Box"] },
  { slug: "ukadiche-modak", wikiFile: "File:Ukadiche_Modak_(Rice).jpg", matchNames: ["Ukadiche Modak (5 pcs)"] },
  { slug: "motichoor-laddu", wikiFile: "File:Motichoor_ladoo.JPG", matchNames: ["Motichoor Laddu (2 pcs)"] },
  { slug: "khaja", wikiFile: "File:Khaja_Sweet_from_Puri,_Odisha.jpg", matchNames: ["Khaja Mahaprasad Box"] },
  { slug: "kheer", wikiFile: "File:Kheer_sweet_dish.jpg", matchNames: ["Kheeri Prasad", "Kheer Bowl"] },
  { slug: "payasam", wikiFile: "File:Paal_payasam.JPG", matchNames: ["Palpayasam Cup", "Aravana Payasam Tin"] },
  { slug: "unniyappam", wikiFile: "File:Unniyappam.jpg", matchNames: ["Unniyappam Pack (6 pcs)"] },
  { slug: "mysore-pak", wikiFile: "File:Mysore_pak.jpg", matchNames: ["Mysore Pak Prasad Box"] },
  { slug: "dry-fruit-magaj", wikiFile: "File:Mohanthal1.jpg", matchNames: ["Dry Fruit Magaj Pack"] },
  { slug: "curd-rice", wikiFile: "File:Curd_Rice.jpg", matchNames: ["Daddojanam"] },
  { slug: "holige", wikiFile: "File:Obbattu.jpg", matchNames: ["Kayi Holige (2 pcs)"] },
  { slug: "kada-prasad", wikiFile: "File:Kada_Prasad_Gurudwara.jpg", matchNames: ["Kada Prasad Box"] },
  { slug: "pinni", wikiFile: "File:PINNI.jpg", matchNames: ["Pinni Prasad (4 pcs)"] },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWikimediaThumbUrlsBatch(wikiFiles) {
  const titles = wikiFiles.join("|");
  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    titles
  )}&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json`;
  const res = await fetch(apiUrl, {
    headers: { "User-Agent": "SmartTemplePrasadamPortal/1.0 (educational project)" },
  });
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  const map = new Map();
  for (const p of pages) {
    const info = p?.imageinfo?.[0];
    if (p?.title && (info?.thumburl || info?.url)) {
      map.set(p.title.replace(/ /g, "_"), info.thumburl || info.url);
    }
  }
  return map;
}

async function run() {
  let updatedCount = 0;

  // Check which items are missing an image or don't yet have their mapped slug image
  const { data: existingRows, error: fetchErr } = await supabase
    .from("prasadam_items")
    .select("name, image_url");

  if (fetchErr) {
    console.error("Failed to fetch prasadam_items:", fetchErr.message);
    process.exit(1);
  }

  const imageByName = new Map((existingRows || []).map((r) => [r.name, r.image_url || ""]));

  const pendingEntries = PRASADAM_IMAGE_MAP.filter((e) => {
    const expectedSuffix = `/prasadam/${e.slug}.jpg`;
    return e.matchNames.some((n) => {
      if (!imageByName.has(n)) return false;
      const baseUrl = imageByName.get(n).split("?")[0];
      return !baseUrl.endsWith(expectedSuffix);
    });
  });

  if (pendingEntries.length === 0) {
    console.log("All prasadam items already have their mapped images!");
    return;
  }

  for (const entry of pendingEntries) {
    try {
      const fileName = entry.wikiFile.replace(/^File:/, "");
      const thumbUrl = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
        fileName
      )}?width=800`;

      await sleep(1500);
      const imgRes = await fetch(thumbUrl, {
        headers: { "User-Agent": "SmartTemplePrasadamPortal/1.0 (educational project)" },
      });
      if (!imgRes.ok) {
        console.error(`Download failed for ${entry.wikiFile}: HTTP ${imgRes.status}`);
        continue;
      }

      const buffer = Buffer.from(await imgRes.arrayBuffer());
      const storagePath = `prasadam/${entry.slug}.jpg`;

      const { error: upErr } = await supabase.storage
        .from("temple-media")
        .upload(storagePath, buffer, {
          contentType: "image/jpeg",
          upsert: true,
        });

      if (upErr) {
        console.error(`Upload failed for ${entry.slug}:`, upErr.message);
        continue;
      }

      const { data: pub } = supabase.storage.from("temple-media").getPublicUrl(storagePath);

      const { error: dbErr, count } = await supabase
        .from("prasadam_items")
        .update({ image_url: pub.publicUrl }, { count: "exact" })
        .in("name", entry.matchNames);

      if (dbErr) {
        console.error(`DB update failed for ${entry.slug}:`, dbErr.message);
        continue;
      }

      updatedCount += count ?? 0;
      console.log(`✓ ${entry.slug} -> updated ${count ?? 0} prasadam item(s)`);
    } catch (err) {
      console.error(`Error on ${entry.slug}:`, err.message);
    }
  }

  console.log(`\nDone! Updated ${updatedCount} remaining prasadam items.`);
}

run();
