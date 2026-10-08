import type { Food } from "@/types";

// Descriptive dish names from public photos and listing text; current menu
// names and live prices still need confirmation from the kitchen.
// These explicit sample prices support the same demo menu and bag as other kitchens.
const source = "https://restaurantguru.com/Ravins-Place-Abuja";
export const ravinsFoods: Food[] = [
  {
    id: "ravins-biryani",
    businessId: "ravins-place",
    name: "Biryani",
    description: "Fragrant spiced rice topped with browned onions.",
    price: 6500,
    priceKind: "sample",
    moods: ["Comfort", "Spicy", "Something new"],
    category: "Rice",
    image: "ravins-biryani",
    source,
  },
  {
    id: "ravins-rice-chicken",
    businessId: "ravins-place",
    name: "Rice, chicken & plantain",
    description: "Seasoned rice, chicken and golden fried plantain.",
    price: 6000,
    priceKind: "sample",
    moods: ["Comfort", "Treat"],
    category: "Rice",
    image: "ravins-rice",
    source,
  },
  {
    id: "ravins-flatbread-curry",
    businessId: "ravins-place",
    name: "Flatbread & curry",
    description: "Soft flatbread with a rich curry on the side.",
    price: 5000,
    priceKind: "sample",
    moods: ["Comfort", "Something new"],
    category: "Mains",
    image: "ravins-flatbread",
    source,
  },
  {
    id: "ravins-tea",
    businessId: "ravins-place",
    name: "Tea",
    description: "A pot of tea to enjoy at the table.",
    price: 2000,
    priceKind: "sample",
    moods: ["Comfort", "Quick"],
    category: "Drinks",
    image: "ravins-tea",
    source,
  },
];
