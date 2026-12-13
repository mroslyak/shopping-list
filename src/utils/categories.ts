import { CategoryId } from '../types';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  emoji: string;
  keywords: string[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'produce',
    label: 'Produce',
    emoji: '🥬',
    keywords: [
      'apple', 'banana', 'berries', 'strawberry', 'blueberry', 'grape', 'orange', 'lemon', 'lime',
      'avocado', 'tomato', 'potato', 'onion', 'garlic', 'lettuce', 'spinach', 'kale', 'carrot',
      'broccoli', 'cucumber', 'pepper', 'mushroom', 'celery', 'herb', 'cilantro', 'parsley',
      'salad', 'fruit', 'veggie', 'peach', 'pear', 'mango', 'melon', 'watermelon', 'ginger',
    ],
  },
  {
    id: 'dairy',
    label: 'Dairy & Eggs',
    emoji: '🥛',
    keywords: [
      'milk', 'egg', 'butter', 'cheese', 'yogurt', 'cream', 'half and half', 'sour cream',
      'cottage', 'mozzarella', 'cheddar', 'parmesan', 'feta', 'oat milk', 'almond milk', 'kefir',
    ],
  },
  {
    id: 'bakery',
    label: 'Bakery',
    emoji: '🥖',
    keywords: [
      'bread', 'bagel', 'bun', 'roll', 'croissant', 'tortilla', 'pita', 'muffin', 'baguette',
      'sourdough', 'brioche', 'cake', 'pastry', 'english muffin',
    ],
  },
  {
    id: 'meat',
    label: 'Meat & Fish',
    emoji: '🥩',
    keywords: [
      'chicken', 'beef', 'pork', 'turkey', 'steak', 'salmon', 'shrimp', 'fish', 'tuna', 'bacon',
      'sausage', 'ham', 'lamb', 'ground', 'deli', 'prosciutto', 'tofu',
    ],
  },
  {
    id: 'pantry',
    label: 'Pantry',
    emoji: '🫙',
    keywords: [
      'pasta', 'rice', 'bean', 'oil', 'olive oil', 'vinegar', 'flour', 'sugar', 'salt', 'spice',
      'cereal', 'oat', 'sauce', 'tomato sauce', 'ketchup', 'mustard', 'mayo', 'peanut butter',
      'jam', 'honey', 'soup', 'broth', 'chip', 'cracker', 'nut', 'snack', 'chocolate', 'canned',
      'quinoa', 'lentil', 'noodle', 'soy sauce', 'coffee', 'tea',
    ],
  },
  {
    id: 'frozen',
    label: 'Frozen',
    emoji: '🧊',
    keywords: [
      'frozen', 'ice cream', 'pizza', 'waffle', 'fries', 'peas', 'edamame', 'dumpling', 'sorbet',
      'berries frozen', 'nugget',
    ],
  },
  {
    id: 'drinks',
    label: 'Drinks',
    emoji: '🧃',
    keywords: [
      'water', 'sparkling', 'juice', 'soda', 'cola', 'seltzer', 'beer', 'wine', 'kombucha',
      'lemonade', 'energy', 'drink',
    ],
  },
  {
    id: 'household',
    label: 'Household',
    emoji: '🧻',
    keywords: [
      'paper towel', 'toilet paper', 'tissue', 'soap', 'detergent', 'dish', 'sponge', 'trash bag',
      'foil', 'wrap', 'ziploc', 'shampoo', 'toothpaste', 'diaper', 'wipes', 'bleach', 'cleaner',
      'napkin', 'battery',
    ],
  },
  {
    id: 'other',
    label: 'Other',
    emoji: '🛒',
    keywords: [],
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);

export function guessCategory(itemName: string): CategoryId {
  const lower = itemName.trim().toLowerCase();
  if (!lower) return 'other';

  for (const cat of CATEGORIES) {
    if (cat.keywords.some((kw) => lower.includes(kw))) {
      return cat.id;
    }
  }
  return 'other';
}
