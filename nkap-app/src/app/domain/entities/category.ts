// === Entity: Category ===

export interface Category {
    id: number;
    name: string;
    icon: string;
    color: string;
}

export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
    { name: 'Alimentation', icon: '🍽', color: '#f97316' },
    { name: 'Transport', icon: '🚌', color: '#3b82f6' },
    { name: 'Santé', icon: '🏥', color: '#f43f5e' },
    { name: 'Loisirs', icon: '🎮', color: '#8b5cf6' },
    { name: 'Téléphone', icon: '📱', color: '#06b6d4' },
    { name: 'Logement', icon: '🏠', color: '#22c55e' },
    { name: 'Éducation', icon: '📚', color: '#eab308' },
];
