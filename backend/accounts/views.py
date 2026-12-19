from django.db.models import Avg, Count
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from recipes.models import Comment, Recipe
from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserProfileUpdateSerializer,
    UserSummarySerializer,
)


def _auth_payload(user, token):
    """Build consistent response data for login and registration."""
    return {
        'token': token.key,
        'user': UserSummarySerializer(user).data,
    }


@api_view(['GET'])
@permission_classes([AllowAny])
def auth_status(request):
    """Check whether the current request is authenticated."""
    return Response({
        'authenticated': request.user.is_authenticated,
        'user': UserSummarySerializer(request.user).data if request.user.is_authenticated else None,
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    """Register a new user account and return an auth token."""
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    token, _ = Token.objects.get_or_create(user=user)
    return Response(_auth_payload(user, token), status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """Authenticate a user by username or email and return an auth token."""
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.validated_data['user']
    token, _ = Token.objects.get_or_create(user=user)
    return Response(_auth_payload(user, token), status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Invalidate the current user's auth token."""
    Token.objects.filter(user=request.user).delete()
    return Response({'detail': 'Successfully logged out.'}, status=status.HTTP_200_OK)


@api_view(['GET', 'PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def profile_view(request):
    """Retrieve user profile with ORM stats or update profile details."""
    user = request.user

    if request.method in ('PUT', 'PATCH'):
        serializer = UserProfileUpdateSerializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'user': UserSummarySerializer(user).data}, status=status.HTTP_200_OK)

    total_recipes = Recipe.objects.filter(author=user).count()
    total_comments = Comment.objects.filter(author=user).count()
    rating_agg = Comment.objects.filter(recipe__author=user).aggregate(avg_rating=Avg('rating'))
    avg_rating = round(rating_agg['avg_rating'], 1) if rating_agg['avg_rating'] is not None else 0.0

    recent_recipes_qs = (
        Recipe.objects.filter(author=user)
        .select_related('category')
        .annotate(
            avg_rating=Avg('comments__rating'),
            comment_count=Count('comments'),
        )
        .order_by('-created_at')[:3]
    )

    recent_recipes = [
        {
            'id': recipe.id,
            'title': recipe.title,
            'category': recipe.category.name,
            'image': request.build_absolute_uri(recipe.image.url) if recipe.image else None,
            'avg_rating': round(recipe.avg_rating, 1) if recipe.avg_rating is not None else 0.0,
            'comment_count': recipe.comment_count,
            'created_at': recipe.created_at,
        }
        for recipe in recent_recipes_qs
    ]

    return Response({
        'user': UserSummarySerializer(user).data,
        'stats': {
            'total_recipes': total_recipes,
            'total_comments': total_comments,
            'avg_rating': avg_rating,
        },
        'recent_recipes': recent_recipes,
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password_view(request):
    """Change password for the authenticated user and rotate their token."""
    serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
    serializer.is_valid(raise_exception=True)

    user = request.user
    user.set_password(serializer.validated_data['new_password'])
    user.save()

    Token.objects.filter(user=user).delete()
    new_token = Token.objects.create(user=user)

    return Response({
        'detail': 'Password updated successfully.',
        'token': new_token.key,
    }, status=status.HTTP_200_OK)