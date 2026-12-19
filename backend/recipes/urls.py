from django.urls import path

from .category_views import category_list_create, ingredient_list_create
from .comment_views import create_comment, delete_comment
from .dashboard_views import my_recipes
from .views import health_check, recipe_item_view, recipes_collection_view

urlpatterns = [
    path('health/', health_check, name='api-health'),
    path('categories/', category_list_create, name='category-list-create'),
    path('ingredients/', ingredient_list_create, name='ingredient-list-create'),
    path('recipes/', recipes_collection_view, name='recipe-list-create'),
    path('recipes/<int:pk>/', recipe_item_view, name='recipe-detail-update-delete'),
    path('recipes/<int:pk>/comments/', create_comment, name='comment-create'),
    path('comments/<int:pk>/', delete_comment, name='comment-delete'),
    path('my-recipes/', my_recipes, name='my-recipes'),
]