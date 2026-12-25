
from django.db.models import Avg
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .comment_serializers import CommentSerializer, RecipeDetailSerializer
from .models import Comment, Recipe


@api_view(['GET'])
@permission_classes([AllowAny])
def recipe_detail(request, pk):
    """Retrieve full recipe details with prefetched ingredients, comments, and related dishes."""
    queryset = Recipe.objects.select_related('category', 'author').prefetch_related(
        'recipe_ingredients__ingredient',
        'comments__author',
    )
    recipe = get_object_or_404(queryset, pk=pk)

    related_recipes = (
        Recipe.objects.filter(category=recipe.category)
        .exclude(pk=recipe.pk)
        .select_related('category')
        .annotate(avg_rating=Avg('comments__rating'))
        .order_by('-created_at')[:4]
    )

    serializer = RecipeDetailSerializer(
        recipe,
        context={'request': request, 'related_recipes': related_recipes},
    )
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_comment(request, pk):
    """Create a comment and star rating on a recipe for the authenticated user."""
    recipe = get_object_or_404(Recipe, pk=pk)
    serializer = CommentSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(author=request.user, recipe=recipe)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_comment(request, pk):
    """Delete a comment if the authenticated user is its author."""
    comment = get_object_or_404(Comment, pk=pk)
    if comment.author != request.user:
        return Response(
            {'detail': 'You do not have permission to delete this comment.'},
            status=status.HTTP_403_FORBIDDEN,
        )
    comment.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
