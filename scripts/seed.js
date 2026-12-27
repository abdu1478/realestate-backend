// Fills an EMPTY database with demo agents and listings, using the photos in public/images.
// Collections that already hold documents are left alone.
//   npm run seed
const mongoose = require("mongoose");
require("dotenv").config();

const { Agent, Property } = require("../models/model");

const IMAGE_HOST = (process.env.PUBLIC_URL || "https://realestate-backend-ixih.onrender.com").replace(/\/$/, "");
const photo = (name) => `${IMAGE_HOST}/images/properties/${name}.webp`;

const agent = (name, title, experience, languages, n) => {
  const slug = name.toLowerCase().replace(" ", "-");
  return {
    _id: new mongoose.Types.ObjectId(),
    name, title, experience, languages,
    phone: `+251 900 000 00${n}`,
    email: `${slug.replace("-", ".")}@example.com`,
    image: `${IMAGE_HOST}/images/agents/${slug}.jpg`,
  };
};

const agents = [
  agent("Hanna Tesemma", "Senior Sales Agent", "9 years", ["Amharic", "English"], 1),
  agent("Tewodros Assefa", "Commercial Specialist", "7 years", ["Amharic", "English", "Afaan Oromo"], 2),
  agent("Meron Abebe", "Rental Advisor", "5 years", ["Amharic", "English"], 3),
  agent("Kaleb Tesfaye", "Senior Property Advisor", "11 years", ["Amharic", "English", "Tigrinya"], 4),
  agent("Selamawit Bekele", "Residential Specialist", "6 years", ["Amharic", "English"], 5),
];

const listing = (agentIndex, category, type, propertyType, location, price, [bedrooms, bathrooms, area, yearBuilt], images, interiorDescription, features, extra = {}) => ({
  agentId: agents[agentIndex]._id,
  category, type, propertyType,
  location: `${location}, Addis Ababa`,
  address: `${location}, Addis Ababa`,
  price: String(price),
  bedrooms, bathrooms, area: String(area), yearBuilt,
  images: images.map(photo),
  interiorDescription,
  description: interiorDescription,
  features,
  ...extra,
});

const featured = { featured: true };

const properties = [
  listing(0, "Buy", "Villa", "Villa", "Bole", 42000000, [5, 4, 4300, 2019], ["bole-villa-exterior", "bole-villa-living", "bole-villa-kitchen"],
    "A two-storey villa with a double garage. The kitchen opens to the garden through sliding doors, and the living room is set apart for guests.",
    ["Double garage", "Garden", "Fitted kitchen", "Guest living room"], featured),
  listing(3, "Buy", "Penthouse", "Penthouse", "Kazanchis", 38500000, [4, 3, 3200, 2021], ["kazanches-penthouse-exterior", "kazanches-penthouse-terrace"],
    "The top floor of a brick building near the business district, with a covered terrace large enough to live on.",
    ["Covered terrace", "Lift", "Backup generator", "Two parking spaces"], featured),
  listing(4, "Buy", "House", "House", "Old Airport", 29000000, [4, 3, 3500, 2015], ["old-airport-house-exterior", "old-airport-house-garden"],
    "A stone-fronted house at the end of a private drive, with mature trees and a shaded patio.",
    ["Private drive", "Mature garden", "Shaded patio", "Water tank"], featured),
  listing(0, "Buy", "Townhouse", "Townhouse", "CMC", 17500000, [3, 3, 2300, 2020], ["cmc-townhouse-exterior", "cmc-townhouse-interior"],
    "A family townhouse in a gated compound. The ground floor is one open room, with the kitchen at its centre.",
    ["Gated compound", "Open-plan ground floor", "Garage"]),
  listing(3, "Buy", "Villa", "Villa", "Gulele", 24500000, [4, 3, 3000, 2012], ["gulele-villa-front", "gulele-villa-garden"],
    "A single-storey villa on the Entoto side of the city, with a paved garden for eating outside.",
    ["Single storey", "Paved garden", "Quiet street"]),
  listing(4, "Buy", "Condominium", "Condominium", "Ayat", 6800000, [2, 1, 1050, 2018], ["ayat-condo-exterior", "ayat-condo-living"],
    "A bright two-bedroom condominium with full-width balconies and room for a proper dining table.",
    ["Balcony", "Lift", "Shared parking"]),
  listing(0, "Buy", "Villa", "Villa", "Bole Bulbula", 21000000, [4, 3, 2900, 2016], ["bole-bulbula-villa-exterior", "bole-bulbula-villa-pool"],
    "A detached villa on a wide plot with a pool and open views to the hills.",
    ["Swimming pool", "Wide plot", "Hill views"]),
  listing(3, "Buy", "House", "House", "Lebu", 15800000, [3, 2, 2100, 2017], ["lebuw-house-front", "lebuw-house-backyard"],
    "A modern house with a glass-fronted upper floor and a covered seating area behind.",
    ["Glass balcony", "Covered patio", "Garage"]),
  listing(2, "Rent", "Apartment", "Apartment", "Bole", 65000, [3, 2, 1500, 2019], ["bole-apartment-exterior", "bole-apartment-view"],
    "A three-bedroom apartment with wood floors and windows on two sides, a short walk from Bole Road.",
    ["Wood floors", "Lift", "Backup generator"]),
  listing(2, "Rent", "Apartment", "Apartment", "Yeka", 38000, [2, 1, 1000, 2014], ["yeka-apartment-exterior", "yeka-apartment-balcony"],
    "A two-bedroom apartment with a large window in the living room and a view towards the hills.",
    ["Hill views", "Furnished", "Water tank"]),
  listing(2, "Rent", "Apartment", "Apartment", "Asko", 22000, [1, 1, 700, 2016], ["asko-apartment-exterior", "asko-apartment-bedroom"],
    "A one-bedroom apartment with fitted wardrobes and a balcony over the street.",
    ["Balcony", "Fitted wardrobes"]),
  listing(4, "Rent", "House", "House", "Gerji", 85000, [4, 3, 2600, 2013], ["gergi-house-exterior"],
    "A four-bedroom house beside the water, with a deck and an outbuilding for staff or storage.",
    ["Deck", "Service quarters", "Parking"]),
  listing(1, "Rent", "Commercial Office", "Office", "Kazanchis", 140000, [0, 2, 2800, 2020], ["kazanches-office-exterior", "kazanches-office-interior"],
    "A full floor with glass on two sides, close to the UNECA offices.",
    ["Full floor", "Meeting rooms", "Fibre internet"], { parking: "Available" }),
  listing(1, "Rent", "Commercial Office", "Office", "Sarbet", 95000, [0, 1, 1900, 2017], ["sarbet-office-front", "sarbet-office-inside"],
    "A fitted office suite with a private director's room and reception area.",
    ["Reception", "Fitted furniture"], { parking: "Available" }),
];

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15_000 });

  // Listings point at these agents, so both are added together or not at all.
  const [agentCount, propertyCount] = await Promise.all([Agent.countDocuments(), Property.countDocuments()]);
  if (agentCount || propertyCount) {
    console.log(`Nothing added: the database already has ${propertyCount} listings and ${agentCount} agents.`);
    return;
  }

  await Agent.insertMany(agents);
  await Property.insertMany(properties);
  console.log(`Added ${properties.length} listings and ${agents.length} agents.`);
}

if (require.main === module) {
  seed()
    .catch((err) => {
      console.error("Seeding failed:", err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = { agents, properties };
