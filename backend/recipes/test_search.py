from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Category, Comment, Ingredient, Recipe, RecipeIngredient

User = get_user_model()


class RecipeSearchAndFilterAPITests(APITestCase):
    def setUp(self):
        self.url = reverse('recipe-list-create')
        self.author = User.objects.create_user(
            username='amaya',
            email='amaya@example.com',
            first_name='Amaya',
            last_name='Perera',
            password='secure-password-123',
        )
        self.reviewer = User.objects.create_user(
            username='kasun',
            email='kasun@example.com',
            password='secure-password-123',
        )

        self.curries = Category.objects.create(
            name='Curries',
            slug='curries',
            description='Authentic curries',
        )
        self.sambols = Category.objects.create(
            name='Sambols',
            slug='sambols',
            description='Fresh sambols',
        )

        self.coconut = Ingredient.objects.create(name='Coconut', default_unit='pcs')
        self.coconut_milk = Ingredient.objects.create(name='Coconut Milk', default_unit='cups')
        self.chicken = Ingredient.objects.create(name='Chicken', default_unit='g')
        self.curry_leaves = Ingredient.objects.create(name='Curry Leaves', default_unit='sprigs')

        self.chicken_curry = Recipe.objects.create(
            title='Jaffna Chicken Curry',
            description='Fiery roasted curry powder chicken cooked in coconut milk.',
            instructions='Simmer with roasted spices.',
            prep_time_minutes=20,
            cook_time_minutes=40,
            servings=4,
            spice_level='extra_spicy',
            region='Jaffna',
            author=self.author,
            category=self.curries,
        )
        self.pol_sambol = Recipe.objects.create(
            title='Pol Sambol',
            description='Traditional freshly grated coconut relish with lime and chilli.',
            instructions='Mix everything well.',
            prep_time_minutes=10,
            cook_time_minutes=0,
            servings=4,
            spice_level='spicy',
            region='Southern',
            author=self.reviewer,
            category=self.sambols,
        )
        self.kandyan_dhal = Recipe.objects.create(
            title='Creamy Dhal',
            description='Mild red lentil dish tempered with curry leaves.',
            instructions='Cook lentils until soft.',
            prep_time_minutes=10,
            cook_time_minutes=20,
            servings=4,
            spice_level='mild',
            region='Kandyan',
            author=self.author,
            category=self.curries,
        )

        RecipeIngredient.objects.create(
            recipe=self.chicken_curry, ingredient=self.chicken, quantity='500', unit='g'
        )
        RecipeIngredient.objects.create(
            recipe=self.chicken_curry, ingredient=self.coconut_milk, quantity='1', unit='cups'
        )
        RecipeIngredient.objects.create(
            recipe=self.chicken_curry, ingredient=self.coconut, quantity='1', unit='pcs'
        )
        RecipeIngredient.objects.create(
            recipe=self.pol_sambol, ingredient=self.coconut, quantity='1', unit='pcs'
        )
        RecipeIngredient.objects.create(
            recipe=self.kandyan_dhal, ingredient=self.curry_leaves, quantity='2', unit='sprigs'
        )

        Comment.objects.create(recipe=self.chicken_curry, author=self.reviewer, body='Delicious!', rating=5)
        Comment.objects.create(recipe=self.chicken_curry, author=self.author, body='So rich!', rating=4)
        Comment.objects.create(recipe=self.pol_sambol, author=self.author, body='Fresh and fiery!', rating=5)

    def test_list_recipes_returns_expected_fields_and_newest_first(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsInstance(response.data, list)
        self.assertEqual(len(response.data), 3)
        self.assertEqual(
            [item['title'] for item in response.data],
            ['Creamy Dhal', 'Pol Sambol', 'Jaffna Chicken Curry'],
        )

        expected_keys = {
            'id',
            'title',
            'description',
            'prep_time_minutes',
            'cook_time_minutes',
            'spice_level',
            'region',
            'image',
            'category',
            'category_name',
            'author_name',
            'avg_rating',
            'comment_count',
            'created_at',
        }
        self.assertEqual(set(response.data[0].keys()), expected_keys)
        self.assertEqual(response.data[0]['category_name'], 'Curries')
        self.assertEqual(response.data[0]['author_name'], 'Amaya Perera')
        self.assertEqual(response.data[1]['author_name'], 'kasun')

    def test_search_matches_title_description_and_ingredient_without_duplicates(self):
        # Matches title & description & ingredient of chicken_curry, and description/ingredient of pol_sambol
        by_title = self.client.get(self.url, {'search': 'sambol'})
        self.assertEqual(by_title.status_code, status.HTTP_200_OK)
        self.assertEqual([r['title'] for r in by_title.data], ['Pol Sambol'])

        by_description = self.client.get(self.url, {'search': 'lentil'})
        self.assertEqual(by_description.status_code, status.HTTP_200_OK)
        self.assertEqual([r['title'] for r in by_description.data], ['Creamy Dhal'])

        # "coconut" matches both description AND multiple ingredients on Jaffna Chicken Curry
        by_ingredient = self.client.get(self.url, {'search': 'coconut'})
        self.assertEqual(by_ingredient.status_code, status.HTTP_200_OK)
        titles = [r['title'] for r in by_ingredient.data]
        self.assertEqual(titles, ['Pol Sambol', 'Jaffna Chicken Curry'])
        self.assertEqual(len(titles), len(set(titles)))

        # Verify comment_count is NOT inflated by M2M ingredient joins
        chicken_data = next(r for r in by_ingredient.data if r['id'] == self.chicken_curry.id)
        self.assertEqual(chicken_data['comment_count'], 2)
        self.assertEqual(chicken_data['avg_rating'], 4.5)

    def test_filter_by_category_ingredient_spice_and_region(self):
        by_category = self.client.get(self.url, {'category': self.curries.id})
        self.assertEqual(by_category.status_code, status.HTTP_200_OK)
        self.assertEqual([r['title'] for r in by_category.data], ['Creamy Dhal', 'Jaffna Chicken Curry'])

        by_ingredient = self.client.get(self.url, {'ingredient': self.coconut.id})
        self.assertEqual(by_ingredient.status_code, status.HTTP_200_OK)
        self.assertEqual([r['title'] for r in by_ingredient.data], ['Pol Sambol', 'Jaffna Chicken Curry'])

        by_spice = self.client.get(self.url, {'spice_level': 'extra_spicy'})
        self.assertEqual(by_spice.status_code, status.HTTP_200_OK)
        self.assertEqual([r['title'] for r in by_spice.data], ['Jaffna Chicken Curry'])

        by_region = self.client.get(self.url, {'region': 'southern'})
        self.assertEqual(by_region.status_code, status.HTTP_200_OK)
        self.assertEqual([r['title'] for r in by_region.data], ['Pol Sambol'])

        combined = self.client.get(
            self.url,
            {'category': self.curries.id, 'spice_level': 'mild', 'region': 'Kandyan'},
        )
        self.assertEqual(combined.status_code, status.HTTP_200_OK)
        self.assertEqual([r['title'] for r in combined.data], ['Creamy Dhal'])

    def test_invalid_numeric_filters_return_empty_list(self):
        bad_category = self.client.get(self.url, {'category': 'not-an-id'})
        self.assertEqual(bad_category.status_code, status.HTTP_200_OK)
        self.assertEqual(bad_category.data, [])

        bad_ingredient = self.client.get(self.url, {'ingredient': 'abc'})
        self.assertEqual(bad_ingredient.status_code, status.HTTP_200_OK)
        self.assertEqual(bad_ingredient.data, [])

    def test_avg_rating_and_comment_count_accuracy(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        by_id = {item['id']: item for item in response.data}
        self.assertEqual(by_id[self.chicken_curry.id]['avg_rating'], 4.5)
        self.assertEqual(by_id[self.chicken_curry.id]['comment_count'], 2)
        self.assertEqual(by_id[self.pol_sambol.id]['avg_rating'], 5.0)
        self.assertEqual(by_id[self.pol_sambol.id]['comment_count'], 1)
        self.assertEqual(by_id[self.kandyan_dhal.id]['avg_rating'], 0.0)
        self.assertEqual(by_id[self.kandyan_dhal.id]['comment_count'], 0)
