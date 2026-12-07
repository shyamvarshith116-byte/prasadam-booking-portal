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

const TEMPLE_FILES = [
  {
    name: "Sri Venkateswara Swamy Temple",
    slug: "tirupati-venkateswara",
    wikiFile: "File:Tirumala_gopurams.JPG",
  },
  {
    name: "Meenakshi Amman Temple",
    slug: "meenakshi-madurai",
    wikiFile: "File:Meenakshi_Amman_Temple_-_Gateway_Tower,_Madurai.jpg",
  },
  {
    name: "Kashi Vishwanath Temple",
    slug: "kashi-vishwanath",
    wikiFile: "File:Shri_Kashi_Vishwanath_Temple_6.jpg",
  },
  {
    name: "Siddhivinayak Ganapati Temple",
    slug: "siddhivinayak-mumbai",
    wikiFile: "File:Shree_Siddhivinayak_Temple_Mumbai.jpg",
  },
  {
    name: "Jagannath Puri Temple",
    slug: "jagannath-puri",
    wikiFile: "File:Shri_Jagannath_Temple,Puri.jpg",
  },
  {
    name: "Sri Padmanabhaswamy Temple",
    slug: "padmanabhaswamy-trivandrum",
    wikiFile: "File:Sree_Padmanabhaswamy_Temple.JPG",
  },
  {
    name: "Somnath Mahadev Temple",
    slug: "somnath-gujarat",
    wikiFile: "File:Somanath_Temple.jpg",
  },
  {
    name: "Simhachalam Varaha Lakshmi Narasimha Temple",
    slug: "simhachalam-vizag",
    wikiFile: "File:Simhachalam_Temple_in_Visakhapatnam.jpg",
  },
  {
    name: "Sri Chamundeshwari Temple",
    slug: "chamundeshwari-mysuru",
    wikiFile: "File:Chamundeshwari_Temple_Mysore.jpg",
  },
  {
    name: "Sri Harmandir & Durgiana Temple",
    slug: "durgiana-amritsar",
    wikiFile: "File:Durgiana_Temple,_Amritsar.jpg",
  },
];

async function getWikimediaThumbUrl(wikiFile) {
  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    wikiFile
  )}&prop=imageinfo&iiprop=url&iiurlwidth=1000&format=json`;
  const res = await fetch(apiUrl, {
    headers: { "User-Agent": "SmartTemplePrasadamPortal/1.0 (educational project)" },
  });
  const data = await res.json();
  const pages = data?.query?.pages || {};
  const firstPage = Object.values(pages)[0];
  const info = firstPage?.imageinfo?.[0];
  return info?.thumburl || info?.url || null;
}

async function run() {
  for (const item of TEMPLE_FILES) {
    try {
      const thumbUrl = await getWikimediaThumbUrl(item.wikiFile);
      if (!thumbUrl) {
        console.error(`No Wikimedia URL found for ${item.name} (${item.wikiFile})`);
        continue;
      }

      const imgRes = await fetch(thumbUrl, {
        headers: { "User-Agent": "SmartTemplePrasadamPortal/1.0 (educational project)" },
      });
      if (!imgRes.ok) {
        console.error(`Failed downloading ${item.name}: HTTP ${imgRes.status}`);
        continue;
      }

      const buffer = Buffer.from(await imgRes.arrayBuffer());
      const storagePath = `temples/${item.slug}.jpg`;

      const { error: upErr } = await supabase.storage
        .from("temple-media")
        .upload(storagePath, buffer, {
          contentType: "image/jpeg",
          upsert: true,
        });

      if (upErr) {
        console.error(`Upload failed for ${item.name}:`, upErr.message);
        continue;
      }

      const { data: pub } = supabase.storage.from("temple-media").getPublicUrl(storagePath);

      const { error: dbErr } = await supabase
        .from("temples")
        .update({ image_urls: [pub.publicUrl] })
        .eq("name", item.name);

      if (dbErr) {
        console.error(`DB update failed for ${item.name}:`, dbErr.message);
        continue;
      }

      console.log(`✓ Updated original image for: ${item.name}`);
    } catch (err) {
      console.error(`Error processing ${item.name}:`, err.message);
    }
  }
}

run();
