from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Category, Ingredient, Recipe, RecipeIngredient

User = get_user_model()


class CategoryAndIngredientAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='chef',
            email='chef@example.com',
            password='secure-password-123',
        )
        self.categories_url = reverse('category-list-create')
        self.ingredients_url = reverse('ingredient-list-create')

        self.curries = Category.objects.create(
            name='Curries',
            slug='curries',
            description='Traditional Sri Lankan curries',
        )
        self.desserts = Category.objects.create(
            name='Desserts',
            slug='desserts',
            description='Sweet treats',
        )

        self.coconut = Ingredient.objects.create(name='Coconut', default_unit='cup')
        self.coconut_milk = Ingredient.objects.create(name='Coconut Milk', default_unit='ml')
        self.rice = Ingredient.objects.create(name='Rice', default_unit='g')

        recipe1 = Recipe.objects.create(
            title='Chicken Curry',
            description='Rich coconut curry',
            instructions='Cook with spices.',
            author=self.user,
            category=self.curries,
        )
        recipe2 = Recipe.objects.create(
            title='Dhal Curry',
            description='Creamy lentil curry',
            instructions='Simmer lentils in coconut milk.',
            author=self.user,
            category=self.curries,
        )
        RecipeIngredient.objects.create(recipe=recipe1, ingredient=self.coconut_milk, quantity='400', unit='ml')
        RecipeIngredient.objects.create(recipe=recipe2, ingredient=self.coconut_milk, quantity='200', unit='ml')
        RecipeIngredient.objects.create(recipe=recipe1, ingredient=self.coconut, quantity='1', unit='cup')

    def test_list_categories_returns_plain_list_with_recipe_count(self):
        response = self.client.get(self.categories_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsInstance(response.data, list)
        self.assertEqual([item['name'] for item in response.data], ['Curries', 'Desserts'])
        counts = {item['name']: item['recipe_count'] for item in response.data}
        self.assertEqual(counts['Curries'], 2)
        self.assertEqual(counts['Desserts'], 0)

    def test_create_category_requires_authentication(self):
        response = self.client.post(
            self.categories_url,
            {'name': 'Sambols', 'description': 'Fresh relishes'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data, {'detail': 'Authentication required.'})

    def test_create_category_authenticated_auto_generates_slug(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.categories_url,
            {'name': 'Rice & Rice Dishes', 'description': 'Staple dishes'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Rice & Rice Dishes')
        self.assertEqual(response.data['slug'], 'rice-rice-dishes')
        self.assertEqual(response.data['recipe_count'], 0)
        self.assertTrue(Category.objects.filter(name='Rice & Rice Dishes', slug='rice-rice-dishes').exists())

    def test_create_category_rejects_duplicate_name_case_insensitive(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.categories_url,
            {'name': 'curries', 'description': 'Duplicate'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('name', response.data)

    def test_list_ingredients_returns_plain_list_with_recipe_count(self):
        response = self.client.get(self.ingredients_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsInstance(response.data, list)
        self.assertEqual(
            [item['name'] for item in response.data],
            ['Coconut', 'Coconut Milk', 'Rice'],
        )
        counts = {item['name']: item['recipe_count'] for item in response.data}
        self.assertEqual(counts['Coconut'], 1)
        self.assertEqual(counts['Coconut Milk'], 2)
        self.assertEqual(counts['Rice'], 0)

    def test_list_ingredients_search_filters_by_name(self):
        response = self.client.get(self.ingredients_url, {'search': 'coco'})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsInstance(response.data, list)
        self.assertEqual(
            [item['name'] for item in response.data],
            ['Coconut', 'Coconut Milk'],
        )

    def test_create_ingredient_requires_authentication(self):
        response = self.client.post(
            self.ingredients_url,
            {'name': 'Turmeric', 'default_unit': 'tsp'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data, {'detail': 'Authentication required.'})

    def test_create_ingredient_authenticated_returns_201(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.ingredients_url,
            {'name': 'Turmeric', 'default_unit': 'tsp'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Turmeric')
        self.assertEqual(response.data['default_unit'], 'tsp')
        self.assertEqual(response.data['recipe_count'], 0)
        self.assertTrue(Ingredient.objects.filter(name='Turmeric').exists())

    def test_create_ingredient_rejects_duplicate_name_case_insensitive(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.ingredients_url,
            {'name': 'coconut milk', 'default_unit': 'ml'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('name', response.data)
