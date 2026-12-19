from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .comment_views import recipe_detail
from .dashboard_views import delete_recipe
from .recipe_crud_views import create_recipe, update_recipe
from .search_views import list_recipes


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """Simple health endpoint to verify Django + DRF setup."""
    return Response({
        'status': 'ok',
        'project': 'Sri Lankan Recipe Portal API',
    })


@csrf_exempt
def recipes_collection_view(request):
    """Dispatch GET (CST23074) and POST (CST23017) without file conflicts."""
    if request.method == 'GET':
        return list_recipes(request)
    if request.method == 'POST':
        return create_recipe(request)
    return JsonResponse({'detail': f'Method "{request.method}" not allowed.'}, status=405)


@csrf_exempt
def recipe_item_view(request, pk):
    """Dispatch GET (CST23022), PUT/PATCH (CST23017), and DELETE (CST23081)."""
    if request.method == 'GET':
        return recipe_detail(request, pk)
    if request.method in ('PUT', 'PATCH'):
        return update_recipe(request, pk)
    if request.method == 'DELETE':
        return delete_recipe(request, pk)
    return JsonResponse({'detail': f'Method "{request.method}" not allowed.'}, status=405)