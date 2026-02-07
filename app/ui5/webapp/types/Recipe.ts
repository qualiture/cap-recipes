export interface Recipe {
    ID: string;
    name: string;
    description: string;
    servings: number;
    ingredients: Ingredient[];
}

export interface Ingredient {
    ID: string;
    name: string;
    quantity: number;
    unit: string;
}
