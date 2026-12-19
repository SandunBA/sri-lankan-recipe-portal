from django.core.management.base import BaseCommand
from recipes.models import Category, Ingredient


class Command(BaseCommand):
    help = 'Seed initial Sri Lankan categories and common ingredients'

    def handle(self, *args, **options):
        categories = [
            ('Rice & Rice Dishes', 'rice-dishes', 'Traditional Sri Lankan rice, lamprais, and kottu dishes'),
            ('Curries', 'curries', 'Authentic meat, poultry, and vegetable curries'),
            ('Seafood', 'seafood', 'Jaffna and coastal Sri Lankan seafood specialties'),
            ('Sambols', 'sambols', 'Fresh coconut sambols, chutneys, and mallums'),
            ('Desserts', 'desserts', 'Traditional Sri Lankan sweets like watalappam and kevum'),
            ('Snacks', 'snacks', 'Evening short-eats and street food'),
        ]
        for name, slug, desc in categories:
            Category.objects.get_or_create(slug=slug, defaults={'name': name, 'description': desc})

        ingredients = [
            ('Coconut', 'pcs'),
            ('Coconut Milk', 'cups'),
            ('Rice', 'cups'),
            ('Chilli', 'tsp'),
            ('Onion', 'pcs'),
            ('Garlic', 'cloves'),
            ('Tomato', 'pcs'),
            ('Curry Leaves', 'sprigs'),
            ('Goraka', 'pcs'),
            ('Roasted Curry Powder', 'tbsp'),
        ]
        for name, unit in ingredients:
            Ingredient.objects.get_or_create(name=name, defaults={'default_unit': unit})

        self.stdout.write(self.style.SUCCESS('Seeded initial categories and ingredients!'))