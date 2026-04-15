const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);
const USDA_API_KEY = process.env.USDA_API_KEY || "";

function normalizeText(value = "") {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function gramsMeasure(id, label, grams) {
  return { id, label, grams, unitType: "g" };
}

function mlMeasure(id, label, ml) {
  return { id, label, grams: ml, unitType: "ml" };
}

function tbspMeasure(grams) {
  return gramsMeasure("tbsp", `1 tbsp (${grams} g)`, grams);
}

function tspMeasure(grams) {
  return gramsMeasure("tsp", `1 tsp (${grams} g)`, grams);
}

function createFood(config) {
  return {
    ...config,
    searchIndex: [config.name, ...(config.aliases || [])].map(normalizeText),
  };
}

const LOCAL_FOODS = [
  createFood({
    id: "roti",
    name: "Roti / Chapati",
    category: "Indian bread",
    aliases: ["roti", "chapati", "chappati", "phulka", "fulka"],
    per100: { calories: 300, protein: 8, carbs: 52, fat: 4 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("small", "1 small roti (25 g)", 25),
      gramsMeasure("medium", "1 medium roti (30 g)", 30),
      gramsMeasure("large", "1 large roti (40 g)", 40),
    ],
    defaultMeasureId: "medium",
  }),
  createFood({
    id: "paratha",
    name: "Paratha",
    category: "Indian bread",
    aliases: ["paratha", "parotta", "aloo paratha", "gobi paratha"],
    per100: { calories: 330, protein: 7, carbs: 45, fat: 13 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("small", "1 small paratha (50 g)", 50),
      gramsMeasure("medium", "1 medium paratha (75 g)", 75),
      gramsMeasure("large", "1 large paratha (100 g)", 100),
    ],
    defaultMeasureId: "medium",
  }),
  createFood({
    id: "naan",
    name: "Naan",
    category: "Indian bread",
    aliases: ["naan", "butter naan", "garlic naan"],
    per100: { calories: 290, protein: 9, carbs: 49, fat: 6 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("half", "1/2 naan (45 g)", 45),
      gramsMeasure("one", "1 naan (90 g)", 90),
    ],
    defaultMeasureId: "one",
  }),
  createFood({
    id: "rice-cooked",
    name: "Rice, cooked",
    category: "Grains",
    aliases: ["rice", "white rice", "steamed rice", "plain rice"],
    per100: { calories: 130, protein: 2.7, carbs: 28, fat: 0.3 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (180 g)", 180),
      gramsMeasure("bowl", "1 bowl (250 g)", 250),
      tbspMeasure(15),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "brown-rice-cooked",
    name: "Brown rice, cooked",
    category: "Grains",
    aliases: ["brown rice", "brown rice cooked"],
    per100: { calories: 123, protein: 2.7, carbs: 26, fat: 1 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (180 g)", 180),
      gramsMeasure("bowl", "1 bowl (250 g)", 250),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "biryani",
    name: "Biryani",
    category: "Rice dish",
    aliases: ["biryani", "chicken biryani", "veg biryani", "mutton biryani"],
    per100: { calories: 180, protein: 6, carbs: 24, fat: 6 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (200 g)", 200),
      gramsMeasure("plate", "1 plate (300 g)", 300),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "poha",
    name: "Poha",
    category: "Breakfast",
    aliases: ["poha", "kanda poha"],
    per100: { calories: 180, protein: 3.5, carbs: 31, fat: 4.5 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (100 g)", 100),
      gramsMeasure("cup", "1 cup (140 g)", 140),
      gramsMeasure("plate", "1 plate (220 g)", 220),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "upma",
    name: "Upma",
    category: "Breakfast",
    aliases: ["upma", "rava upma", "suji upma"],
    per100: { calories: 150, protein: 4, carbs: 24, fat: 4 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (120 g)", 120),
      gramsMeasure("cup", "1 cup (180 g)", 180),
      gramsMeasure("plate", "1 plate (250 g)", 250),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "idli",
    name: "Idli",
    category: "Breakfast",
    aliases: ["idli", "idly"],
    per100: { calories: 146, protein: 4.5, carbs: 30.4, fat: 0.7 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("one", "1 idli (39 g)", 39),
      gramsMeasure("two", "2 idlis (78 g)", 78),
      gramsMeasure("three", "3 idlis (117 g)", 117),
    ],
    defaultMeasureId: "two",
  }),
  createFood({
    id: "dosa",
    name: "Dosa",
    category: "Breakfast",
    aliases: ["dosa", "plain dosa", "masala dosa"],
    per100: { calories: 168, protein: 4.2, carbs: 25, fat: 5.4 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("half", "1/2 dosa (50 g)", 50),
      gramsMeasure("one", "1 dosa (100 g)", 100),
      gramsMeasure("large", "1 large dosa (150 g)", 150),
    ],
    defaultMeasureId: "one",
  }),
  createFood({
    id: "oats",
    name: "Oats",
    category: "Cereals",
    aliases: ["oats", "rolled oats", "instant oats"],
    per100: { calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("tbsp", "1 tbsp (10 g)", 10),
      gramsMeasure("quarter-cup", "1/4 cup (20 g)", 20),
      gramsMeasure("half-cup", "1/2 cup (40 g)", 40),
      gramsMeasure("cup", "1 cup (80 g)", 80),
    ],
    defaultMeasureId: "half-cup",
  }),
  createFood({
    id: "bread",
    name: "Bread",
    category: "Bakery",
    aliases: ["bread", "white bread", "bread slice"],
    per100: { calories: 265, protein: 9, carbs: 49, fat: 3.2 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("one", "1 slice (25 g)", 25),
      gramsMeasure("two", "2 slices (50 g)", 50),
      gramsMeasure("four", "4 slices (100 g)", 100),
    ],
    defaultMeasureId: "two",
  }),
  createFood({
    id: "brown-bread",
    name: "Brown bread",
    category: "Bakery",
    aliases: ["brown bread", "whole wheat bread"],
    per100: { calories: 252, protein: 12, carbs: 43, fat: 4.2 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("one", "1 slice (28 g)", 28),
      gramsMeasure("two", "2 slices (56 g)", 56),
    ],
    defaultMeasureId: "two",
  }),
  createFood({
    id: "dal",
    name: "Dal",
    category: "Gravy / curry",
    aliases: ["dal", "daal", "lentil curry", "dal tadka"],
    per100: { calories: 145, protein: 8.6, carbs: 19.2, fat: 4.3 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (200 g)", 200),
      tbspMeasure(15),
      tspMeasure(5),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "rajma",
    name: "Rajma curry",
    category: "Gravy / curry",
    aliases: ["rajma", "rajma curry", "kidney bean curry"],
    per100: { calories: 140, protein: 7.5, carbs: 19, fat: 4 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (200 g)", 200),
      tbspMeasure(15),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "chole",
    name: "Chole / Chana masala",
    category: "Gravy / curry",
    aliases: ["chole", "chana masala", "chickpea curry"],
    per100: { calories: 164, protein: 7.8, carbs: 21, fat: 5.4 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (200 g)", 200),
      tbspMeasure(15),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "paneer",
    name: "Paneer",
    category: "Dairy / protein",
    aliases: ["paneer", "cottage cheese"],
    per100: { calories: 265, protein: 18.3, carbs: 1.2, fat: 20.8 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("cube", "1 cube (20 g)", 20),
      gramsMeasure("small-bowl", "1 small bowl (75 g)", 75),
      gramsMeasure("cup", "1 cup cubes (130 g)", 130),
    ],
    defaultMeasureId: "small-bowl",
  }),
  createFood({
    id: "paneer-curry",
    name: "Paneer curry",
    category: "Gravy / curry",
    aliases: ["paneer curry", "paneer butter masala", "shahi paneer", "paneer sabzi"],
    per100: { calories: 210, protein: 8, carbs: 8, fat: 16 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (220 g)", 220),
      tbspMeasure(15),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "mixed-veg-curry",
    name: "Mixed vegetable curry",
    category: "Gravy / curry",
    aliases: ["mixed veg curry", "veg curry", "vegetable curry", "sabzi"],
    per100: { calories: 110, protein: 3, carbs: 12, fat: 5.5 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (200 g)", 200),
      tbspMeasure(15),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "potato-sabzi",
    name: "Potato sabzi",
    category: "Cooked vegetables",
    aliases: ["potato sabzi", "aloo sabzi", "potato curry"],
    per100: { calories: 120, protein: 2.2, carbs: 17, fat: 5 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (120 g)", 120),
      gramsMeasure("cup", "1 cup (180 g)", 180),
      tbspMeasure(15),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "chicken-breast",
    name: "Chicken breast, cooked",
    category: "Protein",
    aliases: ["chicken breast", "chicken", "grilled chicken", "boiled chicken"],
    per100: { calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("piece", "1 piece (100 g)", 100),
      gramsMeasure("serving", "1 serving (150 g)", 150),
    ],
    defaultMeasureId: "piece",
  }),
  createFood({
    id: "chicken-curry",
    name: "Chicken curry",
    category: "Gravy / curry",
    aliases: ["chicken curry", "chicken gravy", "murgh curry"],
    per100: { calories: 180, protein: 15, carbs: 6, fat: 10 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (220 g)", 220),
      tbspMeasure(15),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "fish-curry",
    name: "Fish curry",
    category: "Gravy / curry",
    aliases: ["fish curry", "fish gravy"],
    per100: { calories: 150, protein: 14, carbs: 4, fat: 8 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (150 g)", 150),
      gramsMeasure("cup", "1 cup (220 g)", 220),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "egg",
    name: "Egg",
    category: "Protein",
    aliases: ["egg", "boiled egg"],
    per100: { calories: 155, protein: 13, carbs: 1.1, fat: 11 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("one", "1 egg (50 g)", 50),
      gramsMeasure("two", "2 eggs (100 g)", 100),
    ],
    defaultMeasureId: "one",
  }),
  createFood({
    id: "omelette",
    name: "Omelette",
    category: "Protein",
    aliases: ["omelette", "omelet", "egg omelette"],
    per100: { calories: 180, protein: 11, carbs: 2.5, fat: 14 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("one", "1 omelette (60 g)", 60),
      gramsMeasure("two-egg", "1 two-egg omelette (120 g)", 120),
    ],
    defaultMeasureId: "one",
  }),
  createFood({
    id: "tofu",
    name: "Tofu",
    category: "Protein",
    aliases: ["tofu"],
    per100: { calories: 144, protein: 17.3, carbs: 2.8, fat: 8.7 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("cube", "1 cube (20 g)", 20),
      gramsMeasure("serving", "1 serving (100 g)", 100),
    ],
    defaultMeasureId: "serving",
  }),
  createFood({
    id: "milk",
    name: "Milk",
    category: "Dairy",
    aliases: ["milk", "cow milk", "toned milk", "whole milk"],
    per100: { calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3 },
    measures: [
      mlMeasure("ml", "Volume (1 ml)", 1),
      mlMeasure("tsp", "1 tsp (5 ml)", 5),
      mlMeasure("tbsp", "1 tbsp (15 ml)", 15),
      mlMeasure("cup", "1 cup (240 ml)", 240),
      mlMeasure("glass", "1 glass (250 ml)", 250),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "curd",
    name: "Curd / Yogurt",
    category: "Dairy",
    aliases: ["curd", "yogurt", "dahi"],
    per100: { calories: 98, protein: 11, carbs: 3.4, fat: 4.3 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("katori", "1 katori (100 g)", 100),
      gramsMeasure("cup", "1 cup (200 g)", 200),
      tbspMeasure(15),
    ],
    defaultMeasureId: "katori",
  }),
  createFood({
    id: "greek-yogurt",
    name: "Greek yogurt",
    category: "Dairy",
    aliases: ["greek yogurt", "hung curd"],
    per100: { calories: 97, protein: 10, carbs: 3.9, fat: 5 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("cup", "1 cup (170 g)", 170),
      tbspMeasure(15),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "butter",
    name: "Butter",
    category: "Fat",
    aliases: ["butter", "salted butter", "unsalted butter"],
    per100: { calories: 717, protein: 0.9, carbs: 0.1, fat: 81 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      tspMeasure(5),
      tbspMeasure(14),
      gramsMeasure("cube", "1 cube (10 g)", 10),
    ],
    defaultMeasureId: "tbsp",
  }),
  createFood({
    id: "ghee",
    name: "Ghee",
    category: "Fat",
    aliases: ["ghee", "clarified butter"],
    per100: { calories: 900, protein: 0, carbs: 0, fat: 100 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      tspMeasure(5),
      tbspMeasure(14),
    ],
    defaultMeasureId: "tsp",
  }),
  createFood({
    id: "olive-oil",
    name: "Olive oil",
    category: "Fat",
    aliases: ["olive oil"],
    per100: { calories: 884, protein: 0, carbs: 0, fat: 100 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      mlMeasure("ml", "Volume (1 ml)", 1),
      tspMeasure(4.5),
      tbspMeasure(13.5),
    ],
    defaultMeasureId: "tbsp",
  }),
  createFood({
    id: "sunflower-oil",
    name: "Sunflower oil",
    category: "Fat",
    aliases: ["sunflower oil", "cooking oil", "vegetable oil"],
    per100: { calories: 884, protein: 0, carbs: 0, fat: 100 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      mlMeasure("ml", "Volume (1 ml)", 1),
      tspMeasure(4.5),
      tbspMeasure(13.5),
    ],
    defaultMeasureId: "tbsp",
  }),
  createFood({
    id: "peanut-butter",
    name: "Peanut butter",
    category: "Spread",
    aliases: ["peanut butter"],
    per100: { calories: 588, protein: 25, carbs: 20, fat: 50 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      tspMeasure(5),
      tbspMeasure(16),
    ],
    defaultMeasureId: "tbsp",
  }),
  createFood({
    id: "banana",
    name: "Banana",
    category: "Fruit",
    aliases: ["banana"],
    per100: { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("small", "1 small banana (100 g)", 100),
      gramsMeasure("medium", "1 medium banana (118 g)", 118),
      gramsMeasure("large", "1 large banana (136 g)", 136),
    ],
    defaultMeasureId: "medium",
  }),
  createFood({
    id: "apple",
    name: "Apple",
    category: "Fruit",
    aliases: ["apple"],
    per100: { calories: 52, protein: 0.3, carbs: 13.8, fat: 0.2 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("small", "1 small apple (150 g)", 150),
      gramsMeasure("medium", "1 medium apple (182 g)", 182),
      gramsMeasure("large", "1 large apple (223 g)", 223),
    ],
    defaultMeasureId: "medium",
  }),
  createFood({
    id: "orange",
    name: "Orange",
    category: "Fruit",
    aliases: ["orange", "santra"],
    per100: { calories: 47, protein: 0.9, carbs: 11.8, fat: 0.1 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("small", "1 small orange (100 g)", 100),
      gramsMeasure("medium", "1 medium orange (131 g)", 131),
      gramsMeasure("large", "1 large orange (184 g)", 184),
    ],
    defaultMeasureId: "medium",
  }),
  createFood({
    id: "mango",
    name: "Mango",
    category: "Fruit",
    aliases: ["mango", "aam"],
    per100: { calories: 60, protein: 0.8, carbs: 15, fat: 0.4 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("half-cup", "1/2 cup pieces (80 g)", 80),
      gramsMeasure("cup", "1 cup pieces (165 g)", 165),
      gramsMeasure("medium", "1 medium mango (200 g edible)", 200),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "grapes",
    name: "Grapes",
    category: "Fruit",
    aliases: ["grapes", "angoor"],
    per100: { calories: 69, protein: 0.7, carbs: 18, fat: 0.2 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("half-cup", "1/2 cup (75 g)", 75),
      gramsMeasure("cup", "1 cup (150 g)", 150),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "papaya",
    name: "Papaya",
    category: "Fruit",
    aliases: ["papaya"],
    per100: { calories: 43, protein: 0.5, carbs: 10.8, fat: 0.3 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("cup", "1 cup cubes (140 g)", 140),
      gramsMeasure("slice", "1 slice (50 g)", 50),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "watermelon",
    name: "Watermelon",
    category: "Fruit",
    aliases: ["watermelon", "tarbooj"],
    per100: { calories: 30, protein: 0.6, carbs: 7.6, fat: 0.2 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("cup", "1 cup cubes (150 g)", 150),
      gramsMeasure("slice", "1 slice (280 g)", 280),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "cucumber",
    name: "Cucumber",
    category: "Vegetable",
    aliases: ["cucumber", "kheera"],
    per100: { calories: 15, protein: 0.7, carbs: 3.6, fat: 0.1 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("cup", "1 cup sliced (104 g)", 104),
      gramsMeasure("medium", "1 medium cucumber (200 g)", 200),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "tomato",
    name: "Tomato",
    category: "Vegetable",
    aliases: ["tomato"],
    per100: { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("one", "1 medium tomato (123 g)", 123),
      gramsMeasure("cup", "1 cup chopped (180 g)", 180),
    ],
    defaultMeasureId: "one",
  }),
  createFood({
    id: "onion",
    name: "Onion",
    category: "Vegetable",
    aliases: ["onion", "pyaz"],
    per100: { calories: 40, protein: 1.1, carbs: 9.3, fat: 0.1 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("one", "1 medium onion (110 g)", 110),
      gramsMeasure("cup", "1 cup chopped (160 g)", 160),
    ],
    defaultMeasureId: "one",
  }),
  createFood({
    id: "potato",
    name: "Potato, boiled",
    category: "Vegetable",
    aliases: ["potato", "boiled potato", "aloo"],
    per100: { calories: 87, protein: 1.9, carbs: 20, fat: 0.1 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("small", "1 small potato (90 g)", 90),
      gramsMeasure("medium", "1 medium potato (150 g)", 150),
      gramsMeasure("large", "1 large potato (220 g)", 220),
    ],
    defaultMeasureId: "medium",
  }),
  createFood({
    id: "spinach-cooked",
    name: "Spinach, cooked",
    category: "Vegetable",
    aliases: ["spinach", "palak", "spinach cooked"],
    per100: { calories: 23, protein: 3, carbs: 3.8, fat: 0.3 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("cup", "1 cup cooked (180 g)", 180),
      gramsMeasure("katori", "1 katori (100 g)", 100),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "broccoli",
    name: "Broccoli",
    category: "Vegetable",
    aliases: ["broccoli"],
    per100: { calories: 35, protein: 2.4, carbs: 7.2, fat: 0.4 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("cup", "1 cup chopped (90 g)", 90),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "almonds",
    name: "Almonds",
    category: "Nuts",
    aliases: ["almonds", "badam"],
    per100: { calories: 579, protein: 21.2, carbs: 21.6, fat: 49.9 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("five", "5 almonds (6 g)", 6),
      gramsMeasure("ten", "10 almonds (12 g)", 12),
      tbspMeasure(9),
    ],
    defaultMeasureId: "ten",
  }),
  createFood({
    id: "peanuts",
    name: "Peanuts",
    category: "Nuts",
    aliases: ["peanuts", "moongfali"],
    per100: { calories: 567, protein: 25.8, carbs: 16.1, fat: 49.2 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("tbsp", "1 tbsp (9 g)", 9),
      gramsMeasure("handful", "1 handful (28 g)", 28),
    ],
    defaultMeasureId: "handful",
  }),
  createFood({
    id: "whey-protein",
    name: "Whey protein",
    category: "Supplement",
    aliases: ["whey", "whey protein", "protein powder"],
    per100: { calories: 400, protein: 80, carbs: 10, fat: 5 },
    measures: [
      gramsMeasure("gram", "Weight (1 g)", 1),
      gramsMeasure("scoop", "1 scoop (30 g)", 30),
      gramsMeasure("two", "2 scoops (60 g)", 60),
    ],
    defaultMeasureId: "scoop",
  }),
  createFood({
    id: "protein-shake",
    name: "Protein shake",
    category: "Beverage",
    aliases: ["protein shake"],
    per100: { calories: 60, protein: 8.3, carbs: 4, fat: 1.3 },
    measures: [
      mlMeasure("ml", "Volume (1 ml)", 1),
      mlMeasure("glass", "1 glass (300 ml)", 300),
      mlMeasure("bottle", "1 bottle (500 ml)", 500),
    ],
    defaultMeasureId: "glass",
  }),
  createFood({
    id: "coffee",
    name: "Coffee with milk and sugar",
    category: "Beverage",
    aliases: ["coffee", "milk coffee"],
    per100: { calories: 45, protein: 1.5, carbs: 6, fat: 1.5 },
    measures: [
      mlMeasure("ml", "Volume (1 ml)", 1),
      mlMeasure("cup", "1 cup (150 ml)", 150),
      mlMeasure("mug", "1 mug (250 ml)", 250),
    ],
    defaultMeasureId: "cup",
  }),
  createFood({
    id: "tea",
    name: "Tea with milk and sugar",
    category: "Beverage",
    aliases: ["tea", "chai"],
    per100: { calories: 30, protein: 1, carbs: 4.5, fat: 0.9 },
    measures: [
      mlMeasure("ml", "Volume (1 ml)", 1),
      mlMeasure("cup", "1 cup (150 ml)", 150),
      mlMeasure("glass", "1 glass (200 ml)", 200),
    ],
    defaultMeasureId: "cup",
  }),
];

function scoreLocalFood(food, query) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return 0;

  let score = 0;
  for (const candidate of food.searchIndex) {
    if (candidate === normalizedQuery) score = Math.max(score, 100);
    else if (candidate.startsWith(normalizedQuery)) score = Math.max(score, 80);
    else if (candidate.includes(normalizedQuery)) score = Math.max(score, 60);
    else {
      const matchedWords = normalizedQuery
        .split(" ")
        .filter(Boolean)
        .filter((word) => candidate.includes(word)).length;
      score = Math.max(score, matchedWords * 10);
    }
  }

  return score;
}

function buildLocalSearchResult(food) {
  return {
    id: `local:${food.id}`,
    food_name: food.name,
    subtitle: `Curated ${food.category.toLowerCase()} entry`,
    source: "local",
  };
}

function buildLocalFoodDetail(food) {
  const measureOptions = food.measures;
  const defaultMeasure =
    measureOptions.find((option) => option.id === food.defaultMeasureId) || measureOptions[0];
  const factor = defaultMeasure.grams / 100;

  return {
    id: `local:${food.id}`,
    food_name: food.name,
    source: "local",
    per100Calories: food.per100.calories,
    per100Protein: food.per100.protein,
    per100Carbs: food.per100.carbs,
    per100Fat: food.per100.fat,
    nf_calories: Number((food.per100.calories * factor).toFixed(1)),
    nf_protein: Number((food.per100.protein * factor).toFixed(1)),
    nf_total_carbohydrate: Number((food.per100.carbs * factor).toFixed(1)),
    nf_total_fat: Number((food.per100.fat * factor).toFixed(1)),
    serving_qty: 1,
    serving_unit: defaultMeasure.label,
    serving_weight_grams: defaultMeasure.grams,
    defaultMeasureId: defaultMeasure.id,
    measureOptions,
  };
}

function findLocalFoodById(id) {
  return LOCAL_FOODS.find((food) => food.id === id) || null;
}

function findBestLocalFoodByQuery(query) {
  return LOCAL_FOODS
    .map((food) => ({ food, score: scoreLocalFood(food, query) }))
    .sort((a, b) => b.score - a.score)[0]?.food || null;
}

function searchLocalFoods(query, limit = 10) {
  return LOCAL_FOODS
    .map((food) => ({ food, score: scoreLocalFood(food, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => buildLocalSearchResult(entry.food));
}

async function curlJson(args) {
  const { stdout } = await execFileAsync("curl", ["-s", "--max-time", "20", ...args], {
    maxBuffer: 1024 * 1024 * 10,
  });
  return JSON.parse(stdout);
}

function hasUsdaKey() {
  return Boolean(USDA_API_KEY);
}

function mapUsdaTypePriority(dataType) {
  if (dataType === "Survey (FNDDS)") return 0;
  if (dataType === "Foundation") return 1;
  if (dataType === "SR Legacy") return 2;
  return 3;
}

function scoreUsdaFood(food, query) {
  const normalizedQuery = normalizeText(query);
  const normalizedDescription = normalizeText(food.description);
  let score = 0;

  if (normalizedDescription === normalizedQuery) score += 100;
  if (normalizedDescription.startsWith(normalizedQuery)) score += 50;
  if (normalizedDescription.includes(normalizedQuery)) score += 30;

  const queryWords = normalizedQuery.split(" ").filter(Boolean);
  score += queryWords.filter((word) => normalizedDescription.includes(word)).length * 8;
  score -= mapUsdaTypePriority(food.dataType) * 5;

  if (/raw|plain|cooked|boiled|roasted|steamed|without/.test(normalizedDescription)) {
    score += 5;
  }

  if (/butter lettuce|banana flavor|banana chips/.test(normalizedDescription)) {
    score -= 30;
  }

  return score;
}

function buildUsdaSearchResult(food, query) {
  return {
    id: `usda:${food.fdcId}`,
    externalId: food.fdcId,
    food_name: food.description,
    subtitle: food.dataType,
    source: "usda",
    servingSize: food.servingSize,
    servingSizeUnit: food.servingSizeUnit,
    householdServingFullText: food.householdServingFullText,
    score: scoreUsdaFood(food, query),
  };
}

function getUsdaNutrient(foodNutrients, nutrientNumber) {
  return (
    foodNutrients.find((nutrient) => {
      const number =
        nutrient.nutrientNumber ||
        nutrient.nutrient?.number ||
        nutrient.number;
      return number === nutrientNumber;
    })?.value ||
    foodNutrients.find((nutrient) => {
      const number =
        nutrient.nutrientNumber ||
        nutrient.nutrient?.number ||
        nutrient.number;
      return number === nutrientNumber;
    })?.amount ||
    0
  );
}

function uniqueMeasureOptions(options) {
  const seen = new Set();
  return options.filter((option) => {
    const key = `${option.label}:${option.grams}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildUsdaFoodDetail(detail, selection = {}) {
  const calories = getUsdaNutrient(detail.foodNutrients || [], "208");
  const protein = getUsdaNutrient(detail.foodNutrients || [], "203");
  const carbs = getUsdaNutrient(detail.foodNutrients || [], "205");
  const fat = getUsdaNutrient(detail.foodNutrients || [], "204");

  const measureOptions = [
    gramsMeasure("gram", "Weight (1 g)", 1),
  ];

  if (selection?.servingSize && Number(selection.servingSize) > 0) {
    const servingLabel =
      selection.householdServingFullText ||
      `${selection.servingSize} ${selection.servingSizeUnit || "g"}`;
    measureOptions.push({
      id: "default-serving",
      label: `${servingLabel} (${selection.servingSize} ${selection.servingSizeUnit || "g"})`,
      grams: Number(selection.servingSize),
      unitType: (selection.servingSizeUnit || "g").toLowerCase() === "ml" ? "ml" : "g",
    });
  }

  for (const portion of detail.foodPortions || []) {
    if (portion.gramWeight && portion.portionDescription) {
      measureOptions.push({
        id: `portion-${portion.id}`,
        label: `${portion.portionDescription} (${portion.gramWeight} g)`,
        grams: Number(portion.gramWeight),
        unitType: "g",
      });
    }
  }

  const cleanedMeasures = uniqueMeasureOptions(measureOptions).sort((a, b) => a.grams - b.grams);
  const defaultMeasure =
    cleanedMeasures.find((option) => option.id !== "gram") || cleanedMeasures[0];
  const factor = defaultMeasure.grams / 100;

  return {
    id: `usda:${detail.fdcId}`,
    food_name: detail.description,
    source: "usda",
    per100Calories: Number(calories),
    per100Protein: Number(protein),
    per100Carbs: Number(carbs),
    per100Fat: Number(fat),
    nf_calories: Number((calories * factor).toFixed(1)),
    nf_protein: Number((protein * factor).toFixed(1)),
    nf_total_carbohydrate: Number((carbs * factor).toFixed(1)),
    nf_total_fat: Number((fat * factor).toFixed(1)),
    serving_qty: 1,
    serving_unit: defaultMeasure.label,
    serving_weight_grams: defaultMeasure.grams,
    defaultMeasureId: defaultMeasure.id,
    measureOptions: cleanedMeasures,
  };
}

async function searchUsdaFoods(query) {
  if (!hasUsdaKey()) {
    return [];
  }

  try {
    const data = await curlJson([
      "-G",
      "https://api.nal.usda.gov/fdc/v1/foods/search",
      "--data-urlencode",
      `api_key=${USDA_API_KEY}`,
      "--data-urlencode",
      `query=${query}`,
      "--data-urlencode",
      "pageSize=25",
      "--data-urlencode",
      "dataType=Survey (FNDDS)",
      "--data-urlencode",
      "dataType=Foundation",
      "--data-urlencode",
      "dataType=SR Legacy",
      "--data-urlencode",
      "dataType=Branded",
    ]);

    if (data.error) {
      return [];
    }

    return (data.foods || [])
      .map((food) => buildUsdaSearchResult(food, query))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  } catch (_error) {
    return [];
  }
}

async function getUsdaFoodDetail(selection) {
  const externalId = selection?.externalId || Number((selection?.id || "").replace("usda:", ""));
  if (!externalId) {
    throw new Error("Missing USDA food id.");
  }

  const detail = await curlJson([
    "-G",
    `https://api.nal.usda.gov/fdc/v1/food/${externalId}`,
    "--data-urlencode",
    `api_key=${USDA_API_KEY}`,
  ]);

  if (detail.error) {
    throw new Error(detail.error.message || "USDA food lookup failed.");
  }

  return buildUsdaFoodDetail(detail, selection);
}

async function searchFoods(query) {
  const localResults = searchLocalFoods(query, 10);
  const usdaResults = await searchUsdaFoods(query);

  const merged = [...localResults];
  for (const result of usdaResults) {
    if (!merged.find((item) => normalizeText(item.food_name) === normalizeText(result.food_name))) {
      merged.push(result);
    }
  }

  return merged.slice(0, 12);
}

async function getFoodDetails(selection = {}) {
  if (selection.source === "usda" && hasUsdaKey()) {
    try {
      return await getUsdaFoodDetail(selection);
    } catch (_error) {
      // Fall through to local matching when USDA detail lookup fails.
    }
  }

  const localId = (selection.id || "").replace("local:", "");
  const localFood =
    findLocalFoodById(localId) ||
    findBestLocalFoodByQuery(selection.food_name || selection.query || "");

  if (!localFood) {
    throw new Error("No nutrition details found for that food.");
  }

  return buildLocalFoodDetail(localFood);
}

module.exports = {
  searchFoods,
  getFoodDetails,
  hasUsdaKey,
};
