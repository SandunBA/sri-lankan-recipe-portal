from django.db.models import Avg, Count, Q
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Recipe
from .search_serializers import RecipeListSerializer


@api_view(['GET'])
@permission_classes([AllowAny])
def list_recipes(request):
    """Search and filter recipes using Django ORM Q objects, select_related, and annotations."""
    qs = (
        Recipe.objects.select_related('category', 'author')
        .annotate(
            avg_rating=Avg('comments__rating'),
            comment_count=Count('comments', distinct=True),
        )
        .order_by('-created_at')
    )

    search = request.query_params.get('search', '').strip()
    if search:
        qs = qs.filter(
            Q(title__icontains=search)
            | Q(description__icontains=search)
            | Q(ingredients__name__icontains=search)
        ).distinct()

    category_id = request.query_params.get('category', '').strip()
    if category_id:
        try:
            qs = qs.filter(category_id=int(category_id))
        except (TypeError, ValueError):
            qs = qs.none()

    ingredient_id = request.query_params.get('ingredient', '').strip()
    if ingredient_id:
        try:
            qs = qs.filter(ingredients__id=int(ingredient_id)).distinct()
        except (TypeError, ValueError):
            qs = qs.none()

    spice_level = request.query_params.get('spice_level', '').strip().lower()
    if spice_level:
        qs = qs.filter(spice_level=spice_level)

    region = request.query_params.get('region', '').strip()
    if region:
        qs = qs.filter(region__icontains=region)

    serializer = RecipeListSerializer(qs, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)
