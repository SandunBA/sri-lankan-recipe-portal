from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from recipes.models import Category, Comment, Recipe

User = get_user_model()


class AccountsAPITests(APITestCase):
    """Tests for registration, login, profile stats/update, password change, and logout."""

    def setUp(self):
        self.register_url = reverse('auth-register')
        self.login_url = reverse('auth-login')
        self.logout_url = reverse('auth-logout')
        self.profile_url = reverse('auth-profile')
        self.change_pw_url = reverse('auth-change-password')

    def test_register_and_login_with_username_and_email(self):
        payload = {
            'username': 'kavindi',
            'email': 'kavindi@example.com',
            'first_name': 'Kavindi',
            'last_name': 'Perera',
            'password': 'StrongPass123!',
            'confirm_password': 'StrongPass123!',
        }
        res = self.client.post(self.register_url, payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn('token', res.data)

        res_user = self.client.post(self.login_url, {
            'username': 'kavindi',
            'password': 'StrongPass123!',
        }, format='json')
        self.assertEqual(res_user.status_code, status.HTTP_200_OK)

        res_email = self.client.post(self.login_url, {
            'username': 'kavindi@example.com',
            'password': 'StrongPass123!',
        }, format='json')
        self.assertEqual(res_email.status_code, status.HTTP_200_OK)

    def test_profile_stats_update_password_and_logout(self):
        user = User.objects.create_user(
            username='cst23030',
            email='cst23030@example.com',
            password='OldPassword123!',
            first_name='Sandun',
            last_name='BA',
        )
        category = Category.objects.create(name='Curries', slug='curries')
        recipe = Recipe.objects.create(
            title='Chicken Curry',
            description='Authentic curry',
            instructions='Cook well',
            author=user,
            category=category,
        )
        Comment.objects.create(recipe=recipe, author=user, body='Tasty!', rating=5)

        login_res = self.client.post(self.login_url, {
            'username': 'cst23030',
            'password': 'OldPassword123!',
        }, format='json')
        token = login_res.data['token']
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')

        prof_res = self.client.get(self.profile_url)
        self.assertEqual(prof_res.status_code, status.HTTP_200_OK)
        self.assertEqual(prof_res.data['stats']['total_recipes'], 1)
        self.assertEqual(prof_res.data['stats']['total_comments'], 1)
        self.assertEqual(prof_res.data['stats']['avg_rating'], 5.0)
        self.assertEqual(len(prof_res.data['recent_recipes']), 1)

        upd_res = self.client.patch(self.profile_url, {'first_name': 'Kasun'}, format='json')
        self.assertEqual(upd_res.status_code, status.HTTP_200_OK)
        self.assertEqual(upd_res.data['user']['first_name'], 'Kasun')

        pw_res = self.client.post(self.change_pw_url, {
            'old_password': 'OldPassword123!',
            'new_password': 'NewStrongPass456!',
            'confirm_password': 'NewStrongPass456!',
        }, format='json')
        self.assertEqual(pw_res.status_code, status.HTTP_200_OK)
        new_token = pw_res.data['token']

        self.client.credentials(HTTP_AUTHORIZATION=f'Token {new_token}')
        out_res = self.client.post(self.logout_url)
        self.assertEqual(out_res.status_code, status.HTTP_200_OK)
