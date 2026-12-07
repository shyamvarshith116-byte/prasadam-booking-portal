import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

// Load .env.local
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

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const TEMPLES_DATA = [
  {
    name: "Sri Venkateswara Swamy Temple",
    location: "Tirupati, Andhra Pradesh",
    address: "Sannidhi Street, Tirumala, Tirupati, Andhra Pradesh 517504",
    description:
      "Renowned hill shrine dedicated to Lord Venkateswara, offering the sacred Tirupati Laddu and traditional naivedyam through organized counter slots.",
    contact_phone: "+91 877 227 7777",
    payment_qr_upi_id: "tirumala.prasadam@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Raghavendra Rao", email: "tirupati.admin@templeportal.com" },
    prasadam: [
      { name: "Srivari Laddu (Single)", description: "Traditional ghee-prepared boondi laddu prasadam.", price: 50, max: 6, stock: 500 },
      { name: "Vada Prasadam", description: "Crispy spiced black gram vada offered at the sanctum.", price: 35, max: 4, stock: 250 },
      { name: "Pulihora Packet", description: "Tamarind temple rice tempered with mustard and curry leaves.", price: 30, max: 5, stock: 300 },
    ],
  },
  {
    name: "Meenakshi Amman Temple",
    location: "Madurai, Tamil Nadu",
    address: "Madurai Main, Madurai, Tamil Nadu 625001",
    description:
      "Historic Dravidian temple on the banks of the Vaigai River with dedicated morning and evening prasadam distribution counters.",
    contact_phone: "+91 452 234 4360",
    payment_qr_upi_id: "meenakshi.counter@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1621427642466-b5d40292588c?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Sundaram Iyer", email: "madurai.admin@templeportal.com" },
    prasadam: [
      { name: "Sakkarai Pongal", description: "Sweet jaggery and cardamom rice cooked in pure ghee.", price: 45, max: 5, stock: 300 },
      { name: "Panchamirtham Cup", description: "Sacred five-ingredient fruit and honey offering.", price: 60, max: 4, stock: 200 },
      { name: "Ven Pongal", description: "Savory pepper-cumin rice and lentil prasadam.", price: 35, max: 5, stock: 250 },
    ],
  },
  {
    name: "Kashi Vishwanath Temple",
    location: "Varanasi, Uttar Pradesh",
    address: "Lahori Tola, Varanasi, Uttar Pradesh 221001",
    description:
      "Sacred Jyotirlinga shrine in Varanasi providing time-slotted Rudrabhishek and daily bhog prasadam pickup.",
    contact_phone: "+91 542 239 2629",
    payment_qr_upi_id: "kashi.bhog@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Anand Mishra", email: "kashi.admin@templeportal.com" },
    prasadam: [
      { name: "Kashi Peda Box", description: "Slow-simmered milk peda infused with cardamom.", price: 120, max: 4, stock: 250 },
      { name: "Dry Fruit Mishri Pack", description: "Blessed rock sugar and roasted dry fruits.", price: 75, max: 6, stock: 350 },
      { name: "Besan Laddu Box", description: "Aromatic gram flour laddus prepared in desi ghee.", price: 100, max: 4, stock: 200 },
    ],
  },
  {
    name: "Siddhivinayak Ganapati Temple",
    location: "Mumbai, Maharashtra",
    address: "SK Bole Marg, Prabhadevi, Mumbai, Maharashtra 400028",
    description:
      "Beloved Ganesha temple in Prabhadevi offering pre-booked modak and laddu boxes to keep counter queues smooth.",
    contact_phone: "+91 22 2422 4438",
    payment_qr_upi_id: "siddhivinayak.prasad@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1609766418204-94aae0ecfdfc?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Prakash Kulkarni", email: "mumbai.admin@templeportal.com" },
    prasadam: [
      { name: "Ukadiche Modak (5 pcs)", description: "Steamed rice-flour modaks stuffed with coconut and jaggery.", price: 150, max: 3, stock: 220 },
      { name: "Mawa Modak Box", description: "Rich khoya modaks offered during daily aarti.", price: 180, max: 3, stock: 180 },
      { name: "Motichoor Laddu (2 pcs)", description: "Fine saffron boondi laddus.", price: 60, max: 5, stock: 400 },
    ],
  },
  {
    name: "Jagannath Puri Temple",
    location: "Puri, Odisha",
    address: "Grand Road, Puri, Odisha 752001",
    description:
      "Sacred Char Dham shrine renowned for Mahaprasad prepared in earthen pots and distributed via Anand Bazaar slots.",
    contact_phone: "+91 6752 222 002",
    payment_qr_upi_id: "puri.mahaprasad@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Subhashish Panda", email: "puri.admin@templeportal.com" },
    prasadam: [
      { name: "Khaja Mahaprasad Box", description: "Layered crispy sweet pastry offered as dry Mahaprasad.", price: 90, max: 5, stock: 350 },
      { name: "Kanika Sweet Rice", description: "Fragrant ghee rice with raisins, cashews, and cloves.", price: 70, max: 4, stock: 200 },
      { name: "Kheeri Prasad", description: "Traditional slow-cooked milk and rice pudding.", price: 65, max: 4, stock: 180 },
    ],
  },
  {
    name: "Sri Padmanabhaswamy Temple",
    location: "Thiruvananthapuram, Kerala",
    address: "East Fort, Pazhavangadi, Thiruvananthapuram, Kerala 695023",
    description:
      "Ancient temple dedicated to Lord Vishnu in Anantha Shayana posture, offering Kerala-style payasam and unniyappam.",
    contact_phone: "+91 471 245 0233",
    payment_qr_upi_id: "padmanabha.prasad@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1623074390813-4d9c09d9d52e?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Narayanan Nair", email: "trivandrum.admin@templeportal.com" },
    prasadam: [
      { name: "Palpayasam Cup", description: "Creamy pink-hued milk payasam slow-cooked in uruli.", price: 80, max: 4, stock: 240 },
      { name: "Unniyappam Pack (6 pcs)", description: "Sweet jaggery, banana, and rice fritters fried in ghee.", price: 75, max: 5, stock: 300 },
      { name: "Aravana Payasam Tin", description: "Thick jaggery and red-rice payasam.", price: 110, max: 4, stock: 220 },
    ],
  },
  {
    name: "Somnath Mahadev Temple",
    location: "Veraval, Gujarat",
    address: "Somnath Mandir Road, Prabhas Patan, Gujarat 362268",
    description:
      "First among the twelve Jyotirlingas on the Arabian Sea coast, offering scheduled prasadam pickup for visiting pilgrims.",
    contact_phone: "+91 2876 231 212",
    payment_qr_upi_id: "somnath.prasadam@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Harshad Patel", email: "somnath.admin@templeportal.com" },
    prasadam: [
      { name: "Churma Laddu Box", description: "Coarse wheat and jaggery laddus enriched with nutmeg.", price: 85, max: 5, stock: 300 },
      { name: "Dry Fruit Magaj Pack", description: "Traditional Gujarati besan-ghee sweet.", price: 120, max: 4, stock: 200 },
      { name: "Bilva & Panchamrit Pack", description: "Sacred temple offering pack.", price: 40, max: 6, stock: 400 },
    ],
  },
  {
    name: "Simhachalam Varaha Lakshmi Narasimha Temple",
    location: "Visakhapatnam, Andhra Pradesh",
    address: "Simhachalam Hill, Visakhapatnam, Andhra Pradesh 530028",
    description:
      "Hilltop shrine in Visakhapatnam offering fresh laddu, pulihora, and chakkara pongali through timed counters.",
    contact_phone: "+91 891 276 4949",
    payment_qr_upi_id: "simhachalam.counter@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1604608672516-f1b9b1d37076?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Venkatesh Murthy", email: "vizag.admin@templeportal.com" },
    prasadam: [
      { name: "Simhachalam Laddu", description: "Fragrant ghee boondi laddu blessed at the main sanctum.", price: 40, max: 6, stock: 400 },
      { name: "Chakkara Pongali", description: "Sweet jaggery-rice offering with cashews.", price: 35, max: 5, stock: 250 },
      { name: "Daddojanam", description: "Cooling curd rice tempered with ginger and mustard.", price: 30, max: 4, stock: 200 },
    ],
  },
  {
    name: "Sri Chamundeshwari Temple",
    location: "Mysuru, Karnataka",
    address: "Chamundi Hill, Mysuru, Karnataka 570010",
    description:
      "Iconic hilltop temple overlooking Mysuru, providing pre-booked prasadam boxes to prevent weekend counter congestion.",
    contact_phone: "+91 821 259 0127",
    payment_qr_upi_id: "chamundi.prasad@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1598091383021-15ddea10925d?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Mahesh Gowda", email: "mysuru.admin@templeportal.com" },
    prasadam: [
      { name: "Mysore Pak Prasad Box", description: "Pure ghee gram-flour sweet offered at the shrine.", price: 110, max: 4, stock: 250 },
      { name: "Puliyogare Pack", description: "Spiced tamarind rice with roasted peanuts.", price: 35, max: 6, stock: 300 },
      { name: "Kayi Holige (2 pcs)", description: "Sweet coconut-jaggery flatbread.", price: 60, max: 4, stock: 200 },
    ],
  },
  {
    name: "Sri Harmandir & Durgiana Temple",
    location: "Amritsar, Punjab",
    address: "Durgiana Gate, Hathi Gate, Amritsar, Punjab 143001",
    description:
      "Serene marble shrine in Amritsar offering warm kada prasad and dry fruit offerings via scheduled pickup slots.",
    contact_phone: "+91 183 254 8121",
    payment_qr_upi_id: "durgiana.prasad@upi",
    image_urls: [
      "https://images.unsplash.com/photo-1588416936097-41850ab3d86d?auto=format&fit=crop&w=1000&q=80",
    ],
    admin: { name: "Rajesh Sharma", email: "amritsar.admin@templeportal.com" },
    prasadam: [
      { name: "Kada Prasad Box", description: "Warm whole-wheat flour, sugar, and pure ghee prasad.", price: 45, max: 5, stock: 350 },
      { name: "Pinni Prasad (4 pcs)", description: "Rich winter wheat and almond pinnis.", price: 130, max: 3, stock: 180 },
      { name: "Kheer Bowl", description: "Chilled saffron and cardamom rice kheer.", price: 55, max: 4, stock: 220 },
    ],
  },
];

const DEFAULT_ADMIN_PASSWORD = "TempleAdmin@123";

function getUpcomingDates(days = 3) {
  const dates = [];
  for (let i = 0; i < days; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split("T")[0]);
  }
  return dates;
}

const SLOT_WINDOWS = [
  { start: "07:00", end: "09:00", capacity: 60 },
  { start: "09:00", end: "11:00", capacity: 80 },
  { start: "11:30", end: "13:30", capacity: 70 },
  { start: "16:30", end: "18:30", capacity: 80 },
  { start: "18:30", end: "20:30", capacity: 60 },
];

async function run() {
  console.log("Seeding 10 temples, temple admins, prasadam items, and time slots...\n");
  const dates = getUpcomingDates(3);
  const summary = [];

  for (const item of TEMPLES_DATA) {
    // 1. Check if temple already exists
    const { data: existingTemple } = await supabase
      .from("temples")
      .select("id, name")
      .eq("name", item.name)
      .maybeSingle();

    let templeId = existingTemple?.id;

    if (!templeId) {
      const { data: createdTemple, error: tErr } = await supabase
        .from("temples")
        .insert({
          name: item.name,
          location: item.location,
          address: item.address,
          description: item.description,
          contact_phone: item.contact_phone,
          payment_qr_upi_id: item.payment_qr_upi_id,
          image_urls: item.image_urls,
          grace_period_minutes: 15,
          is_active: true,
        })
        .select("id")
        .single();

      if (tErr) {
        console.error(`Failed creating temple ${item.name}:`, tErr.message);
        continue;
      }
      templeId = createdTemple.id;
    }

    // 2. Create or find Temple Admin Auth user
    const { data: usersPage } = await supabase.auth.admin.listUsers({ perPage: 200 });
    let adminUser = usersPage?.users?.find((u) => u.email === item.admin.email);

    if (!adminUser) {
      const { data: authRes, error: aErr } = await supabase.auth.admin.createUser({
        email: item.admin.email,
        password: DEFAULT_ADMIN_PASSWORD,
        email_confirm: true,
        user_metadata: {
          full_name: item.admin.name,
          role: "temple_admin",
        },
      });
      if (aErr) {
        console.error(`Failed creating admin ${item.admin.email}:`, aErr.message);
        continue;
      }
      adminUser = authRes.user;
    }

    await supabase.from("profiles").upsert({
      id: adminUser.id,
      full_name: item.admin.name,
      email: item.admin.email,
      role: "temple_admin",
      is_active: true,
    });

    await supabase.from("temple_admins").upsert(
      {
        profile_id: adminUser.id,
        temple_id: templeId,
        is_active: true,
      },
      { onConflict: "profile_id" }
    );

    // 3. Seed Prasadam items if none exist for this temple
    const { count: pCount } = await supabase
      .from("prasadam_items")
      .select("*", { count: "exact", head: true })
      .eq("temple_id", templeId);

    if ((pCount ?? 0) === 0) {
      await supabase.from("prasadam_items").insert(
        item.prasadam.map((p) => ({
          temple_id: templeId,
          name: p.name,
          description: p.description,
          price: p.price,
          max_order_quantity: p.max,
          stock_quantity: p.stock,
          is_available: true,
        }))
      );
    }

    // 4. Seed Time Slots for next 3 days
    for (const date of dates) {
      for (const win of SLOT_WINDOWS) {
        await supabase.from("time_slots").upsert(
          {
            temple_id: templeId,
            slot_date: date,
            start_time: win.start,
            end_time: win.end,
            max_capacity: win.capacity,
            is_closed: false,
          },
          { onConflict: "temple_id,slot_date,start_time,end_time" }
        );
      }
    }

    summary.push({
      temple: item.name,
      location: item.location,
      adminEmail: item.admin.email,
      password: DEFAULT_ADMIN_PASSWORD,
    });
  }

  console.log("Seeded successfully! Summary:\n");
  console.table(summary);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
