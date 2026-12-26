from django.db.models import Count
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .category_serializers import CategorySerializer, IngredientSerializer
from .models import Category, Ingredient


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def category_list_create(request):
    """List all categories with recipe counts, or create a category when authenticated."""
    if request.method == 'GET':
        categories = Category.objects.annotate(
            recipe_count=Count('recipes', distinct=True)
        ).order_by('name')
        serializer = CategorySerializer(categories, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    if not request.user or not request.user.is_authenticated:
        return Response(
            {'detail': 'Authentication required.'},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    serializer = CategorySerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    category = serializer.save()
    category.recipe_count = 0
    return Response(CategorySerializer(category).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def ingredient_list_create(request):
    """List ingredients (optionally filtered by ?search=) with recipe counts, or create when authenticated."""
    if request.method == 'GET':
        ingredients = Ingredient.objects.all()
        search = request.query_params.get('search', '').strip()
        if search:
            ingredients = ingredients.filter(name__icontains=search)
        ingredients = ingredients.annotate(
            recipe_count=Count('recipes', distinct=True)
        ).order_by('name')
        serializer = IngredientSerializer(ingredients, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    if not request.user or not request.user.is_authenticated:
        return Response(
            {'detail': 'Authentication required.'},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    serializer = IngredientSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    ingredient = serializer.save()
    ingredient.recipe_count = 0
    return Response(IngredientSerializer(ingredient).data, status=status.HTTP_201_CREATED)
